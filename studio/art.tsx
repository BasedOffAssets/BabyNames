"use client";
import { useEffect, useRef, useState } from "react";
import { src, type Fit } from "./model";

// Only schedule visible tiles. Put the active editor ahead of thumbnail work.
const pending = new Map<string, Set<(ok: boolean) => void>>();
const active = new Set<string>();
const cache = new Map<string, HTMLImageElement>();
const priority = new Set<string>();
function pump() {
  while (active.size < 5) {
    const url = [...priority, ...pending.keys()].find(
      (u) => pending.has(u) && !active.has(u),
    );
    if (!url) return;
    active.add(url);
    const img = new Image();
    const deadline = setTimeout(() => finish(false), 15000);
    const finish = (ok: boolean) => {
      clearTimeout(deadline);
      img.onload = img.onerror = null;
      if (!ok) img.removeAttribute("src");
      if (ok) {
        if (cache.size >= 20) cache.delete(cache.keys().next().value!);
        cache.set(url, img);
      }
      const listeners = pending.get(url);
      active.delete(url);
      priority.delete(url);
      pending.delete(url);
      listeners?.forEach((fn) => fn(ok));
      pump();
    };
    img.onload = () => finish(true);
    img.onerror = () => finish(false);
    img.fetchPriority = priority.has(url) ? "high" : "auto";
    img.src = url;
  }
}
function enqueue(url: string, eager: boolean, fn: (ok: boolean) => void) {
  if (cache.has(url)) {
    fn(true);
    return;
  }
  const listeners = pending.get(url) || new Set();
  listeners.add(fn);
  pending.set(url, listeners);
  if (eager) priority.add(url);
  pump();
  return () => {
    listeners.delete(fn);
    if (!listeners.size && !active.has(url)) {
      pending.delete(url);
      priority.delete(url);
    }
  };
}
export function Art({
  v,
  r = 0,
  eager = false,
}: {
  v: Fit;
  r?: number;
  eager?: boolean;
}) {
  const url = src(v, r);
  const ref = useRef<HTMLImageElement>(null);
  const [visible, show] = useState(eager),
    [loaded, finish] = useState(""),
    [error, fail] = useState(""),
    [retry, set] = useState(0);
  useEffect(() => {
    if (eager || !ref.current || !("IntersectionObserver" in window)) {
      show(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => show(entry.isIntersecting),
      { rootMargin: "100px" },
    );
    observer.observe(ref.current.parentElement || ref.current);
    return () => observer.disconnect();
  }, [eager]);
  useEffect(() => {
    if (!visible || loaded === url || error === url) return;
    let cancel: (() => void) | undefined;
    const timer = setTimeout(
      () => {
        cancel = enqueue(url, eager, (ok) => {
          if (ok) {
            fail("");
            finish(url);
          } else fail(url);
        });
      },
      cache.has(url) ? 0 : eager ? (loaded ? 75 : 0) : 120,
    );
    return () => {
      clearTimeout(timer);
      cancel?.();
    };
  }, [visible, url, eager, retry, loaded, error]);
  return (
    <>
      <img
        ref={ref}
        draggable={false}
        alt=""
        className={visible && !error && loaded !== url ? "art loading" : "art"}
        decoding="async"
        aria-busy={loaded !== url}
        style={{
          opacity: error === url ? 0 : loaded !== url ? 0.45 : undefined,
        }}
        src={loaded || undefined}
      />
      {error === url && (
        <span
          className="noart"
          role="status"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                fail("");
                set(retry + 1);
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              fail("");
              set(retry + 1);
            }}
          >
            Retry preview ↻
          </span>
        </span>
      )}
    </>
  );
}

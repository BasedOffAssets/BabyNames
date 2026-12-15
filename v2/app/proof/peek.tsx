// @ts-nocheck
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { change, type Fit } from "./model";
import { Art } from "./art";

export function usePeek(v: Fit, locks: string[], scope: string) {
  const [preview, set] = useState<{ fit: Fit; position: string } | null>(null);
  const timer = useRef<number>(0),
    held = useRef(false),
    start = useRef<number[]>([]);
  function clear() {
    window.clearTimeout(timer.current);
    start.current = [];
    set(null);
  }
  useEffect(() => {
    clear();
    window.addEventListener("blur", clear);
    window.addEventListener("scroll", clear, true);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("blur", clear);
      window.removeEventListener("scroll", clear, true);
    };
  }, [scope, v, locks]);
  function bind(k: string, id: number) {
    function queue(e: PointerEvent<HTMLButtonElement>, touch: boolean) {
      clear();
      const button = e.currentTarget;
      start.current = [e.clientX, e.clientY];
      timer.current = window.setTimeout(
        () => {
          if (!button.isConnected) return;
          held.current = touch;
          let fit = change(v, k, id, locks);
          if (fit === v) return;
          if (k === "top" && fit.outerwear >= 0)
            fit = change(fit, "outerwear", -1, locks);
          const box = document
            .querySelector(".preview .stage")
            ?.getBoundingClientRect();
          const position =
            box &&
            box.height > 0 &&
            box.top >= -12 &&
            box.bottom <= innerHeight + 12
              ? "stage"
              : button.getBoundingClientRect().left > innerWidth / 2
                ? "left"
                : "right";
          set({ fit, position });
        },
        touch ? 360 : 120,
      );
    }
    return {
      onPointerEnter(e: PointerEvent<HTMLButtonElement>) {
        if (e.pointerType === "mouse" && !e.buttons) queue(e, false);
      },
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        held.current = false;
        if (e.pointerType !== "mouse" && e.isPrimary) {
          e.currentTarget.setPointerCapture(e.pointerId);
          queue(e, true);
        }
      },
      onPointerMove(e: PointerEvent<HTMLButtonElement>) {
        const [x, y] = start.current;
        if (
          e.pointerType !== "mouse" &&
          Math.hypot(x - e.clientX, y - e.clientY) > 10
        )
          clear();
      },
      onPointerLeave: clear,
      onPointerCancel: clear,
      onLostPointerCapture: clear,
      onPointerUp: clear,
      onContextMenu(e: React.MouseEvent) {
        if (
          held.current ||
          (start.current.length && matchMedia("(pointer: coarse)").matches)
        )
          e.preventDefault();
      },
    };
  }
  return {
    bind,
    clear,
    consume(detail: number) {
      clear();
      const suppress = held.current && detail !== 0;
      held.current = false;
      return suppress;
    },
    fit: preview?.position === "stage" ? preview.fit : null,
    bubble: preview && preview.position !== "stage" && (
      <div className={"peekBox " + preview.position}>
        <Art v={preview.fit} eager />
        <span className="peekTag">Preview</span>
      </div>
    ),
  };
}

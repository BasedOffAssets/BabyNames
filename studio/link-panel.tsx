import {live,csrf} from "./account";
import { useState } from "react";
import { Link2, Plus, Undo2, Check, ArrowDown } from "lucide-react";
import { checkAvatarLink, linkFolder, type ItemID } from "./avatar-link";
import { tag, title, type Store } from "./model";

type Props = {
  store: Store;
  status: string;
  known: (k: string, id: number) => boolean;
  save: (folders: Store["folders"]) => void;
  view: () => void;
};

export function LinkPanel({ store, status, known, save, view }: Props) {
  const [result, setResult] = useState<ReturnType<
    typeof checkAvatarLink
  > | null>(null);
  const [message, report] = useState("");
  const [error, setError] = useState("");
  const current = store.folders[linkFolder] || [];
  const itemTag = ({ k, id }: ItemID) => tag(k, id);
  const [checking,wait]=useState(false);
  async function importLink(input: HTMLInputElement) {
    if(checking)return;
    setError("");
    report("");
    setResult(null);
    try {
      const found = checkAvatarLink(input.value, known);
      if(found.added.length&&Object.keys(live.findCursors||{}).length){
        wait(true);
        // Check off-page discoveries as one batch. The pasted URL stays on the device.
        const res=await fetch("/studio/discoveries",{method:"POST",redirect:"error",
          body:new URLSearchParams({_csrf:csrf,style:live.style,items:found.added.map(itemTag).join(",")})});
        if(!res.ok)throw Error("Could not check older discoveries. Retry the import.");
        const matches=new Set((await res.json()).existing);
        found.existing.push(...found.added.filter(x=>matches.has(itemTag(x))));
        found.added=found.added.filter(x=>!matches.has(itemTag(x)));
      }
      if (found.added.length) {
        const ids = [...new Set([...found.added.map(itemTag), ...current])];
        const { stars, cards } = store;
        const folders = { ...store.folders, [linkFolder]: ids };
        if (
          ids.length > 10000 ||
          new TextEncoder().encode(JSON.stringify({ stars, folders, cards }))
            .length > 500000
        )
          throw Error(
            "Your collection is full. Free up space before importing more items.",
          );
        save(folders);
      }
      setResult(found);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Check the link and try again.",
      );
    } finally {
      wait(false);
      input.value = "";
    }
  }
  function undo() {
    if (!result) return;
    const added = new Set(result.added.map(itemTag));
    const keep = current.filter((t) => !added.has(t));
    const folders = { ...store.folders };
    if (keep.length) folders[linkFolder] = keep;
    else delete folders[linkFolder];
    save(folders);
    setResult(null);
    report("Last link import undone.");
  }
  return (
    <section className="linkPanel" aria-labelledby="linkTitle">
      <div className="linkHead">
        <span className="linkGlyph">
          <Link2 size={23} />
        </span>
        <div>
          <h2 id="linkTitle">Import from avatar URL</h2>
          <p id="linkHelp">
            Use a builder or preview link to add missing clothes, accessories
            and hair. Colours and body features are skipped.
          </p>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          importLink(e.currentTarget.querySelector("input")!);
        }}
      >
        <input
          disabled={checking}
          aria-label="Bitmoji avatar URL"
          aria-describedby="linkHelp"
          type="text"
          inputMode="url"
          placeholder="Paste Bitmoji avatar URL"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoCapitalize="none"
          required
          onChange={() => {
            setError("");
            report("");
          }}
        />
        <button className="hot" disabled={checking}>
          <Plus size={18} />
          Add missing IDs
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {result && (
        <div className="linkReport">
          <div className="line wrap">
            <strong role="status">
              <Check size={17} />
              {result.added.length
                ? result.added.length + " added"
                : "Nothing new"}{" "}
              · {result.existing.length} already in Locker
            </strong>
            {result.added.length > 0 && (
              <div className="row wrap">
                <button type="button" onClick={view}>
                  View imports <ArrowDown size={15} />
                </button>
                <button type="button" onClick={undo}>
                  <Undo2 size={15} />
                  Undo import
                </button>
              </div>
            )}
          </div>
          <ul>
            {[...result.added, ...result.existing].map((row) => (
              <li key={itemTag(row)} data-added={result.added.includes(row)}>
                {result.added.includes(row) ? "Added" : "Existing"} ·{" "}
                {title(row.k)} #{row.id}
              </li>
            ))}
          </ul>
          {result.added.length > 0 && (
            <p>{status} · This profile only. Preview items before equipping.</p>
          )}
        </div>
      )}
    </section>
  );
}

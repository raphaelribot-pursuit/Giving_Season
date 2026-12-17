import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { checkItem, DROP_OFF, LINKS, PICKUP_THRESHOLD_LBS, RULES, type Result } from "./rules";

type Group = "most" | "welcome" | "ask" | "no" | "unsure";
type Stage = "start" | "checking" | "found" | "pack" | "bag" | "dropoff" | "pickup";

interface Item {
  id: number;
  name: string;
  qty: number;
  unit: number;
  fixedLbs: number | null;
  group: Group;
  result: Result;
  decision: "pack" | "leave" | null;
  asked: boolean;
}

const GROUP_META: Record<Group, { label: string; icon: string; order: number; tone: "yes" | "ask" | "no" | "unknown" }> = {
  most: { label: "Most-needed", icon: "✓", order: 0, tone: "yes" },
  welcome: { label: "Accepted", icon: "✓", order: 1, tone: "yes" },
  ask: { label: "Ask NYCP first", icon: "!", order: 2, tone: "ask" },
  unsure: { label: "Not on NYCP's lists", icon: "?", order: 3, tone: "unknown" },
  no: { label: "Not accepted", icon: "✕", order: 4, tone: "no" },
};

const SAMPLES = [
  { label: "Clean bag", text: "3 cans tuna, oats, juice boxes, 2 lbs rice" },
  { label: "Mixed bag", text: "glass jar of peanut butter, box of cookies, 2 cans tuna, winter coat" },
  { label: "Restaurant surplus", text: "200 lbs of fresh produce, 30 lbs rice" },
];

const WEIGHTS: [RegExp, number][] = [
  [/peanut butter/, 1.1], [/milk/, 4], [/oil/, 1.5], [/\boats?\b|oatmeal|cereal|granola/, 1.5],
  [/rice|pasta|penne|spaghetti|noodles|grain|lentil|quinoa/, 1], [/\bcans?\b|canned|tuna|beans|soup|salmon/, 0.4],
  [/juice box/, 2], [/juice|water/, 3], [/apple|orange|pear|lemon/, 0.4], [/banana/, 2], [/onion|potato/, 3],
  [/diaper/, 3], [/pet food|dog food|cat food/, 5], [/formula/, 1.5], [/frozen/, 2], [/coat|jacket/, 3],
];
const NUM_WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, dozen: 12 };

function groupOf(r: Result): Group {
  if (r.verdict === "unknown" || !r.primary) return "unsure";
  if (r.verdict === "no") return "no";
  if (r.verdict === "ask") return "ask";
  return r.primary.rule.list === "most" ? "most" : "welcome";
}

function parse(text: string): Item[] {
  return text
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((raw, id) => {
      const low = raw.toLowerCase();
      const lbs = low.match(/(\d+(?:\.\d+)?)\s*(lbs?|pounds?)\b/);
      const q = low.match(/^(\d+)\b/) || low.match(/^(a|an|one|two|three|four|five|six|seven|eight|nine|ten|dozen)\b/);
      const qty = lbs ? 1 : q ? Number(q[1]) || NUM_WORDS[q[1]] || 1 : 1;
      const unit = (WEIGHTS.find(([re]) => re.test(low)) ?? [null, 1])[1];
      const name = raw.replace(/^(\d+(?:\.\d+)?\s*(lbs?|pounds?)?|a|an|one|two|three|four|five|six|seven|eight|nine|ten|dozen)\s+(of\s+)?/i, "").replace(/^cans?\s+(of\s+)?/i, "canned ").trim() || raw;
      const result = checkItem(raw);
      return {
        id,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        qty: Math.max(1, qty),
        unit,
        fixedLbs: lbs ? Number(lbs[1]) : null,
        group: groupOf(result),
        result,
        decision: null,
        asked: false,
      };
    });
}

const weightOf = (it: Item) => (it.fixedLbs ?? it.unit * it.qty);
const fmtLbs = (n: number) => `${n >= 10 ? Math.round(n) : Math.round(n * 10) / 10} lbs`;
const PHOTO_API = "https://can-i-donate.vercel.app/api/classify";

const SAMPLE_PHOTOS = [
  { label: "📷 Sample photo", src: "samples/pantry-sample.jpg" },
  { label: "📷 Full pantry photo", src: "samples/pantry-full.jpg" },
];

function fromVision(list: { name?: string; quantity?: number; est_weight_lbs?: number }[]): Item[] {
  return list
    .filter((i) => typeof i?.name === "string" && i.name.trim())
    .slice(0, 20)
    .map((i, id) => {
      const name = i.name!.trim();
      const qty = Math.max(1, Math.round(Number(i.quantity) || 1));
      const est = Number(i.est_weight_lbs);
      const unit = est > 0 ? est / qty : (WEIGHTS.find(([re]) => re.test(name.toLowerCase())) ?? [null, 1])[1];
      const result = checkItem(name);
      return { id, name: name.charAt(0).toUpperCase() + name.slice(1), qty, unit, fixedLbs: null, group: groupOf(result), result, decision: null, asked: false };
    });
}

function shrinkImage(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const max = 1568;
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("We couldn't read that photo. Try another one."));
    img.src = URL.createObjectURL(file);
  });
}

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, reduceMotion() ? 0 : ms));

function reasonFor(it: Item) {
  const r = it.result.primary;
  if (!r) return "We couldn't match this to NYCP's published lists, so we won't guess. Ask NYCP before bringing it.";
  switch (it.group) {
    case "most": return "On NYCP's most-needed list.";
    case "welcome": return "NYCP welcomes this.";
    case "ask": return "NYCP needs to confirm they can use this right now.";
    case "no": return "NYCP can't accept this.";
    default: return "";
  }
}

export default function Flow({ onStageChange }: { onStageChange?: (s: Stage) => void }) {
  const [stage, setStageRaw] = useState<Stage>("start");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onPhoto(file: Blob) {
    if (photoBusy) return;
    setError("");
    setPhotoBusy(true);
    let image: string;
    try {
      image = await shrinkImage(file);
    } catch (e) {
      setPhotoBusy(false);
      setError(e instanceof Error ? e.message : "We couldn't read that photo.");
      return;
    }
    setPhoto(image);
    setStage("checking");
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 45000);
    try {
      const [res] = await Promise.all([
        fetch(PHOTO_API, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ image }),
          signal: ctrl.signal,
        }),
        wait(1500),
      ]);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error("Photo check failed. Type your list instead.");
      const found = fromVision(Array.isArray(data?.items) ? data.items : []);
      if (!found.length) throw new Error("We couldn't spot any items in that photo. Try a closer shot or type your list.");
      await reveal(found);
    } catch (e) {
      setPhoto(null);
      setStage("start");
      setError(e instanceof Error && e.name !== "AbortError" ? e.message : "That took too long. Type your list instead.");
    } finally {
      window.clearTimeout(timer);
      setPhotoBusy(false);
    }
  }

  async function onSamplePhoto(src: string) {
    try {
      const blob = await (await fetch(src)).blob();
      await onPhoto(blob);
    } catch {
      setError("Couldn't load the sample photo.");
    }
  }

  function editList() {
    setDraft(items.map((i) => (i.qty > 1 && !i.fixedLbs ? `${i.qty} ${i.name.toLowerCase()}` : i.fixedLbs ? `${i.fixedLbs} lbs ${i.name.toLowerCase()}` : i.name.toLowerCase())).join(", "));
    setPhoto(null);
    setStage("start");
  }
  const [items, setItems] = useState<Item[]>([]);
  const [revealed, setRevealed] = useState(0);
  const [revealDone, setRevealDone] = useState(false);
  const [idx, setIdx] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [toast, setToast] = useState<{ msg: string; gold?: boolean } | null>(null);
  const [drag, setDrag] = useState({ dx: 0, active: false });
  const [flying, setFlying] = useState<0 | 1 | -1>(0);
  const [shake, setShake] = useState(0);
  const [shakeId, setShakeId] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const busy = useRef(false);
  const wasUnlocked = useRef(false);
  const toastTimer = useRef<number | undefined>(undefined);

  const setStage = useCallback((s: Stage) => {
    setStageRaw(s);
    onStageChange?.(s);
    requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" }));
  }, [onStageChange]);

  const showToast = (msg: string, gold?: boolean) => {
    setToast({ msg, gold });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  };

  const packed = items.filter((i) => i.decision === "pack");
  const bagLbs = packed.reduce((s, i) => s + weightOf(i), 0);
  const possible = items.filter((i) => i.group !== "no").reduce((s, i) => s + weightOf(i), 0);
  const scaleMax = Math.max(100, Math.ceil((possible * 1.1) / 25) * 25);
  const unlocked = bagLbs > PICKUP_THRESHOLD_LBS;

  useEffect(() => {
    if (stage === "pack" && unlocked && !wasUnlocked.current) showToast("★ Free pickup unlocked!", true);
    wasUnlocked.current = unlocked;
  }, [unlocked, stage]);

  async function reveal(list: Item[]) {
    setItems(list);
    setRevealed(0);
    setRevealDone(false);
    setStage("found");
    for (let n = 1; n <= list.length; n++) {
      await wait(260);
      setRevealed(n);
    }
    await wait(450);
    setRevealDone(true);
  }

  async function run(text: string) {
    const parsed = parse(text);
    if (!parsed.length) {
      setError("Type at least one item first.");
      return;
    }
    setError("");
    setPhoto(null);
    setStage("checking");
    await wait(1100);
    await reveal(parsed);
  }

  function startPack() {
    setItems((prev) =>
      [...prev]
        .map((i) => ({ ...i, decision: null, asked: false }))
        .sort((a, b) => GROUP_META[a.group].order - GROUP_META[b.group].order || a.id - b.id),
    );
    setIdx(0);
    setHistory([]);
    wasUnlocked.current = false;
    setStage("pack");
  }

  const current = items[idx];

  const decide = useCallback(async (decision: "pack" | "leave") => {
    if (busy.current || !current) return;
    if (decision === "pack") {
      if (current.group === "no") {
        setDrag({ dx: 0, active: false });
        setShake((s) => s + 1);
        setShakeId(current.id);
        if (navigator.vibrate) navigator.vibrate(60);
        showToast(`NYCP can't take this: “${current.result.primary?.rule.line}”`);
        return;
      }
      if ((current.group === "ask" || current.group === "unsure") && !current.asked) {
        setDrag({ dx: 0, active: false });
        setItems((prev) => prev.map((i) => (i.id === current.id ? { ...i, asked: true } : i)));
        return;
      }
    }
    busy.current = true;
    setItems((prev) => prev.map((i) => (i.id === current.id ? { ...i, decision } : i)));
    setHistory((h) => [...h, idx]);
    setFlying(decision === "pack" ? 1 : -1);
    await wait(230);
    setFlying(0);
    setDrag({ dx: 0, active: false });
    const next = idx + 1;
    setIdx(next);
    busy.current = false;
    if (next >= items.length) setStage("bag");
  }, [current, idx, items.length, setStage]);

  function undo() {
    if (busy.current || !history.length) return;
    const prevIdx = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setItems((prev) => prev.map((i, n) => (n === prevIdx ? { ...i, decision: null } : i)));
    setIdx(prevIdx);
    if (stage !== "pack") setStage("pack");
  }

  function setQty(id: number, qty: number) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty: Math.max(1, qty) } : i)));
  }

  useEffect(() => {
    if (stage !== "pack") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if (e.key === "ArrowRight") decide("pack");
      if (e.key === "ArrowLeft") decide("leave");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, decide]);

  const TH = 90;
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    startX.current = e.clientX;
    setDrag({ dx: 0, active: true });
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag.active) return;
    setDrag({ dx: e.clientX - startX.current, active: true });
  };
  const onUp = () => {
    if (!drag.active) return;
    const dx = drag.dx;
    setDrag({ dx: 0, active: false });
    if (dx > TH) decide("pack");
    else if (dx < -TH) decide("leave");
  };

  function goNext() {
    setStage(bagLbs > PICKUP_THRESHOLD_LBS ? "pickup" : "dropoff");
  }

  function restart() {
    setItems([]);
    setPhoto(null);
    setStage("start");
  }

  const mostNeeded = RULES.filter((r) => r.list === "most").map((r) => r.line);

  return (
    <div ref={rootRef} className="flow">
      {stage === "start" && (
        <div className="flow-screen">
          <form
            className="checker"
            onSubmit={(e) => {
              e.preventDefault();
              run(draft);
            }}
          >
            <div className="photo-row">
              <button type="button" className="btn-secondary photo-btn" disabled={photoBusy} onClick={() => fileRef.current?.click()}>
                📷 Snap a photo of your items
              </button>
              <span className="photo-or">or type them below</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) onPhoto(f);
                }}
              />
            </div>
            <label htmlFor="items" className="sr-only">Items to donate</label>
            <textarea
              id="items"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  run(draft);
                }
              }}
              rows={3}
              placeholder="e.g. 3 cans tuna, oats, winter coat, box of cookies"
            />
            <div className="checker-row">
              <div className="examples" aria-label="Try a sample bag">
                <span className="examples-label">Try a sample bag:</span>
                {SAMPLES.map((s) => (
                  <button type="button" key={s.label} className="chip" onClick={() => { setDraft(s.text); run(s.text); }}>
                    {s.label}
                  </button>
                ))}
                {SAMPLE_PHOTOS.map((p) => (
                  <button type="button" key={p.src} className="chip" disabled={photoBusy} onClick={() => onSamplePhoto(p.src)}>
                    {p.label}
                  </button>
                ))}
              </div>
              <button type="submit" className="btn-primary" disabled={!draft.trim()}>
                Check my bag
              </button>
            </div>
            <p className="hint">Separate items with commas or new lines. Add quantities like “3 cans tuna” or “20 lbs rice”.</p>
            {error && <p className="flow-error" role="alert">{error}</p>}
          </form>
        </div>
      )}

      {stage === "checking" && (
        <div className="flow-panel flow-center" aria-live="polite">
          {photo ? (
            <div className="scan"><img src={photo} alt="Your photo" /></div>
          ) : (
            <div className="spinner" aria-hidden="true" />
          )}
          <p className="flow-big">{photo ? "Spotting items in your photo…" : "Checking against NYCP's donation rules…"}</p>
          {photo && <p className="flow-sub">This can take up to 15 seconds.</p>}
        </div>
      )}

      {stage === "found" && (
        <div className="flow-panel">
          <div className="found-head">
            {photo && <img className="found-thumb" src={photo} alt="Your photo" />}
            <div>
              <h2 className="flow-title">
                Found {revealed} {revealed === 1 ? "item" : "items"}
              </h2>
              <p className="flow-sub">{photo ? "Spotted by AI, then checked against NYCP's published lists" : "Checked against NYCP's published lists"}</p>
            </div>
          </div>
          <ul className="found-list" aria-live="polite">
            {items.slice(0, revealed).map((it) => {
              const g = GROUP_META[it.group];
              return (
                <li key={it.id}>
                  <span className={`f-badge tone-${g.tone}`}>{g.icon}</span>
                  <span className="f-text">
                    <span className="f-name">{it.name}{it.qty > 1 && !it.fixedLbs ? ` × ${it.qty}` : ""}</span>
                    <span className="f-sub">{g.label}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <div className={`reveal-cta ${revealDone ? "show" : ""}`}>
            <button type="button" className="btn-primary btn-wide" onClick={startPack}>Pack my bag →</button>
            {photo && <button type="button" className="btn-link" onClick={editList}>✎ Something wrong? Edit the list</button>}
            <button type="button" className="btn-link" onClick={restart}>Start over</button>
          </div>
        </div>
      )}

      {stage === "pack" && current && (
        <div className="flow-panel">
          <div className={`meter ${unlocked ? "unlocked" : ""}`}>
            <div className="meter-top">
              <span><b>{fmtLbs(bagLbs)}</b> in your bag</span>
              <span className="meter-count">{packed.length} {packed.length === 1 ? "item" : "items"}</span>
            </div>
            <div className="track" aria-hidden="true">
              <div className="fill" style={{ width: `${Math.min(100, (bagLbs / scaleMax) * 100)}%` }} />
              <div className="mark" style={{ left: `${(PICKUP_THRESHOLD_LBS / scaleMax) * 100}%` }}>
                <span>{PICKUP_THRESHOLD_LBS} lbs</span>
              </div>
            </div>
            <div className="meter-goal">{unlocked ? "★ Free pickup unlocked" : `Free pickup for donations over ${PICKUP_THRESHOLD_LBS} lbs`}</div>
          </div>

          <p className="progress" aria-live="polite">{idx + 1} of {items.length}</p>

          <div className="deck">
            {items[idx + 1] && <SwipeCard it={items[idx + 1]} behind />}
            <SwipeCard
              key={`${current.id}-${shake}`}
              it={current}
              shake={shakeId === current.id}
              dx={flying ? flying * 600 : drag.dx}
              dragging={drag.active}
              flying={flying !== 0}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={() => setDrag({ dx: 0, active: false })}
              onQty={(q) => setQty(current.id, q)}
            />
          </div>

          <div className="actions">
            <button type="button" className="act act-leave" onClick={() => decide("leave")}>← Leave it</button>
            <button
              type="button"
              className={`act act-pack ${current.group === "no" ? "is-no" : (current.group === "ask" || current.group === "unsure") && !current.asked ? "is-ask" : ""}`}
              aria-disabled={current.group === "no"}
              onClick={() => decide("pack")}
            >
              {current.group === "no" ? "Can't pack ✕" : (current.group === "ask" || current.group === "unsure") && current.asked ? "I'll contact them →" : "Pack it →"}
            </button>
          </div>
          <div className="deck-foot">
            <button type="button" className="btn-link" disabled={!history.length} onClick={undo}>↶ Undo</button>
            <span className="hint">Swipe right to pack, left to leave it home · ← → keys work too</span>
          </div>
        </div>
      )}

      {stage === "bag" && (
        <div className="flow-panel">
          <h2 className="flow-title">Your bag</h2>
          {packed.length === 0 && <p className="flow-sub">Nothing packed yet.</p>}
          <ul className="bag-list">
            {packed.map((it) => (
              <li key={it.id}>
                <span>
                  {it.name}{it.qty > 1 && !it.fixedLbs ? ` × ${it.qty}` : ""}
                  {(it.group === "ask" || it.group === "unsure") && <span className="bag-tag">Contact NYCP first</span>}
                </span>
                <span className="muted">{fmtLbs(weightOf(it))}</span>
              </li>
            ))}
          </ul>
          {items.some((i) => i.decision === "leave") && (
            <>
              <h3 className="bag-h">Leaving at home</h3>
              <ul className="bag-list home">
                {items.filter((i) => i.decision === "leave").map((it) => (
                  <li key={it.id}>
                    <span>{it.name}</span>
                    <span className="muted small">{it.group === "no" ? "Not accepted" : ""}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="bag-weight">
            Your bag is about <b>{fmtLbs(bagLbs)}</b>
            <div className="small muted">Rough estimate from typical item weights, not from NYCP.</div>
          </div>
          <p className="flow-note">Only bring food that's unopened and not expired. NYCP can't accept opened or expired packaged food.</p>
          <div className="flow-stack">
            <button type="button" className="btn-primary btn-wide" disabled={!packed.length} onClick={goNext}>Where do I take it?</button>
            <button type="button" className="btn-link" onClick={startPack}>↺ Repack</button>
          </div>
        </div>
      )}

      {stage === "dropoff" && (
        <div className="flow-panel">
          <h2 className="flow-title">Drop it off</h2>
          <div className="flow-card">
            <div className="small muted">{DROP_OFF.name}</div>
            <div className="addr">{DROP_OFF.address}, New York, NY</div>
            <dl className="hours">
              {DROP_OFF.hours.map((h) => (
                <div key={h.days}><dt>{h.days}</dt><dd>{h.time}</dd></div>
              ))}
            </dl>
            <p className="fine">Hours from NYCP's site. Check before holidays.</p>
            <a className="btn-primary btn-wide" href={DROP_OFF.mapUrl} target="_blank" rel="noreferrer">Open in Maps</a>
          </div>
          {items.some((i) => i.group === "no") && (
            <div className="flow-card">
              <h3 className="bag-h" style={{ marginTop: 0 }}>Swap the ✕ items for these</h3>
              <p className="small muted">NYCP's most-needed list, word for word:</p>
              <ul className="swap">
                {mostNeeded.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          )}
          <div className="flow-stack">
            <button type="button" className="btn-link" onClick={() => setStage("bag")}>← Back to my bag</button>
            <button type="button" className="btn-link" onClick={restart}>Check another bag</button>
          </div>
        </div>
      )}

      {stage === "pickup" && (
        <div className="flow-panel">
          <div className="hero-ok" aria-hidden="true">🚚</div>
          <h2 className="flow-title">You qualify for a free pickup</h2>
          <p>NYCP offers a complimentary pickup for donations over {PICKUP_THRESHOLD_LBS} lbs.</p>
          <div className="flow-card">
            <p style={{ marginTop: 0 }}>Your donation is about <b>{fmtLbs(bagLbs)}</b> (rough estimate).</p>
            <a className="btn-primary btn-wide" href={LINKS.pickup} target="_blank" rel="noreferrer">Request a free pickup</a>
          </div>
          <div className="flow-stack">
            <button type="button" className="btn-link" onClick={() => setStage("bag")}>← Back to my bag</button>
            <button type="button" className="btn-link" onClick={restart}>Check another bag</button>
          </div>
        </div>
      )}

      <div className={`toast ${toast ? "show" : ""} ${toast?.gold ? "gold" : ""}`} role="status">{toast?.msg}</div>
    </div>
  );
}

function SwipeCard({
  it,
  behind,
  dx = 0,
  dragging,
  flying,
  shake,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onQty,
}: {
  it: Item;
  behind?: boolean;
  dx?: number;
  dragging?: boolean;
  flying?: boolean;
  shake?: boolean;
  onPointerDown?: (e: RPointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: RPointerEvent<HTMLDivElement>) => void;
  onPointerUp?: () => void;
  onPointerCancel?: () => void;
  onQty?: (q: number) => void;
}) {
  const g = GROUP_META[it.group];
  const eff = it.group === "no" && dx > 0 && !flying ? dx * 0.35 : dx;
  const TH = 90;
  const rule = it.result.primary?.rule;
  const askish = it.group === "ask" || it.group === "unsure";
  return (
    <div
      className={`swipe-card tone-${g.tone} ${behind ? "behind" : ""} ${dragging ? "dragging" : ""} ${shake ? "shake" : ""}`}
      style={behind ? undefined : { transform: eff ? `translateX(${eff}px) rotate(${eff / 18}deg)` : undefined, opacity: flying ? 0 : 1 }}
      aria-hidden={behind || undefined}
      role={behind ? undefined : "group"}
      aria-label={behind ? undefined : `${it.name}, ${g.label}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      {!behind && (
        <>
          <div className={`stamp ${it.group === "no" ? "stamp-no" : "stamp-pack"}`} style={{ opacity: Math.max(0, Math.min(1, eff / TH)) }}>
            {it.group === "no" ? "NO" : "PACK"}
          </div>
          <div className="stamp stamp-leave" style={{ opacity: Math.max(0, Math.min(1, -eff / TH)) }}>LEAVE</div>
        </>
      )}
      <span className={`c-badge tone-${g.tone} ${it.group === "most" ? "solid" : ""}`}>{g.icon} {g.label}</span>
      <div className="c-name">{it.name}</div>
      <div className="c-reason">{reasonFor(it)}</div>
      {rule && (
        <div className="c-rule">
          NYCP rule: “{rule.line}”
          {rule.note && <span className="c-note">{rule.note}</span>}
        </div>
      )}
      {askish && it.asked && (
        <div className="c-contact">
          Please contact NYCP before bringing this.{" "}
          <a href={LINKS.contact} target="_blank" rel="noreferrer">Contact NYCP →</a>
        </div>
      )}
      <div className="c-foot">
        {it.group !== "no" && !it.fixedLbs && onQty ? (
          <div className="stepper">
            <button type="button" aria-label="One fewer" onClick={() => onQty(it.qty - 1)}>−</button>
            <span>{it.qty}</span>
            <button type="button" aria-label="One more" onClick={() => onQty(it.qty + 1)}>+</button>
          </div>
        ) : (
          <span />
        )}
        <span className="c-weight">≈ {fmtLbs(weightOf(it))}</span>
      </div>
    </div>
  );
}

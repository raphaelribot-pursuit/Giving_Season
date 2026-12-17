import { useEffect, useMemo, useRef, useState } from "react";
import {
  checkItem,
  DROP_OFF,
  LINKS,
  LIST_NAMES,
  PICKUP_THRESHOLD_LBS,
  RULES,
  SNAPSHOT_DATE,
  SOURCES,
  type Result,
  type Verdict,
} from "./rules";

const EXAMPLES = ["Canned tuna", "Peanut butter in a glass jar", "Winter coat", "Opened box of cereal", "Diapers", "Chocolate"];

const VERDICT_COPY: Record<Verdict | "unknown", { label: string; short: string }> = {
  yes: { label: "Yes, bring it", short: "Accepted" },
  ask: { label: "Ask NYCP first", short: "Ask first" },
  no: { label: "Not accepted", short: "Not accepted" },
  unknown: { label: "Not on NYCP's lists", short: "Not listed" },
};

function splitItems(raw: string) {
  return raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20);
}

function Icon({ verdict }: { verdict: Verdict | "unknown" }) {
  const paths: Record<string, string> = {
    yes: "M5 12.5l4.5 4.5L19 7.5",
    ask: "M12 7v6m0 4h.01",
    no: "M7 7l10 10M17 7L7 17",
    unknown: "M9.5 9a2.5 2.5 0 115 0c0 1.5-2.5 2-2.5 3.5M12 17h.01",
  };
  return (
    <span className={`icon icon-${verdict}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={paths[verdict]} />
      </svg>
    </span>
  );
}

function ResultCard({ result }: { result: Result }) {
  const copy = VERDICT_COPY[result.verdict];
  const others = result.matches.filter((m) => m !== result.primary && m.rule.line !== result.primary?.rule.line);
  return (
    <li className={`result result-${result.verdict}`}>
      <div className="result-head">
        <Icon verdict={result.verdict} />
        <div className="result-title">
          <span className="result-item">{result.query.charAt(0).toUpperCase() + result.query.slice(1)}</span>
          <span className="result-verdict">{copy.label}</span>
        </div>
      </div>
      {result.primary ? (
        <div className="result-body">
          <p className="rule-quote">
            <span className="rule-list">{LIST_NAMES[result.primary.rule.list]}:</span> “{result.primary.rule.line}”
          </p>
          {result.primary.rule.note && <p className="rule-note">{result.primary.rule.note}</p>}
          {others.length > 0 && (
            <p className="rule-also">
              Also matched: {others.map((m) => `“${m.rule.line}”`).join(", ")}. When rules overlap, the stricter one applies.
            </p>
          )}
          <div className="result-foot">
            <a href={SOURCES[result.primary.rule.source].url} target="_blank" rel="noreferrer">
              Source: {SOURCES[result.primary.rule.source].label}
            </a>
            {result.verdict === "ask" && (
              <a className="inline-cta" href={LINKS.contact} target="_blank" rel="noreferrer">
                Contact NYCP →
              </a>
            )}
          </div>
        </div>
      ) : (
        <div className="result-body">
          <p className="rule-note">
            We couldn't match this to NYCP's published lists, so we won't guess. Check the full lists below or ask NYCP before bringing it.
          </p>
          <div className="result-foot">
            <a className="inline-cta" href={LINKS.contact} target="_blank" rel="noreferrer">
              Contact NYCP →
            </a>
          </div>
        </div>
      )}
    </li>
  );
}

export default function App() {
  const [draft, setDraft] = useState("");
  const [items, setItems] = useState<string[]>([]);
  const [overWeight, setOverWeight] = useState<boolean | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  const results = useMemo(() => items.map(checkItem), [items]);
  const counts = useMemo(() => {
    const c = { yes: 0, ask: 0, no: 0, unknown: 0 };
    results.forEach((r) => c[r.verdict]++);
    return c;
  }, [results]);

  function run(raw: string) {
    const next = splitItems(raw);
    if (!next.length) return;
    setItems(next);
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function addExample(ex: string) {
    const next = draft.trim() ? `${draft.trim()}, ${ex}` : ex;
    setDraft(next);
  }

  const grouped = (Object.keys(LIST_NAMES) as (keyof typeof LIST_NAMES)[]).map((key) => ({
    key,
    name: LIST_NAMES[key],
    rules: RULES.filter((r) => r.list === key),
  }));

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <a className="brand" href="#top" aria-label="Can I Donate This? home">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="28" height="28"><rect width="32" height="32" rx="8" fill="currentColor" /><path d="M10 15.5l4 4 8-8.5" stroke="#fff" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            Can I Donate This?
          </a>
          <nav className="nav" aria-label="Primary">
            <a href="#lists">Full lists</a>
            <a href="#dropoff">Drop-off</a>
            <a href="#help">Other ways to help</a>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="hero" id="top">
          <div className="wrap hero-inner">
            <p className="eyebrow">For donors to New York Common Pantry</p>
            <h1>Know before you go.</h1>
            <p className="lede">
              List what's in your donation bag. We'll check each item against NYCP's published donation rules and tell you what they can take, what needs a quick call first, and what to leave at home.
            </p>

            <form
              className="checker"
              onSubmit={(e) => {
                e.preventDefault();
                run(draft);
              }}
            >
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
                placeholder="e.g. canned tuna, rice, winter coat, opened box of cereal"
              />
              <div className="checker-row">
                <div className="examples" aria-label="Try an example">
                  {EXAMPLES.map((ex) => (
                    <button type="button" key={ex} className="chip" onClick={() => addExample(ex)}>
                      + {ex}
                    </button>
                  ))}
                </div>
                <button type="submit" className="btn-primary" disabled={!draft.trim()}>
                  Check my bag
                </button>
              </div>
              <p className="hint">Separate items with commas or new lines. Up to 20 items.</p>
            </form>
          </div>
        </section>

        <div ref={resultsRef} className="results-anchor" />
        {results.length > 0 && (
          <section className="wrap results-section" aria-live="polite">
            <div className="results-header">
              <h2>Your bag</h2>
              <div className="tally">
                {counts.yes > 0 && <span className="pill pill-yes">{counts.yes} accepted</span>}
                {counts.ask > 0 && <span className="pill pill-ask">{counts.ask} ask first</span>}
                {counts.no > 0 && <span className="pill pill-no">{counts.no} not accepted</span>}
                {counts.unknown > 0 && <span className="pill pill-unknown">{counts.unknown} not listed</span>}
              </div>
            </div>
            <ul className="results">
              {results.map((r, i) => (
                <ResultCard key={`${r.query}-${i}`} result={r} />
              ))}
            </ul>

            <div className="weight">
              <p className="weight-q">Is your total donation more than {PICKUP_THRESHOLD_LBS} lbs?</p>
              <div className="seg" role="group" aria-label={`More than ${PICKUP_THRESHOLD_LBS} lbs`}>
                <button type="button" aria-pressed={overWeight === true} onClick={() => setOverWeight(true)}>Yes</button>
                <button type="button" aria-pressed={overWeight === false} onClick={() => setOverWeight(false)}>No</button>
              </div>
              {overWeight === true && (
                <div className="callout">
                  <p>
                    <strong>NYCP offers a complimentary pickup</strong> for donations over {PICKUP_THRESHOLD_LBS} lbs. Contact their food rescue team to arrange it.
                  </p>
                  <a className="btn-primary" href={LINKS.pickup} target="_blank" rel="noreferrer">Request a free pickup</a>
                </div>
              )}
              {overWeight === false && (
                <div className="callout">
                  <p>Drop off accepted items at the East Harlem Pantry during the hours below.</p>
                  <a className="btn-secondary" href={DROP_OFF.mapUrl} target="_blank" rel="noreferrer">Open in Maps</a>
                </div>
              )}
            </div>
          </section>
        )}

        <section className="wrap grid-2" id="dropoff">
          <article className="card">
            <h2>Drop-off</h2>
            <p className="card-strong">{DROP_OFF.name}</p>
            <p>{DROP_OFF.address}, New York, NY</p>
            <dl className="hours">
              {DROP_OFF.hours.map((h) => (
                <div key={h.days}>
                  <dt>{h.days}</dt>
                  <dd>{h.time}</dd>
                </div>
              ))}
            </dl>
            <p className="fine">Hours from NYCP's site. Check before holidays.</p>
            <a className="btn-secondary" href={DROP_OFF.mapUrl} target="_blank" rel="noreferrer">Open in Maps</a>
          </article>
          <article className="card">
            <h2>Donating a lot?</h2>
            <p>
              For donations over <strong>{PICKUP_THRESHOLD_LBS} lbs</strong>, NYCP's food rescue team will arrange a complimentary pickup. Food businesses can also set up a recurring pickup.
            </p>
            <a className="btn-secondary" href={LINKS.pickup} target="_blank" rel="noreferrer">Contact food rescue</a>
          </article>
        </section>

        <section className="wrap" id="lists">
          <div className="section-head">
            <h2>NYCP's full donation lists</h2>
            <p>Copied word for word from NYCP's <a href={LINKS.rules} target="_blank" rel="noreferrer">Donate Food page</a> on {SNAPSHOT_DATE}. Rules from their guidelines PDF are marked.</p>
          </div>
          <div className="lists">
            {grouped.map((g) => (
              <details key={g.key} className={`list list-${g.key}`} open={g.key === "most"}>
                <summary>
                  <Icon verdict={g.key === "most" || g.key === "welcome" ? "yes" : g.key === "ask" ? "ask" : "no"} />
                  <span>{g.name}</span>
                  <span className="count">{g.rules.length}</span>
                </summary>
                <ul>
                  {g.rules.map((r) => (
                    <li key={r.line}>
                      {r.line}
                      {r.source === "pdf" && <span className="tag">Guidelines PDF</span>}
                      {r.note && r.list === "ask" && r.note.includes("drive") && <span className="sub">Usually only during a designated drive.</span>}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>

        <section className="wrap" id="help">
          <div className="section-head">
            <h2>Other ways to help</h2>
          </div>
          <div className="grid-3">
            <a className="tile" href={LINKS.wishlist} target="_blank" rel="noreferrer">
              <span className="tile-title">Shop their wishlist</span>
              <span className="tile-text">Send exactly what they need through NYCP's Amazon wishlist.</span>
            </a>
            <a className="tile" href={LINKS.volunteer} target="_blank" rel="noreferrer">
              <span className="tile-title">Volunteer</span>
              <span className="tile-text">Give your time to New York Common Pantry.</span>
            </a>
            <a className="tile" href={LINKS.donate} target="_blank" rel="noreferrer">
              <span className="tile-title">Donate funds</span>
              <span className="tile-text">Give directly to New York Common Pantry.</span>
            </a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap footer-inner">
          <p>
            Rules from New York Common Pantry, snapshot taken {SNAPSHOT_DATE}. Sources:{" "}
            <a href={SOURCES.page.url} target="_blank" rel="noreferrer">Donate Food page</a> ·{" "}
            <a href={SOURCES.pdf.url} target="_blank" rel="noreferrer">Donation Guidelines PDF</a>. When they disagree, we show the stricter rule.
          </p>
          <p>
            Built <em>for</em> NYCP at the Pursuit Giving Season Hackathon. Not affiliated with or endorsed by New York Common Pantry.{" "}
            <a href={LINKS.propublica} target="_blank" rel="noreferrer">NYCP is a registered 501(c)(3), EIN 13-3127972</a>.
          </p>
        </div>
      </footer>
    </>
  );
}

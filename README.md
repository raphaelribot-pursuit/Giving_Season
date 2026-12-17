# Can I Donate This?

**Giving Season Hackathon — Dec 16, 2026 (Pursuit)**

A quick checker for people donating to **New York Common Pantry (NYCP)**: name an item, and the app tells you whether NYCP takes it, needs a heads-up first, or can't accept it — with the reason, drop-off details, and where to go next.

> Built **for** NYCP, not in partnership with them.

## How it answers

| Result | Meaning | Source list |
|---|---|---|
| ✅ Yes | Most-needed or welcome item — bring it | "Most-needed items" / "Other welcome donations" |
| ⚠️ Ask first | NYCP needs to confirm space or need | "Please contact us before donating" |
| ❌ No | NYCP can't accept it | "Items we cannot accept" |

When NYCP's webpage and guidelines PDF disagree, **the stricter answer wins** (❌ over ⚠️, ⚠️ over ✅). Donations over 75 lbs route to NYCP's free food-rescue pickup.

## Data sources

| Source | Use | How |
|---|---|---|
| [NYCP Donate Food page](https://www.nycommonpantry.org/donate-food) | The four item lists, drop-off address and hours, 75 lb rule | Snapshot in [`docs/nycp-donation-rules.md`](docs/nycp-donation-rules.md) — the site returns 403 to scripts, so don't fetch it live |
| [NYCP Donation Guidelines PDF](https://www.nycommonpantry.org/document/ny-common-pantry-food-0w06yx.pdf) | Live, fetchable copy of the rules | Fetched by the server at startup |
| [ProPublica Nonprofit Explorer API](https://projects.propublica.org/nonprofits/api/v2/organizations/133127972.json) | 501(c)(3) status and 990 figures | Live API call, no key |

Every claim in the app or pitch must trace to a row in [`docs/sources-brief.md`](docs/sources-brief.md). If it isn't there, it doesn't go on screen.

## Drop-off

East Harlem Pantry — 8 East 109th Street, New York, NY
Mon–Sat 9 AM–4 PM · Sun 2–4 PM (from NYCP's site; check before holidays)

## Run it

```bash
cd app
bun install        # or npm install
bun run dev        # local dev server
bun run build      # static build in app/dist — deploy anywhere (Vercel, Netlify, GitHub Pages)
```

The checker runs fully in the browser against the rules in `app/src/rules.ts`. There's no LLM and no live scraping, so the answers are deterministic and every one shows the exact NYCP line it came from. Items that don't match a published rule say "Not on NYCP's lists" rather than guessing.

## Repo layout

```
app/
  src/rules.ts             # every NYCP rule line, its list, source, and match keywords
  src/App.tsx              # checker UI
docs/
  nycp-donation-rules.md   # verbatim snapshot of NYCP's rules (do not edit wording)
  sources-brief.md         # data, links, and pitch citations with verification status
```

## License

MIT — see [LICENSE](LICENSE).

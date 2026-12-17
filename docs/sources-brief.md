# Can I Donate This? — Data, Links & Citations Brief

**Owner:** Richard · **Checked:** Dec 16, 2026, ~8:15 PM ET · **Rule:** every claim in the app or pitch maps to a row below. If it isn't here, it doesn't go on screen.

## 1. Data the app runs on

| # | Source | What we use it for | How the app gets it | Status |
|---|---|---|---|---|
| D1 | NYCP Donate Food page — https://www.nycommonpantry.org/donate-food | The 4 lists (most-needed, other welcome, contact first, cannot accept), drop-off address + hours, 75 lb pickup rule | **Snapshot** in `nycp-donation-rules.md` (same folder), copied word for word | ✅ Verified tonight. ⚠️ Site **blocks scripts** (HTTP 403 even with a browser user-agent) — do NOT build a live fetch of this page; it will fail on stage |
| D2 | NYCP Donation Guidelines PDF — https://www.nycommonpantry.org/document/ny-common-pantry-food-0w06yx.pdf | Live, fetchable copy of the rules (our "real data via API" proof) | Server fetches this PDF at startup → text into the prompt, alongside D1 | ✅ Returns 200 to scripts. ⚠️ Slightly older/shorter than D1 — see §4 |
| D3 | NYCP Food Rescue page — https://www.nycommonpantry.org/food-rescue | Large-donation / restaurant pickup story | Snapshot (in rules file) | ✅ Verified. Same 403 for scripts |
| D4 | ProPublica Nonprofit Explorer API (IRS 990 data) — https://projects.propublica.org/nonprofits/api/v2/organizations/133127972.json | Pitch numbers ($ revenue/expenses); optional "verified 501(c)(3)" badge in app footer | Live API call, no key | ✅ Returns 200 |

**What to tell judges:** "Rules are NYCP's own published guidelines — fetched live from their guidelines PDF and cross-checked against their donate page, with the snapshot date shown in the app."

## 2. Links the app shows users (click-tested)

| Where in app | Label | URL | Status |
|---|---|---|---|
| ⚠️ Contact-first items | "Ask NYCP first" | https://www.nycommonpantry.org/contact | Blocks scripts; opens fine in a browser — **Richard: click it on a phone** |
| Over 75 lbs screen | "Request a free pickup" | https://www.nycommonpantry.org/contact?topic=food-rescue | Same — click-test on phone |
| Drop-off card | "Open in Maps" | https://maps.app.goo.gl/dTR9pRbPnGVYRmU77 | ✅ 200 |
| Footer | "Shop their Amazon wishlist" | https://www.amazon.com/hz/wishlist/ls/1C0UBG25TRXZT | ✅ 200 |
| Footer | "Volunteer" | https://www.nycommonpantry.org/volunteer | Click-test on phone |
| Footer | "Donate" | https://www.nycommonpantry.org/donate | Click-test on phone |
| Footer (small) | "Rules source" | https://www.nycommonpantry.org/donate-food | Click-test on phone |

## 3. Pitch / slide citations

| Claim on slide | Exact source | Status |
|---|---|---|
| 811K visitors, 15,600 volunteers, 12.6M meals (2026) | NYCP homepage — https://www.nycommonpantry.org | ✅ Read tonight |
| 1.7M lbs of food rescued "last year" | https://www.nycommonpantry.org/food-rescue | ✅ |
| $23.2M revenue / $21.9M expenses (tax year 2024) | ProPublica API (D4): `totrevenue` 23,181,999 · `totfuncexpns` 21,913,487 | ✅ |
| Charity Navigator 4-star | https://www.charitynavigator.org/ein/133127972 (badge also on NYCP footer) | ✅ Page loads; Richard: confirm the rating text on the page |
| Founded 1980 / "over forty-five years" | NYCP homepage | ✅ |
| EIN 13-3127972, 501(c)(3) | NYCP footer + ProPublica | ✅ |

**Do not put on slides (unverified):** "pantries prefer cash," "X% of donations get thrown out," any holiday-hours claim.

## 4. Known discrepancies — watch these

| Item | Webpage (D1) says | PDF (D2) says | Use |
|---|---|---|---|
| Clothing, books, toys, furniture | "Contact us before donating" | Only accepted during a designated drive | Show ⚠️ contact first + "usually only during drives" |
| Chopsticks | not listed | ❌ No | ❌ (cite PDF) |
| Condiments | Contact first | Contact first (individual packages) | ⚠️ |
| Most-needed list | Present (8 items) | Not in PDF | Webpage only — cite D1 |
| Holiday hours | Not stated | Not stated | App line: "Hours from NYCP's site — check before holidays" |

**Tiebreak rule:** when D1 and D2 disagree, the stricter one wins (⚠️ over ✅, ❌ over ⚠️).

## 5. Richard's watch-list during the demo

- [ ] Every ❌/⚠️ reason on screen matches wording in D1 or D2 (spot-check 3 items per demo bag).
- [ ] Footer shows "Rules from NYCP, fetched [date/time]."
- [ ] All §2 links click-tested on a phone before 9:30.
- [ ] Every number on a slide has its source URL in small text.
- [ ] Nobody says we partnered with NYCP — "built **for** NYCP."
- [ ] Toy Drive (ended Dec 16) appears nowhere.

# Prepper

An emergency planner for ordinary Filipino homes: https://prepper.bysnstudio.com

It answers one question: if shops, power and water stopped today, how many days would your home last? You enter who lives with you and what you have. It marks the days you are covered on a calendar, and turns what you can spend this payday into a shopping list, most useful first.

- **Stock:** water, food, light, hygiene and house supplies for 3, 7 or 14 days, with expiry dates
- **Go bag:** what to grab, how much it weighs, and what is packed
- **To buy:** what fits your budget now, and what can wait
- **Plan:** where to meet, who to call, who does what, and health notes. It prints as one sheet for the wall and a page of pocket cards, or goes to the family group chat as a message
- **Guide:** what to do before, during and after each hazard, with a source on every step. Opens with no signal and without setting anything up
- **Alerts:** PAGASA flood advisories in force, links to the official PAGASA, PHIVOLCS, NDRRMC and HazardHunterPH pages, and recent earthquakes
- **Household:** people, pets, daily medicines, and the hazards where you live (typhoon and flood, earthquake and tsunami, brownout and water cuts, volcano and ashfall, El Niño, La Niña)

Everything is saved in the browser (`localStorage`, key `prepper-v1`). There are no accounts and nothing people enter is sent anywhere. Everything except new alerts works with no signal after the first visit.

## The alerts

`worker/index.js` answers `/api/now`. It reads two public sources and sends the phone one small reply:

- PAGASA's public alert feed, https://publicalert.pagasa.dost.gov.ph/feeds/, in the CAP format. In December 2026 it held only General Flood Advisories, no typhoon bulletins, so the page says it does not carry every warning.
- The USGS earthquake list, magnitude 4.5 and up around the Philippines. USGS data is public domain.

PHIVOLCS has no public feed that we found, so it is links only. The rules in `src/lib/feeds.js` drop an alert once it expires, is cancelled, is replaced, or gets a final advisory. The page says "no advisory in force" only when the answer is under 30 minutes old and every alert in it could be read. Otherwise it says what is missing. PAGASA's terms for reusing the feed were not found, so ask PAGASA before using this for anything commercial.

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm test         # the sums, the guide's sources, the alert rules
npm run check    # builds, then uses the app in a real browser (needs Playwright)
npm run images   # redraws the icons and the link preview
```

## Where things are

| What | Where |
|---|---|
| Items, amounts, prices, tips | `src/lib/items.js` |
| How long stock lasts, shopping order, expiry | `src/lib/plan.js` |
| What the guide says, and its sources | `src/lib/guide.js` |
| Reading the PAGASA and USGS feeds | `src/lib/feeds.js`, used by `worker/index.js` |
| The screens | `src/scripts/app.js`, and `family.js`, `guide.js`, `alerts.js` beside it |
| Page shell and link preview tags | `src/pages/index.astro` |
| Look, light and dark | `src/styles/site.css` |
| Offline | `src/sw.template.js`, filled in by `astro.config.mjs` after each build |

Never rename an `id` in `items.js`, or in `PLACES`, `NUMBERS` and `JOBS` in `plan.js`. People's answers are saved under them.

Before changing a step in the guide, read its source again. `npm test` fails if a step has no source.

## Where the numbers come from

- Drinking water: 4 L a person a day, from the US CDC's 1 gallon
- All water: 15 L a person a day, from the Sphere Handbook
- Food: 2,100 kcal a person a day, from the Sphere Handbook
- Prices: DTI suggested retail prices effective 11 May 2026, and the Department of Agriculture for rice on 17 December 2026

The CDC and Sphere figures were read from search results, because both sites refused our visits. So were the guide sources marked `seen: false` in `guide.js`: CDC, DOH, and the PNA and PIA articles. PAGASA, PHIVOLCS, UNICEF, WHO and Meralco pages were opened and read in December 2026. Prices marked `est` in `items.js` are estimates, and so are the go-bag weights and most calories per item. Check DTI for a new bulletin a few times a year.

## Put changes live

Push to `main`. Cloudflare Workers Builds builds and deploys it with `wrangler.toml`.

The font is Archivo, under the SIL Open Font License (`public/fonts/OFL.txt`).

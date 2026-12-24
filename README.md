# Prepper

An emergency planner for ordinary Filipino homes: https://prepper.bysnstudio.com

It answers one question: if shops, power and water stopped today, how many days would your home last? You enter who lives with you and what you have. It marks the days you are covered on a calendar, and turns what you can spend this payday into a shopping list, most useful first.

- **Stock:** water, food, light, hygiene and house supplies for 3, 7 or 14 days, with expiry dates
- **Go bag:** what to grab, how much it weighs, and what is packed
- **To buy:** what fits your budget now, and what can wait
- **Household:** people, pets, daily medicines, and the hazards where you live (typhoon and flood, earthquake and tsunami, brownout and water cuts, volcano and ashfall, El Niño, La Niña)

Everything is saved in the browser (`localStorage`, key `prepper-v1`). There are no accounts and nothing is sent anywhere. It works with no signal after the first visit.

## Not built yet

1. Family plan: meeting points, contacts and roles on a printable card
2. Offline guide: what to do before, during and after each hazard, with a named source for every instruction
3. Hazard page: links to PAGASA and PHIVOLCS first, live data only if there is a reliable feed we may use

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm test         # the sums
npm run check    # builds, then uses the app in a real browser (needs Playwright)
npm run images   # redraws the icons and the link preview
```

## Where things are

| What | Where |
|---|---|
| Items, amounts, prices, tips | `src/lib/items.js` |
| How long stock lasts, shopping order, expiry | `src/lib/plan.js` |
| The screens | `src/scripts/app.js` |
| Page shell and link preview tags | `src/pages/index.astro` |
| Look, light and dark | `src/styles/site.css` |
| Offline | `src/sw.template.js`, filled in by `astro.config.mjs` after each build |

Never rename an item's `id` in `items.js`. People's saved stock is stored under it.

## Where the numbers come from

- Drinking water: 4 L a person a day, from the US CDC's 1 gallon
- All water: 15 L a person a day, from the Sphere Handbook
- Food: 2,100 kcal a person a day, from the Sphere Handbook
- Prices: DTI suggested retail prices effective 11 May 2026, and the Department of Agriculture for rice on 17 December 2026

The CDC, Sphere and Department of Agriculture figures were read from search results, not the original pages. Prices marked `est` in `items.js` are estimates, and so are the go-bag weights and most calories per item. Check DTI for a new bulletin a few times a year.

## Put changes live

Push to `main`. Cloudflare Workers Builds builds and deploys it with `wrangler.toml`.

The font is Archivo, under the SIL Open Font License (`public/fonts/OFL.txt`).

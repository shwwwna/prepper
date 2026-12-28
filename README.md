# Prepper

An emergency planner for ordinary Filipino homes: https://prepper.bysnstudio.com

It answers one question: if shops, power and water stopped today, how many days would your home last? You enter who lives with you and what you have. It marks the days you are covered on a calendar, and turns what you can spend this payday into a shopping list, most useful first.

- **Stock:** water, food, light, hygiene and house supplies for 3, 7 or 14 days, with expiry dates. Also cash at home and money in the bank, with a goal for each
- **Go bag:** what to grab, how much it weighs, and what is packed
- **To buy:** what fits your budget now, and what can wait
- **Buy once:** gear you buy one time and keep, with what is left to buy and its total. You can add your own things
- **Plan:** where to meet, who to call, who does what, and health notes. It prints as one sheet for the wall and a page of pocket cards, or goes to the family group chat as a message
- **Guide:** first aid for 16 emergencies and what goes in a kit, then what to do before, during and after each hazard, with sources on every page. Opens with no signal and without setting anything up
- **Alerts:** PAGASA flood advisories in force, links to the official PAGASA, PHIVOLCS, NDRRMC and HazardHunterPH pages, and recent earthquakes
- **Household:** people, pets, daily medicines, and the hazards where you live (typhoon and flood, earthquake and tsunami, brownout and water cuts, volcano and ashfall, El Niño, La Niña)

A button at the top switches the whole app between English and Taglish. PAGASA's own advisories stay in PAGASA's words.

Everything is saved in the browser (`localStorage`, key `prepper-v1`). There are no accounts and nothing people enter is sent anywhere. Everything except new alerts works with no signal after the first visit.

## The alerts

`worker/index.js` answers `/api/now`. It reads two public sources and sends the phone one small reply:

- PAGASA's public alert feed, https://publicalert.pagasa.dost.gov.ph/feeds/, in the CAP format. In December 2026 it held only General Flood Advisories, no typhoon bulletins, so the page says it does not carry every warning.
- The USGS earthquake list, magnitude 4.5 and up around the Philippines. USGS data is public domain.

PHIVOLCS has no public feed that we found, so it is links only. The rules in `src/lib/feeds.js` drop an alert once it expires, is cancelled, is replaced, or gets a final advisory. The page says "no advisory in force" only when the answer is under 30 minutes old and every alert in it could be read. Otherwise it says what is missing. We found no terms for reuse on the feed, its page or PAGASA's home page in December 2026, and did not ask PAGASA. Ask before using this for anything commercial.

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm test         # the sums, the sources, the alert rules, the Taglish
npm run check    # builds, then uses the app in a real browser (needs Playwright)
npm run images   # redraws the icons and the link preview
```

## Where things are

| What | Where |
|---|---|
| Items, amounts, prices, tips | `src/lib/items.js` |
| How long stock lasts, shopping order, expiry | `src/lib/plan.js` |
| What the guide says, and its sources | `src/lib/guide.js` |
| First aid, and its sources | `src/lib/aid.js` |
| Taglish for every sentence | `src/lib/taglish.js`, looked up by `t()` in `src/lib/lang.js` |
| Reading the PAGASA and USGS feeds | `src/lib/feeds.js`, used by `worker/index.js` |
| The screens | `src/scripts/app.js`, and `family.js`, `guide.js`, `alerts.js` beside it |
| Page shell and link preview tags | `src/pages/index.astro` |
| Look, light and dark | `src/styles/site.css` |
| Offline | `src/sw.template.js`, filled in by `astro.config.mjs` after each build |

The saved copy always opens first, so a new release shows the second time someone opens the app. The worker saves a release whole or not at all.

Never rename an `id` in `items.js`, or in `PLACES`, `NUMBERS` and `JOBS` in `plan.js`. People's answers are saved under them.

Before changing a step in the guide or in first aid, read its source again. `npm test` fails if a step has no source.

## First aid

Nobody with medical training has reviewed `src/lib/aid.js` yet. It is our wording of the sources it names. The International Red Cross booklet, the Philippine Red Cross flipchart and the WHO pages were opened and read. The American Heart Association, American and British Red Cross, St John, NHS, CDC and PIA guidance was read in search results only, and is marked `seen: false`.

Two mistakes to keep out, both checked by `npm test`:

- The Philippine Red Cross flipchart from 2011 swaps salt and sugar in its home rehydration drink (1 tablespoon of salt to 4 teaspoons of sugar). WHO's recipe is 6 teaspoons of sugar and half a teaspoon of salt in 1 litre.
- Two fingers for CPR on a baby is out of date. The 2025 American Heart Association guidelines say the heel of one hand.

## Taglish

Write every sentence in English inside `t('...')`, with values as `{name}`, then add its Taglish to `src/lib/taglish.js`. `npm test` fails if one is missing or unused, or if a number or a value differs between the two. `npm run check` opens every screen in Taglish and fails if English is left on it. No native reader has reviewed the Taglish yet.

## Where the numbers come from

- Drinking water: 4 L a person a day, from the US CDC's 1 gallon
- All water: 15 L a person a day, from the Sphere Handbook
- Food: 2,100 kcal a person a day, from the Sphere Handbook
- Money: cash for the days chosen (Ready.gov and FEMA say several days) and 3 months of spending in the bank, the low end of the common 3 to 6 months. Both were read from search results, and no official Philippine figure was found
- Prices: DTI suggested retail prices effective 11 May 2026, and the Department of Agriculture for rice on 17 December 2026

The CDC and Sphere figures were read from search results, because both sites refused our visits. So were the guide sources marked `seen: false` in `guide.js`: CDC, DOH, and the PNA and PIA articles. PAGASA, PHIVOLCS, UNICEF, WHO and Meralco pages were opened and read in December 2026. Prices marked `est` in `items.js` are estimates, and so are the go-bag weights and most calories per item. Check DTI for a new bulletin a few times a year.

## Put changes live

Push to `main`. Cloudflare Workers Builds builds and deploys it with `wrangler.toml`.

The font is Archivo, under the SIL Open Font License (`public/fonts/OFL.txt`).

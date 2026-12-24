// Everything the planner can recommend. Edit this file to change what people are told to store.
//
// Prices are in pesos per `pack`, and `src` says where each came from:
//   dti  DTI suggested retail prices, bulletin effective 11 May 2026
//   da   Department of Agriculture, Metro Manila, 17 December 2026
//   est  our own estimate, not checked against an official list
// People can replace any price with what they really pay.
//
// `daily(h)` is how many units the home uses in a day; `fixed(h, risks)` is a one-time amount.
// `once` marks things that last, so they go on the Buy once list.
// `kcal` is per unit. Rice, noodles and canned meat follow food composition tables; the rest are
// typical label values, kept on the low side so the day count does not promise too much.
// Never rename an id: people's saved stock is stored under it.

export const LITRES_DRINK = 4; // CDC: 1 US gallon (3.8 L) per person per day
export const LITRES_WASH = 11; // with the 4 above, Sphere's 15 L per person per day
export const LITRES_PET = 1;
export const KCAL = 2100; // Sphere: average per person per day, children included

export const people = (h) => h.adults + h.children + h.babies;
export const eaters = (h) => h.adults + h.children;
export const pets = (h) => h.dogs + h.cats;

export const RISKS = [
  // guide.js has one entry for each of these ids.
  { id: 'typhoon', name: 'Typhoon and flood' },
  { id: 'quake', name: 'Earthquake and tsunami' },
  { id: 'outage', name: 'Brownout and water cuts' },
  { id: 'volcano', name: 'Volcano and ashfall' },
  { id: 'elnino', name: 'El Niño: heat and drought' },
  { id: 'lanina', name: 'La Niña: long, heavy rains' },
];

export const GROUPS = [
  ['water', 'Water'],
  ['food', 'Food and cooking'],
  ['baby', 'Baby'],
  ['pets', 'Pets'],
  ['light', 'Light and power'],
  ['clean', 'Health and hygiene'],
  ['tools', 'Protecting the house'],
];

export const ITEMS = [
  // Water
  { id: 'water', group: 'water', name: 'Drinking water', unit: 'L', step: 6, pack: 6, packName: '6 L bottle', price: 75, src: 'dti', expires: true,
    daily: (h) => people(h) * LITRES_DRINK + pets(h) * LITRES_PET,
    why: 'For drinking, cooking and washing hands. Refilling 5-gallon jugs at a water station usually costs much less than bottles. If you filled the container yourself, replace the water every 6 months.' },
  { id: 'wash', group: 'water', name: 'Washing water', unit: 'L', step: 20, pack: 20, packName: 'pail', price: 0, free: true,
    daily: (h) => people(h) * LITRES_WASH,
    why: 'Tap water in drums and pails, for bathing, flushing and dishes. Not for drinking. Keep the lids on so mosquitoes cannot lay eggs in it.' },
  { id: 'drum', once: true, group: 'water', name: 'Drum or large pail with a lid', unit: '', price: 450, src: 'est', stage: 'late', risks: ['outage', 'elnino', 'typhoon'],
    fixed: () => 1, why: 'Fill it as soon as a typhoon or a water interruption is announced.' },

  // Food. One day of the first six comes to about 2,100 kcal a person.
  { id: 'rice', group: 'food', name: 'Rice', unit: 'kg', pack: 1, packName: 'kilo', price: 46, src: 'da', kcal: 3600, expires: true,
    daily: (h) => eaters(h) * 0.31, why: 'Keep it dry in a sealed container, off the floor. Cook from it and top it up so it never gets old.' },
  { id: 'sardines', group: 'food', name: 'Canned sardines, 155 g', unit: 'can', pack: 1, packName: 'can', price: 21.5, src: 'dti', kcal: 165, expires: true,
    daily: (h) => eaters(h), why: 'Can be eaten straight from the can when you cannot cook.' },
  { id: 'meat', group: 'food', name: 'Canned meat, 150 g', unit: 'can', pack: 1, packName: 'can', price: 21.75, src: 'dti', kcal: 290, expires: true,
    daily: (h) => eaters(h), why: 'Meat loaf, corned beef or luncheon meat. The price is for meat loaf.' },
  { id: 'noodles', group: 'food', name: 'Instant noodles, 55 g', unit: 'pack', pack: 1, packName: 'pack', price: 9, src: 'dti', kcal: 235, expires: true,
    daily: (h) => eaters(h), why: 'Quick to cook, but they need hot water, so do not rely on them alone.' },
  { id: 'crackers', group: 'food', name: 'Crackers or biscuits, 25 g', unit: 'pack', step: 5, pack: 1, packName: 'pack', price: 8, src: 'est', kcal: 120, expires: true,
    daily: (h) => eaters(h) * 2, why: 'Ready to eat, and easy on children and older people.' },
  { id: 'milk', group: 'food', name: 'Powdered milk, 150 g', unit: 'pack', pack: 1, packName: 'pack', price: 70.75, src: 'dti', kcal: 700, expires: true,
    daily: (h) => eaters(h) * 0.1, why: 'Not for babies under one. They need breast milk or infant formula.' },
  { id: 'opener', once: true, group: 'food', name: 'Manual can opener', unit: '', price: 45, src: 'est', stage: 'core', fixed: () => 1, why: 'Many cheaper cans have no pull tab.' },
  { id: 'butane', group: 'food', name: 'Butane canister', unit: 'can', pack: 1, packName: 'canister', price: 85, src: 'est', stage: 'gear',
    daily: (h) => Math.max(1, Math.ceil(people(h) / 5)) * 0.5, why: 'For a portable stove. Leave this out if you cook on LPG and keep a spare tank. Cook near an open window. Never burn charcoal or run a generator indoors: the fumes can kill.' },
  { id: 'stove', once: true, group: 'food', name: 'Portable gas stove', unit: '', price: 650, src: 'est', stage: 'late', fixed: () => 1, why: 'Only if your usual stove is electric or your LPG could run out.' },

  // Baby
  { id: 'formula', group: 'baby', name: 'Infant formula, 400 g', unit: 'box', pack: 1, packName: 'box', price: 380, src: 'est', expires: true, stage: 'day',
    daily: (h) => h.babies * 0.3, why: 'Leave this out if the baby is only breastfed. Use the brand and stage the baby already drinks.' },
  { id: 'diapers', group: 'baby', name: 'Diapers', unit: 'pc', step: 10, pack: 10, packName: 'pack of 10', price: 90, src: 'est', stage: 'gear',
    daily: (h) => h.babies * 7, why: 'Keep one size up as well if the baby is close to outgrowing this one.' },
  { id: 'wipes', group: 'baby', name: 'Baby wipes', unit: 'pack', price: 50, src: 'est', stage: 'gear', daily: (h) => h.babies * 0.25, why: 'They save water when there is none to spare for washing.' },

  // Pets
  { id: 'petfood', group: 'pets', name: 'Pet food', unit: 'kg', pack: 1, packName: 'kilo', price: 130, src: 'est', expires: true, stage: 'gear',
    daily: (h) => h.dogs * 0.3 + h.cats * 0.07, why: 'Worked out for a medium dog and an adult cat. Large dogs eat more.' },

  // Light and power
  { id: 'lamp', once: true, group: 'light', name: 'Rechargeable or solar lamp', unit: '', price: 300, src: 'est', stage: 'core', risks: ['outage', 'typhoon', 'lanina', 'quake', 'volcano'],
    fixed: (h) => Math.max(1, Math.ceil(people(h) / 4)), why: 'Safer than candles, which can start a fire. Charge it when a typhoon is announced.' },
  { id: 'batteries', group: 'light', name: 'AA batteries, pack of 4', unit: 'pack', price: 216.75, src: 'dti', stage: 'gear', fixed: () => 1, why: 'Check which size your flashlight and radio take before you buy.' },
  { id: 'fan', once: true, group: 'light', name: 'Rechargeable fan', unit: '', price: 1200, src: 'est', stage: 'late', risks: ['elnino'], fixed: () => 1, why: 'Babies, older people and anyone sick get into trouble first in the heat.' },

  // Health and hygiene
  { id: 'ors', group: 'clean', name: 'Oral rehydration salts (Oresol)', unit: 'sachet', price: 15, src: 'est', stage: 'core', expires: true,
    fixed: (h, r) => people(h) * (r.includes('elnino') ? 4 : 2), why: 'For diarrhea and heat. Mix with exactly the amount of water printed on the sachet.' },
  { id: 'soap', group: 'clean', name: 'Bath soap, 125 g', unit: 'bar', price: 37.25, src: 'dti', stage: 'gear', daily: (h) => people(h) * 0.05, why: 'Clean hands prevent most stomach trouble in an evacuation or a water cut.' },
  { id: 'alcohol', group: 'clean', name: 'Rubbing alcohol, 500 mL', unit: 'bottle', price: 75, src: 'est', stage: 'gear', fixed: () => 1, why: 'For when there is no water to wash with. Keep it away from flames.' },
  { id: 'bleach', group: 'clean', name: 'Plain bleach, 1 L', unit: 'bottle', price: 55, src: 'est', stage: 'gear', fixed: () => 1, why: 'For cleaning after a flood and sanitizing water containers. Buy the kind with no scent. Never mix it with other cleaners.' },
  { id: 'tissue', group: 'clean', name: 'Toilet paper', unit: 'roll', price: 12, src: 'est', stage: 'gear', daily: (h) => eaters(h) * 0.1, why: 'Keep it in a plastic bag so it stays dry.' },
  { id: 'pads', group: 'clean', name: 'Menstrual pads', unit: 'pack', price: 45, src: 'est', stage: 'gear', fixed: () => 2, why: 'Leave this out if nobody at home needs them.' },
  { id: 'trash', group: 'clean', name: 'Large trash bags', unit: 'roll', price: 60, src: 'est', stage: 'gear', fixed: () => 1, why: 'They keep clothes dry, and can line a pail as a toilet when the water is off.' },
  { id: 'repellent', group: 'clean', name: 'Mosquito repellent', unit: 'bottle', price: 100, src: 'est', stage: 'gear', risks: ['typhoon', 'lanina'], fixed: () => 1, why: 'Dengue rises after rain and flooding.' },

  // Protecting the house
  { id: 'boots', once: true, group: 'tools', name: 'Rubber boots', unit: 'pair', price: 300, src: 'est', stage: 'late', risks: ['typhoon', 'lanina'], fixed: (h) => h.adults, why: 'Floodwater can carry leptospirosis. Keep bare feet and open cuts out of it.' },
  { id: 'tarp', once: true, group: 'tools', name: 'Tarpaulin (trapal), 2 by 3 m', unit: '', price: 250, src: 'est', stage: 'late', risks: ['typhoon', 'lanina', 'volcano'], fixed: () => 1, why: 'Covers a damaged roof, or keeps ash off water tanks and food.' },
  { id: 'rope', once: true, group: 'tools', name: 'Rope, 10 m', unit: '', price: 100, src: 'est', stage: 'late', risks: ['typhoon', 'lanina'], fixed: () => 1, why: 'For tying down anything the wind could lift.' },
  { id: 'tape', group: 'tools', name: 'Duct tape', unit: 'roll', price: 90, src: 'est', stage: 'late', risks: ['volcano', 'typhoon', 'lanina'], fixed: () => 1, why: 'Seals gaps around doors and windows against ash, and patches small leaks.' },
  { id: 'extinguisher', once: true, group: 'tools', name: 'Fire extinguisher', unit: '', price: 1000, src: 'est', stage: 'late', risks: ['quake', 'outage'], fixed: () => 1, why: 'Broken gas lines and candles start fires after earthquakes and in brownouts. Check the gauge twice a year.' },
];

export const BAG_GROUPS = [
  ['papers', 'Papers and money'],
  ['eat', 'Water and food'],
  ['tools', 'Tools'],
  ['health', 'Health and hygiene'],
  ['wear', 'Clothes'],
  ['family', 'Children and pets'],
];

// `grams` is the weight of one. With no price, it is something most homes already have.
export const BAG = [
  { id: 'b-pack', group: 'papers', name: 'Backpack, lined with a trash bag', qty: (h) => h.adults, grams: 800, why: 'One for each adult. The lining keeps everything dry in a flood.' },
  { id: 'b-docs', once: true, group: 'papers', name: 'Copies of IDs and documents, in a waterproof envelope', qty: () => 1, grams: 200, price: 50, src: 'est', stage: 'core', why: 'Birth certificates, IDs, land title or lease, insurance, PhilHealth, medical records and school records.' },
  { id: 'b-cash', group: 'papers', name: 'Cash in small bills and coins', qty: () => 1, grams: 50, why: 'ATMs, GCash and card machines stop when power and signal do.' },
  { id: 'b-numbers', group: 'papers', name: 'Phone numbers, written on paper', qty: () => 1, grams: 5, why: 'Print the pocket cards under Plan and put one in every bag.' },

  { id: 'b-water', group: 'eat', name: 'Water, 1 L bottle', qty: (h) => people(h) * 2, grams: 1040, price: 18, src: 'dti', stage: 'core', why: 'Two litres each is about as much as a family can carry. It will not last three days, so pack water tablets too.' },
  { id: 'b-tabs', group: 'eat', name: 'Water purification tablets', qty: () => 1, grams: 30, price: 100, src: 'est', stage: 'gear', why: 'Follow the label for how much water each one treats. Ask at the health center or a drugstore.' },
  { id: 'b-cans', group: 'eat', name: 'Easy-open canned food', qty: (h) => eaters(h) * 3, grams: 195, price: 23.25, src: 'dti', stage: 'gear', why: 'Pull-tab cans that can be eaten cold.' },
  { id: 'b-crackers', group: 'eat', name: 'Crackers or biscuits', qty: (h) => eaters(h) * 6, grams: 27, price: 8, src: 'est', stage: 'gear', why: 'Two packs each for three days.' },
  { id: 'b-spoon', group: 'eat', name: 'Spoon, cup and plate', qty: (h) => eaters(h), grams: 90, why: 'Plastic or metal, one set each.' },

  { id: 'b-light', once: true, group: 'tools', name: 'Flashlight with batteries in it', qty: (h) => Math.max(1, h.adults), grams: 150, price: 150, src: 'est', stage: 'core', why: 'A crank or rechargeable one also works.' },
  { id: 'b-whistle', once: true, group: 'tools', name: 'Whistle', qty: (h) => eaters(h), grams: 15, price: 25, src: 'est', stage: 'core', why: 'One for everyone, children too. Rescuers can hear it when your voice is gone.' },
  { id: 'b-radio', once: true, group: 'tools', name: 'AM/FM radio, battery or crank', qty: () => 1, grams: 300, price: 400, src: 'est', stage: 'gear', why: 'Still gives you the news when the cell towers are down.' },
  { id: 'b-power', once: true, group: 'tools', name: 'Power bank and charging cable', qty: () => 1, grams: 350, price: 600, src: 'est', stage: 'gear', why: 'Recharge it every month, and again when a typhoon is announced.' },
  { id: 'b-knife', once: true, group: 'tools', name: 'Multi-tool or small knife', qty: () => 1, grams: 150, price: 200, src: 'est', stage: 'late', why: 'Pack it where children cannot reach.' },
  { id: 'b-lighter', once: true, group: 'tools', name: 'Lighter in a zip bag', qty: () => 1, grams: 20, price: 20, src: 'est', stage: 'gear', why: 'Never use it to look around in the dark. There may be a gas leak.' },
  { id: 'b-gloves', once: true, group: 'tools', name: 'Work gloves', risks: ['quake'], qty: (h) => h.adults, grams: 70, price: 50, src: 'est', stage: 'late', why: 'For moving broken glass and rubble.' },
  { id: 'b-hat', once: true, group: 'tools', name: 'Hard hat or bike helmet', risks: ['quake', 'volcano'], qty: (h) => eaters(h), grams: 350, price: 150, src: 'est', stage: 'late', why: 'Worn, not packed. Hang them on the bag.' },

  { id: 'b-aid', once: true, group: 'health', name: 'First-aid kit', qty: () => 1, grams: 500, price: 350, src: 'est', stage: 'core', why: 'Bandages, gauze, tape, antiseptic, paracetamol, Oresol, scissors and tweezers.' },
  { id: 'b-meds', group: 'health', name: 'Three days of your regular medicines', qty: () => 1, grams: 100, why: 'With a copy of each prescription. Swap them before they expire.' },
  { id: 'b-masks', group: 'health', name: 'Face masks and small alcohol', qty: () => 1, grams: 200, price: 80, src: 'est', stage: 'gear', why: 'Evacuation centers are crowded.' },
  { id: 'b-n95', group: 'health', name: 'N95 mask', risks: ['volcano'], qty: (h) => eaters(h) * 2, grams: 12, price: 40, src: 'est', stage: 'core', why: 'For ashfall. Without one, use a damp cloth over the nose and mouth.' },
  { id: 'b-goggles', once: true, group: 'health', name: 'Goggles', risks: ['volcano'], qty: (h) => eaters(h), grams: 80, price: 80, src: 'est', stage: 'gear', why: 'Ash scratches the eyes. Wear glasses, not contact lenses.' },
  { id: 'b-wash', group: 'health', name: 'Soap, toothbrushes and tissue', qty: () => 1, grams: 500, price: 150, src: 'est', stage: 'gear', why: 'One toothbrush each.' },
  { id: 'b-pads', group: 'health', name: 'Menstrual pads', qty: () => 1, grams: 90, price: 45, src: 'est', stage: 'gear', why: 'Leave this out if nobody at home needs them.' },

  { id: 'b-clothes', group: 'wear', name: 'Change of clothes', qty: (h) => people(h), grams: 600, why: 'One full set each, with underwear, in a plastic bag.' },
  { id: 'b-rain', once: true, group: 'wear', name: 'Raincoat', qty: (h) => eaters(h), grams: 150, price: 60, src: 'est', stage: 'gear', why: 'Leaves your hands free, unlike an umbrella.' },
  { id: 'b-malong', group: 'wear', name: 'Malong or light blanket', qty: (h) => people(h), grams: 400, why: 'For sleeping, privacy and carrying things.' },
  { id: 'b-shoes', group: 'wear', name: 'Closed shoes, kept beside the bed', risks: ['quake'], qty: (h) => eaters(h), grams: 0, why: 'Worn, not packed. There will be broken glass on the floor.' },

  { id: 'b-diapers', group: 'family', name: 'Diapers', needs: 'babies', qty: (h) => h.babies * 20, grams: 35, price: 9, src: 'est', stage: 'gear', why: 'About three days for each baby.' },
  { id: 'b-formula', group: 'family', name: 'Formula and a clean bottle', needs: 'babies', qty: (h) => h.babies, grams: 650, price: 380, src: 'est', stage: 'gear', why: 'Leave this out if the baby is only breastfed.' },
  { id: 'b-toy', group: 'family', name: 'Small toy or book', needs: 'children', qty: (h) => h.children, grams: 150, why: 'Waiting in an evacuation center is long and frightening.' },
  { id: 'b-idcard', group: 'family', name: 'Card with the child’s name and your number', needs: 'children', qty: (h) => h.children, grams: 5, why: 'In a pocket or on a string, in case you are separated.' },
  { id: 'b-pet', once: true, group: 'family', name: 'Leash or carrier, pet food and vaccination card', needs: 'pets', qty: (h) => pets(h), grams: 1500, price: 300, src: 'est', stage: 'late', why: 'Ask your barangay now whether the evacuation center takes pets.' },
];

export const SOURCES = { dti: 'DTI list price, May 2026', da: 'Department of Agriculture, Metro Manila, December 2026', est: 'Our estimate' };

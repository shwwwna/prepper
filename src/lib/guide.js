// The offline guide. Every instruction names where it came from, and test/guide.test.js fails if one
// does not. `seen: false` means we could not open the page ourselves, so its words were read in search results.
// Before changing an instruction, read its source again. Do not add advice from memory.

export const SOURCES = {
  flood: { name: 'PAGASA', title: 'Flood safety rules', url: 'https://bagong.pagasa.dost.gov.ph/learning-tools/floods' },
  surge: { name: 'PAGASA', title: 'Storm surge', url: 'https://bagong.pagasa.dost.gov.ph/information/storm-surge' },
  signal: { name: 'PAGASA', title: 'Tropical cyclone wind signals', url: 'https://bagong.pagasa.dost.gov.ph/learning-tools/tropical-cyclone-wind-signal' },
  enso: { name: 'PAGASA', title: 'El Niño and La Niña advisories', url: 'https://bagong.pagasa.dost.gov.ph/climate/el-nino-la-nina/advisories' },
  quake: { name: 'PHIVOLCS', title: 'Earthquake Preparedness Guide', url: 'https://www.phivolcs.dost.gov.ph/earthquake-preparedness/' },
  tsunami: { name: 'PHIVOLCS', title: 'Introduction to tsunami, and tsunami posters', url: 'https://www.phivolcs.dost.gov.ph/introduction-to-tsunami/' },
  ash: { name: 'PHIVOLCS', title: 'What to do before, during and after an ashfall', url: 'https://www.phivolcs.dost.gov.ph/volcano-preparedness/' },
  levels: { name: 'PHIVOLCS', title: 'Volcano alert levels', url: 'https://www.phivolcs.dost.gov.ph/volcano-alert-levels/' },
  hazard: { name: 'HazardHunterPH', title: 'Hazard check for any address', url: 'https://hazardhunter.georisk.gov.ph/' },
  uty: { name: 'UNICEF Philippines', title: 'Preparedness tips: typhoons', url: 'https://www.unicef.org/philippines/emergency-preparedness-tips-typhoons' },
  ueq: { name: 'UNICEF Philippines', title: 'Preparedness tips: earthquakes', url: 'https://www.unicef.org/philippines/emergency-preparedness-tips-earthquakes' },
  uvo: { name: 'UNICEF Philippines', title: 'Preparedness tips: volcanic eruptions', url: 'https://www.unicef.org/philippines/emergency-preparedness-tips-volcanic-eruptions' },
  mty: { name: 'Meralco', title: 'Typhoon safety', url: 'https://www.meralco.com.ph/residential/emergency-safety-guides/typhoon-safety' },
  meq: { name: 'Meralco', title: 'Earthquake safety', url: 'https://www.meralco.com.ph/residential/emergency-safety-guides/earthquake' },
  mho: { name: 'Meralco', title: 'Electrical safety at home', url: 'https://www.meralco.com.ph/residential/emergency-safety-guides/electrical-safety-tips-homes' },
  heat: { name: 'WHO', title: 'Heat and health', url: 'https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health' },
  dengue: { name: 'WHO', title: 'Dengue', url: 'https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue' },
  water: { name: 'US CDC', title: 'How to make water safe in an emergency', url: 'https://www.cdc.gov/water-emergency/about/index.html', seen: false },
  store: { name: 'US CDC', title: 'How to create an emergency water supply', url: 'https://www.cdc.gov/water-emergency/about/how-to-create-and-store-an-emergency-water-supply.html', seen: false },
  power: { name: 'US CDC', title: 'What to do during a power outage', url: 'https://www.cdc.gov/natural-disasters/response/what-to-do-protect-yourself-during-a-power-outage.html', seen: false },
  food: { name: 'US CDC', title: 'Keep food safe after a disaster', url: 'https://www.cdc.gov/food-safety/foods/keep-food-safe-after-emergency.html', seen: false },
  wet: { name: 'US CDC', title: 'Hurricane and flood safety messages, 2026', url: 'https://www.cdc.gov/hurricanes/media/pdfs/2026/11/368345-A_NCEH_PUB_HurricaneKeyMsgs_Update2026.pdf', seen: false },
  lights: { name: 'US CDC', title: 'Priority messages after Hurricane Florence, 2018', url: 'https://stacks.cdc.gov/view/cdc/59139', seen: false },
  stroke: { name: 'US CDC', title: 'Heat-related illnesses', url: 'https://www.cdc.gov/niosh/heat-stress/about/illnesses.html', seen: false },
  lepto: { name: 'DOH, quoted by PNA', title: 'Leptospirosis cases, 2026', url: 'https://www.pna.gov.ph/articles/1282917', seen: false },
  doh: { name: 'DOH', title: 'Leptospirosis', url: 'https://doh.gov.ph/list-of-diseases/leptospirosis/', seen: false },
  slope: { name: 'MGB, quoted by PIA', title: 'Landslide warning for Baguio and Benguet', url: 'https://pia.gov.ph/news/mgb-car-warns-of-landslides-amid-record-rainfall-in-baguio-city-benguet/', seen: false },
  soil: { name: 'MGB, quoted by PNA', title: 'Landslide and flood warning for Eastern Visayas', url: 'https://www.pna.gov.ph/articles/1268477', seen: false },
  save: { name: 'DENR, quoted by PNA', title: 'Saving water during El Niño', url: 'https://www.pna.gov.ph/articles/1277153', seen: false },
  jars: { name: 'PAGASA, quoted by PIA', title: 'Saving water in Pangasinan', url: 'https://pia.gov.ph/news/luzon/ir/pangasinan-households-urged-to-conserve-water-as-el-nino-reduces-rainfall', seen: false },
};

export const PHASES = [['before', 'Before'], ['during', 'During'], ['after', 'After']];

const waded = ['Did anyone wade in the flood?', 'Take them to a health center within 24 to 48 hours, even if they feel well and have no wounds. Floodwater can carry leptospirosis. Do not take antibiotics without a doctor.', 'lepto doh'];

// Ids match RISKS in items.js. Each step is [what to do, the detail, one or more sources].
export const GUIDE = [
  {
    id: 'typhoon', name: 'Typhoon and flood', about: 'Signals, storm surge, floodwater, going home',
    before: [
      ['Fix what is loose', 'Check the roof, ceiling, doors and windows. Tie down the roof and anything the wind could carry. Cut branches that could fall.', 'uty'],
      ['Charge everything', 'Phones, flashlights, power banks and other rechargeables.', 'mty'],
      ['Keep food that needs little cooking and no refrigerator', 'The power may go out. Store drinking water too.', 'flood mty'],
      ['Find your main switch', 'Everyone old enough should know where the circuit breaker is.', 'mty'],
      ['Move things up', 'Put food, papers and appliances above the height a flood could reach.', 'flood uty'],
      ['On the coast, know your way to high ground', 'Ask if you are in a storm surge area. Learn the quickest safe way up, and which strong, tall buildings your local government uses for evacuation.', 'surge'],
      ['Leave when you are told to', 'Go to the evacuation center or a safe place as soon as PAGASA, your city or your barangay gives the warning.', 'uty'],
    ],
    during: [
      ['Stay inside, away from glass', 'Windows can shatter in strong wind.', 'mty'],
      ['Turn off the main breaker before water reaches the outlets', 'Do not wait for the power company to do it.', 'mty flood'],
      ['Never touch the switch while standing in water', 'If you would have to step into water to reach it, leave it and call an electrician.', 'wet'],
      ['If you must go, go early', 'Move before floodwater cuts off the road. Switch off the power, close the gas tank and lock the doors.', 'flood uty'],
      ['Keep out of floodwater', 'Children most of all. Never cross flowing water that is above the knee.', 'flood'],
      ['Do not trust a flooded road or bridge', 'Do not drive a light vehicle through a flooded street. It can stall or lose control.', 'flood mty'],
      ['Drink only clean water', 'Boil it if you can. Eat only food that is well cooked.', 'flood'],
    ],
    after: [
      ['Go home only when your area is safe', 'Check with your barangay first.', 'uty'],
      ['Go in with a flashlight', 'Not a candle, lamp or lighter. Something flammable may have leaked inside.', 'flood'],
      ['Leave the main switch off', 'Have a licensed electrician check wet outlets and appliances before anyone uses them.', 'flood mty'],
      ['Do not eat or drink what the flood touched', 'Wait until food and water have been checked.', 'flood'],
      ['Look out for broken wires', 'Report broken power, water and gas lines.', 'flood'],
      waded,
    ],
    table: {
      title: 'What the wind signals mean', src: 'signal', head: ['Signal', 'Wind', 'What it can do'],
      intro: 'The hours count from when PAGASA first raises the signal. A signal can jump, for example from 1 straight to 3.',
      rows: [
        ['1', '39 to 61 km/h within 36 hours', 'Slight damage to houses of light materials.'],
        ['2', '62 to 88 km/h within 24 hours', 'Some roofs damaged, loose things fly, some areas lose power.'],
        ['3', '89 to 117 km/h within 18 hours', 'Heavy damage to houses of light materials. Many areas lose power.'],
        ['4', '118 to 184 km/h within 12 hours', 'Roofs torn off, walls may fall. Almost no power or phone signal.'],
        ['5', '185 km/h or more within 12 hours', 'Many houses destroyed. Anyone outside is in great danger. No power, water or signal for a long time.'],
      ],
    },
  },
  {
    id: 'quake', name: 'Earthquake and tsunami', about: 'Duck, cover and hold. On the coast, go up at once',
    before: [
      ['Check your address', 'See if you are near a fault, or where a landslide or tsunami could reach.', 'hazard ueq'],
      ['Fasten heavy furniture to the wall', 'Check hanging things too, such as ceiling fans and lights.', 'quake'],
      ['Keep breakable and flammable things low', 'Store them on the lowest shelves, secured.', 'quake'],
      ['Agree on the safe spots at home', 'Walk through each room together. Know the exits, and where the first aid kit and fire extinguisher are.', 'ueq quake'],
      ['Practise with the children', 'Duck, cover and hold, until they can do it without thinking.', 'ueq quake'],
    ],
    during: [
      ['Duck, cover and hold', 'Get under a strong table and hold on to it. No table? Protect your head with your arms.', 'quake'],
      ['Stay in until the shaking stops', 'Keep away from windows, shelves, cabinets and anything heavy that could fall.', 'quake ueq'],
      ['If you are outside, move to an open area', 'Away from trees, power lines, posts and concrete structures. Get away from steep slopes, which may slide.', 'quake'],
      ['If you are driving, stop somewhere clear', 'Do not go onto a bridge, overpass or flyover. It may be damaged.', 'quake meq'],
      ['On the coast, go to high ground right after a strong shake', 'Do not wait for a warning. A tsunami made nearby can arrive in 2 to 5 minutes.', 'tsunami'],
    ],
    after: [
      ['Take the fastest safe way out', 'Use the stairs, never the elevator. Do not go into damaged buildings.', 'quake'],
      ['Expect aftershocks', 'Be ready to duck, cover and hold again. Watch for landslides and fire.', 'quake ueq'],
      ['Check people first, then the house', 'Look for injuries, then for damaged wires and water pipes, spilled chemicals and small fires.', 'quake'],
      ['Keep the phone lines free', 'Use the phone only if you need to.', 'quake'],
      ['Leave a note if you leave', 'Say where you are going. Take your go bag.', 'quake'],
      ['Know the signs of a tsunami', 'A quake you can feel, the sea suddenly dropping or rising, a roaring sound from the water. Any one of them means go up now.', 'tsunami'],
      ['Never go to the beach to look', 'If you can see the wave, you are too close to escape it.', 'tsunami'],
      ['Stay up until officials say it is clear', 'A tsunami is a series of waves, not one.', 'tsunami'],
    ],
  },
  {
    id: 'volcano', name: 'Volcano and ashfall', about: 'Alert levels, masks, ash on the roof',
    before: [
      ['Know your volcano’s alert level', 'Follow PHIVOLCS and your barangay, and know if your home is inside a danger zone.', 'uvo levels'],
      ['If you live in the danger zone, leave when told', 'Have your go bag ready.', 'uvo'],
      ['Get masks and goggles for everyone', 'A clean cloth works if there is no mask. Keep flashlights and batteries with them.', 'uvo ash'],
    ],
    during: [
      ['Stay indoors', 'Close all windows and doors. Bring pets inside.', 'ash uvo'],
      ['Cover your nose and mouth', 'Use a mask or a clean, damp cloth.', 'ash uvo'],
      ['Protect your eyes', 'Wear goggles or glasses. Take out contact lenses.', 'ash uvo'],
      ['Cover water and food', 'So ash does not get in.', 'ash'],
      ['Caught outside? Find shelter', 'If you are driving in heavy ashfall, pull over and stop.', 'ash'],
    ],
    after: [
      ['Clear the roof as soon as the ash eases', 'Thick ash can make a roof collapse, most of all when rain soaks it.', 'ash'],
      ['Stay covered while you clean', 'Keep your mask and goggles on.', 'ash uvo'],
      ['Keep ash out of the drains', 'Collect it in a place far from any drain, or it will clog.', 'ash'],
      ['Then rinse the roof and gutters', 'This stops the metal from rusting.', 'ash'],
      ['Wash fruit and vegetables well', 'Before you cook or eat them.', 'ash uvo'],
      ['Watch the rivers when it rains', 'Heavy rain on a volcano can send lahar down to riverside places far outside the danger zone.', 'levels'],
    ],
    table: {
      title: 'What the alert levels mean', src: 'levels', head: ['Level', 'What is happening'],
      intro: 'Each volcano has its own scale and danger zone, so always read the PHIVOLCS bulletin for yours.',
      rows: [
        ['0', 'Quiet. Sudden steam explosions and rockfalls can still happen near the crater.'],
        ['1', 'Low unrest. No entry to the permanent danger zone.'],
        ['2', 'Moderate or rising unrest. Magma may be moving.'],
        ['3', 'High unrest. Magma is near or at the surface.'],
        ['4', 'A dangerous eruption is about to happen.'],
        ['5', 'A dangerous eruption is happening now.'],
      ],
    },
  },
  {
    id: 'outage', name: 'Brownout and water cuts', about: 'Safe water, food in the refrigerator, generators',
    before: [
      ['Store drinking water', 'Use clean containers with covers. Replace water you filled yourself every 6 months.', 'store'],
      ['Unplug what you are not using', 'Most of all things that heat, such as irons and stoves.', 'mho'],
      ['Know your main switch', 'Keep the way to it clear.', 'mho'],
    ],
    during: [
      ['Use flashlights, not candles', 'Battery lanterns are safe too.', 'lights'],
      ['Keep the refrigerator shut', 'Food stays safe for about 4 hours. A full freezer lasts 48 hours, a half-full one 24.', 'food power'],
      ['Never run a generator indoors', 'Not in the garage either. Keep it outside, more than 6 metres from any window or door. You cannot see or smell the gas that kills.', 'power'],
      ['No clean water? Boil it', 'Keep it at a full, rolling boil for 1 minute, then let it cool. This is the safest way.', 'water'],
      ['Cannot boil? Use plain bleach', 'Add 2 drops for each litre of clear water, or 40 drops for a 20-litre container. Double that if the water is cloudy, after straining it through a cloth. Stir and wait 30 minutes.', 'water'],
      ['Check the bleach first', 'The label must say 5 to 9% sodium hypochlorite, with no scent and nothing added.', 'water'],
      ['Some water cannot be saved', 'Boiling and bleach do not remove fuel or chemicals. Find another source.', 'water'],
    ],
    after: [
      ['Throw out food that got warm', 'Meat, fish, eggs and leftovers, if the refrigerator was off for 4 hours or more.', 'food'],
      ['Check the freezer', 'Food that still has ice crystals can be cooked or frozen again.', 'food'],
      ['Wet outlets? Do not switch on', 'Have a licensed electrician check them first.', 'mty'],
    ],
  },
  {
    id: 'elnino', name: 'El Niño: heat and drought', about: 'Saving water, staying cool, heat stroke',
    before: [
      ['Check the outlook for your province', 'PAGASA posts a new El Niño advisory every month, with the places likely to have a dry spell or drought.', 'enso'],
      ['Fix leaks now', 'Taps, pipes and toilets.', 'save'],
      ['Store water in clean, covered containers', 'Most of all the water for drinking and cooking.', 'jars'],
    ],
    during: [
      ['Use less water', 'Take shorter showers. Turn off the tap while you brush. Do not wash the car.', 'save'],
      ['Use water twice', 'Flush the toilet and clean outside with water from washing, where it is safe.', 'save'],
      ['Stay out of the midday heat', 'Leave heavy work for cooler hours, and keep to the shade.', 'heat'],
      ['Drink water all day', 'About a cup an hour, and at least 2 to 3 litres a day.', 'heat'],
      ['Use a fan only below 40 degrees', 'Above that, it heats you. Wet your skin or take a cool bath.', 'heat'],
      ['Never leave a child or pet in a parked vehicle', 'Not even for a minute.', 'heat'],
      ['Check on people who live alone', 'Most of all those over 65, or with heart, lung or kidney problems.', 'heat'],
      ['Know heat stroke', 'Confusion, slurred speech, fainting, seizures, very hot skin. Call 911. Move them to shade and cool them fast with water and air.', 'stroke'],
    ],
    after: [
      ['Keep saving water', 'The effects can go on for months after El Niño peaks.', 'enso'],
      ['Still get ready for typhoons', 'Heavy rain can come even in an El Niño year.', 'enso'],
    ],
  },
  {
    id: 'lanina', name: 'La Niña: long, heavy rains', about: 'Landslides, dengue, repeated floods',
    before: [
      ['Expect more rain than normal', 'La Niña makes flash floods and landslides more likely, most of all in the eastern provinces.', 'enso'],
      ['Know how often your place floods', 'Learn how your barangay gives flood warnings, and make sure everyone at home knows.', 'flood'],
      ['Choose where you will go', 'For the family and for your animals. Give each person a job.', 'flood'],
      ['Learn the signs of a landslide', 'Cracks in the ground or walls, trees that lean, doors and windows that no longer fit, small falls of soil or rock.', 'slope'],
      ['Keep trash out of esteros and rivers', 'Blocked water floods sooner.', 'flood'],
    ],
    during: [
      ['See a sign of a landslide? Leave at once', 'Going early is always safer than waiting. Muddy water rushing down is a sign too.', 'slope'],
      ['Watch for water that rises fast', 'Move before it cuts off the road. Never cross flowing water that is above the knee.', 'flood'],
      ['Avoid mosquito bites', 'Most of all during the day.', 'dengue'],
      ['Know when dengue is serious', 'Strong belly pain, vomiting that does not stop, bleeding gums or nose, fast breathing. It often starts after the fever goes down. Go to a hospital right away.', 'dengue'],
      ['For fever, use paracetamol', 'Not ibuprofen or aspirin. With dengue, they can cause bleeding.', 'dengue'],
    ],
    after: [
      ['Stay away from unstable slopes', 'Tell your barangay about any new crack or moving soil.', 'slope soil'],
      ['Have wet outlets checked', 'Leave the main switch off until an electrician says it is safe.', 'flood'],
      waded,
    ],
  },
];

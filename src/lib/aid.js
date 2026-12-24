// First aid. The same rules as guide.js: every line names its source, `seen: false` means we read the
// source's words in search results only, and nothing here comes from memory.
//
// Two traps found while writing this, so nobody puts them back:
//   - The Philippine Red Cross flipchart (2011) has the salt and sugar swapped in its home recipe for
//     rehydration drink. Ours is WHO's: 6 teaspoons of sugar, half a teaspoon of salt, 1 litre.
//   - Two fingers for CPR on a baby is the old way. The 2025 AHA guidelines say the heel of one hand.
import { SOURCES } from './guide.js';

export const AID_SOURCES = {
  icrc: { name: 'International Red Cross', title: 'First Aid in an Emergency, 2025', url: 'https://blogs.icrc.org/app/uploads/sites/99/2026/05/First_Aid-EN.pdf' },
  prc: { name: 'Philippine Red Cross', title: 'Community health flipchart, 2011', url: 'https://www.rcrc-resilience-southeastasia.org/wp-content/uploads/2016/01/FINAL-FLIPCHART-low-res-july-28.pdf' },
  burns: { name: 'WHO', title: 'Burns', url: 'https://www.who.int/news-room/fact-sheets/detail/burns' },
  snake: { name: 'WHO', title: 'Snakebite treatment', url: 'https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment' },
  bites: { name: 'WHO', title: 'Animal bites', url: 'https://www.who.int/news-room/fact-sheets/detail/animal-bites' },
  rabies: { name: 'WHO', title: 'Rabies', url: 'https://www.who.int/news-room/fact-sheets/detail/rabies' },
  runs: { name: 'WHO', title: 'Diarrhoeal disease', url: 'https://www.who.int/news-room/fact-sheets/detail/diarrhoeal-disease' },
  cholera: { name: 'WHO', title: 'Cholera outbreaks: questions and answers', url: 'https://www.who.int/news-room/questions-and-answers/item/cholera-outbreaks' },
  dengue: SOURCES.dengue,
  heat: SOURCES.stroke,
  lepto: SOURCES.lepto,
  doh: SOURCES.doh,
  aha: { name: 'American Heart Association', title: 'CPR and choking guidelines for adults, 2025', url: 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-basic-life-support', seen: false },
  kids: { name: 'American Heart Association', title: 'CPR and choking guidelines for children and babies, 2025', url: 'https://www.ahajournals.org/doi/10.1161/CIR.0000000000001370', seen: false },
  arc: { name: 'American Red Cross', title: 'Cardiac arrest in infants', url: 'https://www.redcross.org/take-a-class/resources/learn-first-aid/infant-cardiac-arrest', seen: false },
  drown: { name: 'American Red Cross', title: 'Drowning resuscitation guidelines', url: 'https://guidelines.redcross.org/guidelines-database/drowning-process-resuscitation/', seen: false },
  brcdrown: { name: 'British Red Cross', title: 'Drowning', url: 'https://www.redcross.org.uk/first-aid/learn-first-aid/drowning', seen: false },
  sjdrown: { name: 'St John Ambulance', title: 'Drowning', url: 'https://www.sja.org.uk/first-aid-advice/drowning/', seen: false },
  choke: { name: 'St John Ambulance', title: 'Choking', url: 'https://www.sja.org.uk/first-aid-advice/choking/', seen: false },
  chokebaby: { name: 'British Red Cross', title: 'Choking baby', url: 'https://www.redcross.org.uk/first-aid/learn-first-aid-for-babies-and-children/choking-baby', seen: false },
  neas: { name: 'NHS North East Ambulance', title: 'Choking', url: 'https://www.neas.nhs.uk/community-learning/emergency-advice/choking', seen: false },
  volt: { name: 'St John Ambulance', title: 'Electric shock', url: 'https://www.sja.org.uk/first-aid-advice/electrocution/', seen: false },
  voltau: { name: 'St John Ambulance Australia', title: 'Electric shock', url: 'https://stjohn.org.au/fact-sheet/electric-shock/', seen: false },
  fits: { name: 'US CDC', title: 'First aid for seizures', url: 'https://www.cdc.gov/epilepsy/first-aid-for-seizures/index.html', seen: false },
  salt: { name: 'Rehydration Project', title: 'Rehydration drinks made at home', url: 'https://rehydrate.org/solutions/homemade.htm', seen: false },
  abtc: { name: 'DOH, quoted by PIA', title: 'What to do after an animal bite, March 2026', url: 'https://pia.gov.ph/features/dohs-advice-vs-rabies-after-animal-bites-wash-immediately-then-vaccinate/', seen: false },
  ncmh: { name: 'NCMH, quoted by PNA', title: 'Crisis hotline 1553, December 2026', url: 'https://www.pna.gov.ph/article/grief-financial-strain-can-bring-on-holiday-blues-ncmh', seen: false },
  kit: { name: 'American Red Cross', title: 'What to put in a first aid kit', url: 'https://www.redcross.org/get-help/how-to-prepare-for-emergencies/anatomy-of-a-first-aid-kit.html', seen: false },
};

const DO = 'What to do';
const DONT = 'Do not';
const GO = 'Go to a hospital if';

// Most urgent first. `call` puts the 911 button at the top. A part is [title, 'steps' or 'list', lines],
// and a line is [text, sources]. `see` links to other pages.
export const AID = [
  { id: 'cpr', name: 'Not breathing', call: true, parts: [
    [DO, 'steps', [
      ['Make sure the place is safe for you. Tap the person and shout.', 'icrc aha'],
      ['No answer? Tilt the head back gently. Look, listen and feel for breathing.', 'icrc'],
      ['Not breathing, or only gasping? Call 911 on loudspeaker, or send someone to call.', 'aha'],
      ['Put the heel of one hand on the middle of the chest, and your other hand on top.', 'aha'],
      ['Push straight down 5 to 6 cm, 100 to 120 times a minute.', 'aha'],
      ['If you know how, give 2 breaths after every 30 pushes. If not, just keep pushing.', 'aha'],
      ['If an AED arrives, turn it on and do what it says. You do not need training.', 'arc'],
    ]],
    ['A child or a baby', 'list', [
      ['Push at the same speed, about one third of the way down: 5 cm for a child, 4 cm for a baby.', 'kids'],
      ['For a baby, use the heel of one hand. Two fingers do not push deep enough.', 'kids'],
      ['Give 2 breaths after every 30 pushes. If you cannot, keep pushing.', 'kids'],
    ]],
    ['When to stop', 'list', [
      ['The person shows signs of life, trained help takes over, or you are alone and too tired to go on.', 'arc'],
    ]],
  ] },
  { id: 'choking', name: 'Choking', call: true, see: ['cpr'], parts: [
    [DO, 'steps', [
      ['If they can cough, tell them to keep coughing.', 'choke'],
      ['Still stuck? Lean them forward. Hit between the shoulder blades with the heel of your hand, up to 5 times.', 'aha choke'],
      ['Not out yet? Stand behind them. Put your fist just above the belly button, hold it with your other hand, and pull sharply in and up, up to 5 times.', 'aha choke'],
      ['Repeat 5 back blows and 5 pulls until it comes out. Have someone call 911.', 'aha choke'],
      ['If they pass out, lay them down, call 911 and start CPR.', 'aha choke'],
    ]],
    ['A baby under 1', 'steps', [
      ['Lay the baby face down along your arm or thigh, head lower than the bottom. Hold the head.', 'chokebaby'],
      ['Hit between the shoulder blades up to 5 times.', 'chokebaby kids'],
      ['Turn the baby face up. Push on the middle of the chest with the heel of one hand, up to 5 times.', 'kids'],
      ['Repeat both. If the baby passes out, call 911 and start CPR.', 'kids'],
    ]],
    [DONT, 'list', [
      ['Do not pull or push on the belly of a baby under 1 or a pregnant woman.', 'neas kids'],
    ]],
    [GO, 'list', [
      ['You pushed on a baby’s chest, even if the baby seems fine.', 'chokebaby'],
    ]],
  ] },
  { id: 'bleeding', name: 'Heavy bleeding', call: true, parts: [
    [DO, 'steps', [
      ['Press hard on the wound with a clean cloth. They can press it themselves if they are able.', 'icrc'],
      ['If the wound is deep, pack it with the cleanest cloth you have, and press right on the bleeding spot.', 'icrc'],
      ['Wrap it tightly with a bandage.', 'icrc'],
      ['Blood soaking through? Leave the first cloth on. Add another on top and press harder.', 'icrc'],
      ['An arm or leg still bleeding heavily? Tie a tourniquet 6 cm above the wound. If it still bleeds, tie a second one above the first.', 'icrc'],
      ['Cover the person and keep them warm.', 'icrc'],
    ]],
    [DONT, 'list', [
      ['Do not pull out anything stuck in the wound. Put clean cloth around it so it cannot move, then bandage.', 'icrc'],
      ['Do not push anything back into an open belly. Cover it with a clean, wet cloth.', 'icrc'],
    ]],
  ] },
  { id: 'unconscious', name: 'Unconscious but breathing', call: true, see: ['cpr'], parts: [
    [DO, 'steps', [
      ['Tilt the head back gently. Look, listen and feel for breathing.', 'icrc'],
      ['Breathing? Roll them onto their side with the head tilted back a little, so vomit or blood can run out.', 'icrc'],
      ['If the head, neck or back may be hurt, move them as little as you can and keep the spine straight.', 'icrc'],
      ['Cover them, stay, and keep checking the breathing. If it stops, start CPR.', 'icrc'],
    ]],
  ] },
  { id: 'heart', name: 'Chest pain or stroke', call: true, see: ['cpr'], parts: [
    ['Signs of a heart attack', 'list', [
      ['Pressure or squeezing pain in the middle of the chest, or pain that spreads to the shoulders, neck or arms.', 'prc'],
      ['Trouble breathing, heavy sweating, dizziness, feeling sick.', 'prc'],
    ]],
    ['Signs of a stroke', 'list', [
      ['Sudden weakness or numbness in the face, arms or legs.', 'prc'],
      ['Trouble speaking, understanding, seeing or walking.', 'prc'],
      ['A sudden, very bad headache.', 'prc'],
    ]],
    [DO, 'steps', [
      ['Call 911 or get to a hospital right away.', 'prc'],
      ['Help them half sit or lie down, whichever feels better.', 'prc'],
      ['Ask them to rest and not move. Tell them calmly what is happening.', 'prc'],
    ]],
  ] },
  { id: 'burn', name: 'Burns', parts: [
    [DO, 'steps', [
      ['Get away from the heat and put out any flames.', 'burns'],
      ['Cool the burn right away under cool running water, for about 20 minutes.', 'burns'],
      ['Take off rings, watches and anything tight, and clothes that are not stuck to the burn.', 'burns'],
      ['Cover it loosely with plastic wrap or a clean cloth that will not stick.', 'burns icrc'],
      ['Keep the rest of the body warm.', 'burns'],
    ]],
    ['A chemical burn', 'list', [
      ['Take off the clothes it touched without touching the chemical, then rinse with a lot of water.', 'burns'],
    ]],
    [DONT, 'list', [
      ['No ice, oil, butter, toothpaste or home remedies.', 'burns'],
      ['Do not break blisters or pull off anything stuck to the burn.', 'burns'],
      ['Do not put a large, severe burn in cold water. Cover it with a moist cloth.', 'prc'],
    ]],
    [GO, 'list', [
      ['The burn is deep, or bigger than the person’s palm.', 'burns icrc'],
      ['It is on the face, hands, feet, genitals or a joint.', 'burns icrc'],
      ['It came from electricity or a chemical, or they breathed in smoke.', 'burns'],
      ['The person is a child.', 'icrc'],
    ]],
  ] },
  { id: 'shock', name: 'Electric shock', call: true, see: ['cpr', 'burn'], parts: [
    [DO, 'steps', [
      ['Do not touch the person while they are still touching the power. You can be shocked too.', 'volt voltau'],
      ['Turn off the main switch, or unplug the cord.', 'volt voltau'],
      ['Cannot turn it off? Stand on something dry, such as a plastic mat, and push the wire away with a dry wooden broom handle.', 'volt voltau'],
      ['Once the power is off, check the breathing. Not breathing? Call 911 and start CPR.', 'volt'],
      ['Cool any burn under running water for 20 minutes.', 'voltau burns'],
    ]],
    [DONT, 'list', [
      ['Do not go near a person touching a high-voltage line. Wait until the electric company cuts the power.', 'voltau'],
    ]],
    [GO, 'list', [
      ['Anyone was shocked, even a little. It can affect the heart.', 'voltau'],
    ]],
  ] },
  { id: 'drowning', name: 'Drowning', call: true, see: ['cpr'], parts: [
    [DO, 'steps', [
      ['Shout for help. Do not put yourself in danger to reach them.', 'sjdrown'],
      ['Out of the water, check the breathing. Not breathing? Send someone to call 911. If you are alone, help for 2 minutes first, then call.', 'drown'],
      ['Tilt the head back, pinch the nose, seal your mouth over theirs and give 2 breaths.', 'drown brcdrown'],
      ['Give 30 pushes on the chest, then 2 breaths. Repeat.', 'drown'],
      ['Cannot give breaths? Keep pushing on the chest.', 'drown'],
      ['Breathing again? Roll them onto their side, take off wet clothes and keep them warm.', 'sjdrown'],
    ]],
    [GO, 'list', [
      ['Anyone was rescued from drowning, even if they seem fine now.', 'sjdrown'],
    ]],
  ] },
  { id: 'heat', name: 'Heat stroke', call: true, parts: [
    ['Signs', 'list', [
      ['Confusion, slurred speech, fainting, seizures, very hot skin.', 'heat'],
    ]],
    [DO, 'steps', [
      ['Call 911.', 'heat'],
      ['Move them to the shade.', 'heat icrc'],
      ['Cool them fast. Fan them, and put cold, wet cloths on the face, neck, armpits and inner thighs.', 'heat icrc'],
      ['If they are fully awake, give clean water to drink.', 'icrc'],
    ]],
    [DONT, 'list', [
      ['No drinks for anyone who is confused or has fainted.', 'icrc'],
    ]],
  ] },
  { id: 'fracture', name: 'Broken bone', parts: [
    [DO, 'steps', [
      ['Ask them to keep still.', 'prc'],
      ['If it is bleeding, cover the wound with clean padding first.', 'prc'],
      ['Keep the hurt part from moving, with padding, bandages and a sling or splint.', 'prc icrc'],
      ['Check it often. If it swells, turns blue or the splint hurts, loosen it.', 'icrc'],
      ['If the neck may be hurt, hold the head still and keep the body flat and straight.', 'icrc'],
    ]],
    [GO, 'list', [
      ['You think a bone is broken. Every one needs a doctor.', 'prc'],
    ]],
  ] },
  { id: 'wound', name: 'Cuts and wounds', see: ['bleeding', 'bite'], parts: [
    [DO, 'steps', [
      ['Wash your hands.', 'icrc'],
      ['Press with a clean cloth until the bleeding stops.', 'prc'],
      ['Wash the wound with clean water. Soap is fine.', 'icrc'],
      ['Cover it with a clean cloth or bandage, and keep checking it.', 'icrc'],
    ]],
    [GO, 'list', [
      ['The wound is large, dirty or infected.', 'icrc'],
      ['Floodwater touched it. Go within 24 to 48 hours, even if you feel well.', 'lepto doh'],
    ]],
  ] },
  { id: 'bite', name: 'Dog or cat bite', parts: [
    [DO, 'steps', [
      ['Wash it right away with soap and running water for at least 15 minutes. Do this for scratches too.', 'rabies abtc'],
      ['Cover it, then go straight to the nearest Animal Bite Treatment Center. Your health center can tell you where.', 'abtc'],
      ['Get every rabies shot they schedule for you.', 'rabies'],
      ['If it is safe, keep the animal shut in and have it watched for 10 days.', 'bites'],
    ]],
    [DONT, 'list', [
      ['Do not wait for symptoms. Once they start, rabies is almost always deadly.', 'rabies'],
    ]],
  ] },
  { id: 'snake', name: 'Snake bite', call: true, parts: [
    [DO, 'steps', [
      ['Move away from the snake.', 'snake'],
      ['Take off rings, watches and anything tight near the bite.', 'snake'],
      ['Keep them completely still. Splint the arm or leg that was bitten.', 'snake'],
      ['Carry them to a vehicle on a stretcher, even a makeshift one.', 'snake'],
      ['Get to a hospital as fast as you can, even if you are not sure the snake was venomous.', 'snake'],
      ['They may vomit, so lay them on their left side. Watch the breathing.', 'snake'],
    ]],
    [DONT, 'list', [
      ['No tight tourniquet.', 'snake bites'],
      ['Do not cut or suck the wound.', 'snake bites'],
      ['No herbs, stones or other traditional cures.', 'snake'],
    ]],
  ] },
  { id: 'seizure', name: 'Seizure', parts: [
    [DO, 'steps', [
      ['Help them to the floor. Move hard things away.', 'prc'],
      ['Put something soft under the head.', 'icrc'],
      ['Let the shaking finish by itself. Time it.', 'icrc fits'],
      ['When it stops, roll them onto their side with the head tilted back a little.', 'icrc'],
      ['Stay until they are awake.', 'prc'],
    ]],
    [DONT, 'list', [
      ['Do not hold them down.', 'icrc'],
      ['Do not put anything in the mouth: no spoon, food, drink or medicine.', 'icrc prc'],
    ]],
    ['Call 911 if', 'list', [
      ['It lasts longer than 5 minutes.', 'fits'],
      ['It is their first one, they are pregnant, they got hurt, or it happened in water.', 'fits'],
    ]],
  ] },
  { id: 'diarrhea', name: 'Diarrhea', parts: [
    [DO, 'steps', [
      ['Give Oresol right away. Mix it with exactly the amount of clean water printed on the sachet.', 'cholera'],
      ['No sachet? Mix 1 litre of clean water, 6 level teaspoons of sugar and half a level teaspoon of salt. Measure it: too much salt is dangerous for a child.', 'cholera salt'],
      ['Keep them drinking, even if they vomit.', 'cholera'],
      ['Keep giving food, and breast milk to babies.', 'runs'],
      ['Wash your hands, and boil the water you drink.', 'icrc'],
    ]],
    [GO, 'list', [
      ['They are very sleepy, confused or dizzy, or have sunken eyes.', 'runs cholera'],
      ['They cannot drink, or drink very little.', 'runs'],
      ['A pinch of skin goes back slowly.', 'runs'],
      ['There is blood in the stool, or the diarrhea is severe.', 'runs cholera'],
    ]],
  ] },
  { id: 'fear', name: 'Fear and panic after a disaster', parts: [
    [DO, 'steps', [
      ['Make sure you are both safe. Find a quiet spot and sit together.', 'icrc'],
      ['Speak softly, in short sentences. Say you will try to help.', 'icrc'],
      ['Breathe with them, slowly, through the nose.', 'icrc'],
      ['Listen. Ask what they need.', 'icrc'],
      ['Help them reach their family.', 'icrc'],
    ]],
    [DONT, 'list', [
      ['Do not make them tell the story of what happened.', 'icrc'],
      ['Do not say “You will get over it” or promise that everything will be fine.', 'icrc'],
      ['Do not leave someone alone who is reacting very badly.', 'icrc'],
    ]],
    ['Call the crisis hotline 1553 if', 'list', [
      ['It is not better after a few weeks, or they think of hurting themselves. The line is open day and night.', 'icrc ncmh'],
    ]],
  ] },
  { id: 'kit', name: 'What goes in a first aid kit', parts: [
    ['For a family of four', 'list', [
      ['Adhesive bandages, gauze pads, a roller bandage and tape', 'kit'],
      ['Antiseptic wipes and antibiotic ointment', 'kit'],
      ['Two pairs of gloves', 'kit'],
      ['Tweezers, scissors and a thermometer without mercury', 'kit'],
      ['An emergency blanket and a breathing mask for CPR', 'kit'],
    ]],
    ['Add these', 'list', [
      ['Oresol sachets', 'cholera'],
      ['Paracetamol. Not aspirin or ibuprofen: with dengue, they can cause bleeding.', 'dengue'],
      ['Your own medicines, and emergency numbers on paper', 'kit'],
    ]],
    ['Look after it', 'list', [
      ['Check the expiry dates often.', 'kit'],
    ]],
  ] },
];

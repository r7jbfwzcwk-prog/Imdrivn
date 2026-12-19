/* IM DRIVN drag. Original quarter-mile game. Unlisted route #/drag, not linked from the menus. */
const DRAG_KEY = 'imdrivn_drag';
const DRAG_FINISH = 402.336;
/* Tracks and conditions. grip scales tyre grip, power scales engine output (hot air makes less power). */
const DRAG_TRACKS = [
  { id: 'night', name: 'Night quarter', short: 'Night 1/4', col: 'Night', dist: 402.336, grip: 1, power: 1, sky: 'night', blurb: 'The classic. Cool air and good grip.' },
  { id: 'eighth', name: 'Eighth mile sprint', short: 'Night 1/8', col: '1/8', dist: 201.168, grip: 1, power: 1, sky: 'night', blurb: 'Half the distance. The launch is everything.' },
  { id: 'day', name: 'Hot day quarter', short: 'Hot day 1/4', col: 'Hot', dist: 402.336, grip: 1.05, power: 0.93, sky: 'day', blurb: 'Sticky hot track, but hot air saps power.' },
  { id: 'wet', name: 'Wet night quarter', short: 'Wet 1/4', col: 'Wet', dist: 402.336, grip: 0.74, power: 1, sky: 'night', wet: true, blurb: 'Greasy. Feather the launch and short shift.' },
  { id: 'coast', name: 'Gold Coast sunset', short: 'Coast 1/4', col: 'Coast', dist: 402.336, grip: 0.97, power: 0.98, sky: 'coast', blurb: 'Salt air off the beach and the sun dropping behind the towers.' },
  { id: 'outback', name: 'Outback strip', short: 'Outback 1/4', col: 'Outback', dist: 402.336, grip: 0.9, power: 0.95, sky: 'outback', blurb: 'Red dust on the tarmac. The heat saps power and grip.' },
  { id: 'estate', name: 'Industrial estate', short: 'Estate 1/4', col: 'Estate', dist: 402.336, grip: 0.95, power: 1, sky: 'estate', blurb: 'Friday night behind the warehouses. Dusty street, orange street lights, no grandstand.' },
  { id: 'city', name: 'City night strip', short: 'City 1/4', col: 'City', dist: 402.336, grip: 0.98, power: 1, sky: 'city', blurb: 'Closed streets under the towers. Neon on the shopfronts, a packed footpath, slick city tarmac.' },
  { id: 'air', name: 'Airstrip at dusk', short: 'Air 1/4', col: 'Air', dist: 402.336, grip: 1.02, power: 0.99, sky: 'air', blurb: 'An old coastal airstrip after the last flight. Grippy grooved concrete, hangars, runway lights and a jet climbing out over the far end.' },
  { id: 'salt', name: 'Salt lake half mile', short: 'Salt 1/2', col: 'Salt', dist: 804.672, grip: 0.82, power: 0.96, sky: 'salt', blurb: 'Speed week on a dry salt lake. Half a mile flat out: slippery crust, heat shimmer and top speeds the quarter never sees.' }
];
function dragTrack(id) { return DRAG_TRACKS.find(t => t.id === id) || DRAG_TRACKS[0]; }
/* street races roll for rain: the same City night strip id (boards, bests, online), but wet, greasy and darker */
let dragRainTrk = null;
function dragCityRain() { return dragRainTrk || (dragRainTrk = Object.assign({}, dragTrack('city'), { wet: true, rain: true, grip: 0.8, name: 'City night strip in the rain', blurb: 'Rain on the closed streets. Neon in every puddle, and no grip anywhere.' })); }
/* the airstrip rolls for night: same 'air' id (boards, bests, online), cool air makes a touch more power, the runway lights do the work */
let dragAirNightTrk = null;
function dragAirNight() { return dragAirNightTrk || (dragAirNightTrk = Object.assign({}, dragTrack('air'), { night: true, power: 1.01, name: 'Airstrip at night', blurb: 'The airstrip after dark. Runway edge lights, approach strobes and a beacon sweeping over the hangars.' })); }
/* the midnight run final: Raven owns the city after midnight */
const DRAG_MID_BOSS = { id: 'raven', name: 'Raven', boss: true, rt: [0.13, 0.21], shift: 0.975, shiftT: 0.24,
  talk: [['cine', 'Three years and nobody has taken the City strip off her. Tonight the final race of the midnight run is against Raven.', 'Midnight run · The final'], ['them', 'Two wins and they let you see me. That is all it gets you.'], ['you', 'I came for the third one.'], ['them', 'Everyone does. Watch the flag, not my car. You will need it.']],
  win: 'Raven: Fine. The city knows your name now. Wear my colours, you earned them.', lose: 'Raven: Come back when the flag is all you can see.' };
/* after the first win, every midnight run final is Raven's rematch: sharper, a stage up, nitrous on, and gold neon for the winner */
const DRAG_MID_BOSS2 = Object.assign({}, DRAG_MID_BOSS, { rt: [0.08, 0.15], shift: 0.99, shiftT: 0.2, rematch: true,
  talk: [['cine', 'Word got round that someone took the City strip off Raven. She has been on the dyno every night since.', 'Midnight run · The rematch'], ['them', 'You got lucky on my flag once.'], ['you', 'Twice, if you are counting tonight.'], ['them', 'New tune, new bottle. Gold goes to whoever earns it.']],
  win: 'Raven: Gold neon is yours. I will see you on the strip again.', lose: 'Raven: Told you. Luck runs out after midnight.' });
/* Tyre temperature from the burnout box. 0 is cold, about 0.6 to 0.9 is the sweet spot, past 1 is overcooked. */
function dragTyreGrip(heat) {
  const h = Math.max(0, heat || 0);
  if (h < 0.6) return 0.93 + (h / 0.6) * 0.13;
  if (h <= 0.9) return 1.06;
  return Math.max(0.95, 1.06 - (h - 0.9) * 0.4);
}
const DRAG_MARKS = [{ m: 18.288, k: 'ft60', label: '60 ft' }, { m: 100.584, k: 'ft330', label: '330 ft' }, { m: 201.168, k: 'eighth', label: '1/8 mile' }, { m: 304.8, k: 'ft1000', label: '1000 ft' }, { m: 402.336, k: 'quarter', label: '1/4 mile' }];
const DRAG_CARS = [
  { id: 'daily', fall: 2.4, name: 'Daily', body: 'hatch', color: '#2F7BFF', hp: 280, kg: 1450, gears: 5, red: 6800, drive: 'fwd', cda: 0.68, price: 0, blurb: 'Front drive hatch. Easy to launch, runs out of puff.' },
  { id: '4x4', fall: 2.6, name: '4x4', body: 'suv', color: '#1F5A32', hp: 320, kg: 2100, gears: 5, red: 6200, drive: 'awd', cda: 1.05, price: 800, blurb: 'Heavy, but all four wheels hook up.' },
  { id: 'kei', slick: 0.05, fall: 2.0, name: 'Mini Truck', body: 'ute', color: '#F2F2F2', hp: 200, kg: 820, gears: 5, red: 9000, drive: 'rwd', cda: 0.95, price: 1100, blurb: 'A cab over kei truck: you sit right on the front wheels, the tray is longer than the bonnet and the turbo motor lives under your seat. Light as a feather, shaped like a brick. Everyone laughs until the tree drops.' },
  { id: 'keivan', slick: 0.05, fall: 2.0, name: 'Kei Van', body: 'ute', color: '#F2F2F2', hp: 228, kg: 900, gears: 5, red: 9000, drive: 'rwd', cda: 1.05, price: 1250, blurb: 'A one box kei van with sliding doors, a roof rack and a turbo three under the front seat. It delivers parcels on weekdays and surprises on Friday night.' },
  { id: 'hatch', fall: 2.2, name: 'Hot Hatch', body: 'hatch', color: '#F2F2F2', hp: 300, kg: 1400, gears: 6, red: 7200, drive: 'awd', cda: 0.66, price: 1500, blurb: 'All wheel drive pocket rocket.' },
  { id: 'rotary', fall: 1.9, name: 'Rotary', body: 'coupe', color: '#FFD23F', hp: 380, kg: 1250, gears: 5, red: 9000, drive: 'rwd', cda: 0.6, price: 1700, blurb: 'Light and rev happy. Short gears, keep it screaming.' },
  { id: 'rotute', fall: 1.9, name: 'Rotary Ute', body: 'ute', color: '#F2F2F2', hp: 360, kg: 1180, gears: 5, red: 9000, drive: 'rwd', cda: 0.68, price: 1800, blurb: 'A seventies rotary ute on gold mesh wheels. Half pickup, half rev machine, and it sounds like a swarm of angry bees at 9,000.' },
  { id: 'ute', fall: 2.6, name: 'V8 Ute', body: 'ute', color: '#FF8A1F', hp: 530, kg: 1800, gears: 6, red: 6600, drive: 'rwd', cda: 0.8, price: 1900, blurb: 'Big V8, light rear end.' },
  { id: 'rally', fall: 2.1, name: 'Rally Hatch', body: 'hatch', color: '#1F5AA6', hp: 330, kg: 1390, gears: 6, red: 7800, drive: 'awd', cda: 0.66, price: 2000, blurb: 'Gravel stage hero. Launches like it is on rails.' },
  { id: 'performance', fall: 2.2, name: 'Performance', body: 'sedan', color: '#E5242B', hp: 500, kg: 1550, gears: 6, red: 7400, drive: 'rwd', cda: 0.62, price: 2400, blurb: 'Rear drive sedan. Watch the wheelspin.' },
  { id: 'hardtop', fall: 2.6, name: 'Aussie Hardtop', body: 'coupe', color: '#F2F2F2', hp: 505, kg: 1520, gears: 4, red: 6400, drive: 'rwd', cda: 0.72, price: 2600, blurb: 'A seventies two door hardtop with a big V8 and a four speed. Built in the suburbs, raced on Sundays.' },
  { id: 'touring', fall: 2.3, name: 'Mountain Sedan', body: 'sedan', color: '#F2B705', hp: 560, kg: 1600, gears: 6, red: 7600, drive: 'rwd', cda: 0.66, price: 2900, blurb: 'Four doors, a big V8 and a wing. Built for the mountain, happy on the strip.' },
  { id: 'panelvan', slick: 0.1, wbar: 0.66, fall: 2.4, name: 'Blown Panel Van', body: 'ute', color: '#2E7D4F', hp: 600, kg: 1760, gears: 4, red: 6800, drive: 'rwd', cda: 0.95, price: 3100, blurb: 'A surf wagon with a blower through the bonnet and a wheelie bar out the back. Bricks fly faster, but not off the line.' },
  { id: 'jdm', fall: 2.0, name: 'JDM Turbo', body: 'coupe', color: '#8E5BFF', hp: 540, kg: 1520, gears: 6, red: 8200, drive: 'rwd', cda: 0.6, price: 3400, blurb: 'Revs to the moon. Keep it on boost.' },
  { id: 'gasser', slick: 0, wbar: 0.66, fall: 2.5, name: 'Gasser', body: 'coupe', color: '#7FB3D5', hp: 680, kg: 1420, gears: 4, red: 7000, drive: 'rwd', cda: 0.86, price: 3800, blurb: 'Nose up, blower through the bonnet, four speed. Old school mean.' },
  { id: 'muscle', fall: 2.6, name: 'Muscle', body: 'coupe', color: '#3A3A40', hp: 780, kg: 1780, gears: 6, red: 6600, drive: 'rwd', cda: 0.7, price: 4200, blurb: 'Torque everywhere. Traction nowhere.' },
  { id: 'wagon', fall: 2.3, name: 'Super Wagon', body: 'sedan', color: '#19A3A3', hp: 620, kg: 1900, gears: 7, red: 7200, drive: 'awd', cda: 0.72, price: 5200, blurb: 'School run with a twin turbo V8. Grips like glue.' },
  { id: 'supercar', fall: 2.2, name: 'Supercar', body: 'super', color: '#D9A441', hp: 640, kg: 1480, gears: 7, red: 8500, drive: 'awd', cda: 0.58, price: 6500, blurb: 'Mid engine, all wheel drive, seven gears.' },
  { id: 'hyper', fall: 2.0, name: 'Hypercar', body: 'super', color: '#19A34A', hp: 980, kg: 1560, gears: 7, red: 8800, drive: 'awd', cda: 0.55, price: 11000, boss: true, blurb: 'The top of the food chain. On sale once you beat The Doctor.' },
  { id: 'lakester', slick: 0.3, fall: 2.0, name: 'Lakester', body: 'super', color: '#F2F2F2', hp: 1250, kg: 1400, gears: 5, red: 7800, drive: 'rwd', cda: 0.2, price: 14000, boss: true, blurb: 'Built for the salt. Slippery as a fish, with huge trap speeds for the money. Win Salt week to buy one.' },
  { id: 'promod', slick: 0.32, wbar: 0.76, fall: 2.4, name: 'Pro Mod', body: 'coupe', color: '#E5242B', hp: 1450, kg: 1250, gears: 4, red: 8000, drive: 'rwd', cda: 0.78, price: 16000, boss: true, blurb: 'Blown big block on huge slicks. Win three ladder trophies to buy one.' },
  { id: 'apex', fall: 0.9, name: 'Apex EV', body: 'super', color: '#F2F2F2', hp: 2000, kg: 1850, gears: 3, red: 11000, drive: 'awd', cda: 0.5, price: 30000, boss: true, blurb: 'Four electric motors and instant torque. Beat Zero to buy one.' },
  { id: 'funny', slick: 0.7, fall: 2.2, name: 'Funny Car', body: 'super', color: '#F2F2F2', hp: 3000, kg: 1100, gears: 3, red: 8200, drive: 'rwd', cda: 0.5, price: 45000, boss: true, blurb: 'Nitro, a one piece body and rear slicks taller than you. Win the Apex EV from Zero on pink slips to buy one.' }
];
const DRAG_UPS = ['engine', 'turbo', 'fuel', 'tyres', 'diff', 'clutch', 'gearbox', 'nitrous', 'weight'];
const DRAG_UP_NAME = { engine: 'Engine', turbo: 'Turbo', fuel: 'Fuel system', diff: 'Diff', tyres: 'Tyres', clutch: 'Clutch', gearbox: 'Gearbox', nitrous: 'Nitrous', weight: 'Weight' };
const DRAG_UP_NOTE = { engine: '+7% power', turbo: '+8% power', fuel: '+2.5% power, beats the heat', diff: 'Puts power down', gearbox: 'Faster shifts', tyres: 'More grip', clutch: 'Cleaner launch', nitrous: 'Bigger shot', weight: '-3.5% weight' };
const DRAG_COST = { engine: 120, turbo: 150, fuel: 110, diff: 95, tyres: 90, clutch: 80, gearbox: 100, nitrous: 180, weight: 100 };
const DRAG_MAX = 5;
/* Part tiers: every upgrade level has a tier name in the parts shop. */
const DRAG_TIER = ['Stock', 'Street', 'Sport', 'Race', 'Pro', 'Elite'];
const DRAG_TIER_COL = ['#6b6b72', '#9a9aa2', '#f2f2f2', '#2f7bff', '#d9a441', '#ff4fa3'];
/* Nitrous timing in the tune shop. Button means you fire it yourself. */
const DRAG_NOS_MODES = [{ id: 'manual', name: 'Button' }, { id: 'launch', name: 'On launch' }, { id: 'g2', name: 'Into 2nd' }, { id: 'g3', name: 'Into 3rd' }];
/* Driver ranks from skill points. */
const DRAG_RANKS = [{ xp: 0, name: 'Rookie' }, { xp: 150, name: 'Club racer' }, { xp: 400, name: 'Bracket racer' }, { xp: 900, name: 'Sportsman' }, { xp: 1800, name: 'Pro stock' }, { xp: 3500, name: 'Elite' }, { xp: 6000, name: 'Strip legend' }];
function dragRank(xp) { let i = 0; DRAG_RANKS.forEach((r, k) => { if (xp >= r.xp) i = k; }); return { i, name: DRAG_RANKS[i].name, at: DRAG_RANKS[i].xp, next: DRAG_RANKS[i + 1] ? DRAG_RANKS[i + 1].xp : 0 }; }
/* Setup sheet per car: tyre pressure, boost, launch limiter rpm and nitrous timing. */
function dragCleanSlot(s, car) {
  if (!s || typeof s !== 'object') return null;
  return { setup: dragCleanSetup(s.setup, car), final: Math.max(-3, Math.min(3, s.final | 0)), gearAdj: Array.from({ length: car.gears }, (_, i) => Array.isArray(s.gearAdj) ? Math.max(-3, Math.min(3, s.gearAdj[i] | 0)) : 0), at: +s.at || 0 };
}
function dragCleanSetup(t, car) {
  t = t && typeof t === 'object' ? t : {};
  const n = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+v || 0)));
  const ls = +t.ls || 0;
  return { tp: n(t.tp, -3, 3), boost: n(t.boost, -2, 2), ls: ls ? Math.max(2500, Math.min(car.red - 300, Math.round(ls / 250) * 250)) : 0, nos: DRAG_NOS_MODES.some(m => m.id === t.nos) ? t.nos : 'manual' };
}
const DRAG_STORY = [
  { ch: 1, title: 'Friday Night Industrial', intro: 'Word is there are races behind the industrial estate. Bring whatever you drive.' },
  { ch: 2, title: 'Test and Tune Night', intro: 'You made noise on the street. Now it is a real strip with real timing slips and faster cars.' },
  { ch: 3, title: 'Grudge Night Finals', intro: 'Invite only. The fastest cars in the state and one champion at the end.' },
  { ch: 4, title: 'Interstate Shootout', intro: 'Word travels. Crews from every state want a shot at the new GOAT, and they all brought trailers.' },
  { ch: 5, title: 'The Nationals', intro: 'One weekend, the best in the country, and a name nobody has beaten in ten years: The Legend.' },
  { ch: 6, title: 'Zero Hour', intro: 'After the Nationals a message lands. A time, a pin on a closed runway and one word: Zero. Nobody knows who drives it. Nobody hears it coming.' }
];
/* Story ladder. lvl is the stage on every part. pink marks bosses you can race again for pink slips. */
const DRAG_RIVALS = [
  { id: 'shaz', track: 'estate', talk: [['them', 'New face. You bring that Daily all by yourself?'], ['you', 'Line up and find out.'], ['them', 'Ha. Loser buys the chips.']], ch: 1, name: 'Shaz', car: 'daily', lvl: 0, rt: [0.3, 0.42], shift: 0.86, shiftT: 0.42, purse: 300, where: 'Industrial estate, Friday night', intro: 'Shaz runs the Friday meet. Stock Daily, big mouth.', win: 'Shaz: Fine. You can come back next week.', lose: 'Shaz: Is that thing even out of first gear?' },
  { id: 'mitch', track: 'estate', talk: [['them', 'Drove three hours for this. Do not waste my fuel.'], ['you', 'Heavy truck. Bet it launches like a fridge.'], ['them', 'Fridge with four wheel drive, mate.']], ch: 1, name: 'Mitch', car: '4x4', lvl: 1, rt: [0.28, 0.38], shift: 0.9, shiftT: 0.4, purse: 450, where: 'Back road out past the servo', intro: 'Mitch drove the farm truck in for this. It is heavy, but it hooks.', win: 'Mitch: Righto. Shout you a pie.', lose: 'Mitch: Four wheel drive, mate. Look it up.' },
  { id: 'tran', track: 'eighth', talk: [['them', 'Eighth mile tonight. Short and brutal.'], ['you', 'Short suits me.'], ['them', 'Launch control says otherwise.']], ch: 1, name: 'Tran', car: 'hatch', lvl: 0, rt: [0.28, 0.38], shift: 0.9, shiftT: 0.36, purse: 650, where: 'Car park behind the cinemas', intro: 'Tran has launch control and a lot of opinions about it.', win: 'Tran: My launch control was off. Probably.', lose: 'Tran: Small car, big launch.' },
  { id: 'bazza', track: 'estate', talk: [['them', 'This is my estate. Win and you get a ticket to the real strip.'], ['you', 'And if I lose?'], ['them', 'You buy me a new set of tyres. Again.']], ch: 1, name: 'Bazza', car: 'ute', lvl: 0, rt: [0.24, 0.32], shift: 0.92, shiftT: 0.34, purse: 1000, boss: true, pink: true, where: 'Back of the industrial estate', intro: 'Bazza runs this estate. Beat him and you get a ticket to the strip.', win: 'Bazza: Fair dinkum. Take the ticket. See you at the strip.', lose: 'Bazza: That is the sound of a V8, champ.' },
  { id: 'sasha', track: 'day', talk: [['them', 'Hot day. Track is sticky, air is thin. Read your slip after.'], ['you', 'I read them for fun.'], ['them', 'Good. You will need to.']], ch: 2, name: 'Sasha', car: 'performance', lvl: 1, rt: [0.23, 0.31], shift: 0.91, shiftT: 0.32, purse: 1100, where: 'Test and tune night, lane two', intro: 'Sasha reads timing slips for fun. The clocks do not lie out here.', win: 'Sasha: Nice slip. Frame it.', lose: 'Sasha: Read your slip and try again.' },
  { id: 'kenji', track: 'city', talk: [['them', 'I heard you shift like a grandma.'], ['you', 'Your turbo still spooling from last week?'], ['them', 'It is always spooling. That is the point.']], ch: 2, name: 'Kenji', car: 'jdm', lvl: 1, rt: [0.2, 0.28], shift: 0.94, shiftT: 0.3, purse: 1400, where: 'City night strip, closed streets after midnight', intro: 'Kenji spools it on the line under the neon. Do not wait for the turbo.', win: 'Kenji: You shifted better than me. Rare.', lose: 'Kenji: Boost is a beautiful thing.' },
  { id: 'dee', track: 'eighth', talk: [['them', 'Eighth mile shootout. Nobody passes me after sixty foot.'], ['you', 'Then I will be ahead at sixty foot.'], ['them', 'Cute.']], ch: 2, name: 'Dee', car: 'performance', lvl: 3, rt: [0.17, 0.24], shift: 0.95, shiftT: 0.28, purse: 1800, where: 'Test and tune night, top ten shootout', intro: 'Dee has not lost on this strip all year.', win: 'Dee: Okay. You are the real deal.', lose: 'Dee: Practise your sixty foot.' },
  { id: 'doc', track: 'day', talk: [['them', 'I built half the cars here. Including the one you beat last week.'], ['you', 'Then you know what is coming.'], ['them', 'Win and I will sell you something special.']], ch: 2, name: 'The Doctor', car: 'jdm', lvl: 3, rt: [0.15, 0.22], shift: 0.96, shiftT: 0.26, purse: 2600, boss: true, pink: true, where: 'Test and tune night, the final pair', intro: 'The Doctor builds the fastest cars on this strip. Beat the Doctor and the Hypercar goes on sale.', win: 'The Doctor: Impressive. Finals are next. Do not embarrass me.', lose: 'The Doctor: Diagnosis: too slow.' },
  { id: 'rocco', track: 'wet', talk: [['them', 'Wet track.'], ['you', 'That all you got?'], ['them', 'No replacement for displacement.']], ch: 3, name: 'Rocco', car: 'muscle', lvl: 3, rt: [0.15, 0.22], shift: 0.95, shiftT: 0.26, purse: 3500, where: 'Finals night, round one', intro: 'Rocco only ever says one thing. No replacement for displacement.', win: 'Rocco: ...', lose: 'Rocco: No replacement for displacement.' },
  { id: 'vee', track: 'day', talk: [['them', 'Daytime finals. Mind the heat haze.'], ['you', 'Nice trailer.'], ['them', 'Nice tow rope, you will need one.']], ch: 3, name: 'Vee', car: 'supercar', lvl: 2, rt: [0.14, 0.2], shift: 0.96, shiftT: 0.24, purse: 5500, where: 'Finals night, quarter final', intro: 'Vee arrived on a trailer. That is never a good sign.', win: 'Vee: I will be ordering more parts.', lose: 'Vee: Trailer queen? Trailer winner.' },
  { id: 'ghost', track: 'wet', talk: [['them', '...'], ['you', 'Not a talker?'], ['them', 'Rain is my friend.']], ch: 3, name: 'Ghost', car: 'supercar', lvl: 3, rt: [0.13, 0.18], shift: 0.97, shiftT: 0.22, purse: 9000, where: 'Finals night, semi final', intro: 'Nobody knows who Ghost is. Nobody has beaten Ghost either.', win: 'Ghost: ...respect.', lose: 'Ghost: ...' },
  { id: 'goat', track: 'night', talk: [['them', 'Everyone wants the crown. Nobody wants the work.'], ['you', 'I did the work. All eleven of them.'], ['them', 'Then come and take it. If you can.']], ch: 3, name: 'The GOAT', car: 'hyper', lvl: 3, nos: true, rt: [0.12, 0.17], shift: 0.97, shiftT: 0.2, purse: 12000, boss: true, pink: true, where: 'Finals night, the championship', intro: 'Every champion gets dethroned one day. The GOAT says not today.', win: 'The GOAT: You are the GOAT now. Wear it well.', lose: 'The GOAT: Still the GOAT. Run it back any time.' },
  { id: 'marlo', track: 'wet', talk: [['them', 'Came down from Queensland for this. It rains there too, you know.'], ['you', 'Then you will feel right at home losing in it.'], ['them', 'Big talk for someone on cold tyres.']], ch: 4, name: 'Marlo', car: 'supercar', lvl: 4, rt: [0.13, 0.18], shift: 0.97, shiftT: 0.21, purse: 4000, where: 'Interstate shootout, wet heat', intro: 'Marlo drove down from Queensland in the rain and loved every minute.', win: 'Marlo: Fair enough. Drinks are on me.', lose: 'Marlo: Rain or shine, mate.' },
  { id: 'priya', track: 'eighth', talk: [['them', 'Eighth mile. I only need half the track.'], ['you', 'I only need the first sixty foot.'], ['them', 'We will see who blinks on the tree.']], ch: 4, name: 'Priya', car: 'hyper', lvl: 3, rt: [0.12, 0.16], shift: 0.97, shiftT: 0.2, purse: 5000, where: 'Interstate shootout, eighth mile sprint', intro: 'Priya is the quickest leaver in Victoria. Watch the tree, not her car.', win: 'Priya: You left on me. Nobody leaves on me.', lose: 'Priya: Blink and it is over.' },
  { id: 'tank', track: 'air', talk: [['them', 'Old airstrip. Longest shutdown in the state. I need every metre of it.'], ['you', 'To stop, or to find the brakes?'], ['them', 'Both. Worth every litre.']], ch: 4, name: 'Tank', car: 'muscle', lvl: 4, nos: true, rt: [0.12, 0.17], shift: 0.97, shiftT: 0.2, purse: 6000, where: 'Interstate shootout, airstrip at dusk', intro: 'Tank has more nitrous than sense. Both bottles are full.', win: 'Tank: Gonna need a bigger bottle.', lose: 'Tank: Cubic inches, baby.' },
  { id: 'king', track: 'night', talk: [['them', 'They call you the GOAT. Cute. Out west they call me King.'], ['you', 'Crowns come off.'], ['them', 'Not this one. Lights are on, step up.']], ch: 4, name: 'The King', car: 'hyper', lvl: 4, ups: { engine: 4, turbo: 3, tyres: 3 }, nos: true, rt: [0.11, 0.15], shift: 0.975, shiftT: 0.19, purse: 10000, boss: true, pink: true, where: 'Interstate shootout, the final', intro: 'The King has never lost on home soil. This is his soil now.', win: 'The King: Take the crown. Nationals are next, and The Legend is waiting.', lose: 'The King: Bow next time.' },
  { id: 'nova', track: 'eighth', talk: [['them', 'Nationals rookie? Stay in your lane. Literally.'], ['you', 'I like my lane. It is the fast one.'], ['them', 'Eighth mile. Do not blink.']], ch: 5, name: 'Nova', car: 'supercar', lvl: 4, ups: { engine: 5, turbo: 3, tyres: 3 }, nos: true, rt: [0.12, 0.16], shift: 0.97, shiftT: 0.2, purse: 7000, where: 'The Nationals, round one', intro: 'Nova has won more eighth mile titles than anyone alive.', win: 'Nova: Rookie of the year, then.', lose: 'Nova: Back to the qualifiers.' },
  { id: 'reign', track: 'wet', talk: [['them', 'Wet nationals. Half the field went home.'], ['you', 'I stayed.'], ['them', 'Brave. Or slow. Let us find out.']], ch: 5, name: 'Reign', car: 'hyper', lvl: 4, ups: { engine: 5, turbo: 3, tyres: 3 }, nos: true, rt: [0.11, 0.15], shift: 0.975, shiftT: 0.19, purse: 8000, where: 'The Nationals, wet semi final', intro: 'Reign is perfect in the rain. Feather it or watch the tail lights.', win: 'Reign: The rain picked you. Respect it.', lose: 'Reign: Too much right foot.' },
  { id: 'spectre', track: 'day', talk: [['them', 'You beat Ghost? I taught Ghost.'], ['you', 'Then you taught a good loser.'], ['them', 'Hot day. Hot tyres. Hot temper. Go.']], ch: 5, name: 'Spectre', car: 'hyper', lvl: 4, ups: { engine: 4, turbo: 3, tyres: 3 }, rt: [0.1, 0.14], shift: 0.98, shiftT: 0.18, purse: 9000, where: 'The Nationals, day final qualifier', intro: 'Spectre taught Ghost everything. Including how to win.', win: 'Spectre: ...the student wins.', lose: 'Spectre: Lesson over.' },
  { id: 'legend', track: 'night', talk: [['them', 'Ten years nobody has beaten me. I remember every one of them trying.'], ['you', 'Remember this one.'], ['them', 'I will. Last race of the night. Make it count.']], ch: 5, name: 'The Legend', car: 'hyper', lvl: 4, ups: { engine: 4, turbo: 4, tyres: 3 }, nos: true, rt: [0.1, 0.14], shift: 0.98, shiftT: 0.18, purse: 20000, boss: true, pink: true, where: 'The Nationals, the final pair', intro: 'The Legend. Ten years unbeaten. One race to change that.', win: 'The Legend: Ten years. Somebody had to do it. It might as well be you.', lose: 'The Legend: Ten years and one more night.' },
  { id: 'zero', track: 'night', cine: 'Four motors. No exhaust. No mercy.', talk: [['them', 'You beat a legend. Legends are made of petrol and noise.'], ['you', 'And you?'], ['them', 'Silence. You will not hear me pass you.']], ch: 6, name: 'Zero', car: 'apex', lvl: 3, ups: { engine: 4, turbo: 0, tyres: 3 }, nos: false, rt: [0.1, 0.14], shift: 0.99, shiftT: 0.12, purse: 30000, boss: true, pink: true, where: 'Midnight, a closed runway', intro: 'Zero. Four electric motors, instant torque and no sound at all. The last race.', win: 'Zero: I heard you that time. Every metre of it.', lose: 'Zero: Silence. As promised.' }
];
const DRAG_GOAT_AT = DRAG_RIVALS.findIndex(r => r.id === 'goat') + 1;
const DRAG_HYPER_AT = DRAG_RIVALS.findIndex(r => r.id === 'doc') + 1;
/* Salt week: a story side event on the salt lake half mile. Three rivals, opens once The GOAT is beaten. Beat Old Salt Ray to buy the Lakester. */
/* Nitro night: the Funny Car side event (Story tab). Opens once you own a Funny Car, Funny Cars only, three passes on the night quarter.
   Beat The Burner and his colours (the Nitro night livery) unlock for every car. */
const DRAG_NITRO_SIDE = [
  { id: 'sparks', track: 'night', name: 'Sparks', car: 'funny', lvl: 1, rt: [0.22, 0.32], shift: 0.93, shiftT: 0.32, purse: 9000, where: 'Nitro night, the pits', intro: 'Sparks runs a Funny Car on a shoestring. The body is held on with pins and a lot of hope.', talk: [['them', 'First nitro night? Keep your eyes open when it lights up. Everyone shuts them the first time.'], ['you', 'Eyes open. Got it.'], ['them', 'And do not breathe near the headers.']], win: 'Sparks: Mate, the whole grandstand felt that one.', lose: 'Sparks: Shoestring beats big budget. Tell your mates.' },
  { id: 'kowalski', track: 'night', name: 'Vee Kowalski', car: 'funny', lvl: 3, rt: [0.18, 0.28], shift: 0.95, shiftT: 0.28, purse: 14000, where: 'Nitro night, the staging lanes', intro: 'Vee Kowalski tunes her own clutch between rounds. Three Nitro night titles and a jacket covered in patches.', talk: [['them', 'Funny Cars do not forgive. One wrong shift and you are a passenger.'], ['you', 'Then I will not make a wrong shift.'], ['them', 'Everybody says that. Let us see.']], win: 'Vee: Clean. The Burner saw that, by the way.', lose: 'Vee: You were a passenger.' },
  { id: 'burner', track: 'night', name: 'The Burner', car: 'funny', lvl: 4, boss: true, rt: [0.15, 0.24], shift: 0.97, shiftT: 0.24, purse: 25000, where: 'Nitro night, the final', cine: 'Header flames up to the light towers. Nobody has beaten him on his own night.', intro: 'The Burner has won every Nitro night since it started. He lights the night up and leaves before the smoke clears.', talk: [['them', 'You have got the car. Have you got the nerve?'], ['you', 'Light it up and find out.'], ['them', 'Nobody walks away from my night with the trophy.']], win: 'The Burner: Take the colours. You earned them tonight.', lose: 'The Burner: My night. Always my night.' }
];
/* Market day: the joke side event for the small trucks (Story tab). Opens once you own a Mini Truck or Kei Van, those two only, three races behind the estate with a tray full of watermelons. Beat The Kei King for the hubcap crown. */
const DRAG_MARKET_SIDE = [
  { id: 'phil', track: 'estate', name: 'Fruit Shop Phil', car: 'keivan', lvl: 2, rt: [0.24, 0.36], shift: 0.92, shiftT: 0.36, purse: 900, where: 'Market day, the loading dock', intro: 'Fruit Shop Phil does the markets every Saturday in a Kei Van full of bananas. He has never once been on time.', talk: [['them', 'You the new one with the brick on wheels? Loser carries the pumpkins.'], ['you', 'I have got watermelons in the tray. Heavier.'], ['them', 'Then you had better win.']], win: 'Phil: The bananas are bruised. Worth it.', lose: 'Phil: Pumpkins are by the gate. Off you go.' },
  { id: 'nonna', track: 'estate', name: 'Nonna Rosa', car: 'kei', lvl: 3, rt: [0.2, 0.32], shift: 0.94, shiftT: 0.32, purse: 1400, where: 'Market day, the car park', intro: 'Nonna Rosa has driven the same Mini Truck to the market for thirty years. Tomatoes in the tray, foot flat to the floor.', talk: [['them', 'In my day we raced for the best stall.'], ['you', 'And now?'], ['them', 'Now we race for the best stall. Get in.']], win: 'Nonna Rosa: Fine. Take the stall by the coffee van.', lose: 'Nonna Rosa: Thirty years. Nobody beats Nonna.' },
  { id: 'keiking', track: 'estate', name: 'The Kei King', car: 'kei', lvl: 5, boss: true, rt: [0.17, 0.27], shift: 0.96, shiftT: 0.28, purse: 2500, where: 'Market day, after close', cine: 'Forty Mini Trucks, one lane and a crown made out of a hubcap.', intro: 'The Kei King runs the biggest kei truck club on the coast. His tray is polished and so is his launch.', talk: [['them', 'Every Mini Truck on the coast answers to me.'], ['you', 'Not this one.'], ['them', 'Then race me for the hubcap crown.']], win: 'The Kei King: Long live the new king. Wear the hubcap with pride.', lose: 'The Kei King: Kneel. Then go home.' }
];
/* round 60: The Kei King wants his crown back every Saturday */
const DRAG_MARKET_WEEK = Object.assign({}, DRAG_MARKET_SIDE[2], { lvl: 5, rt: [0.15, 0.24], shift: 0.97, shiftT: 0.26, purse: 5000, weekly: true, cine: '', where: 'Market day, Saturday rematch', intro: 'The Kei King is back behind the markets every Saturday with a fresh tray of watermelons and a borrowed crown. Win the Saturday rematch for the full purse.', talk: [['them', 'That crown was on loan. I want it back.'], ['you', 'Come and get it.'], ['them', 'Same time every Saturday until I do.']], win: 'The Kei King: Long live the new king. Again.', lose: 'The Kei King: The crown comes home with me this week.' });
/* Club side events (round 50 on): one shared shape for small side events tied to one or two cars.
   Saved per club in garage.clubs[key] (0 to 3), scenes seen once (garage.seen['club-' + key + '-' + id]). Pick kind 'club' with pick.club = key. */
const DRAG_CLUBS = [
  { key: 'show', name: 'Show and shine', cars: ['hardtop'], only: 'Aussie Hardtops only', badge: 'bestshow', trophy: 'Show and shine best in show',
    lock: 'Locked. Buy an Aussie Hardtop to get a spot on the show lawn.',
    blurb: 'Aussie Hardtops only. Polish it on the lawn in the morning, race it down the coast strip at sunset. Beat The Colonel for best in show.',
    done: 'Best in show is yours and the trophy is on your shelf. Rematch anyone after the show.',
    note: 'A flyer tucked into the door seal, all brown and orange: SEVENTIES SHOW AND SHINE. Polish it in the morning, race it at sunset. Hardtops only. Flares optional.',
    finale: 'Fifty seventies cars on the lawn and the judges in safari suits. The Colonel pulls his hardtop off the lawn and onto the strip. Every camera on the coast turns around. The best in show trophy goes on the shelf in Career.',
    title: 'Best in show',
    rivals: [
      { id: 'disco', track: 'coast', name: 'Disco Dave', car: 'hardtop', lvl: 2, rt: [0.24, 0.36], shift: 0.92, shiftT: 0.36, purse: 1600, where: 'Show and shine, the lawn', intro: 'Disco Dave has a mirror ball hanging off the mirror and a hardtop the colour of a mandarin.', talk: [['them', 'Nice hardtop. Shame about the colour.'], ['you', 'It is the factory colour.'], ['them', 'So is mine. Mine is better. Line up.']], win: 'Disco Dave: Groovy. You can park next to me any time.', lose: 'Disco Dave: Keep on trucking, friend.' },
      { id: 'velour', track: 'coast', name: 'Shazza Velour', car: 'touring', lvl: 3, rt: [0.2, 0.32], shift: 0.94, shiftT: 0.32, purse: 2200, where: 'Show and shine, the car park', intro: 'Shazza Velour has velour seats, a velour wheel cover and a Mountain Sedan that has never lost on the coast strip.', talk: [['them', 'You know the judges give points for the seats?'], ['you', 'Mine are vinyl.'], ['them', 'Then you had better be quick, love.']], win: 'Shazza Velour: Not bad for vinyl. Not bad at all.', lose: 'Shazza Velour: Velour wins again. It always does.' },
      { id: 'colonel', track: 'coast', name: 'The Colonel', car: 'hardtop', lvl: 4, boss: true, rt: [0.17, 0.27], shift: 0.93, shiftT: 0.33, purse: 4000, where: 'Show and shine, sunset', cine: 'Fifty seventies cars, one strip at sunset and a judge with a clipboard.', intro: 'The Colonel bought his hardtop new in 1974 and keeps the receipt framed in the boot. Best in show eleven years running.', talk: [['them', 'Fifty years I have owned this car. Never been beaten on this strip.'], ['you', 'Every streak ends.'], ['them', 'Not on my lawn, son.']], win: 'The Colonel: Fifty years. Well driven. The trophy is yours.', lose: 'The Colonel: Fifty years and one more. Come back next show.' }
    ] },
  { key: 'muster', name: 'Ute muster', cars: ['rotute', 'ute'], only: 'Rotary Utes and V8 Utes only', badge: 'muster', trophy: 'Ute muster golden bullbar',
    lock: 'Locked. Buy a Rotary Ute or a V8 Ute to get through the gate.',
    blurb: 'Utes only. Three races down a dirt strip in the muster paddock, rotaries against V8s. Beat The Buzz for the golden bullbar.',
    done: 'The golden bullbar is on your shelf. Rematch anyone in the paddock.',
    note: 'A sticker on the back window you did not put there: UTE MUSTER. One paddock, two thousand utes and a dirt strip down the middle. Utes only, rotary or V8.',
    finale: 'Two thousand utes honk at once and the paddock goes quiet after. The Buzz unbolts a gold painted bullbar off the stage and hands it over. The golden bullbar goes on the shelf in Career.',
    title: 'Muster champion',
    rivals: [
      { id: 'jacko', track: 'outback', name: 'Jacko', car: 'ute', lvl: 2, rt: [0.24, 0.36], shift: 0.92, shiftT: 0.36, purse: 1500, where: 'Ute muster, the paddock', intro: 'Jacko came for the ute muster and stayed for the drag strip. His V8 Ute has a dog box on the back and a dog in it.', talk: [['them', 'Rotary or V8? Pick a side, mate.'], ['you', 'I pick the one that wins.'], ['them', 'Ha. The dog says you are dreaming.']], win: 'Jacko: Fair go, that was quick. The dog likes you now.', lose: 'Jacko: The dog called it. Have a sausage on us.' },
      { id: 'kylie', track: 'outback', name: 'Kylie Spanner', car: 'rotute', lvl: 3, rt: [0.2, 0.32], shift: 0.94, shiftT: 0.32, purse: 2000, where: 'Ute muster, the workshop tent', intro: 'Kylie Spanner builds rotaries in a shed behind the muster grounds. Her Rotary Ute screams all the way to nine thousand.', talk: [['them', 'Hear that? Nine grand and climbing.'], ['you', 'Sounds like a swarm of bees.'], ['them', 'Angry bees. Get in the lane.']], win: 'Kylie Spanner: Rebuild time. Worth it.', lose: 'Kylie Spanner: Bzzzz. Off you go.' },
      { id: 'buzz', track: 'outback', name: 'The Buzz', car: 'rotute', lvl: 4, boss: true, rt: [0.17, 0.27], shift: 0.93, shiftT: 0.33, purse: 3500, where: 'Ute muster, the main paddock', cine: 'Two thousand utes, one dirt strip and a golden bullbar on a stage.', intro: 'The Buzz has won the muster drags six years straight in a bridgeported Rotary Ute you can hear from the highway.', talk: [['them', 'They call me The Buzz. You will hear me before you see me.'], ['you', 'Then I will see you in the mirror.'], ['them', 'Big talk for a muster first timer.']], win: 'The Buzz: Six years. Somebody had to do it. The bullbar is yours.', lose: 'The Buzz: Seven years. Thanks for coming.' }
    ] }
];
DRAG_CLUBS.push({ key: 'parcel', name: 'Parcel run', cars: ['keivan'], only: 'Kei Vans only', badge: 'parcel', trophy: 'Parcel run golden parcel',
  lock: 'Locked. Buy a Kei Van to get a courier run.',
  blurb: 'Kei Vans only. Three late night courier races through the city with a roof rack full of parcels. Beat The Dispatcher for the golden parcel.',
  done: 'The golden parcel is on your shelf. Rematch any courier in the city.',
  note: 'A card through the sliding door: PARCEL RUN. Midnight, the city strip, last drop of the night wins. Kei Vans only. Signature required.',
  finale: 'Every courier van in the city flashes its hazards down the strip. The Dispatcher hands over a parcel wrapped in gold tape with your name on it. Signed, sealed, delivered. The golden parcel goes on the shelf in Career.',
  title: 'Signed for',
  rivals: [
    { id: 'sue', track: 'city', name: 'Speedy Sue', car: 'keivan', lvl: 2, rt: [0.24, 0.36], shift: 0.92, shiftT: 0.36, purse: 1000, where: 'Parcel run, the loading bay', intro: 'Speedy Sue has done the city run for nine years and never once left a card that says sorry we missed you.', talk: [['them', 'New courier? You will not last the week.'], ['you', 'I only need to last a quarter mile.'], ['them', 'Ha. Sign here and line up.']], win: 'Speedy Sue: Delivered. Not bad, rookie.', lose: 'Speedy Sue: Sorry we missed you. Card is in the mailbox.' },
    { id: 'vanman', track: 'city', name: 'Van Man Dan', car: 'kei', lvl: 3, rt: [0.2, 0.32], shift: 0.94, shiftT: 0.32, purse: 1500, where: 'Parcel run, under the overpass', intro: 'Van Man Dan swapped his van for a Mini Truck because it is lighter. He still calls it the van.', talk: [['them', 'It is a van, mate. A very open van.'], ['you', 'It is a truck.'], ['them', 'It is quick. That is what it is.']], win: 'Van Man Dan: Fine. It is a truck. A slow truck.', lose: 'Van Man Dan: The van wins again.' },
    { id: 'dispatch', track: 'city', name: 'The Dispatcher', car: 'keivan', lvl: 4, boss: true, rt: [0.17, 0.27], shift: 0.93, shiftT: 0.33, purse: 2600, where: 'Parcel run, midnight', cine: 'Midnight, neon on wet glass and one last parcel on the rack.', intro: 'The Dispatcher runs every courier in the city from a Kei Van with three radios and no sleep.', talk: [['them', 'Every van in this city answers to my radio.'], ['you', 'Mine does not have a radio.'], ['them', 'Then you will not hear me coming.']], win: 'The Dispatcher: Delivered on time. First time anyone has. The golden parcel is yours.', lose: 'The Dispatcher: Late. Again. Back of the queue.' }
  ] });
/* round 54: club rematch rows. The boss comes back every week or every year, a bit sharper, for a bigger purse.
   The first win gives a trophy, later wins count up; a second win in the same week or year pays the 30% rematch rate. */
const DRAG_CLUB_AGAIN = {
  show: { every: 'week', label: 'Sunday rematch', lvl: 4, rt: [0.14, 0.23], shift: 0.96, shiftT: 0.28, purse: 6000, trophy: 'Show and shine Sunday rematch', where: 'Show and shine, Sunday', intro: 'The Colonel is back on the lawn every Sunday with a fresh coat of wax and the receipt in the boot. Win the Sunday rematch for the full purse.', talk: [['them', 'Sunday show. Same lawn. I polished it twice this week.'], ['you', 'I polished mine three times.'], ['them', 'We will see about that, son.']], win: 'The Colonel: Well driven again. Same time next Sunday.', lose: 'The Colonel: The lawn is mine this week.' },
  muster: { every: 'year', label: 'Yearly muster', lvl: 4, rt: [0.14, 0.23], shift: 0.96, shiftT: 0.28, purse: 7000, trophy: 'Ute muster', where: 'Ute muster, a year on', intro: 'The Buzz is back for the yearly muster with a fresh port job and new mud flaps. Win it for the muster trophy of the year.', talk: [['them', 'One muster a year. One shot at getting the bullbar back.'], ['you', 'It looks good on my shelf.'], ['them', 'Not for long, mate.']], win: 'The Buzz: Again. Fair dinkum, you can drive a ute.', lose: 'The Buzz: The bullbar comes home with me this year.' },
  parcel: { every: 'week', label: 'Friday rematch', lvl: 4, rt: [0.14, 0.23], shift: 0.96, shiftT: 0.28, purse: 4500, trophy: 'Parcel run Friday rematch', where: 'Parcel run, Friday night', intro: 'The Dispatcher has a new route every Friday night and one parcel that has to beat you there. Win the Friday rematch for the full purse.', talk: [['them', 'New route, new parcel. Sign here if you think you can beat it.'], ['you', 'Hand me the pen.'], ['them', 'Last drop of the night wins.']], win: 'The Dispatcher: Delivered. Again. Next Friday, then.', lose: 'The Dispatcher: Return to sender.' }
};
function dragClubAgain(c) { const b = c.rivals[c.rivals.length - 1], a = DRAG_CLUB_AGAIN[c.key]; return a ? Object.assign({}, b, a, { again: a.every, boss: true, cine: '' }) : null; }
/* the period a rematch belongs to: the ISO week for weekly rows, the year for yearly rows */
function dragClubPeriod(every, d) { d = d ? new Date(d) : new Date(); return every === 'year' ? String(d.getFullYear()) : dragWeek(d); }
function dragClubAgainLoad(d, num) { const o = {}; Object.keys(DRAG_CLUB_AGAIN).forEach(k => { const v = d && typeof d === 'object' ? d[k] : null; o[k] = num ? Math.max(0, v | 0) : typeof v === 'string' ? v.slice(0, 8) : ''; }); return o; }
/* round 56: Show and shine judging. Three judges score paint, livery and plate out of 10 before the race; each point over 18 adds 2% to the purse.
   The judges' mood moves each score by up to half a point a day (same for everyone on that day). */
const DRAG_POLISH_70S = ['#D9822B', '#8B5A2B', '#E0B12E', '#4F7A2E', '#B5651D', '#C2452D', '#E07B24', '#F2C23A', '#5A3A1E'];
function dragPolish(row, carId, day) {
  const spec = dragSpec(carId), mood = k => ((dragHash('imdrivn-polish-' + day + '-' + carId + '-' + k) % 3) - 1) * 0.5;
  const paintUp = (row.paint || '').toUpperCase(), seventy = DRAG_POLISH_70S.includes(paintUp);
  const paint = (row.wax ? 1.5 : 0) + 6 + (paintUp !== (spec.color || '').toUpperCase() ? 1.5 : 0) + (seventy ? 2 : 0) + mood('p');
  const liv = row.livery || 'none', livS = ['hockey', 'strobe', 'gtsill', 'sev'].includes(liv) ? 9.5 : ['retro', 'pin', 'stripes', 'side', 'split', 'oldskool'].includes(liv) ? 8 : liv === 'none' ? 5.5 : 7;
  const livery = livS + (row.livCol ? 0.5 : 0) + (row.chrome ? 1 : 0) + mood('l');
  const plate = (row.chrome ? 1 : 0) + 6 + (row.plate ? 2.5 : 0) + (row.pfont && row.pfont !== 'italic' ? 0.5 : 0) + mood('n');
  const cl = v => Math.max(1, Math.min(10, Math.round(v * 2) / 2)), s = [cl(paint), cl(livery), cl(plate)], total = s[0] + s[1] + s[2];
  return { scores: s, total, bonus: Math.max(0, Math.round((total - 18) * 2)) };
}
/* round 59: a dog box with a kelpie for the utes, bought once per car in the Garage */
const DRAG_DOG_CARS = ['ute', 'rotute'], DRAG_DOG_PRICE = 300;
/* round 66: Show and shine polish shop, bought once per car: wax lifts the paint score 1.5, chrome trim lifts livery and plate 1 each */
const DRAG_WAX_PRICE = 250, DRAG_CHROME_PRICE = 450;
/* round 61: Gasser reunion (Gassers and Blown Panel Vans, Hot day 1/4) and round 62: Bush bash (4x4s and Rally cars, Outback 1/4) */
DRAG_CLUBS.push({ key: 'reunion', name: 'Gasser reunion', cars: ['gasser', 'panelvan'], only: 'Gassers and Blown Panel Vans only', badge: 'reunion', trophy: 'Gasser reunion chrome blower',
  lock: 'Locked. Buy a Gasser or a Blown Panel Van to get a pit pass.',
  blurb: 'Gassers and blown vans only. Nose up, blowers whining and the old crew in the stands. Beat Big Kev for the chrome blower.',
  done: 'The chrome blower is on your shelf. Rematch anyone in the old pits.',
  note: 'A photocopied flyer with a drawing of a Gasser on it: GASSER REUNION. The old strip, one day only. Straight axles, blowers and vans with murals welcome. No slicks narrower than your head.',
  finale: 'The old crew stand up in the bleachers, the ones who raced here before the houses went up. Big Kev unbolts the chrome blower off his own engine and hands it over. The chrome blower goes on the shelf in Career.',
  title: 'Blower club',
  rivals: [
    { id: 'smokey', track: 'day', name: 'Smokey Joe', car: 'gasser', lvl: 2, rt: [0.24, 0.36], shift: 0.92, shiftT: 0.36, purse: 1800, where: 'Gasser reunion, the old pits', intro: 'Smokey Joe built his Gasser in 1968 and has not changed the oil since. You can find him by the smoke.', talk: [['them', 'You know what a straight axle is, kid?'], ['you', 'The thing that makes it wheelstand.'], ['them', 'Ha. Good answer. Line up.']], win: 'Smokey Joe: Ha. I need a new clutch. And new lungs.', lose: 'Smokey Joe: Fifty years and still the quickest in the pits.' },
    { id: 'mural', track: 'day', name: 'Mural Mick', car: 'panelvan', paint: '#1F2A5C', liv: 'wizard', lvl: 3, rt: [0.2, 0.32], shift: 0.94, shiftT: 0.32, purse: 2400, where: 'Gasser reunion, the van lines', intro: 'Mural Mick has a wizard fighting a dragon airbrushed down both sides of his Panel Van. The blower has its own mural too.', talk: [['them', 'Like the wizard?'], ['you', 'Is he winning?'], ['them', 'Always. Same as me.']], win: 'Mural Mick: The wizard lost. First time ever.', lose: 'Mural Mick: The wizard wins again. He always does.' },
    { id: 'bigkev', track: 'day', name: 'Big Kev', car: 'gasser', paint: '#B3121B', liv: 'oldskool', lvl: 4, boss: true, rt: [0.17, 0.27], shift: 0.93, shiftT: 0.33, purse: 4200, where: 'Gasser reunion, the last pass', cine: 'Every blower in the pits whines at once. Big Kev rolls out with his front wheels a foot off the ground.', intro: 'Big Kev ran this strip in the seventies and still holds the Gasser record on the old timing board. He drove here from the farm with the Gasser on a trailer older than you.', talk: [['them', 'Last time I lost here, there was no grandstand.'], ['you', 'Then it is about time.'], ['them', 'Ha. Wheels up, then.']], win: 'Big Kev: Well, I will be. Take the blower. You earned it.', lose: 'Big Kev: Still the king of the old strip.' }
  ] });
DRAG_CLUBS.push({ key: 'bush', name: 'Bush bash', cars: ['4x4', 'rally'], only: '4x4s and Rally Hatches only', badge: 'bushbash', trophy: 'Bush bash red dust cup',
  lock: 'Locked. Buy a 4x4 or a Rally Hatch to get on the station.',
  blurb: '4x4s and Rally Hatches only. Three runs down a red dirt strip on a cattle station. Beat The Bunyip for the red dust cup.',
  done: 'The red dust cup is on your shelf. Rematch anyone on the station.',
  note: 'A note pinned to a fence post with a fencing staple: BUSH BASH. Red dirt, one strip, mind the cattle. 4x4s and Rally Hatches only. BYO swag.',
  finale: 'The whole station turns up in the back of a cattle truck. The Bunyip shakes your hand without taking his gloves off and hands over a cup full of red dust. The red dust cup goes on the shelf in Career.',
  title: 'Bush basher',
  rivals: [
    { id: 'murray', track: 'outback', name: 'Muddy Murray', car: '4x4', lvl: 2, rt: [0.24, 0.36], shift: 0.92, shiftT: 0.36, purse: 1300, where: 'Bush bash, the stock yards', intro: 'Muddy Murray runs the station and has never washed his 4x4. There is a calf in the back seat. He says it is fine.', talk: [['them', 'Mind the calf.'], ['you', 'Is it coming with us?'], ['them', 'She always does.']], win: 'Muddy Murray: Fair go. Even the calf is impressed.', lose: 'Muddy Murray: Red dirt is home turf, mate.' },
    { id: 'raelene', track: 'outback', name: 'Rally Raelene', car: 'rally', lvl: 3, rt: [0.2, 0.32], shift: 0.94, shiftT: 0.32, purse: 1900, where: 'Bush bash, the dry creek', intro: 'Rally Raelene did three outback rallies on gravel and won two. She reckons the third one did not count because a kangaroo ate her map.', talk: [['them', 'Ever raced on dirt?'], ['you', 'Not like this.'], ['them', 'Then hold on to something.']], win: 'Rally Raelene: Good line. You did not lift once.', lose: 'Rally Raelene: Dirt is a different sport, love.' },
    { id: 'bunyip', track: 'outback', name: 'The Bunyip', car: 'rally', lvl: 4, boss: true, rt: [0.17, 0.27], shift: 0.93, shiftT: 0.33, purse: 3600, where: 'Bush bash, sundown', cine: 'Sundown on the station. A cloud of red dust rolls in off the plain and a Rally Hatch drives out of it with no headlights.', intro: 'Nobody has seen The Bunyip out of his helmet. Some say he lives out past the dam. Some say he is the station owner’s nan.', talk: [['them', '...'], ['you', 'Do you talk?'], ['them', 'Only when I lose.']], win: 'The Bunyip: Fine. I talk now. Good drive.', lose: 'The Bunyip: ...' }
  ] });
DRAG_CLUB_AGAIN.reunion = { every: 'year', label: 'Yearly reunion', lvl: 4, rt: [0.14, 0.23], shift: 0.96, shiftT: 0.28, purse: 7500, trophy: 'Gasser reunion', where: 'Gasser reunion, a year on', intro: 'Big Kev is back for the yearly reunion with a bigger blower and a new set of tyres older than his first set. Win it for the reunion trophy of the year.', talk: [['them', 'One reunion a year. The blower comes home this time.'], ['you', 'It looks good on my shelf.'], ['them', 'Ha. Wheels up.']], win: 'Big Kev: Two in a row. The old crew will talk about this one.', lose: 'Big Kev: The blower comes home with me this year.' };
DRAG_CLUB_AGAIN.bush = { every: 'week', label: 'Sunday muster run', lvl: 4, rt: [0.14, 0.23], shift: 0.96, shiftT: 0.28, purse: 5500, trophy: 'Bush bash Sunday run', where: 'Bush bash, Sunday', intro: 'The Bunyip comes back every Sunday after the cattle are in. Nobody knows where he goes in between. Win the Sunday run for the full purse.', talk: [['them', '...'], ['you', 'Same as last week, then.'], ['them', '...']], win: 'The Bunyip: Again. Fine. Good drive.', lose: 'The Bunyip: ...' };
function dragClub(key) { return DRAG_CLUBS.find(c => c.key === key) || DRAG_CLUBS[0]; }
function dragClubsLoad(d) { const o = {}; DRAG_CLUBS.forEach(c => { o[c.key] = d && typeof d === 'object' ? Math.max(0, Math.min(c.rivals.length, d[c.key] | 0)) : 0; }); return o; }

/* Nitro night weekly rematch: once Nitro night is won, The Burner comes back every week, sharper off the line. First win each week pays the full purse. */
const DRAG_NITRO_WEEK = Object.assign({}, DRAG_NITRO_SIDE[2], { lvl: 4, rt: [0.12, 0.2], shift: 0.98, shiftT: 0.22, purse: 12000, weekly: true, cine: '', talk: [['them', 'You took my colours. I want them back every week until I get them.'], ['you', 'Same time next week, then.'], ['them', 'Bring a fire extinguisher.']], where: 'Nitro night, the weekly rematch', intro: 'The Burner is back under the lights with a fresh clutch pack and a grudge. Win the weekly rematch for the full purse.', win: 'The Burner: Again? Fine. Next week I bring more nitro.', lose: 'The Burner: My night. Like I said.' });
const DRAG_SALT_AT = DRAG_RIVALS.findIndex(r => r.id === 'goat') + 1;
const DRAG_SALT_SIDE = [
  { id: 'dusty', track: 'salt', name: 'Dusty', car: 'muscle', lvl: 4, nos: true, rt: [0.24, 0.36], shift: 0.93, shiftT: 0.36, purse: 2500, where: 'Pit row, salt lake camp', intro: 'Dusty has camped on the salt every speed week for twenty years. Muscle car, swag in the boot.', talk: [['them', 'First speed week? Bring water, sunscreen and a spare set of nerves.'], ['you', 'Brought a car. That count?'], ['them', 'Half a mile out here. Your engine will tell you if it counts.']], win: 'Dusty: Good pass. Come find me at the barbie tonight.', lose: 'Dusty: The salt does not care how loud you are.' },
  { id: 'ingrid', track: 'salt', name: 'Ingrid', car: 'wagon', lvl: 5, nos: true, rt: [0.2, 0.32], shift: 0.95, shiftT: 0.3, purse: 3500, where: 'Salt lake, day three', intro: 'Ingrid drove her Super Wagon across the Nullarbor to be here. All wheel drive, all business.', talk: [['them', 'Two thousand kilometres to get here. I am not driving home slow.'], ['you', 'Nice wagon. Room for a trophy in the back?'], ['them', 'Plenty. Just not yours.']], win: 'Ingrid: Fine. The trophy rides in your car. Ray will want a word.', lose: 'Ingrid: Long drive home for you.' },
  { id: 'ray', track: 'salt', name: 'Old Salt Ray', car: 'lakester', lvl: 4, boss: true, nos: true, rt: [0.18, 0.28], shift: 0.97, shiftT: 0.28, purse: 6000, where: 'Salt lake, the last morning', cine: 'Forty years on the salt. One record he never gave back.', intro: 'Old Salt Ray built his Lakester in a shearing shed. It still holds the camp record.', talk: [['them', 'Kids come out here every year with big power and short gears.'], ['you', 'And?'], ['them', 'And the half mile sends them home. Show me something new.']], win: 'Ray: Well, I will be. Take her plans and build your own. The Lakester is yours to buy.', lose: 'Ray: The salt rewards patience. Come back with taller gears.' }
];
/* Salt week yearly rematch: once Salt week is won, Ray comes back every calendar year, sharper off the line and on the shifts. Win it for a Salt week trophy on the Career shelf. */
const DRAG_SALT_YEAR = Object.assign({}, DRAG_SALT_SIDE[2], { lvl: 4, nos: true, rt: [0.14, 0.22], shift: 0.98, shiftT: 0.24, purse: 8000, yearly: true, cine: '', talk: [['them', 'Same salt, same wind, new engine. Let us see if last year was luck.'], ['you', 'Only one way to find out.']], where: 'Salt lake, a year on', intro: 'Old Salt Ray is back with a rebuilt Lakester and a grudge. Win the yearly rematch for the Salt week trophy.', win: 'Ray: Fair and square. The trophy is yours for the year.', lose: 'Ray: The record stays at my camp this year.' });
/* '2026-12-15' to '15 Dec' for boards (dates stay ISO in the save) */
function dragNiceDay(d) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? (+m[3]) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][(+m[2] - 1) % 12] : String(d || ''); }
const DRAG_PAINTS = ['#2F7BFF', '#E5242B', '#D9A441', '#F2F2F2', '#111114', '#19A34A', '#FF8A1F', '#8E5BFF', '#19A3A3', '#FF4FA3', '#FFD23F', '#7A1D2B', '#5C6670', '#0E2A5C', '#B9F227', '#C7A27A'];
const DRAG_LIVERIES = [{ id: 'none', name: 'Clean', price: 0 }, { id: 'side', name: 'Side stripe', price: 150 }, { id: 'stripes', name: 'Twin stripes', price: 200 }, { id: 'number', name: 'Race number', price: 250 }, { id: 'checker', name: 'Chequered', price: 300 }, { id: 'flames', name: 'Flames', price: 400 }, { id: 'imdrivn', name: 'IM DRIVN works', price: 600 }, { id: 'split', name: 'Two tone', price: 250 }, { id: 'pin', name: 'Pinstripes', price: 300 }, { id: 'retro', name: 'Retro bands', price: 300 }, { id: 'sunset', name: 'Sunset fade', price: 350 }, { id: 'carbon', name: 'Carbon', price: 450 }, { id: 'gold', name: 'Gold leaf', price: 600 }, { id: 'volt', name: 'Volt lines', price: 500 }, { id: 'hoop', name: 'Endurance hoop', price: 350 }, { id: 'claw', name: 'Claw marks', price: 350 }, { id: 'hockey', name: '70s Hockey stick', price: 350 }, { id: 'strobe', name: '70s Strobe', price: 350 }, { id: 'gtsill', name: '70s GT sill', price: 300 }, { id: 'neon', name: 'Neon run', price: 0, reward: 'neonLiv', lock: 'Beat Raven' }, { id: 'nitro', name: 'Nitro night', price: 0, reward: 'nitroLiv', lock: 'Win Nitro night' }, { id: 'sev', name: 'Seventies sunrise', price: 0, reward: 'sevLiv', lock: 'Win Seventies week' }, { id: 'oldskool', name: 'Old school lettering', price: 0, reward: 'letLiv', lock: 'Win the yearly reunion' }, { id: 'wizard', name: 'Wizard mural', price: 0, reward: 'wizLiv', lock: 'Beat Mural Mick' }];

/* Tyre smoke colours: bought once per car, shows in the burnout box and on wheelspin. */
const DRAG_SMOKE = [{ id: 'white', name: 'White', rgb: '200,200,205', price: 0 }, { id: 'red', name: 'Red', rgb: '229,60,60', price: 250 }, { id: 'blue', name: 'Blue', rgb: '80,140,255', price: 250 }, { id: 'gold', name: 'Gold', rgb: '217,164,65', price: 250 }, { id: 'pink', name: 'Pink', rgb: '255,90,170', price: 250 }, { id: 'green', name: 'Green', rgb: '60,200,110', price: 250 }, { id: 'purple', name: 'Purple', rgb: '150,100,255', price: 250 }];
/* the last colour is gold neon: locked until you beat Raven's rematch */
const DRAG_RAVEN_GOLD = '#FFD54A';
const DRAG_LIV_COLS = ['', '#F2F2F2', '#111114', '#D9A441', '#E5242B', '#2F7BFF', '#19A34A', '#FF8A1F', DRAG_RAVEN_GOLD];
/* Name on the car: lettering styles, free to switch. {s} is the font size in pixels. */
const DRAG_PLATE_FONTS = [{ id: 'italic', name: 'Race italic', font: 'italic 800 {s}px Inter, system-ui, sans-serif' }, { id: 'block', name: 'Block', font: '900 {s}px Inter, system-ui, sans-serif', sp: 0.04 }, { id: 'script', name: 'Script', font: 'italic 700 {s}px Georgia, "Times New Roman", serif', k: 1.15 }, { id: 'mono', name: 'Stencil', font: '700 {s}px "Courier New", Courier, monospace', k: 1.1 }, { id: 'wide', name: 'Wide', font: '800 {s}px Inter, system-ui, sans-serif', sp: 0.3, k: 0.9 }];
/* Lettering size (S is the old size, M is the new default, L fills the door) and colour ('' follows the livery) */
const DRAG_PLATE_SIZES = [{ id: 's', name: 'Small', k: 1 }, { id: 'm', name: 'Medium', k: 1.5 }, { id: 'l', name: 'Large', k: 2.1 }];
const DRAG_PLATE_COLS = ['', '#F2F2F2', '#111114', '#D9A441', '#E5242B', '#3FE0FF', '#FF3FA4'];
function dragPlate(v) { return typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/ +/g, ' ').trim().slice(0, 8) : ''; }

function dragGarage() {
  let data = null;
  try { data = JSON.parse(localStorage.getItem(DRAG_KEY) || 'null'); } catch (e) { data = null; }
  if (!data || typeof data !== 'object') data = null;
  const cars = {};
  DRAG_CARS.forEach(car => {
    const prev = data && data.cars && data.cars[car.id];
    const upgrades = {};
    DRAG_UPS.forEach(key => {
      const n = prev && prev.upgrades && prev.upgrades[key] > 0 ? prev.upgrades[key] | 0 : 0;
      upgrades[key] = Math.max(0, Math.min(DRAG_MAX, n));
    });
    const owned = car.id === 'daily' || !!(prev && (prev.owned === true || (prev.owned == null && data && car.id === data.selected)));
    const best = prev && prev.best > 0 ? +prev.best : 0;
    const paint = prev && /^#[0-9A-Fa-f]{6}$/.test(prev.paint || '') ? prev.paint : car.color;
    const livery = prev && DRAG_LIVERIES.some(l => l.id === prev.livery) ? prev.livery : 'none';
    const final = prev && prev.final ? Math.max(-3, Math.min(3, prev.final | 0)) : 0;
    const first = prev && prev.first ? Math.max(-2, Math.min(2, prev.first | 0)) : 0;
    const gearAdj = Array.from({ length: car.gears }, (_, i) => prev && Array.isArray(prev.gearAdj) ? Math.max(-3, Math.min(3, prev.gearAdj[i] | 0)) : 0);
    let first2 = first;
    if (first2 && !(prev && Array.isArray(prev.gearAdj))) { gearAdj[0] = Math.max(-3, Math.min(3, Math.round(first2 * 1.5))); first2 = 0; }
    const bests = prev && prev.bests && typeof prev.bests === 'object' ? prev.bests : {};
    const bestRt = prev && prev.bestRt > 0 ? +prev.bestRt : 0;
    const livOwn = ['none'].concat(prev && Array.isArray(prev.livOwn) ? prev.livOwn.filter(x => x !== 'none' && DRAG_LIVERIES.some(l => l.id === x)) : []).concat(livery !== 'none' && !(prev && Array.isArray(prev.livOwn) && prev.livOwn.includes(livery)) ? [livery] : []);
    const plate = dragPlate(prev && prev.plate), pfont = prev && DRAG_PLATE_FONTS.some(f => f.id === prev.pfont) ? prev.pfont : 'italic', psize = prev && DRAG_PLATE_SIZES.some(z => z.id === prev.psize) ? prev.psize : 'm', pcol = prev && DRAG_PLATE_COLS.includes(prev.pcol) ? prev.pcol : '';
    const livCol = prev && DRAG_LIV_COLS.includes(prev.livCol) ? prev.livCol : '';
    const smokeOwn = ['white'].concat(prev && Array.isArray(prev.smokeOwn) ? prev.smokeOwn.filter(x => x !== 'white' && DRAG_SMOKE.some(s => s.id === x)) : []);
    const smoke = prev && smokeOwn.includes(prev.smoke) ? prev.smoke : 'white';
    const dog = !!(prev && prev.dog && DRAG_DOG_CARS.includes(car.id)), dogOwn = dog || !!(prev && prev.dogOwn && DRAG_DOG_CARS.includes(car.id));
    const wax = !!(prev && prev.wax), chrome = !!(prev && prev.chrome);
    cars[car.id] = { id: car.id, owned, dog, dogOwn, wax, chrome, upgrades, best, bestRt, paint, livery, livOwn, plate, pfont, psize, pcol, livCol, smoke, smokeOwn, final, first: first2, gearAdj, bests, races: prev && prev.races | 0 || 0, wins: prev && prev.wins | 0 || 0, b60: prev && prev.b60 > 0 ? +prev.b60 : 0, btrap: prev && prev.btrap > 0 ? +prev.btrap : 0, bo: prev && +prev.bo > 0 ? Math.min(30, +prev.bo) : 0, vmax: prev && +prev.vmax > 0 ? Math.min(600, Math.round(+prev.vmax)) : 0, hist: prev && Array.isArray(prev.hist) ? prev.hist.filter(v => Array.isArray(v) && typeof v[0] === 'string' && v[1] > 0 && v[1] < 60).slice(-16) : [], setup: dragCleanSetup(prev && prev.setup, car), slots: { A: dragCleanSlot(prev && prev.slots && prev.slots.A, car), B: dragCleanSlot(prev && prev.slots && prev.slots.B, car) } };
  });
  const selected = data && cars[data.selected] && cars[data.selected].owned ? data.selected : 'daily';
  const trans = data && data.trans === 'auto' ? 'auto' : 'manual';
  const story = data && data.story && data.story.beaten > 0 ? Math.min(DRAG_RIVALS.length, data.story.beaten | 0) : 0;
  const stats = data && data.stats ? data.stats : {};
  return {
    v: 3,
    cash: data && data.cash > 0 ? data.cash | 0 : 0,
    selected, trans, cars,
    story: { beaten: story },
    stats: { races: stats.races | 0, wins: stats.wins | 0, reds: stats.reds | 0, perfects: stats.perfects | 0, earned: stats.earned | 0, dist: +stats.dist || 0, top: +stats.top || 0, best60: +stats.best60 || 0, burnouts: stats.burnouts | 0, photo: stats.photo | 0 },
    sound: !!(data && data.sound),
    daily: data && data.daily && typeof data.daily.day === 'string' ? { day: data.daily.day, won: !!data.daily.won, tries: data.daily.tries | 0 } : { day: '', won: false, tries: 0 },
    pinks: data && data.pinks && typeof data.pinks === 'object' ? data.pinks : {},
    badges: data && data.badges && typeof data.badges === 'object' ? data.badges : {},
    pro: !!(data && data.pro),
    track: data && DRAG_TRACKS.some(t => t.id === data.track) ? data.track : 'night',
    seen: data && data.seen && typeof data.seen === 'object' ? data.seen : {},
    seenHelp: !!(data && data.seenHelp),
    cup: data && data.cup && data.cup.rival && Array.isArray(data.cup.tracks) ? data.cup : null,
    cups: data && data.cups | 0 || 0,
    ev: data && data.ev && typeof data.ev === 'object' ? data.ev : {},
    trophies: data && Array.isArray(data.trophies) ? data.trophies.slice(0, 200) : [],
    skill: (() => { const k = data && data.skill && typeof data.skill === 'object' ? data.skill : {}; const arr = (a, m) => Array.isArray(a) ? a.filter(x => typeof x === 'string' && x.length === 1).slice(-m) : []; return { xp: Math.max(0, k.xp | 0), l: arr(k.l, 20), s: arr(k.s, 60), bestRating: Math.max(0, Math.min(100, +k.bestRating || 0)) }; })(),
    ladder: data && data.ladder && Array.isArray(data.ladder.rivals) && data.ladder.rivals.length === 3 && Array.isArray(data.ladder.field) ? data.ladder : null,
    ladders: data && data.ladders | 0 || 0,
    champ: data && data.champ && Array.isArray(data.champ.field) && data.champ.field.length === 3 && Array.isArray(data.champ.pts) && data.champ.pts.length === 4 && data.champ.round >= 0 && data.champ.round < 6 ? data.champ : null,
    champs: data && data.champs | 0 || 0,
    champRun: data && data.champRun | 0 || 0,
    streetWins: data && data.streetWins | 0 || 0, streetStake: data && [0, 500, 1500, 5000].includes(data.streetStake | 0) ? data.streetStake | 0 : 0,
    midnight: data && data.midnight && Array.isArray(data.midnight.rivals) && data.midnight.rivals.length === 3 && (data.midnight.round | 0) >= 0 && (data.midnight.round | 0) < 3 ? data.midnight : null,
    saltSide: data ? Math.max(0, Math.min(3, data.saltSide | 0)) : 0, saltYear: data && data.saltYear | 0 || 0, nitroSide: data ? Math.max(0, Math.min(3, data.nitroSide | 0)) : 0, nitroLiv: !!(data && data.nitroLiv), nitroWeek: data && typeof data.nitroWeek === 'string' ? data.nitroWeek.slice(0, 8) : '', nitroWeeks: data && data.nitroWeeks | 0 || 0, marketSide: data ? Math.max(0, Math.min(3, data.marketSide | 0)) : 0, marketWeek: data && typeof data.marketWeek === 'string' ? data.marketWeek.slice(0, 8) : '', marketWeeks: data && data.marketWeeks | 0 || 0, clubs: dragClubsLoad(data && data.clubs), clubAgain: dragClubAgainLoad(data && data.clubAgain), clubAgainN: dragClubAgainLoad(data && data.clubAgainN, true), sevLiv: !!(data && data.sevLiv), letLiv: !!(data && data.letLiv), wizLiv: !!(data && (data.wizLiv || (data.clubs && (data.clubs.reunion | 0) >= 2))), midnights: data && data.midnights | 0 || 0, rollWins: data && data.rollWins | 0 || 0, boTrio: !!(data && data.boTrio),
    neonLiv: !!(data && data.neonLiv), ravenGold: !!(data && data.ravenGold), ravenRe: data && data.ravenRe | 0 || 0, flagRt: data && +data.flagRt > 0 ? +(+data.flagRt).toFixed(3) : 0,
    boBest: data && +data.boBest > 0 ? Math.min(30, +data.boBest) : 0, boRuns: data && data.boRuns | 0 || 0, boBazza: data && data.boBazza | 0 || 0, boBoss: { bazza: Math.max(data && data.boBoss && data.boBoss.bazza | 0 || 0, data && data.boBazza | 0 || 0), doc: data && data.boBoss && data.boBoss.doc | 0 || 0, goat: data && data.boBoss && data.boBoss.goat | 0 || 0 },
    boDay: data && typeof data.boDay === 'string' ? data.boDay.slice(0, 10) : '',
    speedTop: data && Array.isArray(data.speedTop) ? data.speedTop.filter(v => Array.isArray(v) && +v[0] > 0 && +v[0] <= 600 && typeof v[1] === 'string' && DRAG_CARS.some(c => c.id === v[1]) && typeof v[2] === 'string').map(v => [Math.round(+v[0]), v[1], v[2].slice(0, 10)]).sort((a, b) => b[0] - a[0]).slice(0, 5) : [],
    boTop: data && Array.isArray(data.boTop) ? data.boTop.filter(v => Array.isArray(v) && +v[0] > 0 && +v[0] <= 30 && typeof v[1] === 'string' && DRAG_CARS.some(c => c.id === v[1]) && typeof v[2] === 'string').map(v => [+v[0], v[1], v[2].slice(0, 10)]).sort((a, b) => b[0] - a[0]).slice(0, 5) : [],
    champSeries: data && DRAG_SERIES.some(s => s.id === data.champSeries) ? data.champSeries : 'open',
    jobs: data && data.jobs && typeof data.jobs.day === 'string' && data.jobs.prog && typeof data.jobs.prog === 'object' ? { day: data.jobs.day, prog: data.jobs.prog, done: data.jobs.done && typeof data.jobs.done === 'object' ? data.jobs.done : {}, all: !!data.jobs.all } : { day: '', prog: {}, done: {}, all: false },
    streak: data && data.streak && typeof data.streak.last === 'string' ? { last: data.streak.last, n: data.streak.n | 0, best: data.streak.best | 0 } : { last: '', n: 0, best: 0 },
    recent: data && Array.isArray(data.recent) ? data.recent.filter(x => typeof x === 'string').slice(-8) : [],
    bracket: { dial: data && data.bracket && data.bracket.dial > 3 && data.bracket.dial < 40 ? Math.round(data.bracket.dial * 100) / 100 : 0, wins: data && data.bracket ? data.bracket.wins | 0 : 0 }
  };
}
/* Daily jobs: three small goals a day from this pool, the same for everyone on that date. */
const DRAG_JOBS = [
  { id: 'perfects', n: [4, 8], text: n => 'Hit ' + n + ' perfect shifts', pay: 350 },
  { id: 'wins', n: [2, 4], text: n => 'Win ' + n + ' races', pay: 400 },
  { id: 'launch', n: [1, 2], text: n => 'Nail ' + (n > 1 ? n + ' perfect launches' : 'a perfect launch'), pay: 300 },
  { id: 'tree', n: [1, 1], text: () => 'React under 0.100s on the tree', pay: 450 },
  { id: 'bracket', n: [1, 2], text: n => 'Win ' + (n > 1 ? n + ' bracket races' : 'a bracket race'), pay: 450 },
  { id: 'wet', n: [1, 1], text: () => 'Win on the wet night quarter', pay: 400 },
  { id: 'eighth', n: [1, 2], text: n => 'Win ' + (n > 1 ? n + ' eighth mile races' : 'an eighth mile race'), pay: 350 },
  { id: 'nos', n: [1, 2], text: n => 'Win ' + (n > 1 ? n + ' races' : 'a race') + ' on nitrous', pay: 350 },
  { id: 'clean', n: [3, 5], text: n => 'Run ' + n + ' clean passes (no red, no DNF)', pay: 250 },
  { id: 'rating', n: [1, 1], text: () => 'Score a 95% driver rating', pay: 450 },
  { id: 'champ', n: [1, 2], text: n => 'Race ' + (n > 1 ? n + ' championship rounds' : 'a championship round'), pay: 400 },
  { id: 'estate', n: [1, 2], text: n => 'Win ' + (n > 1 ? n + ' races' : 'a race') + ' on the industrial estate', pay: 350 },
  { id: 'city', n: [1, 2], text: n => 'Win ' + (n > 1 ? n + ' races' : 'a race') + ' on the city night strip', pay: 350 },
  { id: 'air', n: [1, 2], text: n => 'Win ' + (n > 1 ? n + ' races' : 'a race') + ' on the airstrip', pay: 350 },
  { id: 'salt', n: [1, 1], text: () => 'Win a race on the salt lake', pay: 450 },
  { id: 'burnout', n: [1, 1], text: () => 'Score 20 or more in the burnout contest', pay: 400 },
  { id: 'saltwk', n: [1, 1], text: () => 'Win a Salt week race or rematch (Story tab)', pay: 600, salt: true },
  { id: 'market', n: [1, 1], text: () => 'Get the watermelons to market: win a Market day race or rematch (Story tab)', pay: 450, market: true },
  { id: 'parcel', n: [1, 1], text: () => 'Sign for a parcel: win a Parcel run race or rematch (Story tab)', pay: 450, club: 'parcel' },
  { id: 'muster', n: [1, 1], text: () => 'Round up the utes: win a Ute muster race or rematch (Story tab)', pay: 450, club: 'muster' },
  { id: 'reunion', n: [1, 1], text: () => 'Blow the dust off the blower: win a Gasser reunion race or rematch (Story tab)', pay: 500, club: 'reunion' },
  { id: 'bush', n: [1, 1], text: () => 'Kick up the red dust: win a Bush bash race or rematch (Story tab)', pay: 450, club: 'bush' }
];
/* 'bo' in a series is a burnout round on the industrial estate: a third of the judges score out of 30 is your points. Never the last round. */
/* Burnout battles: chapter bosses side by side in the box. lo to hi is their score range out of 30. */
const DRAG_BO_BOSSES = [
  { id: 'bazza', ch: 1, lo: 18, hi: 24, pay: 1500, again: 400, badge: 'bazzabo', lead: 'Bazza parks his ute in the box next to you and reckons nobody on his estate can out-smoke it.', win: 'He is already blaming the tyres.', lose: 'He is already telling everyone at the chip shop.' },
  { id: 'doc', ch: 2, lo: 21, hi: 27, pay: 3000, again: 800, badge: 'docbo', lead: 'The Doctor brings a car he built for one job: making smoke. He has notes on your last burnout.', win: 'He writes something in his notebook and walks off.', lose: 'He hands you a printout of where you went wrong.' },
  { id: 'goat', ch: 3, lo: 23, hi: 28.5, pay: 5000, again: 1200, badge: 'goatbo', lead: 'The GOAT does not do burnouts for fun. Tonight he does one for the crowd, and for you.', win: 'The crowd turns its back on him for the first time.', lose: 'The crowd chants his name and the smoke has not even cleared.' }
];
/* street style races (flag start on the city strip, no burnout box): single street races and the midnight run */
function dragIsStreet(k) { return k === 'street' || k === 'midnight'; }
/* roll race on the airstrip: both cars rolling at 60 km/h, three horn blasts, go on the third */
const DRAG_ROLL_V = 60 / 3.6;
function dragIsRoll(k) { return k === 'roll'; }
/* no burnout box: street races, midnight runs and roll races */
function dragNoBox(k) { return dragIsStreet(k) || dragIsRoll(k); }
/* cruising gear at 60 km/h: the lowest gear that keeps the revs under 72% of redline */
function dragRollGear(s) { let g = 1; while (g < s.gears && dragRpmFor(s, DRAG_ROLL_V, g) > s.red * 0.72) g++; return g; }
/* set a car up for a rolling start: rolling at 60 km/h in its cruising gear, short of the line by the time to go */
function dragRollSet(car, toGo) { car.roll = DRAG_ROLL_V; car.speed = DRAG_ROLL_V; car.gear = dragRollGear(car.spec); car.rpm = dragRpmFor(car.spec, DRAG_ROLL_V, car.gear); car.dist = -DRAG_ROLL_V * toGo; car.heat = Math.max(car.heat, 0.75); }
function dragBoBoss(id) { return DRAG_BO_BOSSES.find(b => b.id === id) || DRAG_BO_BOSSES[0]; }
function dragBoPts(score) { return Math.max(0, Math.min(10, Math.round((+score || 0) / 3))); }
const DRAG_CHAMP_TRACKS = ['day', 'wet', 'night', 'coast', 'outback', 'night'];
/* Championship series. Class series only let in certain cars, the field drives the same class, and the purse is a bit bigger. */
const DRAG_SERIES = [
  { id: 'open', name: 'Open series', short: 'Open', cars: null, pay: 1, tracks: DRAG_CHAMP_TRACKS, blurb: 'Any car you own. Day, wet, night, coast and outback, with a double points night final.' },
  { id: 'street', name: 'Street series', short: 'Street', cars: ['daily', '4x4', 'hatch', 'rotary', 'rotute', 'ute', 'rally'], pay: 1.25, tracks: ['estate', 'eighth', 'bo', 'wet', 'coast', 'night'], blurb: 'Cars you could drive to work. It opens on the industrial estate, then an eighth sprint, a burnout round where the judges score becomes points, a wet round, the coast and a night final.' },
  { id: 'old', name: 'Old school series', short: 'Old school', cars: ['ute', 'hardtop', 'touring', 'panelvan', 'gasser', 'muscle', 'promod'], pay: 1.3, tracks: ['night', 'day', 'outback', 'air', 'coast', 'night'], blurb: 'Big cubes, blowers and wheelie bars. Hot day and red dirt test the tyres, then a shootout on the old airstrip.' },
  { id: 'import', name: 'Import series', short: 'Import', cars: ['kei', 'keivan', 'hatch', 'rotary', 'rotute', 'performance', 'jdm', 'wagon'], pay: 1.25, tracks: ['coast', 'city', 'wet', 'eighth', 'day', 'night'], blurb: 'Turbos, rotaries and fast estates. Starts on the Gold Coast at sunset, then a neon round in the city.' },
  { id: 'speed', name: 'Top speed series', short: 'Top speed', cars: ['muscle', 'wagon', 'supercar', 'hyper', 'lakester', 'promod', 'apex', 'funny'], pay: 1.35, tracks: ['air', 'salt', 'night', 'salt', 'air', 'salt'], blurb: 'Long runs for big power. Two airstrip rounds and three half miles on the salt lake, with a double points final on the salt.' },
  { id: 'awd', name: 'All wheel drive series', short: 'AWD', cars: ['4x4', 'rally', 'wagon', 'supercar', 'hyper'], pay: 1.25, tracks: ['wet', 'outback', 'air', 'day', 'coast', 'night'], blurb: 'A wet opener, the dusty outback and a run down the airstrip. Grip wins this one.' }
];
function dragSeries(id) { return DRAG_SERIES.find(s => s.id === id) || DRAG_SERIES[0]; }
/* salt: Salt week is open for this player, so the Salt week job can come up (it never does before The GOAT is beaten) */
/* market: Market day is open (the player owns a Mini Truck or a Kei Van), so the Market day job can come up */
/* clubs: keys of the club side events open for this player (round 53: Parcel run and Ute muster jobs only come up when that club is open) */
function dragJobsFor(day, salt, market, clubs) {
  const rnd = dragRng(dragHash('imdrivn-jobs-' + day)), pool = DRAG_JOBS.filter(j => (salt || !j.salt) && (market || !j.market) && (!j.club || (clubs || []).includes(j.club))), out = [];
  while (out.length < 3) { const j = pool.splice((rnd() * pool.length) | 0, 1)[0]; const n = j.n[0] + Math.floor(rnd() * (j.n[1] - j.n[0] + 1)); out.push({ id: j.id, n, text: j.text(n), pay: j.pay + (n - j.n[0]) * 100 }); }
  return out;
}
function dragSave(data) { try { localStorage.setItem(DRAG_KEY, JSON.stringify(data)); } catch (e) {} }
function dragSpec(id) { return DRAG_CARS.find(car => car.id === id) || DRAG_CARS[0]; }
function dragTier(id) { return Math.max(0, DRAG_CARS.findIndex(car => car.id === id)); }
/* upgrade prices step up by car tier; the round 42 cars (Mini Truck, Aussie Hardtop) are left out of the count so older cars keep their prices */
const DRAG_COST_SKIP = ['kei', 'hardtop', 'keivan', 'rotute'];
function dragCostTier(id) { return Math.max(0, DRAG_CARS.filter(c => c.id === id || !DRAG_COST_SKIP.includes(c.id)).findIndex(c => c.id === id)); }
function dragUpCost(id, key, lvl) { return Math.round(DRAG_COST[key] * (lvl + 1) * (1 + dragCostTier(id) * 0.12) / 10) * 10; }

/* Engine and gearing. Pure functions so the physics can be tested outside the page. */
/* fall is how hard the torque drops past 70% of the redline: big low revving engines fall hard and want an earlier shift. */
function dragTorqueShape(x, fall) {
  let f = x <= 0.7 ? 0.62 + 0.38 * Math.sin(Math.PI * Math.max(0, x) / 1.4) : 1 - (fall || 1.15) * Math.pow(x - 0.7, 1.5);
  if (x < 0.14) f *= Math.max(0.15, x / 0.14);
  return Math.max(0, f);
}
function dragTune(id, saved) {
  const base = dragSpec(id);
  const u = saved && saved.upgrades ? saved.upgrades : {};
  const su = saved && saved.setup ? dragCleanSetup(saved.setup, base) : dragCleanSetup(null, base);
  const boost = Math.max(-2, Math.min((u.turbo || 0) >= 3 ? 2 : (u.turbo || 0) >= 1 ? 1 : 0, su.boost));
  const hp = base.hp * (1 + (u.engine || 0) * 0.07 + (u.turbo || 0) * 0.08 + (u.fuel || 0) * 0.025) * (1 + boost * 0.035);
  const kg = Math.round(base.kg * (1 - (u.weight || 0) * 0.035));
  const watts = hp * 745.7;
  const radps = base.red * Math.PI / 30;
  let peak = 0;
  for (let i = 1; i <= 100; i++) { const x = i / 100; peak = Math.max(peak, dragTorqueShape(x, base.fall) * x * radps); }
  const torque = watts / peak;
  const eff = 0.86;
  let v = 40;
  const rr = 0.015 * (1 - su.tp * 0.25);
  for (let i = 0; i < 60; i++) v = Math.cbrt(Math.max(1, watts * eff - rr * kg * 9.81 * v) / (0.6 * base.cda));
  const n = base.gears;
  const first = base.drive === 'fwd' ? 3.4 : 3.6;
  const top = n >= 7 ? 0.68 : n === 6 ? 0.76 : 0.86;
  const ratios = [];
  for (let i = 0; i < n; i++) ratios.push(first * Math.pow(top / first, Math.pow(i / (n - 1), 0.82)));
  const f1 = saved && saved.first ? Math.max(-2, Math.min(2, saved.first | 0)) : 0;
  ratios[0] *= 1 + f1 * 0.06;
  const adj = saved && Array.isArray(saved.gearAdj) ? saved.gearAdj : [];
  for (let i = 0; i < n; i++) { const a = Math.max(-3, Math.min(3, adj[i] | 0)); ratios[i] *= 1 + a * 0.04; }
  const wheel = 0.33;
  const fstep = saved && saved.final ? Math.max(-3, Math.min(3, saved.final | 0)) : 0;
  const final = radps * wheel / (v * 1.04 * top) * (1 + fstep * 0.05);
  const share = Math.min(0.99, (base.wbar || (base.drive === 'awd' ? 0.98 : base.drive === 'rwd' ? 0.66 : 0.56)) + (u.diff || 0) * (base.drive === 'awd' ? 0.002 : 0.012));
  const spec = {
    id: base.id, name: base.name, color: saved && saved.paint ? saved.paint : base.color, livery: saved && saved.livery ? saved.livery : 'none', dog: !!(saved && saved.dog && DRAG_DOG_CARS.includes(base.id)), plate: saved && saved.plate || '', pfont: (saved && saved.pfont || 'italic') + '|' + (saved && saved.psize || 'm') + '|' + (saved && saved.pcol || ''), livCol: saved && saved.livCol || '', smoke: (DRAG_SMOKE.find(s => s.id === (saved && saved.smoke)) || DRAG_SMOKE[0]).rgb, body: base.body, gears: n, red: base.red, drive: base.drive,
    hp: Math.round(hp), kg, fall: base.fall || 1.15, cda: base.cda, torque, eff, ratios, final, wheel, vmax: v,
    mu: 1.12 + (base.slick || 0) + (u.tyres || 0) * 0.07, share,
    clutch: u.clutch || 0,
    shiftT: Math.max(0.1, 0.3 - (u.gearbox || 0) * 0.035),
    autoT: (u.gearbox || 0) >= 5 ? 0.11 : Math.max(0.18, 0.45 - (u.gearbox || 0) * 0.035),
    box: (u.gearbox || 0) >= 5 ? 'dct' : (u.gearbox || 0) >= 3 ? 'seq' : 'h', heat: Math.min(1, (u.fuel || 0) * 0.2),
    nitro: u.nitrous || 0,
    ups: { engine: u.engine || 0, turbo: u.turbo || 0, tyres: u.tyres || 0, weight: u.weight || 0 },
    tp: su.tp, rr, boost, lag: boost * 0.12, ls: (u.clutch || 0) >= 2 ? su.ls : 0, nosMode: (u.nitrous || 0) > 0 ? su.nos : 'manual'
  };
  spec.shiftOpt = dragShiftPoints(spec);
  return spec;
}
/* Best upshift rpm per gear: where the pull in the next gear overtakes the pull in this one, or near the limiter. */
function dragShiftPoints(s) {
  const out = [];
  for (let g = 1; g < s.gears; g++) {
    let best = s.red * 0.985;
    for (let r = s.red * 0.55; r <= s.red * 0.985; r += 25) {
      const v = r * Math.PI / 30 * s.wheel / (s.ratios[g - 1] * s.final);
      const r2 = dragRpmFor(s, v, g + 1);
      if (dragDrive(s, Math.max(r2, 1000), g + 1) > dragDrive(s, r, g)) { best = r; break; }
    }
    out.push(Math.round(best));
  }
  return out;
}
function dragRpmFor(spec, speed, gear) { return speed / spec.wheel * spec.ratios[gear - 1] * spec.final * 30 / Math.PI; }
function dragPressureGrip(spec, car) {
  const tp = spec.tp || 0, fade = car ? Math.max(0, 1 - car.speed / 45) : 1;
  let k = 1 - tp * 0.018 * fade;
  if (car && car.track.wet && tp < -1) k -= (-1 - tp) * 0.035;
  return k;
}
function dragTraction(spec, car) { return spec.mu * spec.share * spec.kg * 9.81 * dragPressureGrip(spec, car) * (car ? car.track.grip * dragTyreGrip(car.heat) : 1); }
function dragDrive(spec, rpm, gear, car) { const x = rpm / spec.red; return spec.torque * dragTorqueShape(x, spec.fall) * (1 - (spec.lag || 0) * Math.max(0, 1 - x / 0.6)) * spec.ratios[gear - 1] * spec.final / spec.wheel * spec.eff * (car ? 1 - (1 - car.track.power) * (1 - (spec.heat || 0)) : 1); }
/* Launch window: revs where first gear force is between 0.95x and 1.25x of grip. */
function dragSweet(spec, car) {
  const grip = dragTraction(spec, car);
  let lo = 0, hi = 0;
  for (let r = 1500; r <= spec.red; r += 50) {
    const k = dragDrive(spec, r, 1, car) / grip;
    if (!lo && k >= 0.95) lo = r;
    if (k <= 1.25 + spec.clutch * 0.06) hi = r;
  }
  lo = Math.max(lo || spec.red * 0.45, spec.red * 0.4);
  hi = Math.max(lo + 500, hi);
  return { lo: Math.min(lo, spec.red - 900), hi: Math.min(hi, spec.red - 300) };
}
function dragCar(spec, manual, track, heat) {
  return { spec, track: track || DRAG_TRACKS[0], heat: heat || 0, manual: !!manual, gear: 1, rpm: 900, speed: 0, dist: 0, launched: false, foul: false, reaction: null, launchRpm: 0, clutchRpm: 0, bog: 0, spin: 0, shifting: 0, grind: 0, nos: 0, nosUsed: false, finished: false, et: 0, trap: 0, run: 0, marks: {}, note: '', noteT: 0, perfect: false, shifts: [] };
}
function dragNote(car, text, t) { car.note = text; car.noteT = t || 1.1; }
/* One physics step. input: { gas, shift, launch, nos, down, clutch, kb } with shift, launch, nos and down as one-frame edges.
   kb marks a keyboard shift: those need the clutch held (Space). Touch shifts need the gas lifted instead. */
function dragStep(car, dt, input, clock) {
  const s = car.spec;
  if (car.noteT > 0) car.noteT -= dt;
  if (car.finished) { car.speed = Math.max(0, car.speed - 9 * dt); car.dist += car.speed * dt; car.rpm = Math.max(1200, car.rpm - 3000 * dt); return; }
  if (!car.launched && car.roll) {
    /* rolling start: hold 60 km/h until the third horn; the launch input (shifter tap, clutch let go or Up) is the go.
       Gas does nothing until then, so nobody jumps by revving. Keyboard can drop a gear early with Down. */
    if (input.down && car.manual && car.gear > 1 && dragRpmFor(s, car.roll, car.gear - 1) <= s.red * 0.95) { car.gear -= 1; dragNote(car, 'Downshift', 0.6); }
    car.speed = car.roll; car.rpm = Math.max(1000, dragRpmFor(s, car.speed, car.gear));
    car.dist = car.roll * (clock.now - clock.greenDue);
    if (input.launch) {
      car.launched = true;
      car.reaction = clock.green ? clock.now - clock.green : -(clock.greenDue - clock.now);
      if (!clock.green || car.reaction < 0) car.foul = true;
      /* the clock runs from the third horn, so a late go costs time on the slip */
      car.run = clock.now - clock.greenDue;
      let g = 1; while (g < s.gears && dragRpmFor(s, car.speed, g) > s.red * 0.86) g++;
      if (g < car.gear) { car.gear = g; car.kick = true; }
      car.launchRpm = car.clutchRpm = car.rpm = dragRpmFor(s, car.speed, car.gear);
      car.perfect = !car.foul && car.reaction <= 0.12;
      car.lgrade = car.foul ? 'R' : car.perfect ? 'P' : 'G';
      if (car.perfect) dragNote(car, 'Perfect jump'); else if (!car.foul) dragNote(car, car.kick ? 'Kickdown, gear ' + car.gear : 'Go');
    }
    return;
  }
  if (!car.launched) {
    if (input.gas && s.ls) car.rpm = car.rpm >= s.ls ? s.ls - 120 - Math.random() * 120 : Math.min(s.ls, car.rpm + s.red * 0.95 * dt);
    else if (input.gas) car.rpm = car.rpm >= s.red ? s.red - 350 : Math.min(s.red, car.rpm + s.red * 0.95 * dt);
    else car.rpm = Math.max(900, car.rpm - s.red * 0.55 * dt);
    if (input.launch) {
      car.launched = true;
      car.reaction = clock.green ? clock.now - clock.green : -(clock.greenDue - clock.now);
      if (!clock.green || car.reaction < 0) car.foul = true;
      car.launchRpm = input.gas ? car.rpm : Math.min(car.rpm, 1600);
      car.clutchRpm = car.launchRpm;
      const sweet = dragSweet(s, car);
      if (car.launchRpm < s.red * 0.32) { car.bog = 0.7; dragNote(car, 'Bogged'); }
      else if (car.launchRpm < sweet.lo - 400) { car.bog = 0.35; dragNote(car, 'Soft launch'); }
      else if (car.launchRpm > sweet.hi + 300) { dragNote(car, 'Wheelspin'); }
      car.perfect = !car.foul && car.reaction <= 0.12 && car.launchRpm >= sweet.lo - 400 && car.launchRpm <= sweet.hi + 300;
      car.lgrade = car.foul ? 'R' : car.bog > 0 ? 'B' : car.launchRpm > sweet.hi + 300 ? 'S' : car.perfect ? 'P' : 'G';
      if (car.perfect) dragNote(car, 'Perfect launch');
      else if (!car.foul && car.reaction <= 0.12 && !car.note) dragNote(car, 'Good light');
    }
    return;
  }
  car.run += dt;
  if (car.bog > 0) car.bog -= dt;
  if (car.grind > 0) car.grind -= dt;
  if (car.nos > 0) car.nos -= dt;
  const wheelRpm = dragRpmFor(s, car.speed, car.gear);
  const slipping = car.gear === 1 && car.clutchRpm > wheelRpm + 50;
  if (slipping) car.clutchRpm = Math.max(wheelRpm, car.clutchRpm - (3600 - s.clutch * 260) * dt);
  let rpm = slipping ? car.clutchRpm : wheelRpm;
  const autoNos = s.nitro && !car.nosUsed && ((s.nosMode === 'launch' && car.run > 0.25) || (s.nosMode === 'g2' && car.gear >= 2 && car.shifting <= 0) || (s.nosMode === 'g3' && car.gear >= 3 && car.shifting <= 0));
  if ((input.nos || autoNos) && s.nitro && !car.nosUsed) { car.nosUsed = true; car.nos = 1.6 + s.nitro * 0.35; dragNote(car, 'Nitrous'); }
  /* Shifting. Manual on touch must lift the gas first. Manual on keyboard must hold the clutch. */
  const clutchIn = !!(input.clutch && car.manual);
  const bad = car.manual && s.box === 'h' && (input.kb ? !clutchIn : input.gas && !clutchIn);
  if (input.shift && car.gear < s.gears && car.shifting <= 0) {
    if (bad) {
      car.grind = 0.28;
      dragNote(car, input.kb ? 'Clutch to shift' : 'Lift to shift', 0.9);
    } else {
      car.shifts.push(Math.round(rpm));
      let grade = 'A';
      if (car.manual) {
        const opt = (s.shiftOpt && s.shiftOpt[car.gear - 1]) || s.red * 0.97, dev = (rpm - opt) / s.red;
        grade = Math.abs(dev) <= 0.03 ? 'P' : dev < -0.09 ? 'E' : dev > 0.03 && rpm >= s.red * 0.99 ? 'L' : 'G';
        dragNote(car, grade === 'P' ? 'Perfect shift' : grade === 'G' ? 'Good shift' : grade === 'E' ? 'Early shift' : 'Late shift', 0.7);
      }
      car.grades = (car.grades || []).concat([grade]);
      car.shifting = car.manual ? s.shiftT * (grade === 'P' ? 0.55 : 1) : s.autoT;
      car.gear += 1;
    }
  }
  if (input.down && car.manual && car.gear > 1 && car.shifting <= 0) {
    if (bad) { car.grind = 0.28; dragNote(car, input.kb ? 'Clutch to shift' : 'Lift to shift', 0.9); }
    else if (dragRpmFor(s, car.speed, car.gear - 1) > s.red * 1.03) { car.grind = 0.2; dragNote(car, 'Over rev, too fast to drop a gear', 0.9); }
    else { car.shifts.push(Math.round(rpm)); car.gear -= 1; car.shifting = s.shiftT; car.downs = (car.downs | 0) + 1; dragNote(car, 'Downshift', 0.6); }
  }
  if (!car.manual && !slipping && car.gear < s.gears && car.shifting <= 0 && wheelRpm >= s.red * (car.autoAt || 0.965)) {
    car.shifts.push(Math.round(rpm));
    car.shifting = s.autoT;
    car.gear += 1;
  }
  let force = 0;
  const grip = dragTraction(s, car);
  if (car.shifting > 0) {
    car.shifting -= dt;
  } else if (input.gas && !clutchIn) {
    const limiter = rpm >= s.red && !slipping;
    let drive = limiter ? 0 : dragDrive(s, Math.max(rpm, 1000), car.gear, car);
    if (car.nos > 0) drive += (0.18 + s.nitro * 0.06) * s.hp * 745.7 / Math.max(8, car.speed);
    if (car.bog > 0) drive *= 0.45;
    if (car.grind > 0) drive *= 0.35;
    if (slipping && drive > grip * 1.15) {
      const loss = Math.min(0.4, (drive / grip - 1.15) * 0.7) * (1 - s.clutch * 0.1);
      car.spin = 0.25;
      force = grip * (1 - loss);
    } else {
      car.spin = Math.max(0, car.spin - dt);
      force = Math.min(drive, grip);
    }
    if (limiter && car.manual) car.limiter = (car.limiter || 0) + dt;
  } else {
    force = -0.05 * s.kg * 9.81 * (car.speed > 1 ? 1 : 0);
  }
  /* wind on the open tracks: track.wind in m/s, a headwind is positive. Air drag works on the speed through the air */
  const air = car.speed + (car.track.wind || 0);
  const drag = 0.6 * s.cda * air * Math.abs(air) + (s.rr || 0.015) * s.kg * 9.81 * (car.speed > 0.2 ? 1 : 0);
  car.speed = Math.max(0, car.speed + (force - drag) / s.kg * dt);
  rpm = car.shifting > 0 ? Math.max(wheelRpm, rpm - 4000 * dt) : (car.gear === 1 && car.clutchRpm > dragRpmFor(s, car.speed, 1) ? car.clutchRpm : dragRpmFor(s, car.speed, car.gear));
  if (rpm >= s.red) rpm = s.red - Math.random() * 220;
  car.rpm = Math.max(input.gas || car.speed > 1 ? 1000 : 900, rpm);
  const before = car.dist;
  car.dist += car.speed * dt;
  const fin = car.track.dist;
  DRAG_MARKS.forEach(mark => {
    if (mark.m < fin && !car.marks[mark.k] && car.dist >= mark.m) {
      const f = car.speed > 0 ? (mark.m - before) / (car.speed * dt) : 1;
      car.marks[mark.k] = { t: car.run - dt + dt * f, v: car.speed * 3.6 };
    }
  });
  if (car.dist >= fin) {
    const f = car.speed > 0 ? (fin - before) / (car.speed * dt) : 1;
    car.finished = true;
    car.et = car.run - dt + dt * f;
    car.trap = car.speed * 3.6;
    car.cross = car.roll ? car.et : (car.reaction || 0) + car.et;
  }
}
/* Computer driver. Returns the input for this frame. */
function dragAi(car, brain, clock) {
  const s = car.spec;
  const input = { gas: false, shift: false, launch: false, nos: false };
  if (!car.launched) {
    input.gas = clock.staged;
    if (!brain.target) { const sw = dragSweet(s, car); brain.target = sw.lo + (sw.hi - sw.lo) * (0.35 + Math.random() * 0.4); }
    if (car.rpm > brain.target) input.gas = false;
    if (car.roll) input.gas = false;
    if (brain.jump && !clock.green && clock.now >= clock.greenDue - brain.jump) { input.launch = true; input.gas = true; }
    if (clock.green && clock.now >= clock.green + brain.rt) { input.launch = true; input.gas = true; }
    return input;
  }
  input.gas = true;
  if (car.manual) {
    const rpm = car.rpm;
    if (brain.lift > 0) { input.gas = false; brain.lift -= 1; if (brain.lift === 0) input.shift = true; }
    else if (car.gear < s.gears && car.shifting <= 0 && rpm >= Math.min(s.red * 0.995, (s.shiftOpt ? s.shiftOpt[car.gear - 1] : s.red * 0.97) * brain.shift / 0.97)) { input.gas = false; brain.lift = 1; }
  }
  if (brain.nos && !car.nosUsed && car.run > 0.9) input.nos = true;
  if (brain.dial && car.speed > 5 && car.dist > car.track.dist * 0.6) { const eta = car.run + (car.track.dist - car.dist) / car.speed; if (eta < brain.dial + (brain.dialPad == null ? 0.015 : brain.dialPad)) input.gas = false; }
  return input;
}
function dragRivalBrain(rival) {
  return { rt: rival.rt[0] + Math.random() * (rival.rt[1] - rival.rt[0]), shift: rival.shift, nos: !!rival.nos, lift: 0, target: 0 };
}
function dragRivalTune(rival) {
  const ups = {};
  DRAG_UPS.forEach(key => { ups[key] = key === 'nitrous' ? (rival.nos ? rival.lvl : 0) : rival.lvl; });
  if (rival.ups) Object.assign(ups, rival.ups);
  const spec = dragTune(rival.car, { upgrades: ups, paint: rival.paint, livery: rival.liv });
  spec.shiftT = Math.max(spec.shiftT, rival.shiftT);
  return spec;
}

/* Analyzer: an ideal driver on this setup. Perfect light, best launch rpm of three tries, every shift on the best rpm. */
function dragAnalyze(spec, track, heat) {
  const trk = track || DRAG_TRACKS[0];
  const probe = dragCar(spec, true, trk, heat == null ? 0.75 : heat), sw = dragSweet(spec, probe);
  const tries = spec.ls ? [spec.ls] : [sw.lo + (sw.hi - sw.lo) * 0.25, (sw.lo + sw.hi) / 2, sw.lo + (sw.hi - sw.lo) * 0.8];
  let best = null;
  tries.forEach(target => {
    const car = dragCar(spec, true, trk, heat == null ? 0.75 : heat), clk = { now: 0, green: 0, greenDue: 1, staged: true }, dt = 1 / 240;
    for (let i = 0; i < 240 * 40 && !car.finished; i++) {
      clk.now = i * dt; if (!clk.green && clk.now >= clk.greenDue) clk.green = clk.greenDue;
      const inp = { gas: true, shift: false, launch: false, nos: false };
      if (!car.launched) { inp.gas = car.rpm < target; if (clk.green) { inp.launch = true; inp.gas = true; } }
      else {
        if (car.gear < spec.gears && car.shifting <= 0 && car.rpm >= spec.shiftOpt[car.gear - 1] - 10) { inp.gas = false; inp.shift = true; }
        if (spec.nitro && spec.nosMode === 'manual' && car.run > 0.9) inp.nos = true;
      }
      dragStep(car, dt, inp, clk);
    }
    const r = { et: car.finished ? car.et : 99, trap: car.trap, ft60: car.marks.ft60 ? car.marks.ft60.t : 0, eighth: car.marks.eighth ? car.marks.eighth.t : 0, launch: Math.round(target) };
    if (!best || r.et < best.et) best = r;
  });
  return best;
}

/* How a computer driver usually runs this car, for its bracket dial in. */
function dragAiEt(spec, track, rival) {
  const car = dragCar(spec, true, track || DRAG_TRACKS[0], 0.75), brain = dragRivalBrain(rival), clk = { now: 0, green: 0, greenDue: 1, staged: true }, dt = 1 / 240;
  brain.rt = 0; brain.nos = !!spec.nitro;
  for (let i = 0; i < 240 * 40 && !car.finished; i++) { clk.now = i * dt; if (!clk.green && clk.now >= 1) clk.green = 1; dragStep(car, dt, dragAi(car, brain, clk), clk); }
  return car.finished ? car.et : 99;
}

function dragIsBracket(k) { return k === 'bracket' || k === 'ladder'; }

function dragEsc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function dragMoney(n) { return (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-AU'); }
function dragQuickPurse(id, beaten) { return 100 + dragCostTier(id) * 40 + (beaten || 0) * 30; }
function dragSellValue(id) { return Math.round(dragSpec(id).price * 0.6 / 10) * 10; }
function dragDay(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dragRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function dragHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/* Street names for quick, bracket, ladder and cup rivals. Never the same as a story rival. */
const DRAG_NAMES = ['Jono', 'Kayla', 'Deano', 'Lachie', 'Mia', 'Sully', 'Ari', 'Tegan', 'Benno', 'Nugget', 'Tash', 'Hamo', 'Kira', 'Dusty', 'Mel', 'Robbo', 'Gazza', 'Shelby', 'Indi', 'Wazza', 'Jess', 'Fitzy', 'Harley', 'Bree', 'Macca', 'Zara', 'Tommo', 'Leni', 'Rhys', 'Kobe', 'Ellie', 'Moose'].filter(n => !DRAG_RIVALS.some(r => r.name === n));
/* Daily challenge: the same rival and rule for the whole day, scaled to the best car you own. */
function dragDailyRival(garage, day) {
  const rnd = dragRng(dragHash('imdrivn-drag-' + day));
  let top = 0, lvl = 0;
  DRAG_CARS.forEach(car => { const row = garage.cars[car.id]; if (row.owned && dragTier(car.id) >= top) { top = dragTier(car.id); lvl = DRAG_UPS.reduce((n, k) => n + row.upgrades[k], 0) / DRAG_UPS.length; } });
  const pool = DRAG_CARS.filter(c => !c.boss && dragTier(c.id) <= top + 1 && dragTier(c.id) >= top - 1);
  const car = pool[Math.floor(rnd() * pool.length)] || DRAG_CARS[0];
  const rules = [{ id: 'any', text: 'Any gearbox' }, { id: 'manual', text: 'Manual only' }, { id: 'auto', text: 'Auto only' }, { id: 'nonos', text: 'No nitrous' }];
  const rule = rules[Math.floor(rnd() * rules.length)];
  const name = DRAG_NAMES[Math.floor(rnd() * DRAG_NAMES.length)];
  const rlvl = Math.max(0, Math.min(DRAG_MAX, Math.round(lvl + rnd() * 1.2 - 0.2)));
  const trk = DRAG_TRACKS[Math.floor(rnd() * DRAG_TRACKS.length)];
  return { id: 'daily', name, car: car.id, lvl: rlvl, rt: [0.18, 0.28], shift: 0.93, shiftT: 0.3, rule, track: trk.id, purse: dragQuickPurse(car.id, garage.story.beaten) * 3, where: 'Daily challenge ' + day, intro: name + ' is today\u2019s challenge in the ' + car.name + ' on the ' + trk.name.toLowerCase() + '. ' + rule.text + '.', win: name + ': Same time tomorrow?', lose: name + ': One win a day. Come back and try again.' };
}
/* Rotating events. The weekly cup turns over every Monday (ISO week) with a car class and a rule.
   The season cup turns over every month, themed by the Australian season, best of five. */
function dragWeek(d) { d = d ? new Date(d) : new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const wd = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - wd); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-W' + String(Math.ceil(((t - y0) / 86400000 + 1) / 7)).padStart(2, '0'); }
function dragMonth(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
const DRAG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DRAG_SEASONS = [
  { id: 'summer', months: [11, 0, 1], name: 'Summer Heat Series', blurb: 'Hot days and greasy tyres, mostly day sessions.', tracks: ['day', 'night', 'day', 'eighth', 'day'] },
  { id: 'autumn', months: [2, 3, 4], name: 'Autumn Eighth Mile Series', blurb: 'Short and sharp. The tree decides most rounds.', tracks: ['eighth', 'night', 'eighth', 'day', 'eighth'] },
  { id: 'winter', months: [5, 6, 7], name: 'Winter Wet Series', blurb: 'Cold nights and a wet track. Feather the throttle.', tracks: ['wet', 'night', 'wet', 'eighth', 'wet'] },
  { id: 'spring', months: [8, 9, 10], name: 'Spring Nationals Series', blurb: 'One of everything: night, eighth, day and wet.', tracks: ['night', 'eighth', 'day', 'wet', 'night'] }
];
const DRAG_WEEKLY = [
  { id: 'hatch', name: 'Hatch heroes', cars: ['daily', 'hatch'] },
  { id: 'muscle', name: 'Muscle week', cars: ['muscle', 'ute'] },
  { id: 'import', name: 'Import week', cars: ['jdm', 'performance'] },
  { id: 'exotic', name: 'Exotic week', cars: ['supercar', 'hyper'] },
  { id: 'dirt', name: 'Big wheels', cars: ['4x4', 'ute'] },
  { id: 'kei', name: 'Kei cup', cars: ['kei', 'keivan'] },
  { id: 'rotary', name: 'Rotary week', cars: ['rotary', 'rotute'] },
  { id: 'seventies', name: 'Seventies week', cars: ['hardtop', 'touring'] },
  { id: 'open', name: 'Open class', cars: null }
];
const DRAG_RULES = [{ id: 'any', text: 'Any gearbox' }, { id: 'manual', text: 'Manual only' }, { id: 'auto', text: 'Auto only' }, { id: 'nonos', text: 'No nitrous' }];
function dragEventBase(garage, cars, rnd) {
  let best = null;
  DRAG_CARS.forEach(c => { if (garage.cars[c.id].owned && (!cars || cars.includes(c.id)) && (!best || dragTier(c.id) >= dragTier(best))) best = c.id; });
  const near = best || (cars ? cars[0] : 'daily');
  /* the Funny Car never turns up as a weekly or season rival (it races in Nitro night); Funny Car drivers meet the big boss cars instead */
  const pool = DRAG_CARS.filter(c => (!cars || cars.includes(c.id)) && c.id !== 'funny' && (!c.boss || best === c.id) && Math.abs(dragTier(c.id) - dragTier(near)) <= 1);
  const car = pool[Math.floor(rnd() * pool.length)] || dragSpec(near === 'funny' ? ['promod', 'lakester', 'apex'][Math.floor(rnd() * 3)] : near);
  const ups = best ? garage.cars[best].upgrades : null;
  return { best, car: car.id, avg: ups ? DRAG_UPS.reduce((n, k) => n + ups[k], 0) / DRAG_UPS.length : 0 };
}
function dragWeeklyEvent(garage, week) {
  const rnd = dragRng(dragHash('imdrivn-weekly-' + week));
  const th = DRAG_WEEKLY[Math.floor(rnd() * DRAG_WEEKLY.length)];
  const rule = DRAG_RULES[Math.floor(rnd() * DRAG_RULES.length)];
  const name = DRAG_NAMES[Math.floor(rnd() * DRAG_NAMES.length)];
  const order = DRAG_TRACKS.map(t => t.id);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
  const b = dragEventBase(garage, th.cars, rnd);
  const lvl = Math.max(0, Math.min(DRAG_MAX, Math.round(b.avg + 0.6)));
  return { kind: 'weekly', key: week, theme: th.id, title: th.name, cars: th.cars, carsText: th.cars ? th.cars.map(id => dragSpec(id).name).join(' or ') + ' only' : 'Any car', rule, need: 2, rounds: 3, tracks: order.slice(0, 3),
    rival: { id: 'weekly', name, car: b.car, lvl, rt: [0.16, 0.27], shift: 0.94, shiftT: 0.28, purse: 0, where: 'Weekly cup', intro: name + ' runs this week\u2019s cup.', win: name + ': Good week for you.', lose: name + ': Better luck next round.' },
    purse: Math.round(dragQuickPurse(b.car, garage.story.beaten) * 6 / 10) * 10 };
}
function dragSeasonEvent(garage, month) {
  const m = (+month.slice(5) || 1) - 1;
  const se = DRAG_SEASONS.find(s => s.months.includes(m)) || DRAG_SEASONS[0];
  const rnd = dragRng(dragHash('imdrivn-season-' + month));
  const name = DRAG_NAMES[Math.floor(rnd() * DRAG_NAMES.length)];
  const b = dragEventBase(garage, null, rnd);
  const lvl = Math.max(0, Math.min(DRAG_MAX, Math.round(b.avg + 1)));
  return { kind: 'season', key: month, title: se.name, blurb: se.blurb, season: se.id, monthName: DRAG_MONTHS[m], cars: null, carsText: 'Any car', rule: DRAG_RULES[0], need: 3, rounds: 5, tracks: se.tracks.slice(),
    rival: { id: 'season', name, car: b.car, lvl, rt: [0.14, 0.24], shift: 0.95, shiftT: 0.25, purse: 0, where: se.name, intro: name + ' is the ' + DRAG_MONTHS[m] + ' champion.', win: name + ': The trophy is yours. See you next month.', lose: name + ': Still the champ.' },
    purse: Math.round(dragQuickPurse(b.car, garage.story.beaten) * 12 / 10) * 10 };
}
const DRAG_BADGES = [
  { id: 'firstwin', name: 'First win', text: 'Win any race.' },
  { id: 'perfect', name: 'Perfect launch', text: 'Hit a perfect launch.' },
  { id: 'tree', name: 'Sharp on the tree', text: 'React in under 0.050s.' },
  { id: 'ten', name: 'Ten wins', text: 'Win ten races.' },
  { id: 'ch1', name: 'Estate champ', text: 'Beat Bazza.' },
  { id: 'ch2', name: 'Strip regular', text: 'Beat The Doctor.' },
  { id: 'goat', name: 'The GOAT', text: 'Beat The GOAT.' },
  { id: 'king', name: 'Kingslayer', text: 'Beat The King.' },
  { id: 'legend', name: 'Legend', text: 'Beat The Legend.' },
  { id: 'pink', name: 'Pink slip', text: 'Win a pink slip race.' },
  { id: 'ghost', name: 'Ghost buster', text: 'Beat your own ghost.' },
  { id: 'ten9', name: 'Nines club', text: 'Run a 9 second pass.' },
  { id: 'daily', name: 'Daily driver', text: 'Win a daily challenge.' },
  { id: 'paint', name: 'Fresh paint', text: 'Paint a car.' },
  { id: 'hot', name: 'Hot tyres', text: 'Roll in with the tyres in the green.' },
  { id: 'wet', name: 'Wet weather', text: 'Win on the wet track.' },
  { id: 'eighth', name: 'Eighth mile', text: 'Win an eighth mile race.' },
  { id: 'photo', name: 'Photo finish', text: 'Win by less than 0.020s.' },
  { id: 'cup', name: 'Cup winner', text: 'Win a track day cup.' },
  { id: 'weekly', name: 'Weekly winner', text: 'Win a weekly cup.' },
  { id: 'season', name: 'Season champion', text: 'Win a season cup.' },
  { id: 'bracket', name: 'Bracket racer', text: 'Win a bracket race.' },
  { id: 'deadon', name: 'Dead on', text: 'Win a bracket race within 0.010s of your dial in.' },
  { id: 'flawless', name: 'Flawless', text: 'Perfect launch and every shift perfect in one manual run.' },
  { id: 'rating', name: 'Analyzer beater', text: 'Score a 99% driver rating.' },
  { id: 'ladder', name: 'Ladder champion', text: 'Win a bracket ladder.' },
  { id: 'champ', name: 'Championship winner', text: 'Win a championship season.' },
  { id: 'zero', name: 'Zero hour', text: 'Beat Zero, the final boss.' },
  { id: 'sunset', name: 'Sunset strip', text: 'Win on the Gold Coast sunset track.' },
  { id: 'outback', name: 'Red dirt', text: 'Win on the Outback strip.' },
  { id: 'duel', name: 'Pass and play', text: 'Finish a pass and play round.' },
  { id: 'named', name: 'Name on it', text: 'Put a name on your car.' },
  { id: 'gold', name: 'Gold standard', text: 'Buy the Gold leaf livery.' },
  { id: 'classact', name: 'Class act', text: 'Win a class championship series.' },
  { id: 'finale', name: 'Silence broken', text: 'Win the Apex EV from Zero on pink slips.' },
  { id: 'estate', name: 'Friday night', text: 'Win on the Industrial estate.' },
  { id: 'city', name: 'Neon nights', text: 'Win on the City night strip.' },
  { id: 'air', name: 'Cleared for takeoff', text: 'Win on the Airstrip at dusk.' },
  { id: 'bazzabo', name: 'Smoked Bazza', text: 'Beat Bazza in the burnout battle.' },
  { id: 'docbo', name: 'Smoked the Doctor', text: 'Beat The Doctor in the burnout battle.' },
  { id: 'goatbo', name: 'Smoked the GOAT', text: 'Beat The GOAT in the burnout battle.' },
  { id: 'volt', name: 'Charged up', text: 'Put Volt lines on the Apex EV.' },
  { id: 'smoke', name: 'Smoke show', text: 'Buy coloured tyre smoke.' },
  { id: 'burnking', name: 'Burnout king', text: 'Score 27 or more in the burnout contest.' },
  { id: 'streetking', name: 'Street king', text: 'Win a street race on the flag.' },
  { id: 'midnight', name: 'Midnight runner', text: 'Win all three races of a midnight run.' },
  { id: 'raven', name: 'Took the city', text: 'Beat Raven in the midnight run final.' },
  { id: 'rain', name: 'Neon in the rain', text: 'Win a street race in the rain.' },
  { id: 'rolling', name: 'Rolling thunder', text: 'Win a roll race on the airstrip.' },
  { id: 'nightflight', name: 'Night flight', text: 'Win a race on the airstrip at night.' },
  { id: 'saltweek', name: 'Salt of the earth', text: 'Win Salt week, the salt lake side event.' },
  { id: 'nitronight', name: 'Nitro night', text: 'Beat The Burner on Nitro night in a Funny Car.' },
  { id: 'saltyear', name: 'Salt week regular', text: 'Win a Salt week yearly rematch.' },
  { id: 'keiking', name: 'Hubcap crown', text: 'Beat The Kei King on Market day in a Mini Truck or Kei Van.' },
  { id: 'bestshow', name: 'Best in show', text: 'Beat The Colonel at the Show and shine in an Aussie Hardtop.' },
  { id: 'muster', name: 'Muster legend', text: 'Beat The Buzz at the Ute muster in a ute.' },
  { id: 'parcel', name: 'Signed for', text: 'Beat The Dispatcher on the Parcel run in a Kei Van.' },
  { id: 'reunion', name: 'Blower club', text: 'Beat Big Kev at the Gasser reunion in a Gasser or a Blown Panel Van.' },
  { id: 'bushbash', name: 'Bush basher', text: 'Beat The Bunyip at the Bush bash in a 4x4 or a Rally Hatch.' },
  { id: 'nitroweek', name: 'Friday night lights', text: 'Win a Nitro night weekly rematch against The Burner.' },
  { id: 'ravengold', name: 'Gold in the city', text: 'Beat Raven in the midnight run rematch.' },
  { id: 'salt', name: 'Speed week', text: 'Win on the salt lake half mile.' },
  { id: 'salted', name: 'Salt record', text: 'Set a speed week record of 250 km/h or more.' },
  { id: 'club300', name: '300 club', text: 'Trap 300 km/h or more on the salt lake half mile.' },
  { id: 'smokeshow', name: 'Smoke show', text: 'Beat all three bosses in burnout battles.' }
];
const DRAG_GHOST_KEY = 'imdrivn_drag_ghost';
function dragGhosts() { try { const g = JSON.parse(localStorage.getItem(DRAG_GHOST_KEY) || '{}'); return g && typeof g === 'object' ? g : {}; } catch (e) { return {}; } }
function dragSaveGhost(id, rec) { const all = dragGhosts(); all[id] = rec; try { localStorage.setItem(DRAG_GHOST_KEY, JSON.stringify(all)); } catch (e) {} }
function dragGhostKey(car, track) { return !track || track === 'night' ? car : car + '@' + track; }
/* Seeded portraits: the same simple face for the same rival every time. Bosses get a gold ring. */
function dragFace(id, boss, size) {
  const rnd = dragRng(dragHash('face-' + id));
  const pk = a => a[Math.floor(rnd() * a.length)];
  const skin = pk(['#f1c8a5', '#e0ac85', '#c68a62', '#9a6844', '#6e4a30', '#f6d7bd']);
  const hc = pk(['#1a1410', '#3b2617', '#6b4423', '#b8862f', '#d9d2c5', '#8c1f1f', '#20202a']);
  const shirt = pk(['#d9a441', '#2f7bff', '#e5242b', '#19a34a', '#f2f2f2', '#8a5cff', '#ff8a1f']);
  const bg = pk(['#16161a', '#1d1a14', '#14181d', '#1a1418']);
  const hair = Math.floor(rnd() * 5), extra = Math.floor(rnd() * 4), mouth = Math.floor(rnd() * 3);
  const z = size || 44, cid = 'dfc' + dragHash(id + z).toString(36);
  let s = '<svg class="drag-face" viewBox="0 0 64 64" width="' + z + '" height="' + z + '" aria-hidden="true"><defs><clipPath id="' + cid + '"><circle cx="32" cy="32" r="31"/></clipPath></defs><g clip-path="url(#' + cid + ')"><rect width="64" height="64" fill="' + bg + '"/>';
  if (hair === 1) s += '<path d="M17 30 C16 9 48 9 47 30 L48 50 L40 50 L40 28 L24 28 L24 50 L16 50Z" fill="' + hc + '"/>';
  s += '<path d="M7 66 C9 49 20 45 32 45 C44 45 55 49 57 66Z" fill="' + shirt + '"/><rect x="27" y="36" width="10" height="11" fill="' + skin + '"/><ellipse cx="32" cy="27" rx="12" ry="14" fill="' + skin + '"/>';
  if (hair === 0 || hair === 1) s += '<path d="M20 26 C19 11 45 11 44 26 C43 19 38 16 32 16 C26 16 21 19 20 26Z" fill="' + hc + '"/>';
  else if (hair === 2) s += '<path d="M19 23 C19 11 45 11 45 23Z" fill="' + shirt + '"/><rect x="31" y="20.5" width="20" height="3.2" rx="1.6" fill="' + shirt + '"/>';
  else if (hair === 3) s += '<rect x="29" y="8" width="6" height="13" rx="3" fill="' + hc + '"/>';
  else s += '<rect x="19.5" y="22" width="2.5" height="8" fill="' + hc + '"/><rect x="42" y="22" width="2.5" height="8" fill="' + hc + '"/>';
  if (extra === 0) s += '<rect x="21.5" y="24" width="9" height="5" rx="2" fill="#0a0a0a"/><rect x="33.5" y="24" width="9" height="5" rx="2" fill="#0a0a0a"/><rect x="30" y="25.3" width="4" height="1.2" fill="#0a0a0a"/>';
  else s += '<circle cx="27" cy="27" r="1.7" fill="#111"/><circle cx="37" cy="27" r="1.7" fill="#111"/>';
  if (extra === 1) s += '<path d="M20.5 29 C21 43 43 43 43.5 29 C41 37 23 37 20.5 29Z" fill="' + hc + '"/>';
  if (extra === 3) s += '<rect x="24" y="22.5" width="6" height="1.6" rx=".8" fill="' + hc + '"/><rect x="34" y="22.5" width="6" height="1.6" rx=".8" fill="' + hc + '"/>';
  s += mouth === 0 ? '<path d="M27.5 34 Q32 38 36.5 34" stroke="#3a1a12" stroke-width="1.6" fill="none" stroke-linecap="round"/>' : mouth === 1 ? '<path d="M28 35 L36 35" stroke="#3a1a12" stroke-width="1.6" stroke-linecap="round"/>' : '<path d="M28 35 Q33 36.5 36.5 33.5" stroke="#3a1a12" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
  s += '</g><circle cx="32" cy="32" r="30.6" fill="none" stroke="' + (boss ? '#d9a441' : '#2a2a2e') + '" stroke-width="' + (boss ? 2.6 : 1.2) + '"/></svg>';
  return s;
}
function dragFaceId(r) { return !r ? 'you' : (r.id === 'quick' || r.id === 'daily' || r.id === 'weekly' || r.id === 'season' || r.id === 'cup' || r.id === 'street' || r.id === 'midnight' || r.id === 'roll') ? 'n-' + r.name : r.id; }
/* Online board and ghosts. Off until the drag_runs migration is applied. Local only when off, signed out or offline.
   Override per browser: localStorage imdrivn_drag_online = '1' or '0'. */
const DRAG_ONLINE = false;
function dragOnline() {
  let onl = DRAG_ONLINE;
  try { const o = localStorage.getItem('imdrivn_drag_online'); if (o === '1') onl = true; if (o === '0') onl = false; } catch (e) {}
  try { return onl && typeof sb !== 'undefined' && sb && typeof sb.from === 'function' ? sb : null; } catch (e) { return null; }
}
function dragSignedIn() { try { return typeof Auth !== 'undefined' && Auth && Auth.user ? Auth.user : null; } catch (e) { return null; } }
function dragTimeout(p, ms) { return Promise.race([Promise.resolve(p), new Promise(res => setTimeout(() => res({ error: 'timeout' }), ms))]); }
/* The live board may still have the first draft's checks (four tracks, nine cars). A track or car the server rejects is
   remembered on this device, so the game stops posting it and says so, and the local board carries on as normal. */
const DRAG_SKIP_KEY = 'imdrivn_drag_online_skip';
function dragOnlineSkip() { try { const a = JSON.parse(localStorage.getItem(DRAG_SKIP_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function dragOnlineSkips(id) { return dragOnlineSkip().indexOf(id) >= 0; }
function dragOnlineSkipAdd(ids) { try { const a = dragOnlineSkip(); ids.forEach(i => { if (a.indexOf(i) < 0) a.push(i); }); localStorage.setItem(DRAG_SKIP_KEY, JSON.stringify(a.slice(-40))); } catch (e) {} }
function dragErrKind(err) {
  if (!err) return 'ok';
  if (err === 'timeout') return 'offline';
  const code = String(err.code || ''), msg = String(err.message || '');
  if (code === '23514' || /check constraint/i.test(msg)) return 'rejected';
  if (code === '42P01' || code === 'PGRST205' || code === 'PGRST204' || /does not exist|schema cache/i.test(msg)) return 'missing';
  return 'offline';
}
let dragBoardState = 'unknown';
async function dragBoardOnline(track) {
  const db = dragOnline(); if (!db) return null;
  try {
    const r = await dragTimeout(db.from('drag_runs_best').select('id,handle,car,et,rt,trap,created_at').eq('track', track).order('et', { ascending: true }).limit(10), 5000);
    const kind = r ? dragErrKind(r.error) : 'offline'; dragBoardState = kind;
    return kind === 'ok' && Array.isArray(r.data) ? r.data : null;
  } catch (e) { dragBoardState = 'offline'; return null; }
}
async function dragGhostOnline(id) {
  const db = dragOnline(); if (!db) return null;
  try { const r = await dragTimeout(db.from('drag_runs').select('id,handle,car,track,et,rt,trap,cross_time,ghost').eq('id', id).limit(1), 6000); const g = r && !r.error && r.data && r.data[0]; return g && g.ghost && Array.isArray(g.ghost.d) ? g : null; } catch (e) { return null; }
}
/* Resolves to ok, skipped (this track or car is not on the online board yet), rejected, missing (board not open) or offline. */
async function dragPostRun(run) {
  const db = dragOnline(); if (!db || !dragSignedIn()) return 'off';
  if (dragOnlineSkips(run.track) || dragOnlineSkips(run.car)) return 'skipped';
  try {
    const r = await dragTimeout(db.from('drag_runs').insert(run), 6000);
    const kind = r ? dragErrKind(r.error) : 'offline';
    if (kind === 'rejected') {
      const msg = String((r.error && (r.error.message + ' ' + (r.error.details || ''))) || '');
      const ids = /drag_runs_track/.test(msg) ? [run.track] : /drag_runs_car/.test(msg) ? [run.car] : [];
      if (ids.length) dragOnlineSkipAdd(ids);
    }
    return kind;
  } catch (e) { return 'offline'; }
}
function dragPostNote(kind) {
  return kind === 'ok' ? ' Posted to the online board.'
    : kind === 'skipped' || kind === 'rejected' ? ' This track or car is not on the online board yet, saved on this device.'
    : kind === 'missing' ? ' The online board is not open yet, saved on this device.'
    : kind === 'off' ? '' : ' Could not reach the online board, saved on this device.';
}
/* Online burnout board (drag_burnouts, same draft migration). Falls back to the device board when off, missing or offline. */
let dragBoBoardState = 'unknown';
async function dragBoBoardOnline() {
  const db = dragOnline(); if (!db) return null;
  try {
    const r = await dragTimeout(db.from('drag_burnouts_best').select('id,handle,car,score,created_at').order('score', { ascending: false }).limit(10), 5000);
    const kind = r ? dragErrKind(r.error) : 'offline'; dragBoBoardState = kind;
    return kind === 'ok' && Array.isArray(r.data) ? r.data : null;
  } catch (e) { dragBoBoardState = 'offline'; return null; }
}
async function dragPostBurnout(row) {
  const db = dragOnline(); if (!db || !dragSignedIn()) return 'off';
  if (dragOnlineSkips('bo:' + row.car)) return 'skipped';
  try {
    const r = await dragTimeout(db.from('drag_burnouts').insert(row), 6000);
    const kind = r ? dragErrKind(r.error) : 'offline';
    if (kind === 'rejected' && /drag_burnouts_car/.test(String(r.error && r.error.message || ''))) dragOnlineSkipAdd(['bo:' + row.car]);
    return kind;
  } catch (e) { return 'offline'; }
}
const DRAG_RUNS_KEY = 'imdrivn_drag_runs';
function dragLocalRuns() { try { const a = JSON.parse(localStorage.getItem(DRAG_RUNS_KEY) || '[]'); return Array.isArray(a) ? a.filter(r => r && typeof r.et === 'number') : []; } catch (e) { return []; } }
function dragAddLocalRun(run) {
  const all = dragLocalRuns(); all.push(run);
  const keep = [];
  DRAG_TRACKS.forEach(t => keep.push(...all.filter(r => r.track === t.id).sort((a, b) => a.et - b.et).slice(0, 10)));
  try { localStorage.setItem(DRAG_RUNS_KEY, JSON.stringify(keep)); } catch (e) {}
  return keep.filter(r => r.track === run.track).indexOf(run);
}

function dragRace() {
  const host = document.getElementById('main');
  if (!host) return;
  host.innerHTML = '<section class="drag-page" id="drag-root"></section>';
  const root = document.getElementById('drag-root');
  const garage = dragGarage();
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const on = (el, type, fn, opts) => el.addEventListener(type, fn, Object.assign({}, opts || {}, ac ? { signal: ac.signal } : {}));
  let tab = 'story';
  let mode = 'idle';
  let pick = garage.story.beaten < DRAG_RIVALS.length ? { kind: 'story', idx: garage.story.beaten } : { kind: 'quick' };
  let race = null;
  let you = null;
  let cpu = null;
  let brain = null;
  let clock = null;
  let raf = 0;
  let last = 0;
  let parts = [];
  let shake = 0;
  let confirm = '';
  const keys = { gas: false, clutch: false, clutchArm: false };
  const edge = { shift: false, launch: false, nos: false, down: false, kb: false };
  /* Desktop with a mouse gets keyboard copy and hints. Any race key press switches to it too. */
  let kbUser = !!(window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches);
  let gasTouch = false;

  root.innerHTML =
    '<div class="drag-top"><div><p class="eyebrow">IM DRIVN</p><h1>Drag</h1></div><div class="drag-top-r"><p class="drag-cash" id="drag-cash"></p><button type="button" class="drag-sound" id="drag-sound" aria-pressed="false">Sound off</button></div></div>' +
    '<div class="drag-main"><div class="drag-left">' +
      '<div class="drag-stage"><canvas id="drag-canvas" width="640" height="280" role="img" aria-label="Drag strip, live race view"></canvas><div class="drag-scene" id="drag-scene" hidden></div><button type="button" class="drag-back" id="drag-back" hidden>Back</button><div class="drag-toast" id="drag-toast" role="status" hidden></div><p class="drag-fullread" id="drag-fullread" aria-hidden="true"></p><p class="drag-fullkeys" aria-hidden="true"><span><kbd>Enter</kbd> gas</span><span><kbd>Space</kbd> clutch</span><span><kbd>\u2191</kbd> shift up</span><span><kbd>\u2193</kbd> shift down</span><span><kbd>N</kbd> nitrous</span><span><kbd>Esc</kbd> back</span></p>' +
        '<div class="drag-controls" id="drag-controls">' +
          '<button type="button" class="drag-go" id="drag-go">Stage</button>' +
          '<button type="button" class="drag-ped drag-clutch" id="drag-clutch" hidden aria-label="Clutch pedal"><span class="drag-ped-arm" aria-hidden="true"></span><span class="drag-ped-p" aria-hidden="true"></span><b>Clutch</b></button>' +
          '<button type="button" class="drag-shift" id="drag-shift" hidden aria-label="Shifter"><span class="drag-gate" aria-hidden="true"><span class="drag-stick"><i id="drag-knob">N</i></span></span><b id="drag-shift-l">Launch</b></button>' +
          '<button type="button" class="drag-nos" id="drag-nos" hidden aria-label="Nitrous"><span class="drag-nos-k" aria-hidden="true">NOS</span></button>' +
          '<button type="button" class="drag-ped drag-gas" id="drag-gas" hidden aria-label="Gas pedal"><span class="drag-ped-arm" aria-hidden="true"></span><span class="drag-ped-p" aria-hidden="true"></span><b>Gas</b></button>' +
        '</div>' +
      '</div>' +
      '<div class="drag-trans" id="drag-trans"><span>Gearbox</span><button type="button" data-trans="auto">Auto</button><button type="button" data-trans="manual">Manual</button><button type="button" class="drag-tree" data-tree="1">Sportsman tree</button><em class="drag-keys">Hold Enter for gas · hold Space for the clutch · \u2191 and \u2193 shift with the clutch in · on green let go of Space or press \u2191 · N nitrous</em></div>' +
      '<p class="drag-read" id="drag-read" aria-live="polite"></p>' +
      '<div class="drag-slip" id="drag-slip" hidden></div>' +
    '</div><aside class="drag-side">' +
      '<div class="drag-tabs" role="tablist"><button type="button" role="tab" data-tab="story">Story</button><button type="button" role="tab" data-tab="race">Race</button><button type="button" role="tab" data-tab="garage">Garage</button><button type="button" role="tab" data-tab="tune">Tune</button><button type="button" role="tab" data-tab="career">Career</button></div>' +
      '<div class="drag-panel" id="drag-panel"></div>' +
    '</aside></div>';

  const canvas = document.getElementById('drag-canvas');
  const mainCtx = canvas.getContext('2d');
  let ctx = mainCtx;
  const cashEl = document.getElementById('drag-cash');
  const readEl = document.getElementById('drag-read');
  const slipEl = document.getElementById('drag-slip');
  const panelEl = document.getElementById('drag-panel');
  const goBtn = document.getElementById('drag-go');
  const gasBtn = document.getElementById('drag-gas');
  const shiftBtn = document.getElementById('drag-shift');
  const nosBtn = document.getElementById('drag-nos');
  const clutchBtn = document.getElementById('drag-clutch');
  const knobEl = document.getElementById('drag-knob');
  const shiftLbl = document.getElementById('drag-shift-l');
  function setShiftLabel(t) { shiftLbl.textContent = t; shiftBtn.setAttribute('aria-label', 'Shifter: ' + t); }
  const transEl = document.getElementById('drag-trans');
  const soundBtn = document.getElementById('drag-sound');
  const tabsEl = root.querySelector('.drag-tabs');
  const stageEl = root.querySelector('.drag-stage');
  const fullReadEl = document.getElementById('drag-fullread');
  const sceneEl = document.getElementById('drag-scene');
  const backBtn = document.getElementById('drag-back');
  let scene = null, lbTrack = garage.track, burnT = 0, rollT = 0;

  /* Immersive race view on phones and desktop: the console grows to fill the screen for the run, then shrinks back.
     Phones turned sideways (short landscape touch screens) get it too. Tablets keep the normal layout. */
  const mqFull = window.matchMedia ? window.matchMedia('(max-width:768px), (min-width:1220px), (max-height:500px) and (orientation:landscape) and (pointer:coarse)') : null;
  /* Low end phones: start lean on weak hardware, and drop to lean effects if frames run slow during a race. */
  let lowFx = (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2, frameEma = 16, lastDrawT = 0;
  const calm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let fullOn = false, fullTimer = 0, fullY = 0;
  function fullAllowed() { return !mqFull || mqFull.matches; }
  function flip(apply) {
    const a = stageEl.getBoundingClientRect();
    apply();
    const b = stageEl.getBoundingClientRect();
    if (!a.width || !b.width || !a.height || !b.height || (calm && calm.matches)) return;
    stageEl.style.transition = 'none';
    stageEl.style.transformOrigin = '0 0';
    stageEl.style.transform = 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')';
    stageEl.getBoundingClientRect();
    stageEl.style.transition = 'transform .42s cubic-bezier(.2,.8,.2,1)';
    stageEl.style.transform = '';
    setTimeout(() => { stageEl.style.transition = ''; stageEl.style.transformOrigin = ''; }, 480);
  }
  function enterFull() {
    clearTimeout(fullTimer);
    if (fullOn || !fullAllowed()) return;
    fullOn = true; fullY = window.scrollY || 0;
    root.classList.remove('is-done');
    flip(() => { root.classList.add('is-full'); document.documentElement.classList.add('drag-full-lock'); });
  }
  function exitFull() {
    clearTimeout(fullTimer);
    if (!fullOn) return;
    fullOn = false;
    flip(() => { root.classList.remove('is-full', 'is-done'); document.documentElement.classList.remove('drag-full-lock'); window.scrollTo(0, fullY); });
  }
  if (mqFull) { const chk = () => { if (!fullAllowed()) exitFull(); }; if (mqFull.addEventListener) on(mqFull, 'change', chk); }
  if (window.MutationObserver) new MutationObserver(() => { fullReadEl.textContent = readEl.textContent; }).observe(readEl, { childList: true, characterData: true, subtree: true });

  /* Pass and play: player 1 sets a time, player 2 races player 1's ghost. Not saved, no cash. */
  let duel = { p: 1, a: null };
  function racing() { return mode === 'stage' || mode === 'race' || mode === 'burn' || mode === 'roll'; }
  function curTrack() { const r = race && race.rival; return dragTrack(race ? race.track : pick.kind === 'speed' ? 'salt' : pick.kind === 'roll' ? 'air' : (pick.kind === 'story' || pick.kind === 'saltwk' || pick.kind === 'nitro' || pick.kind === 'market' || pick.kind === 'club' || pick.kind === 'pink' || pick.kind === 'daily' || pick.kind === 'weekly' || pick.kind === 'season' || (pick.kind === 'ladder' && garage.ladder) || (pick.kind === 'champ' && garage.champ)) ? (rivalFor(pick) || {}).track : pick.kind === 'duel' && duel.a ? duel.a.track : pick.kind === 'test' && pick.online ? pick.online.track : garage.track); }
  function cupPurse() { return Math.round(dragQuickPurse(garage.selected, garage.story.beaten) * 5 / 10) * 10; }
  function quickPurse() { return Math.round(dragQuickPurse(garage.selected, garage.story.beaten) * (garage.track === 'wet' ? 1.25 : 1)); }
  function save() { dragSave(garage); }
  /* Analyzer results are cached per setup so the panels stay quick. */
  const anaCache = new Map();
  function analyze(id, row, trackId) {
    const key = id + '|' + trackId + '|' + JSON.stringify([row.upgrades, row.final, row.gearAdj, row.setup]);
    let a = anaCache.get(key);
    if (!a) { a = dragAnalyze(dragTune(id, row), dragTrack(trackId)); if (anaCache.size > 60) anaCache.clear(); anaCache.set(key, a); }
    return a;
  }
  function bracketSuggest() { const a = analyze(garage.selected, garage.cars[garage.selected], garage.track); return Math.ceil((a.et + 0.25) * 20) / 20; }
  function bracketDial() { const sug = bracketSuggest(); if (!garage.bracket.dial || garage.bracket.dial < sug - 1.5 || garage.bracket.dial > sug + 4) garage.bracket.dial = sug; return garage.bracket.dial; }
  function freshName(avoid) {
    const bad = (avoid || []).concat(garage.recent || []);
    const pool = DRAG_NAMES.filter(n => !bad.includes(n));
    const n = (pool.length ? pool : DRAG_NAMES)[(Math.random() * (pool.length || DRAG_NAMES.length)) | 0];
    garage.recent = (garage.recent || []).concat([n]).slice(-6);
    return n;
  }
  function ladderPurse() { return Math.round(bracketPurse() * 4 / 10) * 10; }
  const LADDER_ROUND = ['Quarter final', 'Semi final', 'Final'];
  /* Burnout board: the top five scores on this device, any car. */
  function boHtml() {
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], day = s => { const a = s.split('-'); return (+a[2] || '') + ' ' + (M[+a[1] - 1] || ''); };
    if (!garage.boTop.length) return '<div class="drag-boboard is-empty"><p>The burnout board is empty. Your top five scores on this device go here.</p></div>';
    setTimeout(paintBoOnline, 0);
    return '<div class="drag-boboard"><h4>Burnout board, this device</h4><ol>' + garage.boTop.map((v, i) => '<li' + (v[1] === garage.selected ? ' class="is-me"' : '') + '><i>' + (i + 1) + '</i><b>' + v[0].toFixed(1) + '</b><span>' + dragEsc(dragSpec(v[1]).name) + '</span><em>' + day(v[2]) + '</em></li>').join('') + '</ol></div>' + (dragOnline() ? '<div class="drag-boboard drag-boonl" id="drag-boonl"><h4>Burnout board, online</h4><p>Loading...</p></div>' : '');
  }
  /* the online burnout board under the device board, only when the online board is switched on */
  function paintBoOnline() {
    const el = document.getElementById('drag-boonl'); if (!el || !dragOnline()) return;
    dragBoBoardOnline().then(list => {
      if (!el.isConnected) return;
      el.innerHTML = '<h4>Burnout board, online</h4>' + (list && list.length ? '<ol>' + list.map((r, i) => '<li><i>' + (i + 1) + '</i><b>' + (+r.score).toFixed(1) + '</b><span>' + dragEsc((r.handle || 'Driver') + ', ' + dragSpec(r.car).name) + '</span></li>').join('') + '</ol>' : list ? '<p>No online scores yet. Be the first.</p>' : dragBoBoardState === 'missing' ? '<p>The online burnout board is not open yet.</p>' : '<p>The online board is offline right now.</p>') + (dragSignedIn() ? '' : '<p>Sign in to post your burnouts.</p>');
    });
  }
  function ladderHtml() {
    const L = garage.ladder;
    if (!L) return '<div class="drag-bktl is-empty"><p>Eight cars, three rounds, one trophy. Every round is a bracket race on your dial. Lose once and you are out.</p></div>';
    const r = L.rivals, f = L.field, k = L.round;
    const box = (a, b, state) => '<div class="drag-lad-m' + (state === 'now' ? ' is-now' : '') + '"><span class="' + (state === 'a' ? 'is-w' : state === 'b' ? 'is-l' : '') + '">' + dragEsc(a) + '</span><span class="' + (state === 'b' ? 'is-w' : state === 'a' ? 'is-l' : '') + '">' + dragEsc(b) + '</span></div>';
    const you = 'You';
    const qf = [box(you, r[0].name, k > 0 ? 'a' : 'now'), box(f[0], r[1].name, 'b'), box(r[2].name, f[1], 'a'), box(f[2], f[3], 'a')];
    const sf = [box(k > 0 ? you : '?', r[1].name, k > 1 ? 'a' : k === 1 ? 'now' : ''), box(r[2].name, f[2], 'a')];
    const fin = [box(k > 1 ? you : '?', r[2].name, k === 2 ? 'now' : '')];
    return '<div class="drag-bktl"><div class="drag-lad-c"><b>Quarter</b>' + qf.join('') + '</div><div class="drag-lad-c"><b>Semi</b>' + sf.join('') + '</div><div class="drag-lad-c"><b>Final</b>' + fin.join('') + '<div class="drag-lad-t"><i aria-hidden="true">\u{1F3C6}</i><span>' + dragMoney(L.purse) + '</span></div></div></div>';
  }
  /* car log under the showroom: races, wins and best times on every track for this car */
  function carLog(id) {
    const row = garage.cars[id]; if (!row || !row.owned) return '';
    const b = row.bests || {}, chips = DRAG_TRACKS.filter(t => b[t.id]).map(t => '<span class="is-' + t.sky + '"><b>' + b[t.id].toFixed(3) + '</b>' + dragEsc(t.short) + '</span>').join('');
    const rate = row.races ? Math.round((row.wins | 0) / row.races * 100) + '%' : '-';
    const more = (row.b60 ? '<p><b>' + row.b60.toFixed(3) + '</b> best 60 ft</p>' : '') + (row.btrap ? '<p><b>' + row.btrap + '</b> km/h best trap</p>' : '') + (row.bo ? '<p><b>' + row.bo.toFixed(1) + '</b> best burnout</p>' : '');
    const tk = dragTrack(garage.track), pts = (row.hist || []).filter(v => v[0] === tk.id).map(v => v[1]).slice(-10);
    let spark = '';
    if (pts.length >= 2) {
      const lo = Math.min(...pts), hi = Math.max(...pts), rg = Math.max(0.05, hi - lo), W = 132, H = 30;
      const xy = pts.map((v, i) => [(4 + i * (W - 8) / (pts.length - 1)).toFixed(1), (4 + (v - lo) / rg * (H - 8)).toFixed(1)]);
      const d = pts[pts.length - 1] - pts[0], last = xy[xy.length - 1];
      spark = '<div class="drag-spark"><svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"><polyline points="' + xy.map(p => p.join(',')).join(' ') + '"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="3"/></svg><span><b>ET trend</b>' + dragEsc(tk.short) + ', last ' + pts.length + ' clean runs' + (Math.abs(d) >= 0.001 ? ': <i class="' + (d < 0 ? 'is-up' : 'is-down') + '">' + (d < 0 ? '' : '+') + d.toFixed(3) + 's</i>' : '') + '</span></div>';
    } else if (row.races) spark = '<div class="drag-spark is-empty">Two clean passes on the ' + dragEsc(tk.name) + ' show an ET trend here.</div>';
    return '<div class="drag-carlog" aria-label="Car log"><p><b>' + (row.races | 0) + '</b> races</p><p><b>' + (row.wins | 0) + '</b> wins</p><p><b>' + rate + '</b> win rate</p>' + more + spark + (chips ? '<div class="drag-carlog-t">' + chips + '</div>' : '<div class="drag-carlog-t is-empty">No clean passes yet. Best times show here.</div>') + '</div>';
  }
  function champSer() { return dragSeries(garage.champ ? garage.champ.series : garage.champSeries); }
  function champRd(t) { return t === 'bo' ? { sky: 'burn', short: 'Burnout', name: 'Burnout round' } : dragTrack(t); }
  function champRdName(t) { return t === 'bo' ? 'burnout round on the industrial estate' : dragTrack(t).name.toLowerCase(); }
  function champBoNow() { return !!garage.champ && champTracks()[garage.champ.round] === 'bo'; }
  function isBattle(k) { return typeof k === 'string' && k.slice(0, 3) === 'bo-'; }
  function battleBoss(k) { return dragBoBoss(String(k).slice(3)); }
  function battleRival(k) { const b = battleBoss(k); return Object.assign({}, DRAG_RIVALS.find(x => x.id === b.id), { id: 'bobattle', track: 'estate', purse: 0, pink: false }); }
  function battleOpen(b) { return garage.story.beaten >= DRAG_RIVALS.findIndex(x => x.id === b.id); }
  function battleWins(b) { return garage.boBoss && garage.boBoss[b.id] | 0 || 0; }
  function champTracks() { const C = garage.champ; return C && Array.isArray(C.tracks) && C.tracks.length === 6 ? C.tracks : champSer().tracks; }
  function champCarsText(se) { const n = se.cars.map(id => dragSpec(id).name); return n.slice(0, -1).join(', ') + ' or ' + n[n.length - 1]; }
  function champPurse() { return Math.round(dragQuickPurse(garage.selected, garage.story.beaten) * 8 * champSer().pay / 10) * 10; }
  function champBonus() { const y = garage.streak, live = y.last === dragDay() || y.last === dragDay(new Date(Date.now() - 864e5)); return live ? Math.min(0.5, (y.n | 0) * 0.1) : 0; }
  function champPlace(C) { return 1 + C.pts.slice(1).filter(p => p > C.pts[0]).length; }
  function champHtml() {
    const C = garage.champ, bonus = champBonus();
    const se = champSer(), T = champTracks();
    const rounds = T.map((t, i) => '<li class="is-' + champRd(t).sky + (C && i < C.round ? ' is-done' : C && i === C.round ? ' is-now' : '') + '"><b>R' + (i + 1) + (i === 5 ? ' x2' : '') + '</b><span>' + champRd(t).short + '</span>' + (C && C.log[i] ? '<em class="is-' + (C.log[i] === 'W' || parseInt(C.log[i], 10) >= 7 ? 'w' : 'l') + '">' + dragEsc(C.log[i]) + '</em>' : '') + '</li>').join('');
    const foot = '<p class="drag-champ-p">Champion wins <b>' + dragMoney(Math.round((C ? C.purse : champPurse()) * (1 + bonus) / 10) * 10) + '</b>' + (bonus ? ' with a ' + Math.round(bonus * 100) + '% jobs streak bonus' : '. Keep a daily jobs streak going for up to 50% more') + '.</p>';
    const serBtns = '<div class="drag-series" role="group" aria-label="Championship series">' + DRAG_SERIES.map(s => { const ok = !s.cars || s.cars.some(id => garage.cars[id] && garage.cars[id].owned); return '<button type="button" class="drag-series-b' + (s.id === se.id ? ' is-on' : '') + (ok ? '' : ' is-no') + '" data-series="' + s.id + '" aria-pressed="' + (s.id === se.id) + '">' + dragEsc(s.short) + (s.pay > 1 ? '<em>+' + Math.round((s.pay - 1) * 100) + '%</em>' : '') + '</button>'; }).join('') + '</div>';
    const serInfo = '<p class="drag-series-i"><b>' + dragEsc(se.name) + '.</b> ' + dragEsc(se.blurb) + (se.cars ? ' Cars: ' + dragEsc(champCarsText(se)) + '.' : '') + (se.cars && !se.cars.includes(garage.selected) ? ' <span class="drag-series-w">Your ' + dragEsc(selName()) + ' is not in this class.</span>' : '') + '</p>';
    if (!C) return '<div class="drag-champ is-empty">' + serBtns + serInfo + '<ol class="drag-champ-r">' + rounds + '</ol><p>Six rounds against the same three drivers. Win 10 points, a clean loss 4, a perfect launch on a win adds 1. ' + (se.id === 'speed' ? 'The final on the salt pays double.' : 'The final under the lights pays double.') + (T.includes('bo') ? ' The burnout round pays a third of your judges score in points, so 27 out of 30 is 9 points.' : '') + '</p>' + foot + '</div>';
    const rows = [{ n: 'You', car: selName(), p: C.pts[0], me: 1 }].concat(C.field.map((f, i) => ({ n: f.name, car: dragSpec(f.car).name, p: C.pts[i + 1], me: 0 }))).sort((a, b) => b.p - a.p || b.me - a.me);
    return '<div class="drag-champ"><p class="drag-series-n">' + dragEsc(se.name) + (se.cars ? ' · ' + dragEsc(champCarsText(se)) : '') + '</p><ol class="drag-champ-r">' + rounds + '</ol><table class="drag-champ-t"><thead><tr><th>Pos</th><th>Driver</th><th>Pts</th></tr></thead><tbody>' + rows.map((x, i) => '<tr' + (x.me ? ' class="is-me"' : '') + '><td>P' + (i + 1) + '</td><td><b>' + dragEsc(x.n) + '</b><span>' + dragEsc(x.car) + '</span></td><td>' + x.p + '</td></tr>').join('') + '</tbody></table>' + foot + '</div>';
  }
  const STREET_STAKES = [0, 500, 1500, 5000];
  function streetStake() { const v = garage.streetStake | 0; return STREET_STAKES.includes(v) ? v : 0; }
  function streetPurse() { return Math.round(quickPurse() * 1.2 / 10) * 10; }
  function streetHow() { return '<p><b>Street race and midnight run.</b> No tree and no burnout box, the tyres are already warm. The flagger stands between the lanes and lifts the chequered flag, then drops it anywhere from 0.7 to 2.5 seconds later. ' + (kbUser ? 'Hold Enter to keep the needle in the green zone while the flag is up, hold Space, and let it go (or press Up) the moment the flag drops.' : 'Hold the Gas in the green zone while the flag is up and tap the shifter the moment it drops (or hold the Clutch with the Gas and let it go on the drop).') + ' Watch the flag, not the other car. Go before it drops and you jumped the flag: the race and any stake are gone. In the rain, launch at the low end of the green zone.</p>'; }
  /* the speed week board: the five fastest traps on this device, any car */
  function speedHtml() {
    const top = garage.speedTop || [];
    return '<div class="drag-champ drag-speedwk"><p class="drag-series-n">Speed week board · this device</p>' + (top.length ? '<table class="drag-champ-t"><thead><tr><th>Pos</th><th>Car</th><th>km/h</th></tr></thead><tbody>' + top.map((v, i) => '<tr' + (v[1] === garage.selected ? ' class="is-me"' : '') + '><td>' + (i + 1) + '</td><td><b>' + dragEsc(dragSpec(v[1]).name) + '</b><span>' + dragEsc(dragNiceDay(v[2])) + '</span></td><td>' + v[0] + '</td></tr>').join('') + '</tbody></table>' : '<p class="drag-speedwk-e">No passes yet. The board fills with your fastest traps.</p>') + '</div>';
  }
  function rollPurse() { return Math.round(quickPurse() * 1.3 / 10) * 10; }
  function rollHow() { return '<p><b>Roll race.</b> Both cars roll down the runway side by side at 60 km/h in a cruising gear, no burnout and no tree. The starter sounds the horn three times and the third blast is the go. The gap between blasts changes every race, so listen and watch the horn lamps. ' + (kbUser ? 'Hold Space while you roll and let it go (or press Up) on the third horn, with Enter held for gas. Down drops a gear early if you want more revs.' : 'Hold the Gas and tap the shifter on the third horn, or hold the Clutch too and let it go on the third.') + ' The auto kicks down a gear for you. Go before the third horn and you jumped it. Times run from the third horn, so a slow reaction costs time on the slip, and rolling times do not go on the standing start boards.</p>'; }
  function midnightPurse() { return Math.round(streetPurse() * 5 / 10) * 10; }
  function bracketPurse() { return Math.round(quickPurse() * 1.5 / 10) * 10; }
  function paintCash() { cashEl.textContent = dragMoney(garage.cash); }
  function today() { return dragDay(); }
  /* Burnout of the day: one target score per date (same for everyone), beat it once a day for a bonus. */
  function boTarget() { return 18 + dragHash('burnout' + today()) % 8; }
  const BO_DAY_BONUS = 500;
  function dailyState() { if (garage.daily.day !== today()) garage.daily = { day: today(), won: false, tries: 0 }; return garage.daily; }
  function chapterOf(i) { return DRAG_RIVALS[i] ? DRAG_RIVALS[i].ch : 3; }
  function chapterOpen(ch) { const first = DRAG_RIVALS.findIndex(r => r.ch === ch); return first <= garage.story.beaten; }
  function hyperOpen() { return garage.story.beaten >= DRAG_HYPER_AT; }
  function carLock(car) {
    if (garage.cars[car.id] && garage.cars[car.id].owned) return '';
    if (car.id === 'promod') return (garage.ladders | 0) >= 3 ? '' : 'Win 3 ladder trophies (' + Math.min(3, garage.ladders | 0) + ' of 3)';
    if (car.id === 'lakester') return (garage.saltSide | 0) >= DRAG_SALT_SIDE.length ? '' : garage.story.beaten >= DRAG_SALT_AT ? 'Beat Old Salt Ray in Salt week (Story tab)' : 'Beat The GOAT, then win Salt week';
    if (car.id === 'funny') return garage.pinks && garage.pinks.zero ? '' : 'Win the Apex EV from Zero on pink slips';
    if (car.id === 'apex') return garage.story.beaten > DRAG_RIVALS.findIndex(r => r.id === 'zero') ? '' : 'Beat Zero, the final boss, to unlock';
    if (car.boss) return hyperOpen() ? '' : 'Beat The Doctor to unlock';
    return '';
  }
  function isEvent(k) { return k === 'weekly' || k === 'season'; }
  function evState(kind) { const key = kind === 'weekly' ? dragWeek() : dragMonth(); let s = garage.ev[kind]; if (!s || s.key !== key) s = garage.ev[kind] = { key, won: false, run: null }; return s; }
  /* the weekly cup theme id this week (older saved runs have no theme field, so fall back to the title) */
  function weeklyTheme() { const ev = evInfo('weekly'); return ev.theme || (DRAG_WEEKLY.find(t => t.name === ev.title) || {}).id || ''; }
  function evInfo(kind) { const s = evState(kind); return s.run || (kind === 'weekly' ? dragWeeklyEvent(garage, s.key) : dragSeasonEvent(garage, s.key)); }
  function rivalFor(p) {
    if (isEvent(p.kind)) { const ev = evInfo(p.kind); return Object.assign({}, ev.rival, { track: ev.tracks[ev.round | 0], rule: ev.rule }); }
    if (p.kind === 'story' || p.kind === 'pink') return DRAG_RIVALS[p.idx];
    if (p.kind === 'saltwk') return p.idx === DRAG_SALT_SIDE.length ? DRAG_SALT_YEAR : DRAG_SALT_SIDE[p.idx] || DRAG_SALT_SIDE[0];
    if (p.kind === 'market') return p.idx === DRAG_MARKET_SIDE.length ? DRAG_MARKET_WEEK : DRAG_MARKET_SIDE[p.idx] || DRAG_MARKET_SIDE[0];
    if (p.kind === 'club') { const c = dragClub(p.club); return p.idx === c.rivals.length ? dragClubAgain(c) || c.rivals[0] : c.rivals[p.idx] || c.rivals[0]; }
    if (p.kind === 'nitro') return p.idx === DRAG_NITRO_SIDE.length ? DRAG_NITRO_WEEK : DRAG_NITRO_SIDE[p.idx] || DRAG_NITRO_SIDE[0];
    if (p.kind === 'daily') return dragDailyRival(garage, today());
    if (p.kind === 'cup') return garage.cup ? Object.assign({}, garage.cup.rival, { track: garage.cup.tracks[garage.cup.round] }) : null;
    if (p.kind === 'test' || p.kind === 'burnout' || p.kind === 'speed') return null;
    if (p.kind === 'champ') return garage.champ ? Object.assign({}, garage.champ.field[garage.champ.round % 3], { track: champBoNow() ? 'estate' : champTracks()[garage.champ.round] }) : null;
    if (isBattle(p.kind)) return battleRival(p.kind);
    if (p.kind === 'midnight') return garage.midnight ? Object.assign({}, garage.midnight.rivals[garage.midnight.round], { track: 'city' }) : null;
    if (p.kind === 'ladder') return garage.ladder ? Object.assign({}, garage.ladder.rivals[garage.ladder.round], { track: garage.ladder.track }) : null;
    return p.rival || null;
  }
  function selName() { return dragSpec(garage.selected).name; }
  function paintGo() {
    const r = rivalFor(pick);
    if (pick.kind === 'story' || pick.kind === 'saltwk' || pick.kind === 'nitro' || pick.kind === 'market' || pick.kind === 'club') goBtn.textContent = 'Race ' + r.name;
    else if (pick.kind === 'pink') goBtn.textContent = confirm === 'pink' ? 'Tap again to bet your ' + selName() : 'Race ' + r.name + ' for pink slips';
    else if (pick.kind === 'daily') goBtn.textContent = 'Race the daily challenge';
    else if (pick.kind === 'cup') goBtn.textContent = garage.cup ? 'Cup round ' + (garage.cup.round + 1) + ' of 3' : 'Start the track day cup';
    else if (isEvent(pick.kind)) { const s = evState(pick.kind), ev = evInfo(pick.kind); goBtn.textContent = s.won ? (pick.kind === 'weekly' ? 'Won this week' : 'Won this month') : s.run ? ev.title + ', round ' + (ev.round + 1) + ' of ' + ev.rounds : 'Start the ' + (pick.kind === 'weekly' ? 'weekly cup' : 'season cup'); }
    else if (pick.kind === 'test') goBtn.textContent = 'Stage test and tune';
    else if (pick.kind === 'speed') goBtn.textContent = 'Make a speed week pass';
    else if (pick.kind === 'midnight') goBtn.textContent = garage.midnight ? 'Midnight run, race ' + (garage.midnight.round + 1) + ' of 3 against ' + r.name : 'Start the midnight run';
    else if (pick.kind === 'roll') goBtn.textContent = 'Roll out for a roll race';
    else if (pick.kind === 'street') goBtn.textContent = 'Line up for a street race' + (streetStake() ? ', ' + dragMoney(streetStake()) + ' on it' : '');
    else if (pick.kind === 'burnout') goBtn.textContent = 'Into the burnout box';
    else if (isBattle(pick.kind)) goBtn.textContent = 'Burnout battle with ' + r.name;
    else if (pick.kind === 'champ' && champBoNow()) goBtn.textContent = (champSer().id === 'open' ? 'Season ' : champSer().short + ' season ') + garage.champ.n + ', round ' + (garage.champ.round + 1) + ' of 6: burnout';
    else if (pick.kind === 'duel') goBtn.textContent = duel.p === 2 ? 'Player 2, stage against Player 1' : 'Player 1, stage';
    else if (pick.kind === 'bracket') goBtn.textContent = 'Stage bracket race, dial ' + bracketDial().toFixed(2);
    else if (pick.kind === 'champ') goBtn.textContent = garage.champ ? (champSer().id === 'open' ? 'Season ' : champSer().short + ' season ') + garage.champ.n + ', round ' + (garage.champ.round + 1) + ' of 6 vs ' + r.name : 'Start ' + (champSer().id === 'open' ? 'championship' : champSer().short.toLowerCase()) + ' season ' + ((garage.champRun | 0) + 1);
    else if (pick.kind === 'ladder') goBtn.textContent = garage.ladder ? LADDER_ROUND[garage.ladder.round] + ' vs ' + garage.ladder.rivals[garage.ladder.round].name + ', dial ' + bracketDial().toFixed(2) : 'Enter the bracket ladder, dial ' + bracketDial().toFixed(2);
    else goBtn.textContent = 'Stage quick race';
    goBtn.classList.toggle('is-pink', pick.kind === 'pink');
  }
  function paintTrans() {
    transEl.querySelectorAll('[data-trans]').forEach(btn => btn.classList.toggle('is-on', btn.getAttribute('data-trans') === garage.trans));
    const tb = transEl.querySelector('[data-tree]');
    if (tb) { tb.textContent = garage.pro ? 'Pro tree' : 'Sportsman tree'; tb.classList.toggle('is-on', garage.pro); }
  }
  function award(id) {
    if (garage.badges[id]) return '';
    garage.badges[id] = true;
    const b = DRAG_BADGES.find(x => x.id === id);
    if (b) toast('Badge unlocked', b.name, 'badge');
    return b ? ' Badge: ' + b.name + '.' : '';
  }
  /* Toasts: badges, jobs, cars and liveries slide in over the strip one at a time */
  const toastQ = []; let toastOn = false, revealShow = false;
  function toast(kicker, text, kind, dur) {
    chime(kind);
    const last = toastQ[toastQ.length - 1];
    if (!dur && last && !last.dur && last.kind === kind && toastQ.length >= 1) { last.n = (last.n || 1) + 1; last.kicker = kicker.replace(/ unlocked$/, 's unlocked'); last.text = last.first + ' + ' + (last.n - 1) + ' more'; }
    else toastQ.push({ kicker, text, kind, first: text, dur });
    if (!toastOn) nextToast();
  }
  function nextToast() {
    const el = document.getElementById('drag-toast'); const t = toastQ.shift();
    if (!el || !t) { toastOn = false; if (el) el.hidden = true; return; }
    toastOn = true; el.hidden = false; el.className = 'drag-toast is-' + t.kind;
    el.innerHTML = '<i aria-hidden="true"></i><span><b>' + dragEsc(t.kicker) + '</b>' + dragEsc(t.text) + '</span>';
    void el.offsetWidth; el.classList.add('is-in');
    setTimeout(() => { el.classList.remove('is-in'); setTimeout(nextToast, 260); }, t.dur || 2300);
  }
  function jobsState() {
    const day = today();
    if (garage.jobs.day !== day) garage.jobs = { day, prog: {}, done: {}, all: false };
    return { list: dragJobsFor(day, garage.story.beaten >= DRAG_SALT_AT, !!((garage.cars.kei && garage.cars.kei.owned) || (garage.cars.keivan && garage.cars.keivan.owned)), DRAG_CLUBS.filter(clubOpen).map(c => c.key)), st: garage.jobs };
  }
  function jobsHtml() {
    const { list, st } = jobsState(), y = garage.streak;
    const rows = list.map(j => { const n = Math.min(j.n, st.prog[j.id] | 0), done = !!st.done[j.id]; return '<li class="' + (done ? 'is-done' : '') + '"><span class="drag-job-t">' + dragEsc(j.text) + '</span><span class="drag-job-p"><i style="width:' + Math.round(n / j.n * 100) + '%"></i></span><span class="drag-job-r">' + (done ? 'Paid' : n + '/' + j.n + ' · ' + dragMoney(j.pay)) + '</span></li>'; }).join('');
    return '<div class="drag-jobs"><div class="drag-jobs-h"><b>Today’s jobs</b><span>' + (st.all ? 'All done. Back tomorrow.' : 'Finish all three for a ' + dragMoney(1000) + ' bonus') + (y.n ? ' · Streak ' + y.n + ' day' + (y.n > 1 ? 's' : '') : '') + '</span></div><ul>' + rows + '</ul></div>';
  }
  function jobsAfterRace(ev) {
    const { list, st } = jobsState(); let pay = 0, note = '';
    list.forEach(j => {
      if (st.done[j.id]) return;
      const add = ev[j.id] | 0; if (!add) return;
      st.prog[j.id] = Math.min(j.n, (st.prog[j.id] | 0) + add);
      if (st.prog[j.id] >= j.n) { st.done[j.id] = true; pay += j.pay; toast('Job done', j.text + ' +' + dragMoney(j.pay), 'job'); }
    });
    if (!st.all && list.every(j => st.done[j.id])) {
      st.all = true; pay += 1000;
      const y = garage.streak, prevDay = dragDay(new Date(Date.now() - 864e5));
      y.n = y.last === prevDay ? y.n + 1 : y.last === st.day ? y.n : 1; y.last = st.day; y.best = Math.max(y.best, y.n);
      toast('All jobs done', '+' + dragMoney(1000) + ' bonus · streak ' + y.n, 'job');
    }
    if (pay) { garage.cash += pay; note = ' Jobs paid ' + dragMoney(pay) + '.'; }
    return note;
  }
  function paintSound() { soundBtn.textContent = garage.sound ? 'Sound on' : 'Sound off'; soundBtn.setAttribute('aria-pressed', garage.sound ? 'true' : 'false'); soundBtn.classList.toggle('is-on', garage.sound); }
  function idleRead() {
    const r = rivalFor(pick);
    const how = kbUser ? (garage.trans === 'manual' ? 'Keyboard: hold Enter to rev into the green zone, hold Space for the clutch and let it go on green (or press Up). To shift, hold Space and press Up, or Down to drop a gear.' : 'Keyboard: hold Enter to rev into the green zone, then let go of Space or press Up on green. The auto shifts for you.') : garage.trans === 'manual' ? 'Hold the Gas pedal to rev into the green zone, then tap the shifter on green (or hold the Clutch with the Gas and let it go on green). To shift, lift the Gas or hold the Clutch, then tap the shifter.' : 'Hold the Gas pedal to rev into the green zone and tap the shifter on green. The auto shifts for you.';
    const howRoll = kbUser ? 'Keyboard: hold Space while you roll, keep Enter down, and let Space go (or press Up) on the third horn.' : garage.trans === 'manual' ? 'Hold the Gas and tap the shifter on the third horn, or hold the Clutch with the Gas and let it go on the third.' : 'Hold the Gas and tap the shifter on the third horn.';
    const howSt = (kbUser ? 'Keyboard: hold Enter in the green zone while the flag is up, hold Space, and let it go (or press Up) the moment the flag drops.' : garage.trans === 'manual' ? 'Hold the Gas in the green zone while the flag is up, then tap the shifter the moment it drops (or hold the Clutch with the Gas and let it go on the drop).' : 'Hold the Gas in the green zone while the flag is up and tap the shifter the moment it drops. The auto shifts for you.') + ' Go before the drop and you lose.' + (garage.flagRt ? ' Your best flag reaction is ' + garage.flagRt.toFixed(3) + 's.' : '');
    let lead = '';
    if (pick.kind === 'story' || pick.kind === 'saltwk' || pick.kind === 'nitro' || pick.kind === 'market' || pick.kind === 'club') lead = (pick.kind === 'club' ? dragClub(pick.club).name + (r.again ? ', ' + DRAG_CLUB_AGAIN[pick.club].label + ', ' : ', race ' + (pick.idx + 1) + ' of 3, ') + dragClub(pick.club).only + '. ' + (pick.club === 'show' && dragClub('show').cars.includes(garage.selected) ? polishText() + ' ' : '') : '') + (pick.kind === 'market' ? (r.weekly ? 'Market day, the Saturday rematch, Mini Trucks and Kei Vans only. ' : 'Market day, race ' + (pick.idx + 1) + ' of 3, Mini Trucks and Kei Vans only. ') : '') + (pick.kind === 'saltwk' ? (r.yearly ? 'Salt week ' + new Date().getFullYear() + ', the yearly rematch. ' : 'Salt week, race ' + (pick.idx + 1) + ' of 3. ') : pick.kind === 'nitro' ? (r.weekly ? 'Nitro night, the weekly rematch, Funny Cars only. ' : 'Nitro night, race ' + (pick.idx + 1) + ' of 3, Funny Cars only. ') : '') + r.intro + ' Track: ' + dragTrack(r.track).name.toLowerCase() + '. ';
    else if (pick.kind === 'pink') lead = 'Pink slips with ' + r.name + '. Win and the ' + dragSpec(r.car).name + ' is yours. Lose and ' + r.name + ' takes your ' + selName() + '. ';
    else if (pick.kind === 'daily') lead = r.intro + ' ';
    else if (pick.kind === 'cup') lead = garage.cup ? 'Track day cup with ' + r.name + ' in the ' + dragSpec(r.car).name + '. Round ' + (garage.cup.round + 1) + ' on the ' + dragTrack(r.track).name.toLowerCase() + '. You ' + garage.cup.wins + ', ' + r.name + ' ' + garage.cup.losses + '. ' : 'Track day cup: best of three against one rival, one round on each of three tracks. Win the cup for ' + dragMoney(cupPurse()) + '. ';
    else if (isEvent(pick.kind)) { const s = evState(pick.kind), ev = evInfo(pick.kind); lead = s.won ? 'You won this ' + (pick.kind === 'weekly' ? 'week\u2019s cup. A new one starts Monday. ' : 'month\u2019s ' + ev.title + '. A new champion arrives next month. ') : s.run ? ev.title + ' with ' + r.name + ' in the ' + dragSpec(r.car).name + '. Round ' + (ev.round + 1) + ' of ' + ev.rounds + ' on the ' + dragTrack(r.track).name.toLowerCase() + '. You ' + ev.wins + ', ' + r.name + ' ' + ev.losses + '. ' : ev.title + ': ' + ev.carsText + ', ' + ev.rule.text.toLowerCase() + '. First to ' + ev.need + ' wins against ' + r.name + ' in the ' + dragSpec(r.car).name + '. Win ' + dragMoney(ev.purse) + '. '; }
    else if (pick.kind === 'speed') { const v = garage.cars[garage.selected].vmax | 0; lead = 'Speed week on the salt lake. A solo half mile pass in the ' + selName() + ', nobody beside you. Only the trap speed at the half mile counts. ' + (v ? 'Your record in this car is ' + v + ' km/h: beat it for ' + dragMoney(8) + ' a km/h. ' : 'Your first pass sets the record and pays ' + dragMoney(300) + '. '); }
    else if (pick.kind === 'test' && pick.online) lead = 'Chasing the online ghost of ' + pick.online.handle + ' on the ' + dragTrack(pick.online.track).name.toLowerCase() + '. ';
    else if (pick.kind === 'duel') lead = duel.p === 2 ? 'Player 2: pass the device over. Player 1 ran ' + (duel.a.foul ? 'a red light' : duel.a.dnf ? 'a DNF' : duel.a.et.toFixed(3) + 's in the ' + duel.a.name) + ' on the ' + dragTrack(duel.a.track).name.toLowerCase() + '. Pick any car you own in the garage, then race the ghost. ' : 'Pass and play on one device. Player 1 runs first and sets a ghost, then hands over. Player 2 races that ghost. First to the line, reaction included, wins. ';
    else if (pick.kind === 'burnout') lead = 'Burnout contest on the industrial estate in the ' + selName() + '. Hold the gas to build smoke, feather it to keep the needle in the gold smoke zone, and back off before the limiter. Pop the tyres right at the end for a bonus. ' + (garage.boDay === today() ? 'Today\'s target is already beaten.' : 'Today\'s target is ' + boTarget() + ' for a ' + dragMoney(BO_DAY_BONUS) + ' bonus.');
    else if (isBattle(pick.kind)) { const b = battleBoss(pick.kind), n = battleWins(b); lead = 'Burnout battle. ' + b.lead + ' Nine seconds side by side, the same three judges, highest score wins. ' + (n ? 'You have beaten ' + r.name + ' ' + n + (n > 1 ? ' times' : ' time') + '. A rematch pays ' + dragMoney(b.again) + '. ' : 'Beat ' + r.name + ' for ' + dragMoney(b.pay) + ' and the badge. ') + 'Hold the gas to build smoke, keep the needle in the gold zone, stay off the limiter. '; }
    else if (pick.kind === 'champ' && champBoNow()) lead = 'Championship season ' + garage.champ.n + ', round ' + (garage.champ.round + 1) + ': the burnout round on the industrial estate. Three judges score you out of 30 and a third of it goes on the points table. The other three drivers do theirs too. You are P' + champPlace(garage.champ) + ' on ' + garage.champ.pts[0] + ' points. Hold the gas to build smoke, keep the needle in the gold zone and stay off the limiter. ';
    else if (pick.kind === 'test') lead = dragGhosts()[dragGhostKey(garage.selected, garage.track)] ? 'Solo pass against the ghost of your best run in this car. ' : 'Solo pass with a timing slip. Your best clean run becomes a ghost to chase. ';
    else if (pick.kind === 'champ') lead = garage.champ ? 'Championship season ' + garage.champ.n + ', round ' + (garage.champ.round + 1) + (garage.champ.round === 5 ? ' (the final, double points)' : '') + ' against ' + r.name + ' in the ' + dragSpec(r.car).name + ' on the ' + dragTrack(r.track).name.toLowerCase() + '. You are P' + champPlace(garage.champ) + ' on ' + garage.champ.pts[0] + ' points. ' : 'A six round championship against three drivers across day, wet, night, coast and outback tracks. ';
    else if (pick.kind === 'ladder') lead = garage.ladder ? 'Bracket ladder, ' + LADDER_ROUND[garage.ladder.round].toLowerCase() + ' against ' + r.name + ' in the ' + dragSpec(r.car).name + ' on the ' + dragTrack(garage.ladder.track).name.toLowerCase() + '. Your dial is ' + bracketDial().toFixed(2) + 's. Lose and you are out. ' : 'Bracket ladder: eight cars, three bracket rounds, one trophy worth ' + dragMoney(ladderPurse()) + '. Lose once and you are out. ';
    else if (pick.kind === 'roll') lead = 'Roll race on the airstrip against a rival matched to your car. Both cars rolling at 60 km/h, go on the third horn. ';
    else if (pick.kind === 'street') lead = 'Street race on the City night strip against a rival matched to your car. No burnout box and no tree: the flagger lifts the flag, then drops it at random. ' + (streetStake() ? dragMoney(streetStake()) + ' each on the line. ' : '')
    else if (pick.kind === 'midnight') lead = garage.midnight ? 'Midnight run, race ' + (garage.midnight.round + 1) + ' of 3 against ' + r.name + ' in the ' + dragSpec(r.car).name + ' stage ' + r.lvl + '. Flag start on the City night strip. Lose and you are out. ' : 'Midnight run: three street races in a row on the City night strip, each rival quicker than the last, for ' + dragMoney(midnightPurse()) + ' and a trophy. Lose once and you are out. '
    else if (pick.kind === 'bracket') lead = 'Bracket race on the ' + dragTrack(garage.track).name.toLowerCase() + '. Your dial in is ' + bracketDial().toFixed(2) + 's. The slower dial gets the green first. First to the line wins, but run quicker than your dial and you break out and lose. ';
    else lead = 'Quick race on the ' + dragTrack(garage.track).name.toLowerCase() + ' against a rival matched to your car. ';
    readEl.textContent = lead + (pick.kind === 'burnout' || isBattle(pick.kind) || (pick.kind === 'champ' && champBoNow()) ? '' : dragIsStreet(pick.kind) ? howSt : dragIsRoll(pick.kind) ? howRoll : how);
  }
  let paintedTab = '';
  function paintTabs() {
    /* Same tab repainted (a setting changed): keep the page and the panel where they were. */
    const keep = paintedTab === tab ? { y: window.scrollY, p: panelEl.scrollTop } : null;
    paintTabsNow();
    paintedTab = tab;
    if (keep) { panelEl.scrollTop = keep.p; if (Math.abs(window.scrollY - keep.y) > 1) window.scrollTo(0, keep.y); }
  }
  function paintTabsNow() {
    tabsEl.querySelectorAll('[data-tab]').forEach(btn => { const onTab = btn.getAttribute('data-tab') === tab; btn.classList.toggle('is-on', onTab); btn.setAttribute('aria-selected', onTab ? 'true' : 'false'); });
    if (tab === 'story') panelEl.innerHTML = storyHtml();
    else if (tab === 'race') panelEl.innerHTML = raceHtml();
    else if (tab === 'career') { panelEl.innerHTML = careerHtml(); paintBoard(); }
    else if (tab === 'tune') { panelEl.innerHTML = tuneHtml(); drawDyno(); drawGears(); drawCompare(); }
    else { panelEl.innerHTML = garageHtml(); drawShow(); if (revealShow) { revealShow = false; const sv = document.getElementById('drag-show'); if (sv) sv.classList.add('is-reveal'); } }
  }
  function storyHtml() {
    const done = garage.story.beaten;
    const all = done >= DRAG_RIVALS.length;
    let html = '<div class="drag-panel-h"><h2>Story</h2><p>' + (all ? 'You beat The Legend. Rematch anyone, or race the bosses for pink slips.' : done + ' of ' + DRAG_RIVALS.length + ' rivals beaten. Beat each one to unlock the next.') + '</p></div>';
    DRAG_STORY.forEach(chap => {
      const open = chapterOpen(chap.ch);
      html += '<div class="drag-chap' + (open ? '' : ' is-locked') + '"><p class="drag-chap-k">Chapter ' + chap.ch + '</p><h3>' + dragEsc(chap.title) + '</h3><p class="drag-chap-p">' + (open ? dragEsc(chap.intro) : 'Locked. Beat the chapter ' + (chap.ch - 1) + ' boss to get in.') + '</p>';
      if (open) {
        html += '<div class="drag-ladder">' + DRAG_RIVALS.map((r, i) => {
          if (r.ch !== chap.ch) return '';
          const state = i < done ? 'beaten' : i === done ? 'next' : 'locked';
          const sel = (pick.kind === 'story' || pick.kind === 'pink') && pick.idx === i ? ' is-on' : '';
          const car = dragSpec(r.car);
          const purse = state === 'beaten' ? 'Rematch ' + dragMoney(Math.round(r.purse * 0.3)) : 'Purse ' + dragMoney(r.purse);
          const tag = state === 'beaten' ? '<i class="drag-tag is-win">Beaten</i>' : state === 'next' ? '<i class="drag-tag is-next">Next</i>' : '<i class="drag-tag">Locked</i>';
          const pinkBtn = state === 'beaten' && r.pink ? '<button type="button" class="drag-pink' + (pick.kind === 'pink' && pick.idx === i ? ' is-on' : '') + '" data-pink="' + i + '">Pink slips' + (garage.pinks[r.id] ? ' again' : '') + '</button>' : '';
          return '<div class="drag-rival-w"><button type="button" class="drag-rival is-' + state + sel + '" data-rival="' + i + '"' + (state === 'locked' ? ' disabled' : '') + '><span class="drag-rival-f">' + dragFace(r.id, r.boss, 40) + '<i>' + (i + 1) + '</i></span><span class="drag-rival-b"><b>' + dragEsc(r.name) + (r.boss ? ' <em>Boss</em>' : '') + '</b><span>' + (state === 'locked' ? 'Beat ' + dragEsc(DRAG_RIVALS[i - 1].name) + ' first' : dragEsc(car.name) + ' stage ' + r.lvl + ' · ' + dragEsc(dragTrack(r.track).short)) + '</span><span class="drag-rival-p">' + (state === 'locked' ? '' : purse) + '</span></span>' + tag + '</button>' + pinkBtn + '</div>';
        }).join('') + '</div>';
      }
      html += '</div>';
    });
    return html + saltHtml() + nitroHtml() + marketHtml() + DRAG_CLUBS.map(clubHtml).join('');
  }
  /* Salt week side event card under the chapters */
  function saltHtml() {
    const open = garage.story.beaten >= DRAG_SALT_AT, done = garage.saltSide | 0;
    let h = '<div class="drag-chap drag-sidev' + (open ? '' : ' is-locked') + '"><p class="drag-chap-k">Side event</p><h3>Salt week</h3><p class="drag-chap-p">' + (open ? (done >= DRAG_SALT_SIDE.length ? 'You won Salt week. The Lakester is in the garage shop. Rematch anyone on the half mile, and Ray comes back every year with a trophy on the line.' : 'An invite to speed week on the salt lake. Three half mile races against the regulars, wind and all. Beat Old Salt Ray and the Lakester is yours to buy.') : 'Locked. Beat The GOAT to get an invite.') + '</p>';
    if (open) h += '<div class="drag-ladder">' + DRAG_SALT_SIDE.map((r, i) => {
      const state = i < done ? 'beaten' : i === done ? 'next' : 'locked', sel = pick.kind === 'saltwk' && pick.idx === i ? ' is-on' : '';
      const purse = state === 'beaten' ? 'Rematch ' + dragMoney(Math.round(r.purse * 0.3)) : 'Purse ' + dragMoney(r.purse);
      const tag = state === 'beaten' ? '<i class="drag-tag is-win">Beaten</i>' : state === 'next' ? '<i class="drag-tag is-next">Next</i>' : '<i class="drag-tag">Locked</i>';
      return '<div class="drag-rival-w"><button type="button" class="drag-rival is-' + state + sel + '" data-salt="' + i + '"' + (state === 'locked' ? ' disabled' : '') + '><span class="drag-rival-f">' + dragFace(r.id, r.boss, 40) + '<i>' + (i + 1) + '</i></span><span class="drag-rival-b"><b>' + dragEsc(r.name) + (r.boss ? ' <em>Boss</em>' : '') + '</b><span>' + (state === 'locked' ? 'Beat ' + dragEsc(DRAG_SALT_SIDE[i - 1].name) + ' first' : dragEsc(dragSpec(r.car).name) + ' stage ' + r.lvl + ' · ' + dragEsc(dragTrack(r.track).short)) + '</span><span class="drag-rival-p">' + (state === 'locked' ? '' : purse) + '</span></span>' + tag + '</button></div>';
    }).join('') + saltYearRow(done) + '</div>';
    return h + '</div>';
  }
  /* Salt week yearly rematch row, once Salt week is won: Ray one stage up, a trophy each calendar year */
  function saltYearRow(done) {
    if (done < DRAG_SALT_SIDE.length) return '';
    const yr = new Date().getFullYear(), won = (garage.saltYear | 0) === yr, r = DRAG_SALT_YEAR, i = DRAG_SALT_SIDE.length, sel = pick.kind === 'saltwk' && pick.idx === i ? ' is-on' : '';
    const purse = won ? 'Rematch ' + dragMoney(Math.round(r.purse * 0.3)) : 'Trophy and ' + dragMoney(r.purse);
    const tag = won ? '<i class="drag-tag is-win">Won ' + yr + '</i>' : '<i class="drag-tag is-next">Yearly</i>';
    return '<div class="drag-rival-w"><button type="button" class="drag-rival is-' + (won ? 'beaten' : 'next') + sel + '" data-salt="' + i + '"><span class="drag-rival-f">' + dragFace(r.id, true, 40) + '<i>' + String(yr).slice(2) + '</i></span><span class="drag-rival-b"><b>Salt week ' + yr + ' <em>Rematch</em></b><span>' + dragEsc(r.name) + ', ' + dragEsc(dragSpec(r.car).name) + ' stage ' + r.lvl + ' · ' + dragEsc(dragTrack(r.track).short) + '</span><span class="drag-rival-p">' + purse + '</span></span>' + tag + '</button></div>';
  }
  /* Nitro night side event card: Funny Cars only, opens once you own one */
  function nitroHtml() {
    const open = !!(garage.cars.funny && garage.cars.funny.owned), done = garage.nitroSide | 0;
    let h = '<div class="drag-chap drag-sidev drag-nitro' + (open ? '' : ' is-locked') + '"><p class="drag-chap-k">Side event</p><h3>Nitro night</h3><p class="drag-chap-p">' + (open ? (done >= DRAG_NITRO_SIDE.length ? 'You won Nitro night and The Burner\u2019s colours. Rematch anyone under the lights, and The Burner wants a rematch every week.' + ((garage.nitroWeeks | 0) ? ' Weekly rematches won: ' + (garage.nitroWeeks | 0) + '.' : '') : 'Funny Cars only. Three passes on the night quarter with header flames up to the light towers. Beat The Burner and his Nitro night livery is yours for every car.') : 'Locked. Buy the Funny Car to get a lane on Nitro night.') + '</p>';
    if (open) h += '<div class="drag-ladder">' + DRAG_NITRO_SIDE.map((r, i) => {
      const state = i < done ? 'beaten' : i === done ? 'next' : 'locked', sel = pick.kind === 'nitro' && pick.idx === i ? ' is-on' : '';
      const purse = state === 'beaten' ? 'Rematch ' + dragMoney(Math.round(r.purse * 0.3)) : 'Purse ' + dragMoney(r.purse);
      const tag = state === 'beaten' ? '<i class="drag-tag is-win">Beaten</i>' : state === 'next' ? '<i class="drag-tag is-next">Next</i>' : '<i class="drag-tag">Locked</i>';
      return '<div class="drag-rival-w"><button type="button" class="drag-rival is-' + state + sel + '" data-nitro="' + i + '"' + (state === 'locked' ? ' disabled' : '') + '><span class="drag-rival-f">' + dragFace(r.id, r.boss, 40) + '<i>' + (i + 1) + '</i></span><span class="drag-rival-b"><b>' + dragEsc(r.name) + (r.boss ? ' <em>Boss</em>' : '') + '</b><span>' + (state === 'locked' ? 'Beat ' + dragEsc(DRAG_NITRO_SIDE[i - 1].name) + ' first' : dragEsc(dragSpec(r.car).name) + ' stage ' + r.lvl + ' · ' + dragEsc(dragTrack(r.track).short)) + '</span><span class="drag-rival-p">' + (state === 'locked' ? '' : purse) + '</span></span>' + tag + '</button></div>';
    }).join('') + nitroWeekRow(done) + '</div>';
    return h + '</div>';
  }
  /* Market day side event card: Mini Truck and Kei Van only, opens once you own one */
  function marketHtml() {
    const open = !!((garage.cars.kei && garage.cars.kei.owned) || (garage.cars.keivan && garage.cars.keivan.owned)), done = garage.marketSide | 0;
    let h = '<div class="drag-chap drag-sidev drag-market' + (open ? '' : ' is-locked') + '"><p class="drag-chap-k">Side event</p><h3>Market day</h3><p class="drag-chap-p">' + (open ? (done >= DRAG_MARKET_SIDE.length ? 'You are the Kei King now. The hubcap crown is on your shelf. Rematch anyone behind the markets.' : 'Mini Trucks and Kei Vans only. Three races behind the Saturday markets with a tray full of watermelons. Beat The Kei King for the hubcap crown.') : 'Locked. Buy a Mini Truck or a Kei Van to get a spot at the markets.') + '</p>';
    if (open) h += '<div class="drag-ladder">' + DRAG_MARKET_SIDE.map((r, i) => {
      const state = i < done ? 'beaten' : i === done ? 'next' : 'locked', sel = pick.kind === 'market' && pick.idx === i ? ' is-on' : '';
      const purse = state === 'beaten' ? 'Rematch ' + dragMoney(Math.round(r.purse * 0.3)) : 'Purse ' + dragMoney(r.purse);
      const tag = state === 'beaten' ? '<i class="drag-tag is-win">Beaten</i>' : state === 'next' ? '<i class="drag-tag is-next">Next</i>' : '<i class="drag-tag">Locked</i>';
      return '<div class="drag-rival-w"><button type="button" class="drag-rival is-' + state + sel + '" data-market="' + i + '"' + (state === 'locked' ? ' disabled' : '') + '><span class="drag-rival-f">' + dragFace(r.id, r.boss, 40) + '<i>' + (i + 1) + '</i></span><span class="drag-rival-b"><b>' + dragEsc(r.name) + (r.boss ? ' <em>Boss</em>' : '') + '</b><span>' + (state === 'locked' ? 'Beat ' + dragEsc(DRAG_MARKET_SIDE[i - 1].name) + ' first' : dragEsc(dragSpec(r.car).name) + ' stage ' + r.lvl + ' · ' + dragEsc(dragTrack(r.track).short)) + '</span><span class="drag-rival-p">' + (state === 'locked' ? '' : purse) + '</span></span>' + tag + '</button></div>';
    }).join('') + marketWeekRow(done) + '</div>';
    return h + '</div>';
  }
  function marketWeekRow(done) {
    if (done < DRAG_MARKET_SIDE.length) return '';
    const wk = dragWeek(), won = garage.marketWeek === wk, r = DRAG_MARKET_WEEK, i = DRAG_MARKET_SIDE.length, sel = pick.kind === 'market' && pick.idx === i ? ' is-on' : '';
    const purse = won ? 'Rematch ' + dragMoney(Math.round(r.purse * 0.3)) : 'Purse ' + dragMoney(r.purse);
    const tag = won ? '<i class="drag-tag is-win">Won this week</i>' : '<i class="drag-tag is-next">Weekly</i>';
    return '<div class="drag-rival-w"><button type="button" class="drag-rival is-' + (won ? 'beaten' : 'next') + sel + '" data-market="' + i + '"><span class="drag-rival-f">' + dragFace(r.id, true, 40) + '<i>' + wk.slice(-2) + '</i></span><span class="drag-rival-b"><b>Saturday rematch <em>Boss</em></b><span>' + dragEsc(r.name) + ', ' + dragEsc(dragSpec(r.car).name) + ' stage ' + r.lvl + ' · ' + dragEsc(dragTrack(r.track).short) + ((garage.marketWeeks | 0) ? ' · won ' + (garage.marketWeeks | 0) : '') + '</span><span class="drag-rival-p">' + purse + '</span></span>' + tag + '</button></div>';
  }
  function clubOpen(c) { return c.cars.some(id => garage.cars[id] && garage.cars[id].owned); }
  function clubHtml(c) {
    const open = clubOpen(c), done = garage.clubs[c.key] | 0;
    let h = '<div class="drag-chap drag-sidev drag-club drag-club-' + c.key + (open ? '' : ' is-locked') + '"><p class="drag-chap-k">Side event</p><h3>' + dragEsc(c.name) + '</h3><p class="drag-chap-p">' + dragEsc(open ? (done >= c.rivals.length ? c.done : c.blurb) : c.lock) + '</p>';
    if (open) h += '<div class="drag-ladder">' + c.rivals.map((r, i) => {
      const state = i < done ? 'beaten' : i === done ? 'next' : 'locked', sel = pick.kind === 'club' && pick.club === c.key && pick.idx === i ? ' is-on' : '';
      const purse = state === 'beaten' ? 'Rematch ' + dragMoney(Math.round(r.purse * 0.3)) : 'Purse ' + dragMoney(r.purse);
      const tag = state === 'beaten' ? '<i class="drag-tag is-win">Beaten</i>' : state === 'next' ? '<i class="drag-tag is-next">Next</i>' : '<i class="drag-tag">Locked</i>';
      return '<div class="drag-rival-w"><button type="button" class="drag-rival is-' + state + sel + '" data-club="' + c.key + ':' + i + '"' + (state === 'locked' ? ' disabled' : '') + '><span class="drag-rival-f">' + dragFace(r.id, r.boss, 40) + '<i>' + (i + 1) + '</i></span><span class="drag-rival-b"><b>' + dragEsc(r.name) + (r.boss ? ' <em>Boss</em>' : '') + '</b><span>' + (state === 'locked' ? 'Beat ' + dragEsc(c.rivals[i - 1].name) + ' first' : dragEsc(dragSpec(r.car).name) + ' stage ' + r.lvl + ' · ' + dragEsc(dragTrack(r.track).short)) + '</span><span class="drag-rival-p">' + (state === 'locked' ? '' : purse) + '</span></span>' + tag + '</button></div>';
    }).join('') + clubAgainRow(c, done) + '</div>';
    if (open && c.key === 'show') h += '<p class="drag-note">' + dragEsc(polishText()) + '</p>';
    return h + '</div>';
  }
  /* Show and shine judging for the car you have picked (round 56) */
  function polishNow() { const id = dragClub('show').cars.includes(garage.selected) ? garage.selected : 'hardtop'; return dragPolish(garage.cars[id], id, today()); }
  function polishText() { const p = polishNow(); return 'Judges today: paint ' + p.scores[0] + ', livery ' + p.scores[1] + ', plate ' + p.scores[2] + ', ' + p.total + ' out of 30' + (p.bonus ? ', so the purse pays ' + p.bonus + '% more.' : '. Over 18 adds to the purse: try a seventies paint, a seventies livery, a name on the car or the polish shop in the Garage.'); }
  /* weekly or yearly club rematch row (round 54) */
  function clubAgainRow(c, done) {
    const r = dragClubAgain(c); if (!r || done < c.rivals.length) return '';
    const a = DRAG_CLUB_AGAIN[c.key], per = dragClubPeriod(a.every), won = garage.clubAgain[c.key] === per, i = c.rivals.length, sel = pick.kind === 'club' && pick.club === c.key && pick.idx === i ? ' is-on' : '';
    const purse = won ? 'Rematch ' + dragMoney(Math.round(r.purse * 0.3)) : 'Purse ' + dragMoney(r.purse);
    const tag = won ? '<i class="drag-tag is-win">Won this ' + (a.every === 'year' ? 'year' : 'week') + '</i>' : '<i class="drag-tag is-next">' + (a.every === 'year' ? 'Yearly' : 'Weekly') + '</i>';
    const n = garage.clubAgainN[c.key] | 0;
    return '<div class="drag-rival-w"><button type="button" class="drag-rival is-' + (won ? 'beaten' : 'next') + sel + '" data-club="' + c.key + ':' + i + '"><span class="drag-rival-f">' + dragFace(r.id, true, 40) + '<i>' + (a.every === 'year' ? per.slice(-2) : per.slice(-2)) + '</i></span><span class="drag-rival-b"><b>' + dragEsc(a.label) + ' <em>Boss</em></b><span>' + dragEsc(r.name) + ', ' + dragEsc(dragSpec(r.car).name) + ' stage ' + r.lvl + ' · ' + dragEsc(dragTrack(r.track).short) + (n ? ' · won ' + n : '') + '</span><span class="drag-rival-p">' + purse + '</span></span>' + tag + '</button></div>';
  }
  function nitroWeekRow(done) {
    if (done < DRAG_NITRO_SIDE.length) return '';
    const wk = dragWeek(), won = garage.nitroWeek === wk, r = DRAG_NITRO_WEEK, i = DRAG_NITRO_SIDE.length, sel = pick.kind === 'nitro' && pick.idx === i ? ' is-on' : '';
    const purse = won ? 'Rematch ' + dragMoney(Math.round(r.purse * 0.3)) : 'Purse ' + dragMoney(r.purse);
    const tag = won ? '<i class="drag-tag is-win">Won this week</i>' : '<i class="drag-tag is-next">Weekly</i>';
    return '<div class="drag-rival-w"><button type="button" class="drag-rival is-' + (won ? 'beaten' : 'next') + sel + '" data-nitro="' + i + '"><span class="drag-rival-f">' + dragFace(r.id, true, 40) + '<i>' + wk.slice(-2) + '</i></span><span class="drag-rival-b"><b>Weekly rematch <em>Boss</em></b><span>' + dragEsc(r.name) + ', ' + dragEsc(dragSpec(r.car).name) + ' stage ' + r.lvl + ' · ' + dragEsc(dragTrack(r.track).short) + '</span><span class="drag-rival-p">' + purse + '</span></span>' + tag + '</button></div>';
  }
  function evCard(kind) {
    const s = evState(kind), ev = evInfo(kind), r = ev.rival;
    const title = kind === 'weekly' ? 'Weekly cup: ' + ev.title : ev.title;
    const text = s.won ? (kind === 'weekly' ? 'Won this week. A new cup starts Monday.' : 'You are the ' + ev.monthName + ' champion. A new season cup starts next month.')
      : s.run ? 'Round ' + (ev.round + 1) + ' of ' + ev.rounds + ' against ' + r.name + '. Score ' + ev.wins + ' to ' + ev.losses + '. Next: ' + dragTrack(ev.tracks[ev.round]).short + '.'
      : kind === 'weekly' ? ev.carsText + '. ' + ev.rule.text + '. Best of three against ' + r.name + ' in the ' + dragSpec(r.car).name + ' stage ' + r.lvl + '. Win ' + dragMoney(ev.purse) + '.'
      : ev.blurb + ' Best of five against ' + r.name + ', the ' + ev.monthName + ' champion, in the ' + dragSpec(r.car).name + ' stage ' + r.lvl + '. Win ' + dragMoney(ev.purse) + ' and the trophy.';
    const tag = s.won ? ' <i class="drag-tag is-win">Won</i>' : ' <i class="drag-tag is-next">' + (kind === 'weekly' ? 'This week' : ev.monthName) + '</i>';
    return '<button type="button" class="drag-mode' + (pick.kind === kind ? ' is-on' : '') + '" data-race="' + kind + '"><b>' + title + tag + '</b><span>' + text + '</span></button>';
  }
  function raceHtml() {
    const purse = quickPurse();
    const d = dailyState();
    const dr = dragDailyRival(garage, today());
    const ghost = dragGhosts()[dragGhostKey(garage.selected, garage.track)];
    const tracks = '<h3 class="drag-sub">Track</h3><div class="drag-tracks">' + DRAG_TRACKS.map(t => '<button type="button" class="drag-trk' + (garage.track === t.id ? ' is-on' : '') + '" data-track="' + t.id + '"><b>' + t.name + '</b><span>' + t.blurb + '</span></button>').join('') + '</div><p class="drag-note">Quick races and test and tune use this track. Story rivals and the daily challenge pick their own. Wet races pay 25% more.</p>';
    const card = (kind, title, text, extra) => '<button type="button" class="drag-mode' + (pick.kind === kind ? ' is-on' : '') + '" data-race="' + kind + '"><b>' + title + (extra || '') + '</b><span>' + text + '</span></button>';
    return '<div class="drag-panel-h"><h2>Race</h2><p>Quick races pay cash. The daily challenge pays triple once a day. Test and tune is for chasing your own ghost.</p></div>' + jobsHtml() + tracks + '<div class="drag-modes">' +
      card('quick', 'Quick race', 'A random rival close to your car. Win ' + dragMoney(purse) + ', or ' + dragMoney(25) + ' fuel money for a clean loss.') +
      card('street', 'Street race', 'Closed streets on the City night strip. No tree and no burnout box: launch when the flag drops, and it drops when it feels like it. Win ' + dragMoney(streetPurse()) + '.', garage.streetWins ? ' <i class="drag-tag is-win">' + garage.streetWins + ' won</i>' : ' <i class="drag-tag is-next">New</i>') +
      (pick.kind === 'street' ? '<div class="drag-dial drag-stake"><p><b>Cash on the line</b><span>Put money up and the winner takes both stakes on top of the prize. Jump the flag and you lose it.</span></p><div class="drag-stake-c">' + STREET_STAKES.map(v => '<button type="button" data-stake="' + v + '"' + (streetStake() === v ? ' class="is-on"' : '') + (v > garage.cash ? ' disabled' : '') + '>' + (v ? dragMoney(v) : 'No stake') + '</button>').join('') + '</div></div>' : '') +
      card('roll', 'Roll race', 'The airstrip, dusk or night. Both cars rolling at 60 km/h, go on the third horn. No burnout and no tree, just reactions and top end. Win ' + dragMoney(rollPurse()) + '.', garage.rollWins ? ' <i class="drag-tag is-win">' + garage.rollWins + ' won</i>' : ' <i class="drag-tag is-next">New</i>') +
      card('midnight', 'Midnight run', garage.midnight ? 'Race ' + (garage.midnight.round + 1) + ' of 3 against ' + garage.midnight.rivals[garage.midnight.round].name + ' in the ' + dragSpec(garage.midnight.rivals[garage.midnight.round].car).name + '. Lose once and you are out.' : 'Three street races back to back on the City night strip, each rival quicker than the last. Lose once and you are out. Win all three for ' + dragMoney(midnightPurse()) + ' and the trophy.', garage.midnights ? ' <i class="drag-tag is-win">' + garage.midnights + ' won</i>' : garage.midnight ? ' <i class="drag-tag is-next">Race ' + (garage.midnight.round + 1) + '</i>' : ' <i class="drag-tag is-next">New</i>') +
      card('daily', 'Daily challenge', d.won ? 'Done for today. Come back tomorrow for a new rival.' : dr.name + ' in the ' + dragSpec(dr.car).name + ' stage ' + dr.lvl + ' on the ' + dragTrack(dr.track).short + '. ' + dr.rule.text + '. Win ' + dragMoney(dr.purse) + '.', d.won ? ' <i class="drag-tag is-win">Won</i>' : ' <i class="drag-tag is-next">Today</i>') +
      card('cup', 'Track day cup', garage.cup ? 'Round ' + (garage.cup.round + 1) + ' of 3 against ' + garage.cup.rival.name + '. Score ' + garage.cup.wins + ' to ' + garage.cup.losses + '. Next: ' + dragTrack(garage.cup.tracks[garage.cup.round]).short + '.' : 'Best of three against one rival across three tracks. Win the cup for ' + dragMoney(cupPurse()) + '.', garage.cups ? ' <i class="drag-tag is-win">' + garage.cups + ' won</i>' : '') +
      evCard('weekly') + evCard('season') +
      card('bracket', 'Bracket race', 'Pick a dial in, the slower car leaves first. Closest to the dial without going under wins ' + dragMoney(bracketPurse()) + '. Dead on pays half again.', garage.bracket.wins ? ' <i class="drag-tag is-win">' + garage.bracket.wins + ' won</i>' : ' <i class="drag-tag is-next">New</i>') +
      card('ladder', 'Bracket ladder', garage.ladder ? LADDER_ROUND[garage.ladder.round] + ' next, against ' + garage.ladder.rivals[garage.ladder.round].name + '. Lose once and you are out.' : 'Eight cars, three bracket rounds on your dial. Win all three for the trophy and ' + dragMoney(ladderPurse()) + '.', garage.ladders ? ' <i class="drag-tag is-win">' + garage.ladders + ' won</i>' : garage.ladder ? ' <i class="drag-tag is-next">Round ' + (garage.ladder.round + 1) + '</i>' : '') +
      (pick.kind === 'ladder' ? ladderHtml() : '') +
      card('champ', 'Championship', garage.champ ? (champSer().id === 'open' ? 'Season ' : champSer().name + ', season ') + garage.champ.n + ', round ' + (garage.champ.round + 1) + ' of 6. You are P' + champPlace(garage.champ) + ' on ' + garage.champ.pts[0] + ' points.' : 'Six series: Open, Street, Old school, Import, Top speed and All wheel drive. Six rounds, three rivals, a points table. Champion takes ' + dragMoney(champPurse()) + ' plus your jobs streak bonus.', garage.champs ? ' <i class="drag-tag is-win">' + garage.champs + ' won</i>' : ' <i class="drag-tag is-next">New</i>') +
      (pick.kind === 'champ' ? champHtml() : '') +
      (dragIsBracket(pick.kind) ? '<div class="drag-dial"><p><b>Your dial in</b><span>The analyzer says about ' + analyze(garage.selected, garage.cars[garage.selected], garage.track).et.toFixed(2) + 's for a perfect run on the ' + dragTrack(garage.track).short + '. Leave yourself room.</span></p><div class="drag-dial-c"><button type="button" data-dial="-0.1" aria-label="Dial in 0.1s quicker">-0.1</button><button type="button" data-dial="-0.01" aria-label="Dial in 0.01s quicker">-.01</button><strong>' + bracketDial().toFixed(2) + 's</strong><button type="button" data-dial="0.01" aria-label="Dial in 0.01s slower">+.01</button><button type="button" data-dial="0.1" aria-label="Dial in 0.1s slower">+0.1</button><button type="button" class="drag-dial-s" data-dial="auto">Suggest</button></div></div>' : '') +
      card('duel', 'Pass and play', duel.p === 2 ? 'Player 2 is up. Player 1 set ' + (duel.a.foul || duel.a.dnf ? 'no time' : duel.a.et.toFixed(3) + 's') + '.' : 'Two players, one device. Take turns: Player 1 sets a time, Player 2 races the ghost of it.', duel.p === 2 ? ' <i class="drag-tag is-next">P2 up</i>' : '') +
      card('burnout', 'Burnout contest', 'Nine seconds in the box on the industrial estate. Keep the revs in the smoke zone, stay off the limiter, three judges score it out of 30. ' + (garage.cars[garage.selected].bo ? 'Best ' + garage.cars[garage.selected].bo.toFixed(1) + ' in the ' + selName() + (garage.boBest > garage.cars[garage.selected].bo ? ', ' + garage.boBest.toFixed(1) + ' overall.' : '.') : garage.boBest ? 'No score in the ' + selName() + ' yet, ' + garage.boBest.toFixed(1) + ' overall.' : 'No score yet.') + (garage.boDay === today() ? ' Today\'s target of ' + boTarget() + ' is beaten.' : ' Today\'s target: ' + boTarget() + ' for a ' + dragMoney(BO_DAY_BONUS) + ' bonus.'), garage.boDay === today() ? ' <i class="drag-tag is-win">Done today</i>' : ' <i class="drag-tag is-next">Target ' + boTarget() + '</i>') +
      (pick.kind === 'burnout' ? boHtml() : '') +
      DRAG_BO_BOSSES.filter(battleOpen).map(b => { const n = battleWins(b), nm = DRAG_RIVALS.find(x => x.id === b.id).name; return card('bo-' + b.id, 'Burnout battle: ' + nm, n ? 'You have out-smoked ' + nm + ' ' + n + (n > 1 ? ' times' : ' time') + '. Rematch for ' + dragMoney(b.again) + '.' : 'Chapter ' + b.ch + ' side event. ' + nm + ' in the box next to you, three judges, highest score takes ' + dragMoney(b.pay) + '.', n ? ' <i class="drag-tag is-win">Won</i>' : ' <i class="drag-tag is-next">Ch ' + b.ch + '</i>'); }).join('') +
      card('speed', 'Speed week', 'Solo half mile passes on the salt lake. Only the trap speed counts: set a record for each car, then beat it for ' + dragMoney(8) + ' a km/h.', garage.cars[garage.selected].vmax ? ' <i class="drag-tag is-win">' + garage.cars[garage.selected].vmax + ' km/h</i>' : ' <i class="drag-tag is-next">New</i>') +
      (pick.kind === 'speed' ? speedHtml() : '') +
      card('test', 'Test and tune', ghost ? 'Chase your ghost: ' + ghost.et.toFixed(3) + 's in the ' + selName() + '. No cash, no pressure.' : 'Solo pass with a timing slip. Your best clean run becomes a ghost.') +
      '</div>' +
      '<div class="drag-how"><h3>How to drive</h3>' + (dragIsStreet(pick.kind) ? streetHow() : dragIsRoll(pick.kind) ? rollHow() : '') + (kbUser ? '<p><b>Keyboard.</b> Hold Enter for gas and keep the needle in the green launch zone. Hold Space (the clutch) while you wait and let it go on green, or press the Up arrow. Manual: hold Space and press Up to shift up or Down to drop a gear, then let Space go. Shifting without the clutch grinds and costs you time. Dropping a gear at high speed over revs and is refused. N fires the nitrous, Esc backs out of the burnout box. In the burnout box hold Enter to heat the tyres and press Up to roll in.</p><p><b>Touch.</b> The buttons below work as before:</p>' : '') + '<p>Hold Gas to rev and keep the needle in the green launch zone on the tach. Tap Launch the moment the green light shows. Go early and it is a red light.</p><p>Manual: lift off the Gas, tap Shift, then get back on it. Shifting with your foot down is a missed shift. Shift when the gold arc lights up.</p><p>Auto: hold the Gas and it shifts for you, a little slower than a good manual.</p><p>Perfect shifts: the gold arc on the tach is the perfect window for that gear and the shift lights turn blue inside it. A perfect shift goes in almost twice as fast. The Tune tab shows the shift points for your setup.</p><p>Bracket race: pick a dial in close to what you can run. The slower dial leaves first. Run quicker than your dial and you break out, so ease off near the stripe if you are well ahead.</p><p>Nitrous: tap NOS once you are moving, or set it to fire for you in the Tune tab. One shot per run.</p><p>Burnout box: hold Gas to heat the tyres until the tyre gauge is green, then tap Roll in. Cold tyres spin, cooked tyres slide. On the wet track launch at the low end of the green zone.</p>' + (dragIsStreet(pick.kind) ? '' : streetHow()) + '</div>';
  }
  function garageHtml() {
    const cars = DRAG_CARS.map(car => {
      const row = garage.cars[car.id];
      const tuned = dragTune(car.id, row);
      const sel = car.id === garage.selected ? ' is-on' : '';
      const bossLock = carLock(car);
      const lock = row.owned ? '' : ' is-locked';
      const line = row.owned ? (tuned.hp + ' hp · ' + tuned.kg + ' kg · ' + car.gears + ' sp · ' + car.drive.toUpperCase()) : bossLock ? bossLock : ('Buy ' + dragMoney(car.price) + ' · ' + car.hp + ' hp');
      return '<button type="button" data-car="' + car.id + '" class="drag-car' + sel + lock + '"' + (bossLock ? ' disabled' : '') + '><b><i class="drag-swatch" style="background:' + (row.owned ? row.paint : car.color) + '"></i>' + car.name + '</b><span>' + line + '</span>' + (row.owned && row.best ? '<span class="drag-best">Best ' + row.best.toFixed(3) + 's</span>' : '') + '</button>';
    }).join('');
    const row = garage.cars[garage.selected];
    const ups = DRAG_UPS.map(key => {
      const lvl = row.upgrades[key];
      const maxed = lvl >= DRAG_MAX;
      const cost = dragUpCost(garage.selected, key, lvl);
      const pips = Array.from({ length: DRAG_MAX }, (_, i) => '<i' + (i < lvl ? ' class="is-on"' : '') + '></i>').join('');
      return '<button type="button" data-up="' + key + '"' + (maxed ? ' disabled' : '') + '><b>' + DRAG_UP_NAME[key] + ' <i class="drag-tier" style="color:' + DRAG_TIER_COL[lvl] + '">' + DRAG_TIER[lvl] + '</i></b><span class="drag-pips">' + pips + '</span><span class="drag-up-c">' + (maxed ? 'Elite, maxed out' : 'Next: ' + DRAG_TIER[lvl + 1] + ' ' + dragMoney(cost)) + ' · ' + DRAG_UP_NOTE[key] + '</span></button>';
    }).join('');
    const spec = dragSpec(garage.selected);
    const tuned = dragTune(garage.selected, row);
    const paints = DRAG_PAINTS.map(c => '<button type="button" class="drag-paint' + (row.paint.toUpperCase() === c ? ' is-on' : '') + '" data-paint="' + c + '" style="background:' + c + '" aria-label="Paint ' + c + '"></button>').join('');
    const livs = DRAG_LIVERIES.map(l => { const own = (row.livOwn || ['none']).includes(l.id), lockd = !own && l.reward && !garage[l.reward]; return '<button type="button" class="drag-liv' + (row.livery === l.id ? ' is-on' : '') + (own ? '' : ' is-shop') + (lockd ? ' is-lock' : '') + '" data-livery="' + l.id + '">' + l.name + (own ? '' : '<em>' + (l.reward ? (lockd ? l.lock : 'Unlocked') : dragMoney(l.price)) + '</em>') + '</button>'; }).join('');
    const curL = DRAG_LIVERIES.find(l => l.id === row.livery), livBack = curL ? Math.round(curL.price / 20) * 10 : 0;
    const livSell = row.owned && curL && curL.id !== 'none' && curL.price > 0 ? '<button type="button" class="drag-livsell" data-livsell="1">' + (confirm === 'livsell' ? 'Tap again to sell the ' + curL.name + ' back for ' + dragMoney(livBack) : 'Sell the ' + curL.name + ' livery back for ' + dragMoney(livBack)) + '</button>' : '';
    const livColHtml = row.owned && row.livery !== 'none' ? '<div class="drag-livcol"><span>Livery colour</span>' + DRAG_LIV_COLS.map(cl => '<button type="button" class="drag-lc' + ((row.livCol || '') === cl ? ' is-on' : '') + (cl ? '' : ' is-auto') + (cl === DRAG_RAVEN_GOLD ? ' is-gold' + (garage.ravenGold ? '' : ' is-lock') : '') + '" data-livcol="' + (cl || 'auto') + '" aria-label="' + (cl === DRAG_RAVEN_GOLD ? 'Gold neon livery colour' + (garage.ravenGold ? '' : ', locked: beat Raven\u2019s rematch') : cl ? 'Livery colour ' + cl : 'Automatic livery colour') + '"' + (cl ? ' style="background:' + cl + '"' : '') + '>' + (cl ? '' : 'A') + '</button>').join('') + '</div>' : '';
    const smOwn = row.smokeOwn || ['white'];
    const smokeHtml = row.owned ? '<div class="drag-livcol drag-smoke"><span>Tyre smoke</span>' + DRAG_SMOKE.map(sm => '<button type="button" class="drag-lc' + ((row.smoke || 'white') === sm.id ? ' is-on' : '') + (smOwn.includes(sm.id) ? '' : ' is-shop') + '" data-smoke="' + sm.id + '" title="' + sm.name + (smOwn.includes(sm.id) ? '' : ', ' + dragMoney(sm.price)) + '" aria-label="' + sm.name + ' tyre smoke' + (smOwn.includes(sm.id) ? '' : ', buy for ' + dragMoney(sm.price)) + '" style="background:rgb(' + sm.rgb + ')"></button>').join('') + '<em>' + dragMoney(250) + ' each, once per car</em></div>' : '';
    const showCar = row.owned && dragClub('show').cars.includes(row.id);
    const polishHtml = showCar ? '<div class="drag-plate drag-polish"><label>Polish shop</label><button type="button" data-wax="1"' + (row.wax ? ' disabled' : '') + '>' + (row.wax ? 'Waxed: paint +1.5 with the judges' : 'Wax and polish, ' + dragMoney(DRAG_WAX_PRICE)) + '</button><button type="button" data-chrome="1"' + (row.chrome ? ' disabled' : '') + '>' + (row.chrome ? 'Chromed: livery and plate +1' : 'Chrome trim, ' + dragMoney(DRAG_CHROME_PRICE)) + '</button></div>' : '';
    const dogHtml = row.owned && DRAG_DOG_CARS.includes(row.id) ? '<div class="drag-plate drag-dog"><label>Dog box</label><button type="button" data-dog="1">' + (row.dog ? 'Blue the kelpie rides along. Leave him home' : row.dogOwn ? 'Blue is at home. Take him along' : 'Buy a dog box and a kelpie, ' + dragMoney(DRAG_DOG_PRICE)) + '</button></div>' : '';
    const plateHtml = row.owned ? '<div class="drag-plate"><label for="drag-plate">Name on the car</label><input id="drag-plate" maxlength="8" autocomplete="off" spellcheck="false" placeholder="UP TO 8" value="' + dragEsc(row.plate || '') + '"><button type="button" data-plate="1">Save</button></div>' + (row.plate ? '<div class="drag-pfonts" role="group" aria-label="Lettering">' + DRAG_PLATE_FONTS.map(f => '<button type="button" data-pfont="' + f.id + '" class="drag-pfont' + ((row.pfont || 'italic') === f.id ? ' is-on' : '') + '" aria-pressed="' + ((row.pfont || 'italic') === f.id) + '" style="font:' + f.font.replace('{s}', 14).replace(/"/g, "'") + (f.sp ? ';letter-spacing:' + f.sp + 'em' : '') + '">' + dragEsc(row.plate) + '<small>' + f.name + '</small></button>').join('') + '</div>' + '<div class="drag-psize" role="group" aria-label="Lettering size"><span>Size</span>' + DRAG_PLATE_SIZES.map(z => '<button type="button" data-psize="' + z.id + '" class="' + ((row.psize || 'm') === z.id ? 'is-on' : '') + '" aria-pressed="' + ((row.psize || 'm') === z.id) + '">' + z.name + '</button>').join('') + '</div>' + '<div class="drag-livcol drag-pcol"><span>Lettering colour</span>' + DRAG_PLATE_COLS.map(cl => '<button type="button" class="drag-lc' + ((row.pcol || '') === cl ? ' is-on' : '') + (cl ? '' : ' is-auto') + '" data-pcol="' + (cl || 'auto') + '" aria-label="' + (cl ? 'Lettering colour ' + cl : 'Lettering colour follows the livery') + '"' + (cl ? ' style="background:' + cl + '"' : '') + '>' + (cl ? '' : 'A') + '</button>').join('') + '</div>' : '') : '';
    const fd = row.final;
    const fdText = fd === 0 ? 'Stock gearing' : fd > 0 ? 'Short +' + fd + ': quicker pull, lower top speed' : 'Long ' + fd + ': higher top speed, softer pull';
    const gearsKmh = tuned.ratios.map((r, i) => Math.round(tuned.red / (r * tuned.final) * Math.PI / 30 * tuned.wheel * 3.6));
    const sell = garage.selected !== 'daily' ? '<button type="button" class="drag-sell" data-sell="1">' + (confirm === 'sell' ? 'Tap again to sell for ' + dragMoney(dragSellValue(garage.selected)) : 'Sell for ' + dragMoney(dragSellValue(garage.selected))) + '</button>' : '';
    return '<div class="drag-panel-h"><h2>Garage</h2><p>' + dragEsc(spec.name) + ': ' + dragEsc(spec.blurb) + '</p></div><canvas class="drag-show" id="drag-show" aria-label="Your ' + dragEsc(spec.name) + '"></canvas>' + carLog(garage.selected) + '<div class="drag-pick">' + cars + '</div>' +
      '<h3 class="drag-sub">Parts shop for the ' + dragEsc(spec.name) + '</h3><p class="drag-note">Every part runs Stock, Street, Sport, Race, Pro then Elite. Race clutch unlocks the launch limiter, any turbo unlocks the boost dial, a Race gearbox is sequential (no clutch or lift to shift) and an Elite gearbox is a dual clutch that makes the auto as quick as a manual.</p><div class="drag-ups">' + ups + '</div>' +
      '<h3 class="drag-sub">Paint and livery</h3><div class="drag-paints">' + paints + '</div><div class="drag-livs">' + livs + '</div>' + livColHtml + livSell + smokeHtml + dogHtml + polishHtml + plateHtml + sell;
  }
  let lastAna = null;
  function tuneHtml() {
    const row = garage.cars[garage.selected], spec = dragSpec(garage.selected), tuned = dragTune(garage.selected, row), su = row.setup, u = row.upgrades;
    const fd = row.final;
    const fdText = fd === 0 ? 'Stock gearing' : fd > 0 ? 'Short +' + fd + ': quicker pull, lower top speed' : 'Long ' + fd + ': higher top speed, softer pull';
    const a = analyze(garage.selected, row, garage.track);
    const st = garage.skill, rating = st.bestRating ? st.bestRating.toFixed(1) + '%' : '-';
    const anaKey = garage.selected + '|' + garage.track, delta = lastAna && lastAna.k === anaKey ? a.et - lastAna.et : 0;
    lastAna = { k: anaKey, et: a.et };
    const deltaHtml = Math.abs(delta) >= 0.0005 ? ' <em class="drag-ana-d ' + (delta < 0 ? 'is-up' : 'is-down') + '">' + (delta < 0 ? '' : '+') + delta.toFixed(3) + 's</em>' : '';
    const shiftChips = tuned.shiftOpt.map((r, i) => '<span><i>' + (i + 1) + '→' + (i + 2) + '</i>' + (r / 1000).toFixed(2) + 'k</span>').join('');
    const knob = (key, label, min, max, val, left, right, lock) => '<label class="drag-knob' + (lock ? ' is-lock' : '') + '"><span class="drag-knob-h"><b>' + label + '</b><em id="drag-knob-' + key + '">' + knobText(key, val) + '</em></span><input type="range" min="' + min + '" max="' + max + '" step="1" value="' + val + '" data-knob="' + key + '"' + (lock ? ' disabled' : '') + ' aria-label="' + label + '"><span class="drag-knob-k"><i>' + left + '</i><i>' + (lock || right) + '</i></span></label>';
    const bmax = u.turbo >= 3 ? 2 : u.turbo >= 1 ? 1 : 0;
    const lsOn = u.clutch >= 2, lsSteps = Math.floor((spec.red - 300 - 2500) / 250);
    const lsVal = su.ls ? Math.round((su.ls - 2500) / 250) + 1 : 0;
    const nos = '<div class="drag-nosmode' + (u.nitrous ? '' : ' is-lock') + '"><b>Nitrous timing</b><div>' + DRAG_NOS_MODES.map(m => '<button type="button" data-nosmode="' + m.id + '"' + (su.nos === m.id ? ' class="is-on"' : '') + (u.nitrous ? '' : ' disabled') + '>' + m.name + '</button>').join('') + '</div><span>' + (u.nitrous ? 'Button means you hit NOS yourself. The others fire it for you.' : 'Buy a Street nitrous kit in the garage first.') + '</span></div>';
    return '<div class="drag-panel-h"><h2>Tune</h2><p>Set up the ' + dragEsc(spec.name) + ' for the ' + dragTrack(garage.track).name.toLowerCase() + '. The analyzer drives a perfect run on your setup so you can see what it is worth.</p></div>' +
      '<div class="drag-ana"><div class="drag-ana-h"><b>Analyzer</b><span>' + dragTrack(garage.track).short + ' · ' + tuned.hp + ' hp · ' + tuned.kg + ' kg · ' + ({ h: 'H pattern', seq: 'Sequential', dct: 'Dual clutch' })[tuned.box] + '</span></div><div class="drag-ana-n"><div><b>' + a.et.toFixed(3) + '</b><span>Perfect ET' + deltaHtml + '</span></div><div><b>' + (a.ft60 ? a.ft60.toFixed(3) : '-') + '</b><span>60 ft</span></div><div><b>' + Math.round(a.trap) + '</b><span>Trap km/h</span></div><div><b>' + rating + '</b><span>Your best rating</span></div></div><p class="drag-ana-s"><b>Shift points</b>' + shiftChips + '</p><p class="drag-note">Shift on these revs for a perfect shift: the gear goes in faster and it counts toward your driver rank. Launch near ' + (a.launch / 1000).toFixed(1) + 'k.</p></div>' +
      '<h3 class="drag-sub">Setup sheet</h3><div class="drag-knobs">' +
        knob('tp', 'Tyre pressure', -3, 3, su.tp, 'Low: grip off the line', 'High: less rolling drag') +
        knob('boost', 'Boost', -2, 2, Math.min(su.boost, bmax), 'Less: crisp launch', 'More: power up top, lag low down', bmax ? '' : 'Needs a turbo part') +
        knob('ls', 'Launch limiter', 0, lsSteps + 1, lsOn ? lsVal : 0, 'Off', 'Holds the revs while you stage', lsOn ? '' : 'Needs a Race clutch') +
      '</div>' + nos + slotsHtml() +
      '<h3 class="drag-sub">Dyno and gearing</h3><div class="drag-dyno"><canvas id="drag-dyno" aria-label="Dyno chart"></canvas><div class="drag-dyno-r"><button type="button" class="drag-pull" data-dynopull="1">Run the dyno</button><p><b>' + tuned.hp + ' hp</b> · ' + Math.round(tuned.torque) + ' Nm · ' + tuned.kg + ' kg</p><div class="drag-final"><button type="button" data-final="-1" aria-label="Longer gearing"' + (fd <= -3 ? ' disabled' : '') + '>Longer</button><span>' + fdText + '</span><button type="button" data-final="1" aria-label="Shorter gearing"' + (fd >= 3 ? ' disabled' : '') + '>Shorter</button></div></div></div><div class="drag-gearset"><p class="drag-gearset-h"><b>Gear ratios</b><span>Left is taller, right is shorter</span><button type="button" data-gearreset="1"' + (row.gearAdj.some(v => v) ? '' : ' disabled') + '>Reset</button></p>' + tuned.ratios.map((r, i) => '<label class="drag-gear-r"><span>' + (i + 1) + '</span><input type="range" min="-3" max="3" step="1" value="' + (row.gearAdj[i] | 0) + '" data-gear="' + i + '" aria-label="Gear ' + (i + 1) + ' ratio"><em id="drag-gear-l' + i + '">' + gearLabel(tuned, row, i) + '</em></label>').join('') + '<p class="drag-gearset-k">Revs in each gear against speed in km/h. Big drops between gears mean the engine falls off its power.</p><canvas id="drag-gearchart" aria-label="Gear chart, rpm against speed"></canvas>' + estimateHtml() + '</div>' +
      '<button type="button" class="drag-sell" data-setupreset="1">Reset the setup sheet</button>';
  }
  /* Saved setups A and B with a dyno sheet that lays one over the other */
  function slotRow(row, k) { const s = row.slots && row.slots[k]; return s ? Object.assign({}, row, { setup: s.setup, final: s.final, gearAdj: s.gearAdj }) : null; }
  function slotSame(row, k) { const s = row.slots && row.slots[k]; return !!s && JSON.stringify([s.setup, s.final, s.gearAdj]) === JSON.stringify([row.setup, row.final, row.gearAdj]); }
  function slotsHtml() {
    const row = garage.cars[garage.selected], id = garage.selected;
    const card = k => {
      const r = slotRow(row, k);
      if (!r) return '<div class="drag-slot is-empty"><b>Setup ' + k + '</b><p>Empty. Save the sheet you have now to compare it later.</p><div class="drag-slot-b"><button type="button" data-slotsave="' + k + '">Save here</button></div></div>';
      const a = analyze(id, r, garage.track), on = slotSame(row, k);
      return '<div class="drag-slot' + (on ? ' is-on' : '') + ' is-' + k.toLowerCase() + '"><b>Setup ' + k + (on ? ' <em>in use</em>' : '') + '</b><p><strong>' + a.et.toFixed(3) + 's</strong> · ' + Math.round(a.trap) + ' km/h</p><p class="drag-slot-s">Tyres ' + knobText('tp', r.setup.tp) + ' · Boost ' + knobText('boost', r.setup.boost) + ' · ' + (r.final === 0 ? 'Stock final' : r.final > 0 ? 'Short +' + r.final : 'Long ' + r.final) + '</p><div class="drag-slot-b"><button type="button" data-slotsave="' + k + '">Save here</button><button type="button" data-slotload="' + k + '"' + (on ? ' disabled' : '') + '>Load</button></div></div>';
    };
    const both = slotRow(row, 'A') && slotRow(row, 'B');
    let cmp = '<p class="drag-note">Save two setups to see them on one dyno sheet.</p>';
    if (both) {
      const A = analyze(id, slotRow(row, 'A'), garage.track), B = analyze(id, slotRow(row, 'B'), garage.track);
      const ta = dragTune(id, slotRow(row, 'A')), tb = dragTune(id, slotRow(row, 'B'));
      const line = (label, va, vb, fmt, lowWins) => { const w = fmt(va) === fmt(vb) ? '' : (lowWins ? va < vb : va > vb) ? 'A' : 'B'; return '<tr><th>' + label + '</th><td' + (w === 'A' ? ' class="is-w"' : '') + '>' + fmt(va) + '</td><td' + (w === 'B' ? ' class="is-w"' : '') + '>' + fmt(vb) + '</td></tr>'; };
      cmp = '<div class="drag-cmp"><canvas id="drag-cmp-p" aria-label="Power curves for setup A and B"></canvas><canvas id="drag-cmp-g" aria-label="Pull at the wheels against speed for setup A and B"></canvas></div>' +
        '<table class="drag-cmp-t"><thead><tr><th></th><th>A</th><th>B</th></tr></thead><tbody>' +
        line('Perfect ET', A.et, B.et, v => v.toFixed(3) + 's', true) + line('60 ft', A.ft60 || 9, B.ft60 || 9, v => v.toFixed(3), true) + line('Trap', A.trap, B.trap, v => Math.round(v) + ' km/h', false) +
        line('Peak power', ta.hp, tb.hp, v => Math.round(v) + ' hp', false) + line('Launch', A.launch, B.launch, v => (v / 1000).toFixed(1) + 'k', false) +
        '</tbody></table><p class="drag-note">' + (Math.abs(A.et - B.et) < 0.0005 ? 'Dead even on a perfect run.' : 'Setup ' + (A.et < B.et ? 'A' : 'B') + ' is ' + Math.abs(A.et - B.et).toFixed(3) + 's quicker on the ' + dragTrack(garage.track).short + '.') + '</p>';
    }
    return '<h3 class="drag-sub">Saved setups</h3><div class="drag-slots">' + card('A') + card('B') + '</div>' + cmp;
  }
  function drawCompare() {
    const row = garage.cars[garage.selected], id = garage.selected, ra = slotRow(row, 'A'), rb = slotRow(row, 'B');
    const cp = document.getElementById('drag-cmp-p'), cg = document.getElementById('drag-cmp-g');
    if (!cp || !cg || !ra || !rb) return;
    const sets = [{ s: dragTune(id, ra), col: '#d9a441', k: 'A' }, { s: dragTune(id, rb), col: '#5aa9ff', k: 'B' }];
    const prep = cv => { const w = cv.clientWidth || 300, h = cv.clientHeight || 150, dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr); const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#050505'; c.fillRect(0, 0, w, h); return { c, w, h }; };
    /* power against rpm */
    let { c, w, h } = prep(cp);
    const red = Math.max(sets[0].s.red, sets[1].s.red);
    const curves = sets.map(o => { const pts = []; for (let i = 4; i <= 100; i++) { const x = i / 100, t = o.s.torque * dragTorqueShape(x, o.s.fall); pts.push([x * o.s.red, t * x * o.s.red * Math.PI / 30 / 745.7]); } return pts; });
    const maxP = Math.max(...curves.map(p => Math.max(...p.map(q => q[1])))) * 1.08;
    c.strokeStyle = '#1a1a1d'; c.lineWidth = 1; c.fillStyle = '#6b6b72'; c.font = '10px Inter, system-ui, sans-serif';
    for (let r = 1000; r < red; r += 1000) { const x = 8 + (w - 16) * r / red; c.beginPath(); c.moveTo(x, 20); c.lineTo(x, h - 16); c.stroke(); c.fillText(String(r / 1000), x - 3, h - 4); }
    curves.forEach((p, i) => { c.strokeStyle = sets[i].col; c.lineWidth = 2; c.setLineDash(i ? [6, 4] : []); c.beginPath(); p.forEach((q, j) => { const x = 8 + (w - 16) * q[0] / red, y = (h - 18) - (h - 40) * q[1] / maxP; if (j) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); });
    c.setLineDash([]); c.font = '600 10px Inter, system-ui, sans-serif'; c.fillStyle = '#d9a441'; c.fillText('A power', 10, 13); c.fillStyle = '#5aa9ff'; c.fillText('B power', 62, 13); c.fillStyle = '#6b6b72'; c.fillText('rpm x1000', w - 64, 13);
    /* pull at the wheels against speed, best gear at each speed */
    ({ c, w, h } = prep(cg));
    const env = sets.map(o => { const s = o.s, pts = []; const top = s.red / (s.ratios[s.ratios.length - 1] * s.final) * Math.PI / 30 * s.wheel * 3.6; for (let v = 2; v <= top; v += top / 120) { let best = 0; s.ratios.forEach(r => { const rpm = v / 3.6 / s.wheel * r * s.final * 30 / Math.PI; if (rpm <= s.red) best = Math.max(best, s.torque * dragTorqueShape(Math.max(0.04, rpm / s.red), s.fall) * r * s.final / s.wheel); }); pts.push([v, best]); } return pts; });
    const vmax = Math.max(...env.map(p => p[p.length - 1][0])), fmax = Math.max(...env.map(p => Math.max(...p.map(q => q[1])))) * 1.08;
    c.strokeStyle = '#1a1a1d'; c.lineWidth = 1; c.fillStyle = '#6b6b72'; c.font = '10px Inter, system-ui, sans-serif';
    for (let v = 50; v < vmax; v += 50) { const x = 8 + (w - 16) * v / vmax; c.beginPath(); c.moveTo(x, 20); c.lineTo(x, h - 16); c.stroke(); c.fillText(String(v), x - 8, h - 4); }
    env.forEach((p, i) => { c.strokeStyle = sets[i].col; c.lineWidth = 2; c.setLineDash(i ? [6, 4] : []); c.beginPath(); p.forEach((q, j) => { const x = 8 + (w - 16) * q[0] / vmax, y = (h - 18) - (h - 40) * q[1] / fmax; if (j) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); });
    c.setLineDash([]); c.font = '600 10px Inter, system-ui, sans-serif'; c.fillStyle = '#f2f2f2'; c.fillText('Pull at the wheels', 10, 13); c.fillStyle = '#6b6b72'; c.fillText('km/h', w - 32, 13);
  }
  function knobText(key, v) {
    if (key === 'tp') return v === 0 ? 'Stock' : (v > 0 ? '+' : '') + v + (v < 0 ? ' soft' : ' hard');
    if (key === 'boost') return v === 0 ? 'Stock' : (v > 0 ? '+' : '') + v;
    if (key === 'ls') return v ? ((2500 + (v - 1) * 250) / 1000).toFixed(2) + 'k rpm' : 'Off';
    return String(v);
  }
  function estimate(id, row, step) { return analyze(id, Object.assign({}, row, { final: step }), garage.track).et; }
  function estimateHtml() {
    const row = garage.cars[garage.selected];
    let best = 0, bestEt = 99;
    for (let st = -3; st <= 3; st++) { const et = estimate(garage.selected, row, st); if (et < bestEt - 0.002) { bestEt = et; best = st; } }
    const now = estimate(garage.selected, row, row.final);
    const tip = best === row.final ? 'This gearing is the quickest for this setup.' : 'Try ' + (best === 0 ? 'stock gearing' : best > 0 ? 'Short +' + best : 'Long ' + best) + ' for about ' + bestEt.toFixed(2) + 's.';
    return '<p class="drag-est">Estimate on the ' + dragTrack(garage.track).short + ': <b>' + now.toFixed(2) + 's</b> on a perfect run. ' + tip + '</p>';
  }
  function drawDyno(prog) {
    const cv = document.getElementById('drag-dyno');
    prog = prog == null ? 1 : Math.max(0.04, Math.min(1, prog));
    if (!cv) return;
    const w = cv.clientWidth || 300, h = cv.clientHeight || 140, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = dragTune(garage.selected, garage.cars[garage.selected]);
    c.fillStyle = '#050505'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1a1a1d'; c.lineWidth = 1;
    for (let r = 1000; r < s.red; r += 1000) { const x = 8 + (w - 16) * r / s.red; c.beginPath(); c.moveTo(x, 6); c.lineTo(x, h - 16); c.stroke(); c.fillStyle = '#6b6b72'; c.font = '10px Inter, system-ui, sans-serif'; c.fillText(String(r / 1000), x - 3, h - 4); }
    let maxP = 0, maxT = 0;
    const pts = [];
    for (let i = 4; i <= 100; i++) { const x = i / 100; const t = s.torque * dragTorqueShape(x, s.fall); const p = t * x * s.red * Math.PI / 30 / 745.7; pts.push([x, t, p]); maxP = Math.max(maxP, p); maxT = Math.max(maxT, t); }
    const shown = pts.filter(p => p[0] <= prog + 1e-6);
    const plot = (k, col, max) => { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); shown.forEach((p, i) => { const x = 8 + (w - 16) * p[0], y = (h - 20) - (h - 32) * p[k] / max; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); };
    plot(2, '#d9a441', maxP); plot(1, '#f2f2f2', maxT * 1.05);
    if (prog < 1 && shown.length) {
      const p = shown[shown.length - 1], x = 8 + (w - 16) * p[0];
      c.strokeStyle = 'rgba(229,36,43,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 18); c.lineTo(x, h - 16); c.stroke();
      c.fillStyle = '#f2f2f2'; c.font = '700 11px Inter, system-ui, sans-serif'; c.textAlign = x > w * 0.6 ? 'right' : 'left';
      c.fillText(Math.round(p[0] * s.red) + ' rpm  ' + Math.round(p[2]) + ' hp  ' + Math.round(p[1]) + ' Nm', x + (x > w * 0.6 ? -6 : 6), 30); c.textAlign = 'left';
    }
    c.font = '600 10px Inter, system-ui, sans-serif'; c.fillStyle = '#d9a441'; c.fillText('Power', 10, 14); c.fillStyle = '#f2f2f2'; c.fillText('Torque', 52, 14); c.fillStyle = '#6b6b72'; c.fillText('rpm x1000', w - 64, 14);
  }
  function gearLabel(s, row, i) {
    const kmh = Math.round(s.red / (s.ratios[i] * s.final) * Math.PI / 30 * s.wheel * 3.6);
    const a = row.gearAdj[i] | 0;
    return (a ? (a > 0 ? '+' : '') + a + '  ' : '') + s.ratios[i].toFixed(2) + ' · ' + kmh + ' km/h';
  }
  function drawGears() {
    const cv = document.getElementById('drag-gearchart');
    if (!cv) return;
    const w = cv.clientWidth || 300, h = cv.clientHeight || 120, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = dragTune(garage.selected, garage.cars[garage.selected]);
    const vAt = i => s.red / (s.ratios[i] * s.final) * Math.PI / 30 * s.wheel;
    const vMax = Math.max(vAt(s.gears - 1), s.vmax) * 1.04;
    const X = v => 8 + (w - 16) * v / vMax, Y = r => (h - 18) - (h - 30) * r / s.red;
    c.fillStyle = '#050505'; c.fillRect(0, 0, w, h);
    c.font = '10px Inter, system-ui, sans-serif';
    for (let k = 50; k < vMax * 3.6; k += 50) { const x = X(k / 3.6); c.strokeStyle = '#1a1a1d'; c.beginPath(); c.moveTo(x, 8); c.lineTo(x, h - 18); c.stroke(); c.fillStyle = '#6b6b72'; c.fillText(String(k), x - 8, h - 5); }
    const tx = X(s.vmax); c.strokeStyle = 'rgba(229,36,43,.5)'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(tx, 8); c.lineTo(tx, h - 18); c.stroke(); c.setLineDash([]);
    let v0 = 0;
    for (let i = 0; i < s.gears; i++) {
      const v1 = vAt(i), r0 = dragRpmFor(s, v0, i + 1);
      c.strokeStyle = i % 2 ? '#d9a441' : '#f2f2f2'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(X(v0), Y(r0)); c.lineTo(X(v1), Y(s.red)); c.stroke();
      c.fillStyle = c.strokeStyle; c.font = '600 10px Inter, system-ui, sans-serif'; c.fillText(String(i + 1), X(v1) - 10, Y(s.red) + 12);
      if (i < s.gears - 1) { c.strokeStyle = 'rgba(242,242,242,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(X(v1), Y(s.red)); c.lineTo(X(v1), Y(dragRpmFor(s, v1, i + 2))); c.stroke(); }
      v0 = v1;
    }
    c.fillStyle = 'rgba(229,36,43,.85)'; c.font = '600 10px Inter, system-ui, sans-serif'; c.textAlign = 'right'; c.fillText('top speed', tx - 4, h - 24); c.textAlign = 'left';
  }
  function careerHtml() {
    const st = garage.stats;
    const rate = st.races ? Math.round(st.wins / st.races * 100) + '%' : '-';
    const cell = (b, s) => '<div><b>' + b + '</b><span>' + s + '</span></div>';
    const stats = '<div class="drag-stats drag-stats-c">' + [cell(st.races, 'Races'), cell(st.wins, 'Wins'), cell(rate, 'Win rate'), cell(dragMoney(st.earned), 'Earned'), cell(st.perfects, 'Perfect launches'), cell(st.reds, 'Red lights'), cell(st.best60 ? st.best60.toFixed(3) : '-', 'Best 60 ft'), cell(st.top ? st.top + ' km/h' : '-', 'Top trap'), cell(st.burnouts, 'Hot burnouts'), cell(st.photo, 'Photo finishes'), cell((st.dist / 1000).toFixed(1) + ' km', 'Distance raced'), cell(garage.cups, 'Cups won'), cell(garage.ladders, 'Ladder trophies'), cell((garage.trophies || []).length, 'Season titles'), cell(garage.story.beaten + ' of ' + DRAG_RIVALS.length, 'Story'), cell(garage.flagRt ? garage.flagRt.toFixed(3) : '-', 'Best flag reaction'), cell(garage.streetWins | 0, 'Street wins'), cell(garage.midnights | 0, 'Midnight runs won'), cell(garage.rollWins | 0, 'Roll race wins'), cell(garage.speedTop && garage.speedTop.length ? garage.speedTop[0][0] + ' km/h' : '-', 'Speed week record')].join('') + '</div>';
    const cars = DRAG_CARS.filter(c => garage.cars[c.id].owned || Object.keys(garage.cars[c.id].bests || {}).length || garage.cars[c.id].best);
    const bests = '<div class="drag-bests" role="table"><div class="drag-bests-r is-h" role="row"><span>Car</span>' + DRAG_TRACKS.map(t => '<span title="' + t.name + '">' + t.col + '</span>').join('') + '</div>' + cars.map(c => {
      const row = garage.cars[c.id], b = Object.assign({}, row.bests || {});
      if (!b.night && row.best) b.night = row.best;
      return '<div class="drag-bests-r" role="row"><span>' + dragEsc(c.name) + '</span>' + DRAG_TRACKS.map(t => '<span>' + (b[t.id] ? b[t.id].toFixed(3) : '-') + '</span>').join('') + '</div>';
    }).join('') + '</div>';
    const nb = DRAG_BADGES.filter(b => garage.badges[b.id]).length, ownCars = DRAG_CARS.filter(c => garage.cars[c.id].owned).length, ownLiv = DRAG_CARS.reduce((n, c) => n + ((garage.cars[c.id].livOwn || ['none']).length - 1), 0);
    const meter = (label, n, of) => '<div class="drag-meter"><span>' + label + '<b>' + n + ' of ' + of + '</b></span><i><em style="width:' + Math.round(n / Math.max(1, of) * 100) + '%"></em></i></div>';
    const badges = '<h3 class="drag-sub">Collection</h3><div class="drag-meters">' + meter('Badges', nb, DRAG_BADGES.length) + meter('Cars', ownCars, DRAG_CARS.length) + meter('Liveries', ownLiv, DRAG_CARS.length * (DRAG_LIVERIES.length - 1)) + meter('Ladder trophies', Math.min(3, garage.ladders | 0), 3) + '</div>' +
      '<h3 class="drag-sub">Badges ' + nb + ' of ' + DRAG_BADGES.length + '</h3><div class="drag-badges">' + DRAG_BADGES.map(b => '<span class="drag-badge' + (garage.badges[b.id] ? ' is-on' : '') + '"><b><u aria-hidden="true"></u>' + b.name + '</b><i>' + b.text + '</i></span>').join('') + '</div>';
    const lb = '<h3 class="drag-sub">Leaderboard</h3><div class="drag-lbt">' + DRAG_TRACKS.map(t => '<button type="button" data-lb="' + t.id + '"' + (lbTrack === t.id ? ' class="is-on"' : '') + '>' + t.short + '</button>').join('') + '</div><div class="drag-lb" id="drag-lb"></div>';
    const sk = garage.skill, rk = dragRank(sk.xp), pct = rk.next ? Math.round((sk.xp - rk.at) / (rk.next - rk.at) * 100) : 100;
    const share = (arr, ok) => arr.length ? Math.round(arr.filter(x => ok.includes(x)).length / arr.length * 100) + '%' : '-';
    const skill = '<div class="drag-skill"><div class="drag-skill-h"><b>' + rk.name + '</b><span>' + sk.xp + ' skill points' + (rk.next ? ' · ' + (rk.next - sk.xp) + ' to ' + DRAG_RANKS[rk.i + 1].name : ' · top rank') + '</span></div><div class="drag-skill-bar"><i style="width:' + pct + '%"></i></div><div class="drag-stats drag-stats-c">' + [cell(share(sk.l, 'P'), 'Perfect launches, last 20'), cell(share(sk.s, 'P'), 'Perfect shifts, last 60'), cell(share(sk.s, 'E'), 'Early shifts'), cell(sk.bestRating ? sk.bestRating.toFixed(1) + '%' : '-', 'Best driver rating')].join('') + '</div><p class="drag-note">Points come from perfect launches, perfect shifts, high driver ratings and wins.</p></div>';
    const shelf = (garage.trophies || []).length ? '<h3 class="drag-sub">Trophy shelf</h3><div class="drag-shelf">' + garage.trophies.slice(-24).reverse().map(t => '<span><i aria-hidden="true">\u{1F3C6}</i>' + dragEsc(t) + '</span>').join('') + '</div>' : '';
    return '<div class="drag-panel-h"><h2>Career</h2><p>Your driver rank, numbers, best times on every track, badges and the leaderboard.</p></div>' + skill + stats + shelf + '<h3 class="drag-sub">Best times</h3>' + bests + lb + badges;
  }
  function boardRows(list, online) {
    if (!list.length) return '<p class="drag-lb-e">No clean runs on this track yet. Any clean pass counts, including test and tune.</p>';
    return '<ol class="drag-lb-l">' + list.map((r, i) => '<li><span class="drag-lb-n">' + (i + 1) + '</span><span class="drag-lb-w"><b>' + dragEsc(online ? (r.handle || 'Driver') : 'You') + '</b><i>' + dragEsc(dragSpec(r.car).name) + ' · ' + (r.rt != null ? 'RT ' + (+r.rt).toFixed(3) + ' · ' : '') + Math.round(r.trap || 0) + ' km/h</i></span><span class="drag-lb-t">' + (+r.et).toFixed(3) + '</span>' + (online ? '<button type="button" data-chase="' + dragEsc(r.id) + '">Chase</button>' : '') + '</li>').join('') + '</ol>';
  }
  function paintBoard() {
    const el = document.getElementById('drag-lb');
    if (!el) return;
    const mine = dragLocalRuns().filter(r => r.track === lbTrack).sort((a, b) => a.et - b.et).slice(0, 10);
    const local = '<p class="drag-lb-h">On this device</p>' + boardRows(mine, false);
    if (!dragOnline()) { el.innerHTML = local + '<p class="drag-lb-e">The online board is coming soon. Your times are kept on this device for now.</p>'; return; }
    el.innerHTML = '<p class="drag-lb-h">Online</p><p class="drag-lb-e">Loading the online board...</p>' + local;
    const want = lbTrack;
    dragBoardOnline(want).then(list => {
      if (tab !== 'career' || lbTrack !== want || !el.isConnected) return;
      const skip = dragOnlineSkips(want) ? '<p class="drag-lb-e">This track is not on the online board yet. Your times here stay on this device.</p>' : '';
      el.innerHTML = list ? '<p class="drag-lb-h">Online</p>' + boardRows(list, true) + skip + (dragSignedIn() ? '' : '<p class="drag-lb-e">Sign in to post your clean runs.</p>') + local : local + (dragBoardState === 'missing' ? '<p class="drag-lb-e">The online board is not open yet. Showing this device.</p>' : '<p class="drag-lb-e">The online board is offline right now. Showing this device.</p>');
    });
  }
  /* Story scenes: short dialogue before a first meeting and after a boss falls. */
  function sceneName(line, r) { return line[0] === 'story' ? (line[2] || 'Story') : line[0] === 'them' ? r.name : 'You'; }
  function showScene(lines, r, then) { scene = { lines, r, then, i: 0 }; paintScene(); }
  function paintScene() {
    if (!scene) { sceneEl.hidden = true; sceneEl.innerHTML = ''; goBtn.disabled = false; return; }
    const line = scene.lines[scene.i], r = scene.r, last = scene.i >= scene.lines.length - 1;
    const who = line[0];
    sceneEl.classList.toggle('is-cine', who === 'cine' || who === 'slip');
    if (who === 'cine') {
      const s = dragSpec(r.car);
      sceneEl.innerHTML = '<div class="drag-cine"><i class="drag-cine-bar"></i><p class="drag-cine-k">' + dragEsc(line[2] || 'Final boss') + '</p><div class="drag-cine-stage"><i class="drag-cine-glow"></i><img class="drag-cine-car" src="img/drag/side/' + r.car + '.webp?v=2" alt="' + dragEsc(s.name) + '"></div><p class="drag-cine-n">' + dragEsc(r.name) + '</p><p class="drag-cine-s">' + dragEsc(s.name + ' · ' + s.hp.toLocaleString('en-AU') + ' hp · ' + line[1]) + '</p><i class="drag-cine-bar is-b"></i></div><div class="drag-scene-btns"><span class="drag-scene-c">' + (scene.i + 1) + ' of ' + scene.lines.length + '</span><button type="button" data-scene="skip">Skip</button><button type="button" class="is-go" data-scene="next">Next</button></div>';
      sceneEl.hidden = false; goBtn.disabled = true;
      if (garage.sound) { audioStart(); beep(55, 1.2, 0.08); beep(82, 1.0, 0.05, 0.5); beep(110, 0.8, 0.04, 1.1); }
      return;
    }
    if (who === 'slip') {
      const mine = garage.selected === r.car && line[3] === 'won' ? null : garage.selected, them = r.car, sMine = dragSpec(garage.selected);
      const shot = id => { try { const sp = dragTune(id, garage.cars[id]); const t = sideTint(id, sp.color || '#ffffff', sp.livery, sp.plate, sp.livCol, sp.pfont); if (t) return t.body.toDataURL('image/png'); } catch (e) {} return 'img/drag/side/' + id + '.webp?v=2'; };
      sceneEl.innerHTML = '<div class="drag-slipx is-' + dragEsc(line[3] || 'bet') + '"><i class="drag-cine-bar"></i><p class="drag-cine-k">' + dragEsc(line[2] || 'Pink slips') + '</p><div class="drag-slipx-row"><figure class="drag-slipx-car is-you"><img src="' + shot(garage.selected) + '" alt="' + dragEsc(sMine.name) + '"><figcaption>' + dragEsc(selName()) + '</figcaption></figure><div class="drag-slipx-doc" aria-label="Pink slip"><b>PINK SLIP</b><span>Transfer of ownership</span><em>' + dragEsc(sMine.name) + '</em><i>against</i><em>' + dragEsc(dragSpec(them).name) + '</em><span class="drag-slipx-sig"><u>You</u><u>' + dragEsc(r.name) + '</u></span><s class="drag-slipx-stamp">' + (line[3] === 'won' ? 'TRANSFERRED' : 'SIGNED') + '</s></div><figure class="drag-slipx-car is-them"><img src="img/drag/side/' + them + '.webp?v=2" alt="' + dragEsc(dragSpec(them).name) + '"><figcaption>' + dragEsc(r.name) + '</figcaption></figure></div><p class="drag-slipx-t">' + dragEsc(line[1]) + '</p><i class="drag-cine-bar is-b"></i></div><div class="drag-scene-btns"><span class="drag-scene-c">' + (scene.i + 1) + ' of ' + scene.lines.length + '</span><button type="button" data-scene="skip">Skip</button><button type="button" class="is-go" data-scene="next">' + (last ? (scene.then ? 'Race' : 'Done') : 'Next') + '</button></div>';
      sceneEl.classList.add('is-cine'); sceneEl.hidden = false; goBtn.disabled = true;
      if (garage.sound) { audioStart(); beep(line[3] === 'won' ? 660 : 98, 0.6, 0.06); beep(line[3] === 'won' ? 990 : 147, 0.5, 0.05, 0.35); }
      return;
    }
    const face = who === 'story' ? '' : '<div class="drag-scene-f">' + (who === 'them' ? dragFace(dragFaceId(r), r.boss, 76) : dragFace('you', false, 76)) + '</div>';
    sceneEl.innerHTML = '<div class="drag-scene-in is-' + who + '">' + face + '<div class="drag-scene-b"><p class="drag-scene-n">' + dragEsc(sceneName(line, r)) + '</p><p class="drag-scene-t">' + dragEsc(line[1]) + '</p></div></div><div class="drag-scene-btns"><span class="drag-scene-c">' + (scene.i + 1) + ' of ' + scene.lines.length + '</span><button type="button" data-scene="skip">Skip</button><button type="button" class="is-go" data-scene="next">' + (last ? (scene.then ? 'Race' : 'Done') : 'Next') + '</button></div>';
    sceneEl.hidden = false; goBtn.disabled = true;
  }
  function sceneStep(skip) {
    if (!scene) return;
    if (!skip && scene.i < scene.lines.length - 1) { scene.i += 1; paintScene(); return; }
    const then = scene.then; scene = null; paintScene();
    if (then) then();
  }
  /* Showroom: the selected car with its paint, livery and visible parts. */
  function drawShow() {
    const cv = document.getElementById('drag-show');
    if (!cv) return;
    const w = cv.clientWidth || 300, h = cv.clientHeight || 120, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16161a'); g.addColorStop(1, '#050505');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sp = c.createRadialGradient(w / 2, h * 0.82, 4, w / 2, h * 0.82, w * 0.45); sp.addColorStop(0, 'rgba(217,164,65,.22)'); sp.addColorStop(1, 'rgba(217,164,65,0)');
    c.fillStyle = sp; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d9a441'; c.fillRect(0, h * 0.82 + 1, w, 1);
    const row = garage.cars[garage.selected];
    const car = dragCar(dragTune(garage.selected, row), true);
    const sh = SHAPES[car.spec.body] || SHAPES.sedan;
    [0.25, 0.75].forEach(f => { const bg = c.createLinearGradient(0, 0, 0, h * 0.82); bg.addColorStop(0, 'rgba(255,240,210,.10)'); bg.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = bg; c.beginPath(); c.moveTo(w * f - 6, 0); c.lineTo(w * f + 6, 0); c.lineTo(w * f + w * 0.16, h * 0.82); c.lineTo(w * f - w * 0.16, h * 0.82); c.closePath(); c.fill(); });
    const tt = c.createRadialGradient(w / 2, h * 0.84, 2, w / 2, h * 0.84, w * 0.42); tt.addColorStop(0, 'rgba(60,60,68,.9)'); tt.addColorStop(0.7, 'rgba(30,30,34,.7)'); tt.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.translate(w / 2, h * 0.84); c.scale(1, 0.12); c.fillStyle = tt; c.beginPath(); c.arc(0, 0, w * 0.42, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(217,164,65,.55)'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, w * 0.36, 0, Math.PI * 2); c.stroke(); c.restore();
    const scale = Math.min((w * 0.7) / sh.len, (h * 0.62) / sh.ht);
    ctx = c;
    try { drawCar(car, w / 2 + sh.len * scale / 2, h * 0.82, scale, 1); } finally { ctx = mainCtx; }
    c.fillStyle = '#9a9aa2'; c.font = '600 11px Inter, system-ui, sans-serif'; c.textBaseline = 'top';
    c.fillText(row.owned ? car.spec.hp + ' hp · ' + car.spec.kg + ' kg' : 'Not owned yet', 10, 10);
    c.textAlign = 'right'; c.fillStyle = '#d9a441'; c.font = 'italic 800 ' + Math.round(Math.max(13, Math.min(22, w * 0.04))) + 'px Inter, system-ui, sans-serif'; c.fillText(car.spec.name.toUpperCase(), w - 10, 8);
    c.fillStyle = '#6b6b72'; c.font = '600 10px Inter, system-ui, sans-serif'; c.fillText((DRAG_LIVERIES.find(l => l.id === row.livery) || DRAG_LIVERIES[0]).name + ' · Tier ' + (dragTier(car.spec.id) + 1), w - 10, 12 + Math.max(13, Math.min(22, w * 0.04))); c.textAlign = 'left';
  }

  /* Panel clicks */
  on(panelEl, 'click', e => {
    const t = e.target;
    const clb = t.closest('[data-club]'), mw = t.closest('[data-market]'), nw = t.closest('[data-nitro]'), sw = t.closest('[data-salt]'), rv = t.closest('[data-rival]'), pk = t.closest('[data-pink]'), md = t.closest('[data-race]'), cb = t.closest('[data-car]'), ub = t.closest('[data-up]');
    const pb = t.closest('[data-paint]'), f1 = t.closest('[data-first]'), lb = t.closest('[data-livery]'), fb = t.closest('[data-final]'), sb = t.closest('[data-sell]'), lsb = t.closest('[data-livsell]'), lcb = t.closest('[data-livcol]'), plb = t.closest('[data-plate]'), smk = t.closest('[data-smoke]'), pfb = t.closest('[data-pfont]'), psz = t.closest('[data-psize]'), pcb = t.closest('[data-pcol]');
    const tk = t.closest('[data-track]'), lbt = t.closest('[data-lb]'), ch = t.closest('[data-chase]'), gr = t.closest('[data-gearreset]');
    const sk = t.closest('[data-stake]');
    if (sk && !sk.disabled) { garage.streetStake = +sk.getAttribute('data-stake') || 0; save(); paintGo(); paintTabs(); return; }
    const dl = t.closest('[data-dial]'), nm = t.closest('[data-nosmode]'), sr = t.closest('[data-setupreset]'), dp = t.closest('[data-dynopull]');
    const ss = t.closest('[data-slotsave]'), sl = t.closest('[data-slotload]'), srb = t.closest('[data-series]');
    if (srb) { if (!garage.champ) { garage.champSeries = dragSeries(srb.getAttribute('data-series')).id; save(); paintTabs(); paintGo(); idleRead(); } return; }
    if (dp) {
      const t0 = performance.now(), s0 = dragTune(garage.selected, garage.cars[garage.selected]);
      dp.disabled = true; dp.textContent = 'Pulling...';
      if (garage.sound) { audioStart(); }
      const step = () => { if (!root.isConnected || tab !== 'tune') return; const k = Math.min(1, (performance.now() - t0) / 2200); drawDyno(k); if (k < 1) requestAnimationFrame(step); else { dp.disabled = false; dp.textContent = 'Run the dyno'; readEl.textContent = 'Dyno pull: ' + s0.hp + ' hp at the wheels and ' + Math.round(s0.torque) + ' Nm peak torque.'; } };
      requestAnimationFrame(step);
      return;
    }
    if (lbt) { lbTrack = lbt.getAttribute('data-lb'); paintTabs(); return; }
    if (!(clb || mw || nw || sw || rv || pk || md || cb || ub || pb || lb || fb || sb || lsb || lcb || plb || smk || pfb || psz || pcb || f1 || tk || ch || gr || dl || nm || sr || ss || sl || t.closest('[data-dog]') || t.closest('[data-wax]') || t.closest('[data-chrome]'))) return;
    if (racing()) { readEl.textContent = 'Finish the run first.'; return; }
    const wasConfirm = confirm;
    confirm = '';
    if (pk) { const i = +pk.getAttribute('data-pink'); if (i < garage.story.beaten && DRAG_RIVALS[i].pink) { pick = { kind: 'pink', idx: i }; paintGo(); paintTabs(); idleRead(); clearSlip(); if (garage.selected === 'daily') readEl.textContent = 'Pink slips need a car to bet. Pick any car except the Daily in the garage first.'; } return; }
    if (clb) { const [key, n] = clb.getAttribute('data-club').split(':'), c = DRAG_CLUBS.find(x => x.key === key), i = +n; if (!c || !clubOpen(c) || i > (garage.clubs[key] | 0) || !(c.rivals[i] || (i === c.rivals.length && dragClubAgain(c)))) return; pick = { kind: 'club', club: key, idx: i }; paintGo(); paintTabs(); idleRead(); clearSlip(); if (!c.cars.includes(garage.selected)) readEl.textContent = c.name + ' is ' + c.only.replace(' only', '') + ' only. Pick one in the garage first.'; return; }
    if (mw) { const i = +mw.getAttribute('data-market'), own = c => garage.cars[c] && garage.cars[c].owned; if (!(own('kei') || own('keivan')) || i > (garage.marketSide | 0) || !(DRAG_MARKET_SIDE[i] || (i === DRAG_MARKET_SIDE.length && (garage.marketSide | 0) >= DRAG_MARKET_SIDE.length))) return; pick = { kind: 'market', idx: i }; paintGo(); paintTabs(); idleRead(); clearSlip(); if (garage.selected !== 'kei' && garage.selected !== 'keivan') readEl.textContent = 'Market day is Mini Trucks and Kei Vans only. Pick one in the garage first.'; return; }
    if (nw) { const i = +nw.getAttribute('data-nitro'); if (!garage.cars.funny || !garage.cars.funny.owned || i > (garage.nitroSide | 0) || (!DRAG_NITRO_SIDE[i] && i !== DRAG_NITRO_SIDE.length)) return; pick = { kind: 'nitro', idx: i }; paintGo(); paintTabs(); idleRead(); clearSlip(); if (garage.selected !== 'funny') readEl.textContent = 'Nitro night is Funny Cars only. Pick the Funny Car in the garage first.'; return; }
    if (sw) { const i = +sw.getAttribute('data-salt'); if (garage.story.beaten < DRAG_SALT_AT || i > (garage.saltSide | 0) || (!DRAG_SALT_SIDE[i] && i !== DRAG_SALT_SIDE.length)) return; pick = { kind: 'saltwk', idx: i }; paintGo(); paintTabs(); idleRead(); clearSlip(); return; }
    if (rv) { const i = +rv.getAttribute('data-rival'); if (i > garage.story.beaten) return; pick = { kind: 'story', idx: i }; paintGo(); paintTabs(); idleRead(); clearSlip(); return; }
    if (tk) { garage.track = dragTrack(tk.getAttribute('data-track')).id; save(); if (pick.kind === 'test') pick = { kind: 'test' }; paintGo(); paintTabs(); idleRead(); clearSlip(); return; }
    if (ch) {
      readEl.textContent = 'Loading that ghost...';
      dragGhostOnline(ch.getAttribute('data-chase')).then(g => {
        if (racing()) return;
        if (!g) { readEl.textContent = 'Could not load that ghost. Try again later.'; return; }
        pick = { kind: 'test', online: g }; paintGo(); idleRead(); clearSlip();
      });
      return;
    }
    if (md) { pick = { kind: md.getAttribute('data-race') }; paintGo(); paintTabs(); idleRead(); clearSlip(); return; }
    if (ss || sl) {
      const row = garage.cars[garage.selected], spec = dragSpec(garage.selected), k = (ss || sl).getAttribute(ss ? 'data-slotsave' : 'data-slotload') === 'B' ? 'B' : 'A';
      if (!row.slots) row.slots = { A: null, B: null };
      if (ss) { row.slots[k] = dragCleanSlot({ setup: row.setup, final: row.final, gearAdj: row.gearAdj, at: Date.now() }, spec); readEl.textContent = 'Saved this sheet as setup ' + k + '.'; }
      else if (row.slots[k]) { const s = dragCleanSlot(row.slots[k], spec); row.setup = s.setup; row.final = s.final; row.gearAdj = s.gearAdj; readEl.textContent = 'Setup ' + k + ' loaded.'; }
      save(); paintTabs();
      return;
    }
    if (dl) {
      const v = dl.getAttribute('data-dial');
      garage.bracket.dial = v === 'auto' ? bracketSuggest() : Math.round((bracketDial() + (+v)) * 100) / 100;
      bracketDial(); save(); paintGo(); paintTabs(); idleRead();
      return;
    }
    const row = garage.cars[garage.selected];
    if (cb) {
      const id = cb.getAttribute('data-car');
      const r2 = garage.cars[id];
      const car = dragSpec(id);
      if (!r2.owned) {
        if (carLock(car)) { readEl.textContent = carLock(car) + ' to buy the ' + car.name + '.'; return; }
        if (garage.cash < car.price) { readEl.textContent = 'Need ' + dragMoney(car.price) + ' to buy the ' + car.name + '. You have ' + dragMoney(garage.cash) + '.'; return; }
        garage.cash -= car.price;
        r2.owned = true;
        readEl.textContent = 'Bought the ' + car.name + '. It is in your garage.'; toast('New car', car.name + ' is in your garage', 'car'); revealShow = true;
      } else readEl.textContent = car.name + ' selected.';
      garage.selected = id;
      if (pick.kind === 'pink' && id === 'daily') readEl.textContent += ' Pink slips need a car other than the Daily.';
      save(); paintCash(); paintTabs(); idle();
      return;
    }
    if (ub) {
      const key = ub.getAttribute('data-up');
      const lvl = row.upgrades[key];
      if (lvl >= DRAG_MAX) return;
      const cost = dragUpCost(garage.selected, key, lvl);
      if (garage.cash < cost) { readEl.textContent = 'Need ' + dragMoney(cost) + ' for the ' + DRAG_TIER[lvl + 1] + ' ' + DRAG_UP_NAME[key].toLowerCase() + '.'; return; }
      garage.cash -= cost;
      row.upgrades[key] = lvl + 1;
      save(); paintCash(); paintTabs(); idle();
      readEl.textContent = DRAG_TIER[lvl + 1] + ' ' + DRAG_UP_NAME[key].toLowerCase() + ' fitted.' + (key === 'clutch' && lvl + 1 === 2 ? ' The launch limiter is now open in the Tune tab.' : key === 'turbo' && (lvl + 1 === 1 || lvl + 1 === 3) ? ' More boost is now open in the Tune tab.' : '');
      return;
    }
    if (nm) { row.setup.nos = nm.getAttribute('data-nosmode'); save(); paintTabs(); readEl.textContent = row.setup.nos === 'manual' ? 'Nitrous on the button. Hit NOS (or N) once you are rolling.' : 'Nitrous fires ' + (DRAG_NOS_MODES.find(m => m.id === row.setup.nos) || {}).name.toLowerCase() + '. The NOS button still works if you want it sooner.'; return; }
    if (sr) { row.setup = dragCleanSetup(null, dragSpec(garage.selected)); save(); paintTabs(); readEl.textContent = 'Setup sheet back to stock.'; return; }
    if (gr) { row.gearAdj = row.gearAdj.map(() => 0); row.first = 0; save(); paintTabs(); readEl.textContent = 'Gear ratios back to stock.'; return; }
    if (f1) { row.first = Math.max(-2, Math.min(2, row.first + (+f1.getAttribute('data-first')))); save(); paintTabs(); readEl.textContent = 'First gear set. A short first launches harder but can spin the tyres.'; return; }
    if (pb) { row.paint = pb.getAttribute('data-paint'); award('paint'); save(); paintTabs(); readEl.textContent = 'Fresh paint on the ' + selName() + '.'; return; }
    const wx = t.closest('[data-wax]'), chr = t.closest('[data-chrome]');
    if (wx || chr) {
      if (!row.owned || !dragClub('show').cars.includes(row.id)) return;
      const k = wx ? 'wax' : 'chrome', price = wx ? DRAG_WAX_PRICE : DRAG_CHROME_PRICE;
      if (row[k]) return;
      if (garage.cash < price) { readEl.textContent = 'Need ' + dragMoney(price) + ' for the ' + (wx ? 'wax and polish.' : 'chrome trim.'); return; }
      garage.cash -= price; row[k] = true; paintCash(); save(); paintTabs();
      toast('Polish shop', wx ? 'The ' + selName() + ' is waxed like a mirror' : 'Chrome trim on the ' + selName(), 'paint');
      readEl.textContent = (wx ? 'Two coats of wax and a buff. The paint judge will need sunglasses. ' : 'Chrome bumpers, chrome badges, chrome everything. ') + polishText(); return;
    }
    if (t.closest('[data-dog]')) {
      if (!row.owned || !DRAG_DOG_CARS.includes(row.id)) return;
      if (row.dog) { row.dog = false; row.dogOwn = true; save(); paintTabs(); readEl.textContent = 'Blue stays home this time. He is not happy about it.'; return; }
      if (!row.dogOwn) { if (garage.cash < DRAG_DOG_PRICE) { readEl.textContent = 'Need ' + dragMoney(DRAG_DOG_PRICE) + ' for the dog box.'; return; } garage.cash -= DRAG_DOG_PRICE; row.dogOwn = true; paintCash(); toast('Dog box', 'Blue the kelpie is riding in the ' + selName(), 'paint'); }
      row.dog = true; save(); paintTabs(); readEl.textContent = 'Blue jumps up into the dog box on the ' + selName() + '. Ears back on the launch.'; return;
    }
    if (smk) {
      const S = DRAG_SMOKE.find(s => s.id === smk.getAttribute('data-smoke')); if (!S || !row.owned) return;
      if (!row.smokeOwn) row.smokeOwn = ['white'];
      if (!row.smokeOwn.includes(S.id)) {
        if (garage.cash < S.price) { readEl.textContent = 'Need ' + dragMoney(S.price) + ' for ' + S.name.toLowerCase() + ' tyre smoke.'; return; }
        garage.cash -= S.price; row.smokeOwn.push(S.id); award('smoke'); paintCash(); toast('Tyre smoke', S.name + ' smoke on the ' + selName(), 'paint');
      }
      row.smoke = S.id; save(); paintTabs(); readEl.textContent = S.name + ' tyre smoke on. Do a burnout to see it.'; return;
    }
    if (psz) { const row = garage.cars[garage.selected], z = DRAG_PLATE_SIZES.find(v => v.id === psz.getAttribute('data-psize')); if (row && z) { row.psize = z.id; save(); revealShow = true; paintTabs(); readEl.textContent = z.name + ' lettering on the ' + selName() + '.'; } return; }
    if (pcb) { const row = garage.cars[garage.selected], v = pcb.getAttribute('data-pcol'); if (row) { row.pcol = v === 'auto' ? '' : DRAG_PLATE_COLS.includes(v) ? v : ''; save(); revealShow = true; paintTabs(); readEl.textContent = row.pcol ? 'New lettering colour on the ' + selName() + '.' : 'Lettering colour follows the livery again.'; } return; }
    if (pfb) { const row = garage.cars[garage.selected], f = DRAG_PLATE_FONTS.find(v => v.id === pfb.getAttribute('data-pfont')); if (row && f) { row.pfont = f.id; save(); revealShow = true; paintTabs(); readEl.textContent = f.name + ' lettering on the ' + selName() + '.'; } return; }
    if (lcb && lcb.getAttribute('data-livcol') === DRAG_RAVEN_GOLD && !garage.ravenGold) { readEl.textContent = 'Gold neon is Raven\u2019s rematch prize. Beat her in the final of a midnight run after your first win over her.'; return; }
    if (lcb) { const v = lcb.getAttribute('data-livcol'); row.livCol = v === 'auto' ? '' : DRAG_LIV_COLS.includes(v) ? v : ''; save(); revealShow = true; paintTabs(); readEl.textContent = row.livCol ? 'Livery colour changed.' : 'Livery colour set to automatic contrast.'; return; }
    if (lsb) {
      const L = DRAG_LIVERIES.find(l => l.id === row.livery); if (!L || L.id === 'none') return;
      if (wasConfirm !== 'livsell') { confirm = 'livsell'; paintTabs(); readEl.textContent = 'Tap again to sell the ' + L.name + ' livery back.'; return; }
      const back = Math.round(L.price / 20) * 10; garage.cash += back; row.livOwn = (row.livOwn || ['none']).filter(x => x !== L.id); row.livery = 'none';
      paintCash(); save(); paintTabs(); readEl.textContent = 'Sold the ' + L.name + ' livery back for ' + dragMoney(back) + '.'; return;
    }
    if (plb) {
      const inp = root.querySelector('#drag-plate'); row.plate = dragPlate(inp ? inp.value : ''); if (row.plate) award('named'); save(); revealShow = true; paintTabs();
      readEl.textContent = row.plate ? row.plate + ' is on the ' + selName() + '.' : 'Name taken off the ' + selName() + '.'; return;
    }
    if (lb) {
      const L = DRAG_LIVERIES.find(l => l.id === lb.getAttribute('data-livery')); if (!L) return;
      if (!row.owned) { readEl.textContent = 'Buy the car first.'; return; }
      if (!row.livOwn) row.livOwn = ['none'];
      if (!row.livOwn.includes(L.id)) {
        if (L.reward && !garage[L.reward]) { readEl.textContent = L.id === 'wizard' ? 'Mural Mick only airbrushes the wizard for people who beat him. Win his race at the Gasser reunion (Story tab, Gassers and Blown Panel Vans) to unlock it for every car.' : L.id === 'oldskool' ? 'Old school lettering is Big Kev’s sign writer. Win the yearly Gasser reunion rematch (Story tab, Gassers and Blown Panel Vans) to unlock it for every car.' : L.id === 'sev' ? 'Win Seventies week (the weekly cup, Seventies cars) to unlock the Seventies sunrise livery for every car.' : L.id === 'nitro' ? 'The Nitro night livery is The Burner\u2019s colours. Beat him on Nitro night (Story tab, Funny Cars only) to unlock it for every car.' : 'The ' + L.name + ' livery is Raven\u2019s colours. Win a midnight run and beat her in the final race to unlock it for every car.'; return; }
        if (garage.cash < L.price) { readEl.textContent = 'Need ' + dragMoney(L.price) + ' for the ' + L.name + ' livery.'; return; }
        garage.cash -= L.price; row.livOwn.push(L.id); if (L.id === 'gold') award('gold'); paintCash(); toast('Livery', L.name + ' on the ' + dragSpec(garage.selected).name, 'paint'); revealShow = true;
      }
      row.livery = L.id; if (L.id === 'volt' && garage.selected === 'apex') award('volt'); save(); paintTabs(); readEl.textContent = L.name + ' livery on.'; return;
    }
    if (fb) { row.final = Math.max(-3, Math.min(3, row.final + (+fb.getAttribute('data-final')))); save(); paintTabs(); readEl.textContent = 'Gearing set. Run a test and tune pass to see if it helps.'; return; }
    if (sb && garage.selected !== 'daily') {
      if (wasConfirm !== 'sell') { confirm = 'sell'; paintTabs(); readEl.textContent = 'Selling the ' + selName() + ' loses its upgrades. Tap again to sell.'; return; }
      const id = garage.selected, val = dragSellValue(id), name = selName();
      garage.cash += val;
      Object.assign(garage.cars[id], { owned: false, upgrades: Object.fromEntries(DRAG_UPS.map(k => [k, 0])), final: 0 });
      garage.selected = 'daily';
      save(); paintCash(); paintTabs(); idle();
      readEl.textContent = 'Sold the ' + name + ' for ' + dragMoney(val) + '.';
    }
  });
  function knobSet(k) {
    const row = garage.cars[garage.selected], key = k.getAttribute('data-knob'), v = +k.value | 0;
    if (key === 'ls') row.setup.ls = v ? 2500 + (v - 1) * 250 : 0; else row.setup[key] = v;
    const l = document.getElementById('drag-knob-' + key); if (l) l.textContent = knobText(key, v);
    return key;
  }
  on(panelEl, 'input', e => {
    const k = e.target.closest('[data-knob]');
    if (k) { knobSet(k); return; }
    const g = e.target.closest('[data-gear]');
    if (!g) return;
    const row = garage.cars[garage.selected], i = +g.getAttribute('data-gear');
    row.gearAdj[i] = Math.max(-3, Math.min(3, +g.value | 0));
    const s = dragTune(garage.selected, row), l = document.getElementById('drag-gear-l' + i);
    if (l) l.textContent = gearLabel(s, row, i);
    drawGears();
  });
  on(panelEl, 'change', e => {
    const k = e.target.closest('[data-knob]');
    if (k) {
      const key = knobSet(k); save(); paintTabs();
      readEl.textContent = key === 'tp' ? 'Tyre pressure set. Soft tyres grip off the line but drag at speed. The wet hates them too soft.' : key === 'boost' ? 'Boost set. More boost is more power at the top but more lag off the line.' : garage.cars[garage.selected].setup.ls ? 'Launch limiter on. Hold the Gas on the line and it holds the revs for you.' : 'Launch limiter off.';
      return;
    }
    const g = e.target.closest('[data-gear]');
    if (!g) return;
    save();
    paintTabs();
    const rb = panelEl.querySelector('[data-gearreset]');
    if (rb) rb.disabled = !garage.cars[garage.selected].gearAdj.some(v => v);
    readEl.textContent = 'Gear ' + (+g.getAttribute('data-gear') + 1) + ' set. Shorter gears pull harder but run out sooner. Check the estimate, then try a test and tune pass.';
  });
  on(sceneEl, 'click', e => { const b = e.target.closest('[data-scene]'); if (b) sceneStep(b.getAttribute('data-scene') === 'skip'); });
  on(tabsEl, 'click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.getAttribute('data-tab'); confirm = ''; paintTabs(); paintGo(); });
  on(window, 'resize', () => { if (tab === 'garage') drawShow(); else if (tab === 'tune') { drawDyno(); drawGears(); drawCompare(); } });
  on(transEl, 'click', e => {
    const pro = e.target.closest('[data-tree]');
    if (pro) { if (racing()) return; garage.pro = !garage.pro; save(); paintTrans(); readEl.textContent = garage.pro ? 'Pro tree: all three ambers flash together and green follows 0.4s later.' : 'Sportsman tree: ambers count down half a second apart.'; return; }
    const btn = e.target.closest('[data-trans]');
    if (!btn) return;
    if (racing()) { readEl.textContent = 'Change the gearbox between runs.'; return; }
    garage.trans = btn.getAttribute('data-trans') === 'auto' ? 'auto' : 'manual';
    save(); paintTrans(); idleRead();
  });
  on(soundBtn, 'click', () => { garage.sound = !garage.sound; save(); paintSound(); if (garage.sound) audioStart(); else audioStop(); });

  /* Controls */
  function setGas(v) { gasTouch = v; gasBtn.classList.toggle('is-down', v); }
  on(gasBtn, 'pointerdown', e => { e.preventDefault(); if (!gasBtn.classList.contains('is-down')) tick(); setGas(true); if (gasBtn.setPointerCapture) try { gasBtn.setPointerCapture(e.pointerId); } catch (err) {} });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => on(gasBtn, t, () => setGas(false)));
  /* Clutch pedal: hold it with the gas for a clutch launch (let it go on green), or hold it to shift clean without lifting. */
  let clutchTouch = false, clutchArmT = false;
  function setClutch(v) {
    if (v === clutchTouch) return;
    clutchTouch = v; clutchBtn.classList.toggle('is-down', v);
    if (v) clutchArmT = !!(you && !you.launched && (mode === 'stage' || mode === 'race'));
    else { if (clutchArmT && you && !you.launched && (mode === 'stage' || mode === 'race')) edge.launch = true; clutchArmT = false; }
  }
  on(clutchBtn, 'pointerdown', e => { e.preventDefault(); if (!racing()) return; tick(); setClutch(true); if (clutchBtn.setPointerCapture) try { clutchBtn.setPointerCapture(e.pointerId); } catch (err) {} });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => on(clutchBtn, t, () => setClutch(false)));
  on(shiftBtn, 'pointerdown', e => { e.preventDefault(); pressShift(); });
  on(nosBtn, 'pointerdown', e => { e.preventDefault(); edge.nos = true; });
  [gasBtn, shiftBtn, nosBtn, clutchBtn].forEach(b => on(b, 'contextmenu', e => e.preventDefault()));
  on(goBtn, 'click', () => { if (!racing()) tryStage(); });
  /* Back out of the burnout box before staging. Nothing is raced, nothing is lost. */
  function backOut() {
    if (mode !== 'burn') return;
    mode = 'idle'; race = null; you = null; cpu = null; clock = null; brain = null; parts = [];
    backBtn.hidden = true; idle(); idleRead(); exitFull();
  }
  on(backBtn, 'click', backOut);
  on(canvas, 'click', () => { if (mode === 'replay') endReplay(); else if (mode === 'done' && fullOn) exitFull(); });
  on(slipEl, 'click', e => { if (e.target.closest('[data-replay]')) startReplay(); else if (e.target.closest('[data-shareslip]')) slipCard(); });
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {} }
  function pressShift() { if (!you || !racing()) return; buzz(); if (mode === 'burn') { rollIn(); return; } if (mode === 'roll') return; if (!you.launched) edge.launch = true; else if (you.manual) edge.shift = true; }
  function typing(t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }
  on(window, 'keydown', e => {
    if (typing(e.target)) return;
    const k = e.code;
    if (scene && !e.repeat && (k === 'Enter' || k === 'ArrowRight')) { e.preventDefault(); sceneStep(false); return; }
    if (scene && k === 'Escape') { sceneStep(true); return; }
    if (k === 'Escape' && mode === 'burn') { backOut(); return; }
    /* Desktop keys: Enter gas (hold), Space clutch (hold), Up shift up or launch, Down shift down, N nitrous.
       Scroll keys are only swallowed while the race view is open. */
    const open = racing() || fullOn || mode === 'replay';
    if (k === 'Enter' || k === 'KeyW') {
      if (racing()) { e.preventDefault(); if (!e.repeat) { keys.gas = true; useKb(); } return; }
      if (k === 'Enter' && !e.repeat && document.activeElement === document.body) { e.preventDefault(); keys.gas = true; useKb(); tryStage(); }
      return;
    }
    if (k === 'Space') {
      if (open) e.preventDefault();
      if (racing() && !e.repeat) { keys.clutch = true; keys.clutchArm = mode === 'stage' && you && !you.launched; useKb(); }
      return;
    }
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      if (!open) return;
      e.preventDefault();
      if (e.repeat || !racing() || !you) return;
      useKb();
      if (k === 'ArrowUp') { if (mode === 'burn') { buzz(); rollIn(); } else if (mode === 'roll') return; else if (!you.launched) edge.launch = true; else if (you.manual) { edge.shift = true; edge.kb = true; edge.cl = keys.clutch; } }
      else if (you.launched && you.manual) { edge.down = true; edge.kb = true; edge.cl = keys.clutch; }
      return;
    }
    if (e.repeat) return;
    if (k === 'KeyN' && (mode === 'stage' || mode === 'race')) edge.nos = true;
    if (k === 'Escape' && mode === 'replay') endReplay();
    else if (k === 'Escape' && mode === 'done' && fullOn) exitFull();
  });
  on(window, 'keyup', e => {
    const k = e.code;
    if (k === 'Enter' || k === 'KeyW') keys.gas = false;
    if (k === 'Space') {
      if (keys.clutchArm && you && !you.launched && (mode === 'stage' || mode === 'race')) edge.launch = true;
      keys.clutch = false; keys.clutchArm = false;
    }
  });
  function keysOff() { keys.gas = false; keys.clutch = false; keys.clutchArm = false; setGas(false); setClutch(false); }
  function useKb() { if (!kbUser) { kbUser = true; root.classList.add('is-kb'); } }
  if (kbUser) root.classList.add('is-kb');
  on(window, 'blur', keysOff);
  on(document, 'visibilitychange', () => { if (document.hidden) keysOff(); });

  /* Engine sound, off by default. Firing pulses through a soft clip, intake noise, shift and limiter cuts. */
  let audio = null;
  const CYL = { hatch: 4, sedan: 6, suv: 6, ute: 8, coupe: 6, super: 10 };
  /* Per car voice. cyl: firing pulses, buzz: upper harmonics (fours), lope: V8 burble, turbo: whistle,
     whine: electric motor (hybrid hyper), bright: how open the intake sounds. */
  const VOICE = {
    apex: { cyl: 2, ev: 1, buzz: 0, lope: 0, turbo: 0, whine: 1, bright: 1 },
    daily: { cyl: 4, buzz: 0.45, lope: 0, turbo: 0, whine: 0, bright: 0.6 },
    '4x4': { cyl: 6, buzz: 0.12, lope: 0.08, turbo: 0.5, whine: 0, bright: 0.4 },
    hatch: { cyl: 4, buzz: 0.5, lope: 0, turbo: 1, whine: 0, bright: 0.9 },
    ute: { cyl: 8, buzz: 0.08, lope: 0.42, turbo: 0, whine: 0, bright: 0.55 },
    performance: { cyl: 8, buzz: 0.12, lope: 0.28, turbo: 0, whine: 0, bright: 0.8 },
    jdm: { cyl: 6, buzz: 0.3, lope: 0, turbo: 1.3, whine: 0, bright: 1 },
    muscle: { cyl: 8, buzz: 0.06, lope: 0.6, turbo: 0, whine: 0, bright: 0.5 },
    supercar: { cyl: 10, buzz: 0.38, lope: 0.04, turbo: 0, whine: 0, bright: 1.4 },
    hyper: { cyl: 8, buzz: 0.25, lope: 0.05, turbo: 0.8, whine: 1, bright: 1.2 }
  };
  function voiceOf(car) { return car ? VOICE[car.spec.id] || { cyl: CYL[car.spec.body] || 6, buzz: 0.2, lope: 0.1, turbo: 0, whine: 0, bright: 0.7 } : VOICE.daily; }
  function audioStart() {
    if (!garage.sound) return;
    try {
      if (!audio) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        const a = new A();
        const master = a.createGain(); master.gain.value = 0; master.connect(a.destination);
        const shaper = a.createWaveShaper();
        const curve = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 2.6); }
        shaper.curve = curve;
        const tone = a.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = 3;
        const lope = a.createGain(); lope.gain.value = 1; shaper.connect(lope); lope.connect(tone); tone.connect(master);
        const lfo = a.createOscillator(); lfo.type = 'sine'; const lfoG = a.createGain(); lfoG.gain.value = 0; lfo.connect(lfoG); lfoG.connect(lope.gain);
        const whistle = a.createOscillator(); whistle.type = 'sine'; const gw = a.createGain(); gw.gain.value = 0; whistle.connect(gw); gw.connect(master);
        const whine = a.createOscillator(); whine.type = 'sawtooth'; const wf = a.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 1800; const gwh = a.createGain(); gwh.gain.value = 0; whine.connect(wf); wf.connect(gwh); gwh.connect(master);
        lfo.start(); whistle.start(); whine.start();
        const fire = a.createOscillator(); fire.type = 'sawtooth';
        const sub = a.createOscillator(); sub.type = 'square';
        const harm = a.createOscillator(); harm.type = 'triangle';
        const gf = a.createGain(), gs = a.createGain(), gh = a.createGain();
        gf.gain.value = 0.55; gs.gain.value = 0.35; gh.gain.value = 0.2;
        fire.connect(gf); sub.connect(gs); harm.connect(gh); gf.connect(shaper); gs.connect(shaper); gh.connect(shaper);
        const len = a.sampleRate * 1.5, buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        const noise = a.createBufferSource(); noise.buffer = buf; noise.loop = true;
        const band = a.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 0.8;
        const gn = a.createGain(); gn.gain.value = 0;
        noise.connect(band); band.connect(gn); gn.connect(master);
        const fx = a.createGain(); fx.gain.value = 1; fx.connect(a.destination);
        const sq = a.createBiquadFilter(); sq.type = 'bandpass'; sq.frequency.value = 2600; sq.Q.value = 5;
        const gq = a.createGain(); gq.gain.value = 0;
        noise.connect(sq); sq.connect(gq); gq.connect(fx);
        fire.start(); sub.start(); harm.start(); noise.start();
        audio = { a, master, tone, fire, sub, harm, band, gn, fx, sq, gq, lope, lfo, lfoG, whistle, gw, whine, gwh, gh, cut: 0 };
      }
      if (audio.a.state === 'suspended') audio.a.resume();
    } catch (err) { audio = null; }
  }
  /* Short tones for the tree and the win. */
  function beep(freq, dur, vol, at) {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
      o.type = 'square'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(audio.fx); o.start(t); o.stop(t + dur + 0.05);
    } catch (err) {}
  }
  /* Small UI sounds: a chime for toasts, a spray can hiss for paint and liveries, a soft tick for pedals. */
  function chime(kind) { if (!audio || !garage.sound) return; if (kind === 'paint') { hiss(); return; } beep(kind === 'job' ? 1046 : 1318, 0.08, 0.035); beep(kind === 'job' ? 1568 : 1760, 0.14, 0.035, 0.08); }
  function tick() { if (audio && garage.sound) beep(2200, 0.025, 0.02); }
  /* Street race top end: a two tone siren and the footpath crowd going off */
  function siren(dur) {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime + 0.25, d = dur || 3, o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1.2;
      for (let k = 0; k * 0.55 < d; k++) { const at = t + k * 0.55, hi = k % 2 === 0; o.frequency.setValueAtTime(hi ? 960 : 720, at); o2.frequency.setValueAtTime((hi ? 960 : 720) * 1.005, at); }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.6); g.gain.setValueAtTime(0.03, t + d - 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(f); o2.connect(f); f.connect(g); g.connect(audio.fx); o.start(t); o2.start(t); o.stop(t + d + 0.05); o2.stop(t + d + 0.05);
    } catch (err) {}
  }
  /* roll race starter horn: two detuned saw tones through a low pass, like an air horn on a pole */
  function horn(dur) {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime, d = dur || 0.35, f = a.createBiquadFilter(), g = a.createGain();
      f.type = 'lowpass'; f.frequency.value = 1900; f.Q.value = 2;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.03); g.gain.setValueAtTime(0.07, t + d - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      [311, 392, 466].forEach((fr, i) => { const o = a.createOscillator(); o.type = i === 2 ? 'square' : 'sawtooth'; o.frequency.setValueAtTime(fr * 0.97, t); o.frequency.linearRampToValueAtTime(fr, t + 0.05); o.connect(f); o.start(t); o.stop(t + d + 0.05); });
      f.connect(g); g.connect(audio.fx);
    } catch (err) {}
  }
  /* the airstrip jet climbing out: a low roar that swells and fades, with a turbine whine falling away */
  function jetRoar() {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime, d = 7, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), o = a.createOscillator(), og = a.createGain();
      const len = Math.floor(a.sampleRate * 2), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0); let b = 0;
      for (let i = 0; i < len; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; ch[i] = b * 6 + (Math.random() * 2 - 1) * 0.15; }
      n.buffer = buf; n.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(180, t); f.frequency.linearRampToValueAtTime(700, t + 3); f.frequency.linearRampToValueAtTime(250, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 3); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.type = 'sine'; o.frequency.setValueAtTime(2600, t); o.frequency.linearRampToValueAtTime(1700, t + d); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.006, t + 2.5); og.gain.exponentialRampToValueAtTime(0.0001, t + d);
      n.connect(f); f.connect(g); g.connect(audio.fx); o.connect(og); og.connect(audio.fx); n.start(t); o.start(t); n.stop(t + d + 0.05); o.stop(t + d + 0.05);
    } catch (err) {}
  }
  function crowd(dur, vol) {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime, d = dur || 2.6, n = a.createBufferSource(), f = a.createBiquadFilter(), f2 = a.createBiquadFilter(), g = a.createGain();
      const len = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
      /* noise shaped by a few dozen voices swelling in and out, so it reads as people, not wind */
      const env = new Float32Array(48); for (let k = 0; k < 48; k++) env[k] = 0.45 + Math.random() * 0.55;
      for (let i = 0; i < len; i++) { const p = i / len * 47, k = Math.floor(p), e = env[k] + (env[k + 1] - env[k]) * (p - k); ch[i] = (Math.random() * 2 - 1) * e; }
      n.buffer = buf; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7; f2.type = 'peaking'; f2.frequency.value = 2400; f2.gain.value = 5;
      const v = vol || 0.07; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.35); g.gain.setValueAtTime(v, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      n.connect(f); f.connect(f2); f2.connect(g); g.connect(audio.fx); n.start(t); n.stop(t + d + 0.05);
    } catch (err) {}
  }
  /* wind gust on the open tracks: low passed noise that swells and fades, louder with stronger wind */
  function gust(vol) {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime, d = 3.2, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      const len = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
      let lp = 0; for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.08; ch[i] = lp * 3; }
      n.buffer = buf; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(620, t + d * 0.45); f.frequency.linearRampToValueAtTime(300, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + d * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      n.connect(f); f.connect(g); g.connect(audio.fx); n.start(t); n.stop(t + d + 0.05);
    } catch (err) {}
  }
  function hiss() {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      const len = Math.floor(a.sampleRate * 0.5), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      n.buffer = buf; f.type = 'highpass'; f.frequency.value = 4200; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.04); g.gain.setValueAtTime(0.05, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      n.connect(f); f.connect(g); g.connect(audio.fx); n.start(t); n.stop(t + 0.5);
    } catch (err) {}
  }
  /* Parachute: a pop as the pack opens, then the canopy flapping in the wind. Wheelie bar cars thump when the nose lands. */
  function noiseBuf(a, sec) { const len = Math.floor(a.sampleRate * sec), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0); for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1; return buf; }
  /* header flame sounds: a sharp pop with a crackle tail on shifts (blown cars), a nitro roar at a Funny Car launch */
  /* round 64: Blue the kelpie: two short barks (a falling saw tone through a mouth shaped band, plus a puff of breath) */
  function barkSnd(vol) {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, v = vol || 1;
      [0, 0.17].forEach((d, i) => {
        const t = a.currentTime + d, o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(i ? 520 : 600, t); o.frequency.exponentialRampToValueAtTime(i ? 300 : 340, t + 0.1);
        f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 2.2;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        o.connect(f); f.connect(g); g.connect(audio.fx); o.start(t); o.stop(t + 0.14);
        const n = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain(); n.buffer = noiseBuf(a, 0.08); nf.type = 'bandpass'; nf.frequency.value = 1800; nf.Q.value = 1.2;
        ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.06 * v, t + 0.008); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        n.connect(nf); nf.connect(ng); ng.connect(audio.fx); n.start(t); n.stop(t + 0.09);
      });
    } catch (e) {}
  }
  function flameSnd(vol, kind) {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime, v = vol || 1, roar = kind === 'roar', d = roar ? 0.9 : 0.12;
      const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); n.buffer = noiseBuf(a, d + 0.05);
      f.type = roar ? 'lowpass' : 'bandpass'; f.frequency.setValueAtTime(roar ? 2600 : 1500, t); if (roar) f.frequency.exponentialRampToValueAtTime(450, t + d); f.Q.value = roar ? 0.7 : 1.1;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((roar ? 0.13 : 0.2) * v, t + (roar ? 0.05 : 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      n.connect(f); f.connect(g); g.connect(audio.fx); n.start(t); n.stop(t + d + 0.05);
      const o = a.createOscillator(), og = a.createGain(), od = roar ? 0.6 : 0.14; o.type = 'triangle'; o.frequency.setValueAtTime(roar ? 90 : 150, t); o.frequency.exponentialRampToValueAtTime(roar ? 38 : 55, t + od);
      og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime((roar ? 0.12 : 0.17) * v, t + 0.008); og.gain.exponentialRampToValueAtTime(0.0001, t + od); o.connect(og); og.connect(audio.fx); o.start(t); o.stop(t + od + 0.05);
      const cb = noiseBuf(a, 0.03), nc = roar ? 5 : 3;
      for (let i = 0; i < nc; i++) {
        const tt = t + (roar ? 0.25 : 0.06) + i * (0.035 + Math.random() * 0.04), c = a.createBufferSource(), cf = a.createBiquadFilter(), cg = a.createGain(); c.buffer = cb; cf.type = 'highpass'; cf.frequency.value = 1800 + Math.random() * 1500;
        cg.gain.setValueAtTime(0.0001, tt); cg.gain.exponentialRampToValueAtTime(0.09 * v * (1 - i / (nc + 1)), tt + 0.002); cg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.025);
        c.connect(cf); cf.connect(cg); cg.connect(audio.fx); c.start(tt); c.stop(tt + 0.03);
      }
    } catch (e) {}
  }
  function chuteSnd(vol) {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime, v = vol || 1;
      const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); n.buffer = noiseBuf(a, 0.2); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.9;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      n.connect(f); f.connect(g); g.connect(audio.fx); n.start(t); n.stop(t + 0.2);
      const o = a.createOscillator(), og = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
      og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.2 * v, t + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(og); og.connect(audio.fx); o.start(t); o.stop(t + 0.25);
      const fl = a.createBufferSource(), ff = a.createBiquadFilter(), fg = a.createGain(), am = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
      fl.buffer = noiseBuf(a, 1.8); ff.type = 'bandpass'; ff.frequency.value = 340; ff.Q.value = 1.4;
      lfo.type = 'square'; lfo.frequency.setValueAtTime(15, t + 0.12); lfo.frequency.linearRampToValueAtTime(9, t + 1.8); lg.gain.value = 0.5; am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
      fg.gain.setValueAtTime(0.0001, t + 0.1); fg.gain.exponentialRampToValueAtTime(0.07 * v, t + 0.25); fg.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      fl.connect(ff); ff.connect(am); am.connect(fg); fg.connect(audio.fx); lfo.start(t + 0.1); fl.start(t + 0.1); fl.stop(t + 1.85); lfo.stop(t + 1.85);
    } catch (err) {}
  }
  function thud() {
    if (!audio || !garage.sound) return;
    try {
      const a = audio.a, t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(85, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.14);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g); g.connect(audio.fx); o.start(t); o.stop(t + 0.2);
      const n = a.createBufferSource(), f = a.createBiquadFilter(), ng = a.createGain(); n.buffer = noiseBuf(a, 0.12); f.type = 'lowpass'; f.frequency.value = 500;
      ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.09, t + 0.005); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.1); n.connect(f); f.connect(ng); ng.connect(audio.fx); n.start(t); n.stop(t + 0.12);
    } catch (err) {}
  }
  /* Time slip card: a 1080x1350 IM DRIVN slip with the car, shared as a picture where the device allows, else downloaded. */
  function slipCard(asUrl) {
    if (!race || !race.paid || !you) return null;
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#16161a'); bg.addColorStop(1, '#050506'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#D9A441'; x.lineWidth = 6; x.strokeRect(30, 30, W - 60, H - 60);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#F2F2F2'; x.font = 'italic 900 92px Inter, system-ui, sans-serif'; x.fillText('IM DRIVN', W / 2, 150);
    x.fillStyle = '#D9A441'; x.font = '700 32px Inter, system-ui, sans-serif'; x.fillText('DRAG · TIME SLIP', W / 2, 200);
    const s = sideTint(you.spec.id, you.spec.color || '#ffffff', you.spec.livery, you.spec.plate, you.spec.livCol, you.spec.pfont);
    let y = 250;
    if (s) {
      const cw = 820, k = cw / s.w, ch = s.h * k, x0 = (W - cw) / 2;
      const glow = x.createRadialGradient(W / 2, y + ch * 0.9, 20, W / 2, y + ch * 0.9, cw * 0.6); glow.addColorStop(0, 'rgba(217,164,65,.35)'); glow.addColorStop(1, 'rgba(217,164,65,0)'); x.fillStyle = glow; x.fillRect(0, y, W, ch * 1.4);
      x.drawImage(s.body, x0, y, cw, ch);
      s.m.wheels.forEach(([a, b], i) => { const wc = s.wheels[i]; if (!wc) return; const R = wc.width / 2; x.drawImage(wc, x0 + (a * s.w - R) * k, y + (b * s.h - R) * k, wc.width * k, wc.height * k); });
      y += ch + 30;
    } else y += 200;
    const tname = you.track.name, rv = cpu ? (cpu.ghost ? cpu.name || 'Ghost' : (race.rival && race.rival.name) || 'Rival') : '';
    x.fillStyle = '#bdbdc4'; x.font = '600 34px Inter, system-ui, sans-serif'; x.fillText(you.spec.name + (you.spec.plate ? ' “' + you.spec.plate + '”' : '') + ' · ' + tname, W / 2, y); y += 150;
    x.fillStyle = '#D9A441'; x.font = '900 150px ui-monospace, Menlo, monospace'; x.fillText(you.finished ? you.et.toFixed(3) + 's' : you.foul ? 'RED LIGHT' : 'DNF', W / 2, y); y += 70;
    const res = race.banner && race.banner.text ? race.banner.text : '';
    x.fillStyle = '#F2F2F2'; x.font = '800 44px Inter, system-ui, sans-serif'; x.fillText(res + (rv && !/WINS/.test(res) ? '  vs  ' + rv.toUpperCase() : ''), W / 2, y); y += 70;
    const cell = (cr, k2) => cr && cr.marks && cr.marks[k2] ? cr.marks[k2].t.toFixed(3) : '-';
    const rows = [['Reaction', cr => cr.reaction != null && !cr.foul ? Math.max(0, cr.reaction).toFixed(3) : cr.foul ? 'RED' : '-'], ['60 ft', cr => cell(cr, 'ft60')], ['330 ft', cr => cell(cr, 'ft330')], ['1/8 mile', cr => cell(cr, 'eighth')], ['1000 ft', cr => cell(cr, 'ft1000')], [you.track.dist > 500 ? '1/2 mile' : you.track.dist > 300 ? '1/4 mile' : 'Finish', cr => cr.finished ? cr.et.toFixed(3) : '-'], ['Trap km/h', cr => cr.finished && cr.trap ? String(Math.round(cr.trap)) : '-']];
    const L = 170, M = cpu ? 640 : 800, R2 = 910;
    x.font = '700 28px Inter, system-ui, sans-serif'; x.fillStyle = '#8a8a92'; x.textAlign = 'left'; x.fillText('', L, y); x.textAlign = 'right'; x.fillText('YOU', M, y); if (cpu) x.fillText(rv.toUpperCase().slice(0, 12), R2, y); y += 14;
    x.fillStyle = '#2a2a30'; x.fillRect(L, y, R2 - L, 2); y += 52;
    rows.forEach(([n, f]) => { x.textAlign = 'left'; x.fillStyle = '#bdbdc4'; x.font = '600 32px Inter, system-ui, sans-serif'; x.fillText(n, L, y); x.textAlign = 'right'; x.font = '700 34px ui-monospace, Menlo, monospace'; x.fillStyle = '#F2F2F2'; x.fillText(f(you), M, y); if (cpu) { x.fillStyle = '#9a9aa2'; x.fillText(f(cpu), R2, y); } y += 52; });
    x.textAlign = 'center'; x.fillStyle = '#6b6b72'; x.font = '600 26px Inter, system-ui, sans-serif'; x.fillText(new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · imdrivn.com.au', W / 2, H - 70);
    if (asUrl) return c.toDataURL('image/png');
    try {
      c.toBlob(b => {
        if (!b) return;
        let f = null; try { f = new File([b], 'imdrivn-drag-slip.png', { type: 'image/png' }); } catch (e) {}
        if (f && navigator.canShare && navigator.canShare({ files: [f] }) && navigator.share) { navigator.share({ files: [f], title: 'IM DRIVN Drag' }).catch(() => {}); return; }
        const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'imdrivn-drag-slip.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
        readEl.textContent = 'Time slip saved as a picture.';
      }, 'image/png');
    } catch (e) {}
    return null;
  }
  /* Turbo blow off on a shift, a short burst of filtered noise. */
  function pssh(car) {
    if (!audio || !garage.sound || !car || !car.spec.ups || car.spec.ups.turbo < 1) return;
    try {
      const a = audio.a, t = a.currentTime, n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      const len = Math.floor(a.sampleRate * 0.3), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      n.buffer = buf; f.type = 'bandpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.25); f.Q.value = 1.4;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      n.connect(f); f.connect(g); g.connect(audio.fx); n.start(t); n.stop(t + 0.3);
    } catch (err) {}
  }
  /* Replay of the last run at half speed, from the 20 Hz position samples. */
  function startReplay() {
    if (!race || !race.paid || race.rs.length < 10 || racing()) return;
    clearTimeout(fullTimer);
    race.rp = { t: 0, end: race.rs.length / 20 + 1 };
    race.fx = null;
    mode = 'replay';
    goBtn.hidden = true; root.classList.add('is-replay');
    you.launched = true; you.finished = true;
    if (cpu) { cpu.launched = true; }
    readEl.textContent = 'Replay at half speed. Tap the track to skip.';
    enterFull();
  }
  function replayTick(dt) {
    const rp = race.rp;
    rp.t += dt * 0.5;
    const at = (arr, t) => { const i = Math.floor(t * 20); if (i >= arr.length - 1) return arr[arr.length - 1]; const k = t * 20 - i; return arr[i] + (arr[i + 1] - arr[i]) * k; };
    const t = Math.min(rp.t, race.rs.length / 20);
    const py = you.dist, pc = cpu ? cpu.dist : 0;
    you.dist = at(race.rs, t); you.speed = Math.max(0, (you.dist - py) / Math.max(1e-3, dt * 0.5));
    let g = 1; while (g < you.spec.gears && dragRpmFor(you.spec, you.speed, g) > (you.spec.shiftOpt[g - 1] || you.spec.red * 0.97)) g++;
    you.gear = g; you.rpm = Math.max(1200, Math.min(you.spec.red, dragRpmFor(you.spec, you.speed, g)));
    if (cpu) { cpu.dist = at(race.rc, t); cpu.speed = Math.max(0, (cpu.dist - pc) / Math.max(1e-3, dt * 0.5)); }
    if (clock) clock.now = clock.green + t;
    if (rp.t >= rp.end) endReplay();
  }
  function endReplay() {
    if (mode !== 'replay') return;
    mode = 'done'; root.classList.remove('is-replay');
    idle();
    readEl.textContent = 'Replay done.';
    if (fullOn) fullTimer = setTimeout(exitFull, 900);
  }
  function audioStop() { if (audio) { try { audio.master.gain.value = 0; audio.a.suspend(); } catch (err) {} } }
  function audioTick(gas, dt) {
    if (!audio || !garage.sound) return;
    const car = you;
    const rpm = car ? car.rpm : 900;
    const vc = voiceOf(car), cyl = vc.cyl;
    const live = racing() || (mode === 'done' && car && car.speed > 1);
    const t = audio.a.currentTime;
    const f = Math.max(20, rpm / 60 * cyl / 2);
    audio.fire.frequency.setTargetAtTime(f, t, 0.02);
    audio.sub.frequency.setTargetAtTime(f / 2, t, 0.02);
    audio.harm.frequency.setTargetAtTime(f * 1.5, t, 0.02);
    audio.tone.frequency.setTargetAtTime((400 + rpm / 5 + (gas ? 900 : 0)) * vc.bright, t, 0.04);
    audio.gh.gain.setTargetAtTime(0.12 + vc.buzz * 0.5, t, 0.05);
    audio.lfo.frequency.setTargetAtTime(Math.max(4, f / 4), t, 0.05);
    audio.lfoG.gain.setTargetAtTime(vc.lope * (rpm < 4200 ? 0.5 : 0.15), t, 0.05);
    const boost = car ? vc.turbo + (car.spec.ups ? car.spec.ups.turbo * 0.25 : 0) : 0;
    const spool = boost > 0 && gas && live ? Math.min(1, Math.max(0, (rpm / (car ? car.spec.red : 7000) - 0.35) * 2)) : 0;
    audio.whistle.frequency.setTargetAtTime(1800 + rpm * 0.55, t, 0.08);
    audio.gw.gain.setTargetAtTime(Math.min(0.05, boost * 0.022 * spool), t, spool ? 0.25 : 0.06);
    const mph = car ? car.speed : 0;
    audio.whine.frequency.setTargetAtTime(180 + mph * 38, t, 0.05);
    audio.gwh.gain.setTargetAtTime(vc.whine && live && car && car.launched ? Math.min(0.05, 0.015 + mph / 2500) : 0, t, 0.08);
    audio.band.frequency.setTargetAtTime(600 + rpm / 3, t, 0.05);
    let vol = live ? (gas ? 0.16 : 0.07) : 0;
    if (car && car.shifting > 0) vol *= 0.25;
    if (car && car.launched && car.rpm >= car.spec.red - 260 && gas && !vc.ev) vol *= (Math.floor(performance.now() / 45) % 2) ? 1 : 0.3;
    /* electric: no combustion voice, a rising motor whine and inverter whistle instead */
    audio.lope.gain.setTargetAtTime(vc.ev ? 0 : 1, t, 0.05);
    if (vc.ev) { audio.lfoG.gain.setTargetAtTime(0, t, 0.05); audio.whine.frequency.setTargetAtTime(220 + rpm * 0.32, t, 0.03); audio.gwh.gain.setTargetAtTime(live ? (gas ? 0.09 : 0.03) : 0, t, 0.06); audio.whistle.frequency.setTargetAtTime(900 + rpm * 0.9, t, 0.03); audio.gw.gain.setTargetAtTime(live && gas ? 0.025 : 0, t, 0.06); }
    audio.master.gain.setTargetAtTime(vol, t, 0.025);
    const squeal = car && live && ((mode === 'burn' && gas) || car.spin > 0 || (car.launched && !car.finished && car.run < 0.3 && gas));
    audio.sq.frequency.setTargetAtTime(2200 + Math.random() * 900, t, 0.03);
    audio.gq.gain.setTargetAtTime(squeal ? (mode === 'burn' ? 0.09 : 0.06) : 0, t, 0.04);
    audio.gn.gain.setTargetAtTime(live && gas ? 0.05 + (car && car.nos > 0 ? 0.12 : 0) : 0.01, t, 0.05);
  }

  /* Race flow */
  function clearSlip() { slipEl.hidden = true; slipEl.innerHTML = ''; }
  function idle() {
    mode = mode === 'done' ? 'done' : 'idle';
    goBtn.hidden = false; shiftBtn.hidden = true; nosBtn.hidden = true; gasBtn.hidden = true; clutchBtn.hidden = true; clutchBtn.classList.remove('is-down'); clutchTouch = false; knobEl.textContent = 'N';
    root.classList.remove('is-racing', 'is-replay');
    paintGo();
  }
  function champAvg() { const ups = garage.cars[garage.selected].upgrades; return DRAG_UPS.reduce((n, k) => n + ups[k], 0) / DRAG_UPS.length; }
  function quickRival(only) {
    const mine = dragTier(garage.selected);
    /* top cars meet the top cars: boss cars at or below your tier can turn up (never the Apex EV, that one is Zero's) */
    const ok = c => (!c.boss || (c.id !== 'apex' && c.id !== 'funny' && dragTier(c.id) <= mine && mine >= dragTier('hyper'))) && (!only || only.includes(c.id));
    const near = DRAG_CARS.filter(c => ok(c) && Math.abs(dragTier(c.id) - mine) <= 1);
    const pool = near.length ? near : DRAG_CARS.filter(ok).sort((a, b) => Math.abs(dragTier(a.id) - mine) - Math.abs(dragTier(b.id) - mine)).slice(0, 2);
    const car = pool[(Math.random() * pool.length) | 0] || DRAG_CARS[0];
    const ups = garage.cars[garage.selected].upgrades;
    const avg = DRAG_UPS.reduce((n, k) => n + ups[k], 0) / DRAG_UPS.length;
    const lvl = Math.max(0, Math.min(DRAG_MAX, Math.round(avg + (Math.random() * 2 - 1.2))));
    return { id: 'quick', name: freshName(), car: car.id, lvl, rt: [0.2, 0.38], shift: 0.9 + Math.random() * 0.06, shiftT: 0.3 + Math.random() * 0.1, purse: quickPurse() };
  }
  function ghostRunner(rec) {
    const spec = rec.spec ? rec.spec : rec.online && rec.car ? dragTune(rec.car, null) : dragTune(garage.selected, garage.cars[garage.selected]);
    const g = dragCar(spec, true, dragTrack(race && race.track));
    g.ghost = true; g.rec = rec; g.name = rec.label || (rec.online ? rec.name || 'Ghost' : 'Ghost'); g.reaction = rec.rt; g.marks = rec.marks || {};
    return g;
  }
  function ghostTick(g) {
    if (!clock.green) return;
    const t = (clock.now - clock.green) * 20, d = g.rec.d, i = Math.floor(t);
    const prev = g.dist;
    if (i >= d.length - 1) { g.dist = d[d.length - 1]; if (!g.finished) { g.finished = true; g.et = g.rec.et; g.cross = g.rec.cross; g.trap = g.rec.trap; } }
    else g.dist = d[i] + (d[i + 1] - d[i]) * (t - i);
    g.launched = clock.now - clock.green >= g.rec.rt;
    g.speed = Math.max(0, (g.dist - prev) * 60);
    if (g.launched) g.run = clock.now - clock.green - g.rec.rt;
  }
  function tryStage(skipScene) {
    if (scene || racing() || mode === 'replay') return;
    const r = rivalFor(pick);
    if (pick.kind === 'pink') {
      if (garage.selected === 'daily') { readEl.textContent = 'Pink slips need a car other than the Daily. Pick one in the garage.'; return; }
      if (confirm !== 'pink') { confirm = 'pink'; paintGo(); readEl.textContent = 'You are about to bet your ' + selName() + ' against ' + r.name + '\u2019s ' + dragSpec(r.car).name + '. Tap again to race.'; return; }
    }
    if (pick.kind === 'daily') {
      if (dailyState().won) { readEl.textContent = 'Daily challenge done. A new rival turns up tomorrow.'; return; }
      if (r.rule.id === 'manual' && garage.trans !== 'manual') { readEl.textContent = 'Today is manual only. Switch the gearbox to Manual.'; return; }
      if (r.rule.id === 'auto' && garage.trans !== 'auto') { readEl.textContent = 'Today is auto only. Switch the gearbox to Auto.'; return; }
    }
    if (pick.kind === 'street' && streetStake() > garage.cash) { readEl.textContent = 'You do not have ' + dragMoney(streetStake()) + ' to put up. Pick a smaller stake.'; return; }
    if (pick.kind === 'champ') { const se = champSer(); if (se.cars && !se.cars.includes(garage.selected)) { readEl.textContent = 'The ' + se.name + ' is for the ' + champCarsText(se) + '. Pick one in the Garage.'; return; } }
    if (pick.kind === 'pink' && r && r.id === 'zero' && confirm === 'pink' && !skipScene) {
      confirm = ''; paintGo();
      showScene([['slip', 'Your ' + selName() + ' against the Apex EV. One run, no rematch. The winner drives home in both.', 'Pink slips · The finale', 'bet'], ['them', 'I signed mine before you got here.'], ['you', 'Then we are both signed. Lights.']], r, () => stage(r));
      return;
    }
    confirm = '';
    if (isEvent(pick.kind)) {
      const s = evState(pick.kind), ev = evInfo(pick.kind);
      if (s.won) { readEl.textContent = pick.kind === 'weekly' ? 'You already won this week\u2019s cup. A new one starts Monday.' : 'You already won this month\u2019s ' + ev.title + '. A new season cup starts next month.'; return; }
      if (ev.cars && !ev.cars.includes(garage.selected)) { readEl.textContent = 'This cup is ' + ev.carsText + '. Pick one in the garage.'; return; }
      if (ev.rule.id === 'manual' && garage.trans !== 'manual') { readEl.textContent = 'This cup is manual only. Switch the gearbox to Manual.'; return; }
      if (ev.rule.id === 'auto' && garage.trans !== 'auto') { readEl.textContent = 'This cup is auto only. Switch the gearbox to Auto.'; return; }
      if (!s.run) { s.run = Object.assign({}, ev, { round: 0, wins: 0, losses: 0 }); save(); }
      stage(rivalFor(pick));
      return;
    }
    if (pick.kind === 'champ') {
      if (!garage.champ) {
        const se = champSer();
        const names = [], field = [0, 1, 2].map(i => { const q = quickRival(se.cars); q.name = freshName(names); names.push(q.name); q.id = 'champ'; q.lvl = Math.min(DRAG_MAX, Math.max(0, q.lvl - (Math.random() < 0.5 ? 1 : 0)) + (i === 2 && champAvg() >= 2 ? 1 : 0)); q.rt = [0.17 - i * 0.02, 0.3 - i * 0.03]; q.shift = 0.92 + i * 0.02; q.purse = 0; return q; });
        garage.champRun = (garage.champRun | 0) + 1;
        garage.champ = { n: garage.champRun, round: 0, field, pts: [0, 0, 0, 0], log: [], purse: champPurse(), series: se.id, tracks: se.tracks.slice() };
        save();
      }
      stage(rivalFor(pick));
      return;
    }
    if (pick.kind === 'ladder') {
      if (!garage.ladder) {
        const names = [], rivals = [0, 1, 2].map(i => { const q = quickRival(); q.name = freshName(names); names.push(q.name); q.id = 'ladder'; q.lvl = Math.min(DRAG_MAX, q.lvl + (i ? 1 : 0)); q.rt = [0.18 - i * 0.02, 0.3 - i * 0.03]; q.purse = 0; delete q.where; return q; });
        const field = [0, 1, 2, 3].map(() => { const n = freshName(names); names.push(n); return n; });
        garage.ladder = { rivals, field, round: 0, track: garage.track, purse: ladderPurse() };
        save();
      }
      stage(rivalFor(pick));
      return;
    }
    if (pick.kind === 'midnight') {
      if (!garage.midnight) {
        const names = [], rivals = [0, 1, 2].map(i => { const q = quickRival(); q.name = freshName(names); names.push(q.name); q.id = 'midnight'; q.track = 'city'; q.lvl = Math.min(DRAG_MAX, q.lvl + i); q.rt = [0.2 - i * 0.02, 0.36 - i * 0.03]; q.shift = Math.min(0.97, q.shift + i * 0.01); q.purse = 0; delete q.where; return q; });
        const RB = garage.neonLiv || (garage.badges && garage.badges.raven) ? DRAG_MID_BOSS2 : DRAG_MID_BOSS;
        Object.assign(rivals[2], { id: RB.id, name: RB.name, boss: true, rt: RB.rt.slice(), shift: RB.shift, shiftT: RB.shiftT, win: RB.win, lose: RB.lose });
        if (RB.rematch) { rivals[2].rematch = true; rivals[2].nos = true; rivals[2].lvl = Math.min(DRAG_MAX, rivals[2].lvl + 1); }
        garage.midnight = { rivals, round: 0, purse: midnightPurse() };
        save();
      }
      const mr = rivalFor(pick);
      if (garage.midnight.round === 2 && mr && mr.boss && !garage.midnight.met && !skipScene) { garage.midnight.met = true; save(); showScene((mr.rematch ? DRAG_MID_BOSS2 : DRAG_MID_BOSS).talk, mr, () => stage(mr)); return; }
      stage(rivalFor(pick));
      return;
    }
    if (pick.kind === 'cup' && !garage.cup) {
      const base = quickRival();
      const order = DRAG_TRACKS.map(t => t.id).sort(() => Math.random() - 0.5).slice(0, 3);
      base.lvl = Math.min(DRAG_MAX, base.lvl + 1); base.rt = [0.17, 0.3]; base.id = 'cup';
      garage.cup = { rival: base, tracks: order, round: 0, wins: 0, losses: 0, purse: cupPurse() };
      save();
      stage(rivalFor(pick));
      return;
    }
    if (pick.kind === 'club' && !dragClub(pick.club).cars.includes(garage.selected)) { const c = dragClub(pick.club); readEl.textContent = c.name + ' is ' + c.only.replace(' only', '') + ' only. Pick one in the garage first.'; return; }
    if (pick.kind === 'club' && r && r.again && !garage.seen['club-' + pick.club + '-again-' + dragClubPeriod(r.again)] && !skipScene) {
      const c = dragClub(pick.club), per = dragClubPeriod(r.again), lines = [['cine', r.again === 'year' ? 'A year on and the ' + c.name + ' is back. ' + r.name + ' has been waiting twelve months for this.' : 'Another week, another ' + c.name + '. ' + r.name + ' is already lined up.', c.name + ' · ' + DRAG_CLUB_AGAIN[c.key].label]];
      (r.talk || []).forEach(l => lines.push(l));
      garage.seen['club-' + pick.club + '-again-' + per] = true; save();
      showScene(lines, r, () => stage(r)); return;
    }
    if (pick.kind === 'club' && r && !r.again && !garage.seen['club-' + pick.club + '-' + r.id] && !skipScene) {
      const c = dragClub(pick.club), lines = [];
      if (pick.idx === 0) lines.push(['story', c.note, 'Side event: ' + c.name]);
      if (r.cine) lines.push(['cine', r.cine, c.name + ' · The final']);
      (r.talk || []).forEach(l => lines.push(l));
      garage.seen['club-' + pick.club + '-' + r.id] = true; save();
      showScene(lines, r, () => stage(r)); return;
    }
    if (pick.kind === 'market' && garage.selected !== 'kei' && garage.selected !== 'keivan') { readEl.textContent = 'Market day is Mini Trucks and Kei Vans only. Pick one in the garage first.'; return; }
    if (pick.kind === 'market' && r && r.weekly && !garage.seen['market-wk-' + dragWeek()] && !skipScene) {
      const lines = [['cine', 'Saturday afternoon. The stalls are packing up and The Kei King is already lined up behind the warehouses with a tray full of watermelons.', 'Market day · Saturday rematch']];
      (r.talk || []).forEach(l => lines.push(l));
      garage.seen['market-wk-' + dragWeek()] = true; save();
      showScene(lines, r, () => stage(r)); return;
    }
    if (pick.kind === 'market' && r && !r.weekly && !garage.seen['market-' + r.id] && !skipScene) {
      const lines = [];
      if (pick.idx === 0) lines.push(['story', 'A note under the wiper, written on a paper bag: MARKET DAY. Saturday, behind the warehouses, after the stalls pack up. Small trucks only. Bring your own fruit.', 'Side event: Market day']);
      if (r.cine) lines.push(['cine', r.cine, 'Market day · The final']);
      (r.talk || []).forEach(l => lines.push(l));
      garage.seen['market-' + r.id] = true; save();
      showScene(lines, r, () => stage(r)); return;
    }
    if (pick.kind === 'nitro' && garage.selected !== 'funny') { readEl.textContent = 'Nitro night is Funny Cars only. Pick the Funny Car in the garage first.'; return; }
    if (pick.kind === 'nitro' && r && r.weekly && !garage.seen['nitro-wk-' + dragWeek()] && !skipScene) {
      const wk = dragWeek(), lines = [['cine', 'Another week, another night under the lights. The Burner has been in the pits since lunch tuning for one pass.', 'Nitro night · The rematch']];
      (r.talk || []).forEach(l => lines.push(l));
      garage.seen['nitro-wk-' + wk] = true; save();
      showScene(lines, r, () => stage(r)); return;
    }
    if (pick.kind === 'nitro' && r && !r.weekly && !garage.seen['nitro-' + r.id] && !skipScene) {
      const lines = [];
      if (pick.idx === 0) lines.push(['story', 'A flyer under the wiper: NITRO NIGHT. Funny Cars only, one night, the whole place lit up by header flames. Bring the car that scares the timing crew.', 'Side event: Nitro night']);
      if (r.cine) lines.push(['cine', r.cine, 'Nitro night · The final']);
      (r.talk || []).forEach(l => lines.push(l));
      garage.seen['nitro-' + r.id] = true; save();
      showScene(lines, r, () => stage(r)); return;
    }
    if (pick.kind === 'saltwk' && r && r.yearly && !garage.seen['salt-ray-' + new Date().getFullYear()] && !skipScene) {
      const yr = new Date().getFullYear(), lines = [['cine', 'A year on. Ray rebuilt the Lakester over winter and he wants his camp record back.', 'Salt week ' + yr + ' · The rematch']];
      (r.talk || []).forEach(l => lines.push(l));
      garage.seen['salt-ray-' + yr] = true; save();
      showScene(lines, r, () => stage(r)); return;
    }
    if (pick.kind === 'saltwk' && r && !r.yearly && !garage.seen['salt-' + r.id] && !skipScene) {
      const lines = [];
      if (pick.idx === 0) lines.push(['story', 'An envelope turns up with a crust of salt in the fold. Speed week, out past the dog fence. Half a mile of white and nothing to hit. The regulars want to see what the new name can do.', 'Side event: Salt week']);
      if (r.cine) lines.push(['cine', r.cine, 'Salt week · The final']);
      (r.talk || []).forEach(l => lines.push(l));
      garage.seen['salt-' + r.id] = true; save();
      showScene(lines, r, () => stage(r)); return;
    }
    if (pick.kind === 'story' && !garage.seen[r.id] && !skipScene) {
      const lines = [];
      const first = DRAG_RIVALS.findIndex(x => x.ch === r.ch);
      if (first === pick.idx) { const ch = DRAG_STORY[r.ch - 1]; lines.push(['story', ch.intro, 'Chapter ' + r.ch + ': ' + ch.title]); }
      if (r.cine) lines.push(['cine', r.cine, 'Chapter ' + r.ch + ' · ' + DRAG_STORY[r.ch - 1].title]);
      (r.talk || []).forEach(l => lines.push(l));
      garage.seen[r.id] = true; save();
      if (lines.length) { showScene(lines, r, () => stage(r)); return; }
    }
    stage(r);
  }
  function stage(rival) {
    clearSlip();
    if (pick.kind === 'quick') { rival = quickRival(); pick.rival = rival; }
    if (pick.kind === 'street') { rival = quickRival(); rival.id = 'street'; rival.track = 'city'; rival.purse = streetPurse(); rival.rt = [0.22, 0.4]; pick.rival = rival; }
    if (pick.kind === 'roll') { rival = quickRival(); rival.id = 'roll'; rival.track = 'air'; rival.purse = rollPurse(); rival.rt = [0.12, 0.24]; rival.lvl = Math.min(DRAG_MAX, rival.lvl + 1); rival.shift = Math.max(rival.shift || 0.9, 0.95); pick.rival = rival; }
    if (pick.kind === 'bracket') { rival = quickRival(); rival.id = 'bracket'; rival.purse = bracketPurse(); rival.rt = [0.16, 0.3]; pick.rival = rival; }
    /* burnout contest, the Street series burnout round and the Bazza battle all run as kind 'burnout' */
    const boRd = pick.kind === 'champ' && champBoNow(), boKind = pick.kind === 'burnout' || isBattle(pick.kind) || boRd;
    if (boRd) rival = null;
    race = { kind: boKind ? 'burnout' : pick.kind, champBo: boRd, battle: isBattle(pick.kind) ? battleBoss(pick.kind).id : '', idx: pick.idx, club: pick.club || '', theme: pick.kind === 'weekly' ? weeklyTheme() : '', rival, paid: false, samples: [], rs: [], rc: [], lit: 0 };
    if (race.kind === 'club' && race.club === 'show') { const pp = polishNow(); race.polish = pp.bonus; const jt = 'Paint ' + pp.scores[0] + ' · Livery ' + pp.scores[1] + ' · Plate ' + pp.scores[2] + ': ' + pp.total + '/30' + (pp.bonus ? ', purse +' + pp.bonus + '%' : ''), jr = race;
      /* round 65: hold the judging toast until any story scene is closed, then keep it up for 6.5 seconds so it can be read in the burnout box */
      const judge = () => { if (race !== jr) return; const sc = document.getElementById('drag-scene'); if (sc && !sc.hidden) { setTimeout(judge, 300); return; } toast('Show judging', jt, 'job', 6500); };
      setTimeout(judge, 250); }
    if (race.battle) { const bb = dragBoBoss(race.battle); race.foe = Math.round((bb.lo + Math.random() * (bb.hi - bb.lo)) * 2) / 2; race.foeName = rival.name; }
    race.track = boKind ? 'estate' : pick.kind === 'speed' ? 'salt' : rival && rival.track && pick.kind !== 'quick' ? rival.track : pick.kind === 'duel' && duel.p === 2 && duel.a ? duel.a.track : pick.kind === 'test' && pick.online ? pick.online.track : garage.track;
    if (dragIsStreet(race.kind)) { const rr = window.__dragDebug ? window.__dragRain : undefined; race.rain = rr === true || (rr !== false && Math.random() < 0.3); if (race.rain && race.kind === 'street' && rival) rival.purse = Math.round(rival.purse * 1.25 / 10) * 10; }
    if (race.track === 'air' && race.kind !== 'burnout') { const nn = window.__dragDebug ? window.__dragNight : undefined; race.night = nn === true || (nn !== false && Math.random() < 0.35); }
    let trk = race.rain ? dragCityRain() : race.night ? dragAirNight() : dragTrack(race.track);
    /* open tracks roll for wind: up to 15 km/h head or tail on the salt, 10 on the airstrip (window.__dragWind in km/h for tests) */
    if ((race.track === 'salt' || race.track === 'air') && race.kind !== 'burnout') { const fw = window.__dragDebug ? window.__dragWind : undefined, mx = race.track === 'salt' ? 15 : 10; race.wind = typeof fw === 'number' ? fw : Math.round((Math.random() * 2 - 1) * mx); if (Math.abs(race.wind) >= 2) trk = Object.assign({}, trk, { wind: race.wind / 3.6 }); else race.wind = 0; }
    if (race.wind && Math.abs(race.wind) >= 6) gust(Math.min(0.1, 0.03 + Math.abs(race.wind) / 220));
    you = dragCar(dragTune(garage.selected, garage.cars[garage.selected]), garage.trans === 'manual', trk, 0);
    if (rival && rival.rule && rival.rule.id === 'nonos') you.spec.nitro = 0;
    if (rival) {
      cpu = dragCar(dragRivalTune(rival), true, trk, 0);
      cpu.name = rival.name;
      cpu.heatTarget = 0.62 + Math.random() * 0.24;
      brain = dragRivalBrain(rival);
    } else {
      const rec = pick.online ? Object.assign({ online: true, name: pick.online.handle }, pick.online.ghost, { car: pick.online.car, et: pick.online.et, rt: pick.online.rt, trap: pick.online.trap, cross: +pick.online.cross_time || +pick.online.et }) : dragGhosts()[dragGhostKey(garage.selected, race.track)];
      cpu = race.kind === 'burnout' ? null : pick.kind === 'duel' ? (duel.p === 2 && duel.a && duel.a.d && duel.a.d.length > 10 ? ghostRunner(duel.a) : null) : rec && rec.d && rec.d.length > 10 ? ghostRunner(rec) : null;
      brain = null;
    }
    if (dragIsBracket(race.kind) && cpu && rival) {
      race.dialYou = bracketDial();
      race.dialCpu = Math.round((dragAiEt(cpu.spec, trk, rival) + 0.02 + Math.random() * 0.12) * 100) / 100;
      brain.dial = race.dialCpu; brain.dialPad = Math.random() < 0.08 ? -0.02 : 0.01 + Math.random() * 0.06;
      const diff = race.dialYou - race.dialCpu;
      you.stagger = diff < 0 ? -diff : 0; cpu.stagger = diff > 0 ? diff : 0;
    }
    you.dist = -14; if (cpu && !cpu.ghost) cpu.dist = -14;
    clock = null; burnT = 0; rollT = 0;
    parts = [];
    edge.shift = edge.launch = edge.nos = edge.down = edge.kb = false;
    mode = 'burn';
    backBtn.hidden = false;
    root.classList.add('is-racing');
    /* tablets race in the page, so bring the whole strip and pedals into view */
    if (!fullOn) requestAnimationFrame(() => { const st = root.querySelector('.drag-stage'); if (!st) return; const rc = st.getBoundingClientRect(), vh = window.innerHeight; if (rc.top < 64 || rc.bottom > vh - 8) window.scrollBy({ top: rc.top - Math.max(64, (vh - rc.height) / 2), behavior: 'smooth' }); });
    goBtn.hidden = true; gasBtn.hidden = false; clutchBtn.hidden = false; shiftBtn.hidden = false; setShiftLabel(race.kind === 'burnout' ? 'Finish' : 'Roll in');
    if (race.kind === 'burnout') race.bo = { t: 0, band: 0, smoke: 0, lim: 0, hits: 0, onLim: false, pop: false };
    shiftBtn.classList.remove('is-auto', 'is-on');
    nosBtn.hidden = true; nosBtn.disabled = false; nosBtn.classList.remove('is-used');
    readEl.textContent = (dragIsBracket(race.kind) && rival ? (race.kind === 'ladder' ? LADDER_ROUND[garage.ladder.round] + '. ' : 'Bracket race. ') + 'You dialed ' + race.dialYou.toFixed(2) + ', ' + rival.name + ' dialed ' + race.dialCpu.toFixed(2) + '. ' + (you.stagger > 0 ? rival.name + ' gets the green ' + you.stagger.toFixed(2) + 's before you. ' : cpu.stagger > 0 ? 'You get the green ' + cpu.stagger.toFixed(2) + 's first. ' : 'Even start. ') : '') + (rival ? rival.name + ' in the ' + dragSpec(rival.car).name + ' on the ' + trk.name.toLowerCase() + '. ' : cpu ? (cpu.rec.online ? 'Chasing ' + cpu.name + '. ' : 'Chasing your ghost. ') : 'Solo pass on the ' + trk.name.toLowerCase() + '. ') + (kbUser ? 'Burnout box: hold Enter until the tyre gauge is green, then press Up to roll in.' : 'Burnout box: hold Gas until the tyre gauge is green, then tap Roll in.');
    if (race.kind === 'burnout') readEl.textContent = (race.battle ? 'Burnout battle with ' + race.foeName + '. ' : race.champBo ? 'Burnout round. ' : 'Burnout contest. ') + (kbUser ? 'Hold Enter to light them up, feather it to keep the needle in the gold zone, press Up to finish early.' : 'Hold Gas to light them up, feather it to keep the needle in the gold zone, tap Finish to end early.');
    if (dragIsStreet(race.kind)) {
      /* street race: no burnout box, warm street tyres, straight to the line and the flag */
      you.heat = 0.74; race.stake = race.kind === 'street' ? Math.min(streetStake(), Math.max(0, garage.cash)) : 0; rollIn(true);
      readEl.textContent = (race.kind === 'midnight' && garage.midnight ? 'Midnight run, race ' + (garage.midnight.round + 1) + ' of 3' + (rival.boss ? ', the final. ' : '. ') : '') + (race.rain ? 'Rain on the city tonight: greasy streets and neon in every puddle, so feather the launch' + (race.kind === 'street' ? ' (the purse is up a quarter)' : '') + '. ' : '') + 'Street race with ' + rival.name + ' in the ' + dragSpec(rival.car).name + '. Watch the flagger: arms up, then the flag drops at random. ' + (race.stake ? dragMoney(race.stake) + ' each on the line. ' : '') + (kbUser ? 'Hold Enter into the green zone, hold Space and let it go when the flag drops.' : 'Hold Gas into the green zone and tap the Shifter when the flag drops.');
      if (!garage.seen.flagTip) { garage.seen.flagTip = true; save(); readEl.textContent = 'First street race: there is no tree. Watch the flagger, arms up means get ready, and launch the moment the flag drops. Guessing early loses. ' + readEl.textContent; toast('Street tip', 'No tree tonight. Watch the flag, not the lights.'); }
    }
    if (dragIsRoll(race.kind)) {
      /* roll race: warm tyres, both cars rolling at 60 km/h before the line, horns start once the clock does */
      you.heat = 0.78; rollIn(true); setShiftLabel('Go');
      readEl.textContent = 'Roll race against ' + rival.name + ' in the ' + dragSpec(rival.car).name + '. Rolling at 60 km/h. Go on the third horn. ' + (kbUser ? 'Hold Space and let it go on the third blast.' : 'Hold the Gas, tap the shifter on the third blast.');
      if (!garage.seen.rollTip) { garage.seen.rollTip = true; save(); toast('Roll race tip', 'Count the horns. One, two, go on three.'); }
    }
    if (race.wind) readEl.textContent = (race.wind > 0 ? 'Headwind ' : 'Tailwind ') + Math.abs(race.wind) + ' km/h. ' + readEl.textContent;
    if (race.kind === 'speed') readEl.textContent = 'Speed week pass. Nobody beside you, just the salt and the trap at the half mile. ' + readEl.textContent;
    if (race.night) readEl.textContent = 'Night on the airstrip: the runway lights do the work. ' + readEl.textContent;
    audioStart();
    enterFull();
    if (!fullOn && window.matchMedia && window.matchMedia('(max-width:768px)').matches) {
      const top = root.querySelector('.drag-stage').getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.4) window.scrollBy({ top: top - 64, behavior: 'smooth' });
    }
  }
  function tyreWord(h) { return h < 0.6 ? 'Cold tyres' : h <= 0.9 ? 'Hot tyres' : 'Cooked tyres'; }
  /* Leave the burnout box and stage. instant skips the roll animation (debug and tests). */
  function rollIn(instant) {
    if (mode !== 'burn') return;
    if (race && race.kind === 'burnout') { finishBurnout(); return; }
    backBtn.hidden = true;
    race.heat = you.heat;
    if (you.heat >= 0.6 && you.heat <= 0.9) { garage.stats.burnouts += 1; race.hot = true; }
    dragNote(you, tyreWord(you.heat), 1.2);
    setShiftLabel('Launch');
    nosBtn.hidden = !you.spec.nitro;
    if (cpu && !cpu.ghost) cpu.heat = Math.max(cpu.heat, Math.min(cpu.heatTarget, 0.75));
    readEl.textContent = tyreWord(you.heat) + (kbUser ? '. Hold Enter into the green zone, hold Space and let it go on green.' : '. Hold Gas into the green zone. Tap the Shifter on green, or hold the Clutch too and let it go on green.');
    if (instant) { you.dist = 0; if (cpu && !cpu.ghost) cpu.dist = 0; startClock(); return; }
    mode = 'roll'; rollT = 0;
    readEl.textContent = tyreWord(you.heat) + (kbUser ? '. Rolling into stage. Hold Enter into the green zone, hold Space and let it go on green.' : '. Rolling into stage. Hold Gas into the green zone. Tap the Shifter on green, or hold the Clutch too and let it go on green.');
  }
  /* Burnout contest result: three estate judges score smoke, control and the finish out of 10 each. */
  function burnScore(B) {
    const control = Math.min(1, B.band / 6), smoke = Math.min(1, B.smoke / 6.6), popBonus = B.pop ? (B.t >= 7 ? 1.5 : -2) : 0;
    const base = 10 * (control * 0.55 + smoke * 0.45) - Math.min(4, B.hits * 1.1) + popBonus;
    return [['Shaz', 0.3], ['Mitch', -0.4], ['Bazza', 0.1]].map(([n, bias]) => [n, Math.max(0, Math.min(10, Math.round((base + bias + (Math.random() - 0.5) * 1.2) * 2) / 2))]);
  }
  function finishBurnout() {
    if (!race || race.paid || !race.bo) return;
    race.paid = true; mode = 'done';
    const B = race.bo, judges = burnScore(B), total = judges.reduce((n, j) => n + j[1], 0), tgt = boTarget(), dayWin = total >= tgt && garage.boDay !== today();
    let purse = Math.round(total * 8 / 10) * 10 + (dayWin ? BO_DAY_BONUS : 0), side = '', sideRows = '';
    if (race.champBo && garage.champ) {
      const C = garage.champ, rd = C.round, mine = dragBoPts(total), fs = C.field.map(() => Math.round((13 + Math.random() * 14) * 2) / 2);
      C.pts[0] += mine; C.field.forEach((f, i) => { C.pts[i + 1] += dragBoPts(fs[i]); }); C.log[rd] = mine + 'p'; C.round += 1; race.boPts = mine;
      side = ' Burnout round: ' + mine + ' points. ' + C.field.map((f, i) => f.name + ' ' + fs[i].toFixed(1)).join(', ') + '. You are P' + champPlace(C) + ' on ' + C.pts[0] + ' points. Next: the ' + champRdName(champTracks()[C.round]) + '.';
      sideRows = '<tr><th>Championship points</th><td>+' + mine + ' (P' + champPlace(C) + ', ' + C.pts[0] + ' pts)</td></tr>' + C.field.map((f, i) => '<tr><th>' + dragEsc(f.name) + '</th><td>' + fs[i].toFixed(1) + ', +' + dragBoPts(fs[i]) + ' pts</td></tr>').join('');
    }
    if (race.battle) {
      const bb = dragBoBoss(race.battle), nm = race.foeName, won = total > race.foe, prev = garage.boBoss[bb.id] | 0, pay = won ? (prev ? bb.again : bb.pay) : 0;
      if (won) { garage.boBoss[bb.id] = prev + 1; if (bb.id === 'bazza') garage.boBazza = garage.boBoss.bazza; }
      purse += pay; race.battleWon = won;
      side = won ? ' You out-smoked ' + nm + ', who scored ' + race.foe.toFixed(1) + '. ' + bb.win + ' +' + dragMoney(pay) + '.' : ' ' + nm + ' takes it with ' + race.foe.toFixed(1) + '. ' + bb.lose;
      sideRows = '<tr><th>' + dragEsc(nm) + '</th><td>' + race.foe.toFixed(1) + (won ? ', beaten' : ', wins') + '</td></tr>';
      if (won) side += award(bb.badge);
      if (won && !garage.boTrio && DRAG_BO_BOSSES.every(b => (garage.boBoss[b.id] | 0) > 0)) { garage.boTrio = true; purse += 2500; side += ' All three bosses smoked: ' + dragMoney(2500) + ' bonus.' + award('smokeshow'); }
    }
    if (dayWin) garage.boDay = today();
    const best = total > 0 && (!garage.boBest || total > garage.boBest); if (best) garage.boBest = total;
    const crow = garage.cars[garage.selected], carBest = total > 0 && (!crow.bo || total > crow.bo); if (carBest) crow.bo = total;
    const me = [total, garage.selected, dragDay()], top = garage.boTop.concat([me]).sort((a, b) => b[0] - a[0]), rank = top.indexOf(me) + 1;
    garage.boTop = top.slice(0, 5);
    if (total > 0 && dragOnline() && dragSignedIn()) dragPostBurnout({ car: garage.selected, score: total, kind: race.battle ? 'battle' : race.champBo ? 'champ' : 'contest', version: 1 }).then(kind => { if (mode === 'done' && race && race.bo === B) readEl.textContent += dragPostNote(kind); });
    garage.cash += purse; garage.stats.earned += purse; garage.boRuns = (garage.boRuns | 0) + 1;
    let got = ''; if (total >= 27) got += award('burnking');
    got += jobsAfterRace({ burnout: total >= 20 ? 1 : 0 });
    save(); paintCash();
    race.banner = { text: race.battle ? total.toFixed(1) + ' vs ' + race.foe.toFixed(1) : total.toFixed(1) + ' / 30', col: total >= 24 ? '#d9a441' : '#f2f2f2', sub: B.pop ? (B.t >= 7 ? 'TYRES POPPED ON CUE' : 'TYRES POPPED EARLY') : race.battle ? (race.battleWon ? 'YOU OUT-SMOKED ' + race.foeName.toUpperCase() : race.foeName.toUpperCase() + ' WINS IT') : race.champBo ? 'BURNOUT ROUND +' + (race.boPts | 0) + ' PTS' : 'BURNOUT CONTEST' };
    const word = total >= 27 ? 'The crowd is on the fence.' : total >= 21 ? 'Solid skid.' : total >= 12 ? 'Bit of smoke.' : 'The judges have seen better from a lawn mower.';
    readEl.textContent = word + ' ' + total.toFixed(1) + ' out of 30. +' + dragMoney(purse) + '.' + (best ? ' New personal best.' : carBest ? ' New best in the ' + selName() + '.' : '') + (rank && rank <= 5 ? ' Number ' + rank + ' on this device.' : '') + (dayWin ? ' Daily target of ' + tgt + ' beaten, ' + dragMoney(BO_DAY_BONUS) + ' bonus in the prize.' : '') + side + got;
    const row = (a, b) => '<tr><th>' + a + '</th><td>' + b + '</td></tr>';
    slipEl.innerHTML = '<div class="drag-slip-h ' + ((race.battle ? race.battleWon : total >= 18) ? 'is-win' : 'is-lose') + '"><span class="drag-slip-w"><b>' + (race.battle ? 'Burnout battle: ' + total.toFixed(1) + ' vs ' + race.foe.toFixed(1) : (race.champBo ? 'Burnout round: ' : 'Burnout contest: ') + total.toFixed(1) + ' / 30') + '</b><span>' + dragEsc(word) + '</span></span><em class="drag-slip-k">Industrial estate · ' + dragEsc(selName()) + '</em></div><table><thead><tr><th>Judges</th><th>Score</th></tr></thead><tbody>' +
      judges.map(j => row(dragEsc(j[0]), j[1].toFixed(1))).join('') + sideRows + row('In the smoke zone', B.band.toFixed(1) + 's') + row('Smoke', Math.round(Math.min(1, B.smoke / 6.6) * 100) + '%') + row('Limiter hits', B.hits) + row('Tyres', B.pop ? (B.t >= 7 ? 'Popped on cue, +1.5' : 'Popped early, -2') : 'Survived') + row('Best in this car', crow.bo.toFixed(1)) + row('Daily target', tgt + (dayWin ? ', beaten (+' + dragMoney(BO_DAY_BONUS) + ')' : garage.boDay === today() ? ', already beaten today' : ', missed')) + row('Device board', rank && rank <= 5 ? 'Number ' + rank + ' of 5' : 'Not in the top 5') + row('Prize', dragMoney(purse)) + '</tbody></table>';
    slipEl.hidden = false;
    backBtn.hidden = true; idle(); if (race.champBo) paintGo(); else goBtn.textContent = race.battle ? 'Burnout battle with ' + race.foeName + ' again' : 'Another burnout'; paintTabs();
    if (fullOn) { root.classList.add('is-done'); fullTimer = setTimeout(exitFull, 2800); }
    if (total >= 24) { if (!(calm && calm.matches)) race.fx = { flash: 1, bits: Array.from({ length: 60 }, () => ({ x: Math.random(), y: -Math.random() * 0.4, vx: (Math.random() - 0.5) * 0.25, vy: 0.25 + Math.random() * 0.35, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 8, c: ['#d9a441', '#f2f2f2', '#e5242b'][(Math.random() * 3) | 0] })) }; beep(880, 0.12, 0.07); beep(1318, 0.26, 0.08, 0.14); }
    if (B.pop) chuteSnd(1.2);
  }
  function startClock() {
    const start = 0.9 + Math.random() * 0.9;
    clock = { now: 0, green: 0, greenDue: start + (garage.pro ? 0.4 : 1.5), start, staged: true, pro: garage.pro };
    /* street race: the flagger lifts the flag at start, then drops it anywhere from 0.7 to 2.5s later */
    if (dragIsStreet(race.kind)) { clock.flag = true; clock.pro = false; clock.greenDue = start + 0.7 + Math.random() * 1.8; }
    /* roll race: horn one at start, horn two 0.8 to 1.4s later, the go 0.8 to 1.7s after that */
    if (dragIsRoll(race.kind)) { const h2 = start + 0.8 + Math.random() * 0.6; clock.roll = true; clock.pro = false; clock.h2 = h2; clock.greenDue = h2 + 0.8 + Math.random() * 0.9; dragRollSet(you, clock.greenDue); if (cpu && !cpu.ghost) dragRollSet(cpu, clock.greenDue); }
    if (brain && (race.kind === 'quick' || race.kind === 'daily' || dragNoBox(race.kind)) && Math.random() < (dragNoBox(race.kind) ? 0.07 : 0.04)) brain.jump = 0.02 + Math.random() * 0.1;
    race.lit = 0;
    mode = 'stage';
  }
  function burnTick(dt, gas) {
    const s = you.spec;
    if (mode === 'burn' && race && race.bo) {
      /* burnout contest: the needle climbs to the limiter on the gas and falls off it, the gold zone makes smoke */
      const B = race.bo, red = s.red; B.t += dt; burnT += dt;
      if (gas) { you.rpm = Math.min(red * 1.0, you.rpm + red * 0.75 * dt); you.heat = Math.min(1.4, you.heat + dt * 0.17); shake = Math.max(shake, 0.14); }
      else you.rpm = Math.max(900, you.rpm - red * 0.85 * dt);
      const r = you.rpm / red;
      if (r >= 0.985) { if (!B.onLim) { B.hits += 1; B.onLim = true; you.rpm = red * 0.93; } B.lim += dt; } else if (r < 0.95) B.onLim = false;
      if (gas && r >= 0.66 && r <= 0.9) { B.band += dt; B.smoke += dt * (0.7 + r * 0.5); } else if (gas && r > 0.45) B.smoke += dt * 0.35;
      if (cpu && race.battle) { cpu.burning = B.t > 0.35 && B.t < 8.7; if (cpu.burning) { cpu.rpm = cpu.spec.red * (0.74 + 0.1 * Math.sin(B.t * 2.6) + 0.05 * Math.sin(B.t * 7.1)); cpu.heat = Math.min(1.1, cpu.heat + dt * 0.12); } else cpu.rpm = Math.max(900, cpu.rpm - cpu.spec.red * 0.6 * dt); }
      if (you.heat >= 1.4) { B.pop = true; finishBurnout(); return; }
      if (B.t >= 9) finishBurnout();
      return;
    }
    if (mode === 'burn') {
      burnT += dt;
      if (gas) { you.heat = Math.min(1.4, you.heat + dt * 0.42); you.rpm = Math.min(s.red * 0.86, you.rpm + s.red * 1.4 * dt); shake = Math.max(shake, 0.12); }
      else { you.heat = Math.max(0, you.heat - dt * 0.03); you.rpm = Math.max(900, you.rpm - s.red * 0.6 * dt); }
    } else {
      rollT += dt;
      const k = Math.min(1, rollT / 0.9), e = 1 - Math.pow(1 - k, 3);
      you.dist = -14 + 14 * e; you.rpm = Math.max(900, you.rpm - s.red * 0.6 * dt);
      if (cpu && !cpu.ghost) cpu.dist = -14 + 14 * e;
      if (k >= 1) { you.dist = 0; if (cpu && !cpu.ghost) cpu.dist = 0; startClock(); }
    }
    if (cpu && !cpu.ghost) {
      cpu.burning = mode === 'burn' && cpu.heat < cpu.heatTarget && burnT > 0.4;
      if (cpu.burning) { cpu.heat += dt * 0.42; cpu.rpm = Math.min(cpu.spec.red * 0.84, cpu.rpm + cpu.spec.red * 1.4 * dt); }
      else cpu.rpm = Math.max(900, cpu.rpm - cpu.spec.red * 0.6 * dt);
    }
  }
  function finish(reason) {
    if (!race || race.paid) return;
    race.paid = true;
    /* a ghost still on its way to the line gets its recorded finish so the slip is complete */
    if (cpu && cpu.ghost && !cpu.finished && cpu.rec && cpu.rec.cross) { cpu.finished = true; cpu.et = cpu.rec.et; cpu.cross = cpu.rec.cross; cpu.trap = cpu.rec.trap; }
    mode = 'done';
    const r = race.rival;
    const solo = race.kind === 'test' || race.kind === 'duel' || race.kind === 'speed';
    const dnf = reason === 'dnf' || !you.finished;
    const youCross = you.finished ? you.cross + (you.stagger || 0) : Infinity;
    const cpuCross = cpu && cpu.finished ? cpu.cross + (cpu.stagger || 0) : Infinity;
    const clean = !you.foul && !dnf;
    /* rolling times run from 60 km/h: they never go on the standing start boards, bests, ghosts or the rating */
    const rolling = !!you.roll;
    /* Bracket: run under your dial and you break out. Both under: the smaller breakout wins. */
    const bracket = dragIsBracket(race.kind) && cpu && !cpu.ghost;
    const youBO = bracket && you.finished && you.et < race.dialYou, cpuBO = bracket && cpu.finished && cpu.et < race.dialCpu;
    const win = !solo && clean && (cpu.foul || (bracket ? (youBO && cpuBO ? (race.dialYou - you.et) < (race.dialCpu - cpu.et) : youBO ? (!cpu.finished) : cpuBO ? true : youCross < cpuCross) : youCross < cpuCross));
    let purse = 0;
    let unlocked = '';
    let extra = '';
    if (race.kind === 'story') {
      const first = race.idx === garage.story.beaten;
      if (win) {
        purse = first ? r.purse : Math.round(r.purse * 0.3);
        if (first) {
          garage.story.beaten = race.idx + 1;
          const nb = garage.story.beaten;
          if (nb < DRAG_RIVALS.length) {
            pick = { kind: 'story', idx: nb };
            unlocked = (DRAG_RIVALS[nb].ch !== r.ch ? 'Chapter ' + DRAG_RIVALS[nb].ch + ' unlocked: ' + DRAG_STORY[DRAG_RIVALS[nb].ch - 1].title + '. ' : '') + 'Next up: ' + DRAG_RIVALS[nb].name + '.';
            if (nb === DRAG_HYPER_AT) unlocked += ' The Hypercar is now for sale in the garage.';
          } else { pick = { kind: 'story', idx: race.idx }; unlocked = 'Story complete. You beat The Legend.'; }
          if (r.pink) extra = ' You can now race ' + r.name + ' for pink slips.';
        }
      }
    } else if (race.kind === 'saltwk' && race.idx === DRAG_SALT_SIDE.length) {
      const yr = new Date().getFullYear();
      if (win) {
        if ((garage.saltYear | 0) !== yr) { purse = r.purse; garage.saltYear = yr; garage.trophies = (garage.trophies || []).concat(['Salt week ' + yr]); race.saltYr = yr; unlocked = 'Salt week ' + yr + ' is yours. The trophy is on your shelf in Career. Ray will be back next year.'; }
        else purse = Math.round(r.purse * 0.3);
      }
    } else if (race.kind === 'club' && race.idx === dragClub(race.club).rivals.length) {
      const c = dragClub(race.club), a = DRAG_CLUB_AGAIN[c.key], per = dragClubPeriod(a.every), when = a.every === 'year' ? 'next year' : 'next week';
      if (win) {
        if (garage.clubAgain[c.key] !== per) { purse = r.purse; garage.clubAgain[c.key] = per; garage.clubAgainN[c.key] = (garage.clubAgainN[c.key] | 0) + 1; const n = garage.clubAgainN[c.key]; race.clubAgainN = n;
          if (a.every === 'year') garage.trophies = (garage.trophies || []).concat([a.trophy + ' ' + per]); else if (n === 1) garage.trophies = (garage.trophies || []).concat([a.trophy]);
          if (c.key === 'reunion' && !garage.letLiv) { garage.letLiv = true; race.letLiv = true; }
          unlocked = (race.letLiv ? 'Big Kev’s sign writer is yours: the Old school lettering livery is unlocked for every car in the Garage. ' : '') + a.label + ' won. ' + (a.every === 'year' ? 'The ' + a.trophy + ' ' + per + ' trophy is on your shelf in Career. ' : n === 1 ? 'The ' + a.trophy + ' trophy is on your shelf in Career. ' : 'That is ' + n + ' weeks running you have beaten ' + r.name + '. ') + r.name + ' will be back ' + when + '.'; }
        else purse = Math.round(r.purse * 0.3);
      }
    } else if (race.kind === 'club') {
      const c = dragClub(race.club), first = race.idx === (garage.clubs[c.key] | 0);
      if (win) {
        purse = first ? r.purse : Math.round(r.purse * 0.3);
        if (r.id === 'mural' && !garage.wizLiv) { garage.wizLiv = true; race.wizLiv = true; }
        if (first) {
          garage.clubs[c.key] = race.idx + 1;
          if (garage.clubs[c.key] < c.rivals.length) { pick = { kind: 'club', club: c.key, idx: garage.clubs[c.key] }; unlocked = 'Next up at the ' + c.name + ': ' + c.rivals[garage.clubs[c.key]].name + '.'; }
          else { pick = { kind: 'club', club: c.key, idx: race.idx }; race.clubWon = true; garage.trophies = (garage.trophies || []).concat([c.trophy]); unlocked = c.name + ' won. The ' + c.trophy.replace(c.name + ' ', '') + ' is on your shelf in Career.'; }
        }
        if (race.wizLiv) unlocked = (unlocked ? unlocked + ' ' : '') + 'Mural Mick shakes your hand and says he will airbrush the wizard on anything you own: the Wizard mural livery is unlocked for every car in the Garage.';
      }
    } else if (race.kind === 'market' && race.idx === DRAG_MARKET_SIDE.length) {
      const wk = dragWeek();
      if (win) {
        if (garage.marketWeek !== wk) { purse = r.purse; garage.marketWeek = wk; garage.marketWeeks = (garage.marketWeeks | 0) + 1; race.marketWk = garage.marketWeeks; if (garage.marketWeeks === 1) garage.trophies = (garage.trophies || []).concat(['Market day Saturday rematch']); unlocked = 'Saturday rematch won. ' + (garage.marketWeeks === 1 ? 'The Market day Saturday rematch trophy is on your shelf in Career. ' : 'That is ' + garage.marketWeeks + ' Saturdays you have kept the crown. ') + 'The Kei King will be back next week.'; }
        else purse = Math.round(r.purse * 0.3);
      }
    } else if (race.kind === 'market') {
      const first = race.idx === (garage.marketSide | 0);
      if (win) {
        purse = first ? r.purse : Math.round(r.purse * 0.3);
        if (first) {
          garage.marketSide = race.idx + 1;
          if (garage.marketSide < DRAG_MARKET_SIDE.length) { pick = { kind: 'market', idx: garage.marketSide }; unlocked = 'Next up on Market day: ' + DRAG_MARKET_SIDE[garage.marketSide].name + '.'; }
          else { pick = { kind: 'market', idx: race.idx }; race.marketWon = true; garage.trophies = (garage.trophies || []).concat(['Market day hubcap crown']); unlocked = 'Market day won. You are the new Kei King and the hubcap crown is on your shelf in Career.'; }
        }
      }
    } else if (race.kind === 'nitro' && race.idx === DRAG_NITRO_SIDE.length) {
      const wk = dragWeek();
      if (win) {
        if (garage.nitroWeek !== wk) { purse = r.purse; garage.nitroWeek = wk; garage.nitroWeeks = (garage.nitroWeeks | 0) + 1; race.nitroWk = garage.nitroWeeks; if (garage.nitroWeeks === 1) garage.trophies = (garage.trophies || []).concat(['Nitro night rematch']); unlocked = 'Weekly rematch won. ' + (garage.nitroWeeks === 1 ? 'The Nitro night rematch trophy is on your shelf in Career. ' : 'That is ' + garage.nitroWeeks + ' weeks you have beaten him. ') + 'The Burner will be back next week.'; }
        else purse = Math.round(r.purse * 0.3);
      }
    } else if (race.kind === 'nitro') {
      const first = race.idx === (garage.nitroSide | 0);
      if (win) {
        purse = first ? r.purse : Math.round(r.purse * 0.3);
        if (first) {
          garage.nitroSide = race.idx + 1;
          if (garage.nitroSide < DRAG_NITRO_SIDE.length) { pick = { kind: 'nitro', idx: garage.nitroSide }; unlocked = 'Next up on Nitro night: ' + DRAG_NITRO_SIDE[garage.nitroSide].name + '.'; }
          else { pick = { kind: 'nitro', idx: race.idx }; race.nitroWon = true; garage.nitroLiv = true; unlocked = 'Nitro night won. The Burner\u2019s colours are yours: the Nitro night livery is unlocked for every car in the Garage.'; }
        }
      }
    } else if (race.kind === 'saltwk') {
      const first = race.idx === (garage.saltSide | 0);
      if (win) {
        purse = first ? r.purse : Math.round(r.purse * 0.3);
        if (first) {
          garage.saltSide = race.idx + 1;
          if (garage.saltSide < DRAG_SALT_SIDE.length) { pick = { kind: 'saltwk', idx: garage.saltSide }; unlocked = 'Next up in Salt week: ' + DRAG_SALT_SIDE[garage.saltSide].name + '.'; }
          else { pick = { kind: 'saltwk', idx: race.idx }; unlocked = 'Salt week won. The Lakester is now for sale in the garage.'; race.saltWon = true; }
        }
      }
    } else if (race.kind === 'pink') {
      const theirs = garage.cars[r.car];
      if (win) {
        const had = theirs.owned;
        theirs.owned = true;
        DRAG_UPS.forEach(k => { const lv = k === 'nitrous' ? (r.nos ? r.lvl : 0) : r.lvl; theirs.upgrades[k] = Math.max(theirs.upgrades[k], lv); });
        garage.pinks[r.id] = true;
        if (had) { purse = Math.round(r.purse * 0.5); extra = ' You already had a ' + dragSpec(r.car).name + ', so you kept the better parts and the cash.'; }
        else extra = ' The ' + dragSpec(r.car).name + ' is in your garage with all of ' + r.name + '\u2019s parts.';
        if (r.id === 'zero') extra += ' The Funny Car is now for sale in the garage.';
      } else {
        const lost = garage.selected, name = selName();
        Object.assign(garage.cars[lost], { owned: false, upgrades: Object.fromEntries(DRAG_UPS.map(k => [k, 0])), final: 0 });
        garage.selected = 'daily';
        extra = ' ' + r.name + ' drives off in your ' + name + '.';
      }
    } else if (race.kind === 'cup' && garage.cup) {
      const cup = garage.cup;
      if (win) cup.wins += 1; else cup.losses += 1;
      cup.round += 1;
      if (cup.wins >= 2) { purse = cup.purse; garage.cups = (garage.cups | 0) + 1; extra = ' Cup won ' + cup.wins + ' to ' + cup.losses + '!'; garage.cup = null; race.cupWon = true; }
      else if (cup.losses >= 2) { extra = ' ' + r.name + ' takes the cup ' + cup.losses + ' to ' + cup.wins + '. Start a new one any time.'; garage.cup = null; }
      else extra = ' Cup score ' + cup.wins + ' to ' + cup.losses + '. Round ' + (cup.round + 1) + ' is on the ' + dragTrack(cup.tracks[cup.round]).name.toLowerCase() + '.';
    } else if (isEvent(race.kind) && evState(race.kind).run) {
      const s = evState(race.kind), cup = s.run;
      if (win) cup.wins += 1; else cup.losses += 1;
      cup.round += 1;
      if (cup.wins >= cup.need) { purse = cup.purse; s.won = true; s.run = null; race.evWon = race.kind; if (race.kind === 'weekly' && race.theme === 'seventies' && !garage.sevLiv) { garage.sevLiv = true; race.sevLiv = true; unlocked = 'Seventies week won. The Seventies sunrise livery is unlocked for every car in the Garage.'; } extra = ' ' + cup.title + ' won ' + cup.wins + ' to ' + cup.losses + '!'; if (race.kind === 'season') garage.trophies = (garage.trophies || []).concat([cup.title + ', ' + (cup.monthName || '') + ' ' + s.key.slice(0, 4)]); }
      else if (cup.losses > cup.rounds - cup.need) { s.run = null; extra = ' ' + r.name + ' takes it ' + cup.losses + ' to ' + cup.wins + '. You can enter again.'; }
      else extra = ' Score ' + cup.wins + ' to ' + cup.losses + '. Round ' + (cup.round + 1) + ' is on the ' + dragTrack(cup.tracks[cup.round]).name.toLowerCase() + '.';
    } else if (race.kind === 'daily') {
      const d = dailyState();
      d.tries += 1;
      if (win) { purse = r.purse; d.won = true; extra = ' Daily challenge done.'; }
    } else if (race.kind === 'champ' && garage.champ) {
      const C = garage.champ, rd = C.round, mult = rd === 5 ? 2 : 1, me = rd % 3;
      C.pts[0] += ((win ? 10 : clean ? 4 : 0) + (win && you.perfect ? 1 : 0)) * mult;
      C.field.forEach((f, i) => { C.pts[i + 1] += (i === me ? (win ? 4 : 10) : Math.random() < 0.32 + i * 0.08 ? 10 : 4) * mult; });
      C.log[rd] = win ? 'W' : you.foul ? 'R' : 'L'; C.round += 1;
      purse = win ? Math.round(champPurse() * 0.25 / 10) * 10 : clean ? 50 : 0;
      if (C.round >= 6) {
        const place = champPlace(C), bonus = champBonus();
        if (place === 1) { const prize = Math.round(C.purse * (1 + bonus) / 10) * 10; purse += prize; garage.champs = (garage.champs | 0) + 1; const se = dragSeries(C.series), tag = se.id === 'open' ? 'Season ' : se.name + ' season '; garage.trophies = (garage.trophies || []).concat([tag + C.n + ' champion, ' + dragDay()]); race.champWon = { n: C.n, prize, pts: C.pts[0], series: se.id, tag }; unlocked = tag + C.n + ' champion on ' + C.pts[0] + ' points. ' + dragMoney(prize) + (bonus ? ' including a ' + Math.round(bonus * 100) + '% jobs streak bonus' : '') + '.'; }
        else { const prize = Math.round(C.purse * (place === 2 ? 0.4 : place === 3 ? 0.2 : 0.05) / 10) * 10; purse += prize; unlocked = 'Season over. You finished P' + place + ' on ' + C.pts[0] + ' points for ' + dragMoney(prize) + '. A new season starts when you are ready.'; }
        garage.champ = null;
      } else unlocked = 'Round ' + (rd + 1) + (win ? ' won' : ' done') + '. You are P' + champPlace(C) + ' on ' + C.pts[0] + ' points. Next: the ' + champRdName(champTracks()[C.round]) + (C.round === 5 ? ', double points' : '') + '.';
    } else if (bracket) {
      race.deadOn = win && Math.abs(you.et - race.dialYou) < 0.0105;
      purse = win ? Math.round(r.purse * (race.deadOn ? 1.5 : 1) / 10) * 10 : clean ? 25 : 0;
      if (win) garage.bracket.wins = (garage.bracket.wins | 0) + 1;
      const L = race.kind === 'ladder' ? garage.ladder : null;
      if (L) {
        const rd = L.round;
        if (win) {
          L.round += 1;
          if (L.round >= 3) { purse = Math.round(L.purse * (race.deadOn ? 1.25 : 1) / 10) * 10; garage.ladders = (garage.ladders | 0) + 1; garage.trophies = (garage.trophies || []).concat(['Bracket ladder, ' + dragDay()]); garage.ladder = null; race.ladderWon = true; unlocked = 'Bracket ladder champion. The trophy is on your shelf in Career.'; }
          else { purse = Math.round(bracketPurse() * 0.4 / 10) * 10; unlocked = 'Through to the ' + LADDER_ROUND[L.round].toLowerCase() + ' against ' + L.rivals[L.round].name + '.'; }
        } else { purse = clean ? 25 : 0; garage.ladder = null; unlocked = 'Knocked out in the ' + LADDER_ROUND[rd].toLowerCase() + '. Enter again any time.'; }
      }
      if (clean && you.finished) extra = youBO ? ' Breakout: ' + (race.dialYou - you.et).toFixed(3) + 's under your dial.' : ' You ran ' + (you.et - race.dialYou).toFixed(3) + 's off your dial.' + (race.deadOn ? ' Dead on, half again on the purse.' : '');
      if (cpuBO && !youBO) extra += ' ' + r.name + ' broke out by ' + (race.dialCpu - cpu.et).toFixed(3) + 's.';
    } else if (race.kind === 'midnight' && garage.midnight) {
      const M = garage.midnight, rd = M.round;
      if (win) {
        M.round += 1;
        if (M.round >= 3 && r.boss) { race.novaWon = true; if (!garage.neonLiv) { garage.neonLiv = true; race.neonNew = true; } if (r.rematch) { garage.ravenRe = (garage.ravenRe | 0) + 1; race.goldWon = true; if (!garage.ravenGold) { garage.ravenGold = true; race.goldNew = true; } } }
        if (M.round >= 3) { purse = M.purse; garage.midnights = (garage.midnights | 0) + 1; garage.trophies = (garage.trophies || []).concat(['Midnight run, ' + dragDay()]); garage.midnight = null; race.midWon = true; unlocked = 'Three from three. The midnight run is yours, the trophy is on your shelf in Career.' + (race.neonNew ? ' Raven\u2019s colours are yours too: the Neon run livery is unlocked for every car in the Garage.' : '') + (race.goldNew ? ' You beat Raven\u2019s rematch: gold neon is unlocked as a livery colour for every car.' : ''); crowd(3, 0.08); }
        else { purse = Math.round(streetPurse() * 0.5 / 10) * 10; const nx = M.rivals[M.round]; unlocked = 'Next up: ' + nx.name + ' in the ' + dragSpec(nx.car).name + ', stage ' + nx.lvl + '.'; }
      } else { purse = clean ? 25 : 0; garage.midnight = null; unlocked = (r.boss ? 'Raven keeps the city. ' : '') + 'Out in race ' + (rd + 1) + ' of 3. Start a new midnight run any time.'; }
    } else if (race.kind === 'street') {
      /* street race: the prize, plus both stakes to the winner; a loss costs your stake */
      const sk = race.stake | 0;
      purse = win ? r.purse + sk : (clean ? 25 : 0) - sk;
      if (sk) extra = win ? ' You take ' + r.name + '’s ' + dragMoney(sk) + ' stake.' : ' ' + r.name + ' pockets your ' + dragMoney(sk) + ' stake.';
      if (win && ((window.__dragDebug && window.__dragCops === true) || (!(window.__dragDebug && window.__dragCops === false) && Math.random() < 0.25))) { race.cops = performance.now(); extra += ' Blue lights at the top end. The footpath goes off and everyone scatters.'; crowd(2.8, 0.08); siren(3.4); }
    } else if (race.kind === 'speed') {
      /* speed week: only the trap counts. A new record pays $8 a km/h over the old one (the first pass pays $300) */
      if (clean && you.trap > 0) {
        const v = Math.round(you.trap), row0 = garage.cars[you.spec.id], prev = row0.vmax | 0;
        if (v > prev) { purse = prev ? Math.min(2500, (v - prev) * 8) : 300; row0.vmax = v; race.vrec = v; extra = prev ? ' New speed week record for the ' + you.spec.name + ': ' + v + ' km/h, ' + (v - prev) + ' up on ' + prev + '.' : ' First speed week pass in the ' + you.spec.name + ' sets the record at ' + v + ' km/h.'; }
        else extra = ' ' + (prev - v ? prev - v + ' km/h short of' : 'Level with') + ' your record of ' + prev + ' km/h.';
        const me = [v, you.spec.id, dragDay()], top = (garage.speedTop || []).concat([me]).sort((a, b) => b[0] - a[0]); garage.speedTop = top.slice(0, 5);
        const rk = garage.speedTop.indexOf(me); if (rk >= 0) extra += ' Number ' + (rk + 1) + ' on the speed week board.';
      }
    } else if (!solo) {
      purse = win ? r.purse : clean ? 25 : 0;
    }
    if (race.kind === 'club' && race.polish && purse > 0) { const pb = Math.round(purse * race.polish / 100 / 10) * 10; if (pb) { purse += pb; extra += ' Show judging bonus +' + dragMoney(pb) + '.'; } }
    garage.cash += purse;
    if (race.wind) extra += ' ' + (race.wind > 0 ? 'Headwind ' : 'Tailwind ') + Math.abs(race.wind) + ' km/h.';
    const st = garage.stats, trk = you.track, quarter = trk.dist > 300 && trk.dist < 500, half = trk.dist > 500;
    if (!solo) { st.races += 1; if (win) st.wins += 1; }
    if (you.foul) st.reds += 1;
    if (you.perfect) st.perfects += 1;
    st.earned += Math.max(0, purse);
    st.dist += Math.max(0, Math.min(you.dist, trk.dist));
    if (clean && !rolling) { st.top = Math.max(st.top, Math.round(you.trap)); if (you.marks.ft60 && (!st.best60 || you.marks.ft60.t < st.best60)) st.best60 = +you.marks.ft60.t.toFixed(3); }
    const margin = isFinite(cpuCross) && isFinite(youCross) ? Math.abs(cpuCross - youCross) : 9;
    const photo = !solo && clean && cpu && !cpu.foul && margin < 0.02;
    if (photo) st.photo += 1;
    const row = garage.cars[you.spec.id];
    row.races = (row.races | 0) + 1; if (!solo && win) row.wins = (row.wins | 0) + 1;
    let pb = false;
    if (clean && !rolling && you.et > 0 && (!row.bests[trk.id] || you.et < row.bests[trk.id])) { row.bests[trk.id] = +you.et.toFixed(3); pb = true; }
    if (clean && !rolling && quarter && you.et > 0 && (!row.best || you.et < row.best)) row.best = +you.et.toFixed(3);
    if (clean && !rolling && you.et > 0) {
      if (you.marks.ft60 && (!row.b60 || you.marks.ft60.t < row.b60)) row.b60 = +you.marks.ft60.t.toFixed(3);
      if (quarter && you.trap > 0 && you.trap > (row.btrap || 0)) row.btrap = Math.round(you.trap);
      row.hist = (row.hist || []).concat([[trk.id, +you.et.toFixed(3)]]).slice(-16);
    }
    let rank = -1, posted = false;
    if (clean && !rolling) {
      const run = { track: trk.id, car: you.spec.id, et: +you.et.toFixed(3), rt: +you.reaction.toFixed(3), trap: Math.round(you.trap), at: Date.now() };
      rank = dragAddLocalRun(run);
      if (dragOnline() && dragSignedIn()) {
        posted = true;
        const splits = {}; Object.keys(you.marks || {}).forEach(k => { splits[k] = +you.marks[k].t.toFixed(3); });
        dragPostRun({ track: run.track, car: run.car, et: run.et, rt: run.rt, trap: run.trap, cross_time: +you.cross.toFixed(3), splits, ghost: { d: race.samples.slice(0, 1200).map(v => Math.round(v * 10) / 10).concat([Math.round(trk.dist * 10) / 10]) }, version: 2 }).then(kind => { if (mode === 'done' && race && race.paid) readEl.textContent += dragPostNote(kind); });
      }
    }
    if (!you.foul && you.reaction != null && you.reaction >= 0 && (!row.bestRt || you.reaction < row.bestRt)) row.bestRt = +you.reaction.toFixed(3);
    /* best reaction to the flag drop, street races and midnight runs, any car */
    if (dragIsStreet(race.kind) && !you.foul && you.reaction != null && you.reaction >= 0 && you.reaction < 2 && (!garage.flagRt || you.reaction < garage.flagRt)) { race.flagNote = (garage.flagRt ? ' New best flag reaction: ' : ' First flag reaction on the board: ') + you.reaction.toFixed(3) + 's.'; garage.flagRt = +you.reaction.toFixed(3); }
    /* Driver skill: rating against the analyzer, grades, points and rank. */
    const grades = (you.grades || []).filter(g => g !== 'A');
    const ideal = clean && !rolling && you.et > 0 ? analyze(you.spec.id, row, trk.id) : null;
    const rating = ideal ? Math.min(100, ideal.et / you.et * 100) : 0;
    race.rating = rating;
    const sk = garage.skill, rankBefore = dragRank(sk.xp).i;
    let xp = clean ? 5 : 0;
    if (win) xp += 10;
    if (you.lgrade === 'P') xp += 10;
    grades.forEach(g => { xp += g === 'P' ? 4 : g === 'G' ? 1 : 0; });
    if (rating >= 99) xp += 20; else if (rating >= 95) xp += 10;
    if (race.deadOn) xp += 15;
    sk.xp += xp; race.xp = xp;
    if (you.lgrade) sk.l = sk.l.concat([you.lgrade]).slice(-20);
    if (grades.length) sk.s = sk.s.concat(grades).slice(-60);
    if (rating > sk.bestRating) sk.bestRating = +rating.toFixed(1);
    const rankUp = dragRank(sk.xp).i > rankBefore ? ' Rank up: ' + dragRank(sk.xp).name + '.' : '';
    let ghostNote = '';
    if (clean && !rolling && race.samples.length > 10 && race.kind !== 'duel') {
      const gk = dragGhostKey(you.spec.id, trk.id);
      const old = race.kind === 'test' && cpu && cpu.ghost && cpu.rec.online ? dragGhosts()[gk] : dragGhosts()[gk];
      if (!old || you.cross < old.cross) {
        race.samples.push(you.track.dist);
        dragSaveGhost(gk, { et: +you.et.toFixed(3), cross: +you.cross.toFixed(3), rt: +you.reaction.toFixed(3), trap: Math.round(you.trap), marks: you.marks, d: race.samples.map(v => Math.round(v * 10) / 10) });
        if (old) ghostNote = ' New ghost saved.';
      } else if (solo && !(cpu && cpu.rec && cpu.rec.online)) ghostNote = ' Your ghost beat you to the line by ' + Math.max(0.001, you.cross - old.cross).toFixed(3) + 's.';
    }
    let got = '';
    if (win) got += award('firstwin');
    if (you.perfect) got += award('perfect');
    if (!you.foul && you.reaction != null && you.reaction >= 0 && you.reaction < 0.05) got += award('tree');
    if (garage.stats.wins >= 10) got += award('ten');
    if (garage.story.beaten >= 4) got += award('ch1');
    if (garage.story.beaten >= DRAG_HYPER_AT) got += award('ch2');
    if (garage.story.beaten >= DRAG_GOAT_AT) got += award('goat');
    if (garage.story.beaten >= DRAG_RIVALS.findIndex(x => x.id === 'king') + 1) got += award('king');
    if (garage.story.beaten >= DRAG_RIVALS.findIndex(x => x.id === 'legend') + 1) got += award('legend');
    if (garage.story.beaten >= DRAG_RIVALS.length) got += award('zero');
    if (win && trk.id === 'coast') got += award('sunset');
    if (win && trk.id === 'outback') got += award('outback');
    if (win && trk.id === 'estate') got += award('estate');
    if (win && trk.id === 'city') got += award('city');
    if (win && trk.id === 'air') got += award('air');
    if (win && trk.night) got += award('nightflight');
    if (race.kind === 'duel' && race.duelWin != null) got += award('duel');
    if (race.kind === 'pink' && win) got += award('pink');
    if (race.kind === 'test' && clean && cpu && cpu.ghost && you.cross < cpu.rec.cross) got += award('ghost');
    if (clean && !rolling && quarter && you.et < 10) got += award('ten9');
    if (race.hot && clean) got += award('hot');
    if (win && trk.wet) got += award('wet');
    if (win && trk.dist < 300) got += award('eighth');
    if (win && trk.id === 'salt') got += award('salt');
    if (clean && half && you.trap >= 300) got += award('club300');
    if (race.vrec && race.vrec >= 250) got += award('salted');
    if (win && photo) got += award('photo');
    if (race.kind === 'daily' && win) got += award('daily');
    if (race.midWon) got += award('midnight');
    if (race.saltWon) got += award('saltweek');
    if (race.nitroWon) got += award('nitronight');
    if (race.saltYr) got += award('saltyear');
    if (race.nitroWk) got += award('nitroweek');
    if (race.marketWon) got += award('keiking');
    if (race.clubWon) got += award(dragClub(race.club).badge);
    if (race.novaWon) got += award('raven');
    if (race.goldWon) got += award('ravengold');
    if (race.rain && win) got += award('rain');
    if (dragIsRoll(race.kind) && win) { garage.rollWins = (garage.rollWins | 0) + 1; got += award('rolling'); }
    if (dragIsStreet(race.kind) && win) { garage.streetWins = (garage.streetWins | 0) + 1; got += award('streetking'); }
    if (race.cupWon) got += award('cup');
    if (race.evWon === 'weekly') got += award('weekly');
    if (race.evWon === 'season') got += award('season');
    if (bracket && win) got += award('bracket');
    if (race.ladderWon) got += award('ladder');
    if (race.champWon) got += award('champ');
    if (race.champWon && race.champWon.series && race.champWon.series !== 'open') got += award('classact');
    if (race.kind === 'pink' && win && r && r.id === 'zero') got += award('finale');
    if (race.deadOn) got += award('deadon');
    if (you.manual && you.lgrade === 'P' && grades.length >= 3 && grades.every(g => g === 'P')) got += award('flawless');
    if (rating >= 99) got += award('rating');
    if (race.kind !== 'duel') got += jobsAfterRace({ perfects: (grades || []).filter(g => g === 'P').length, wins: win ? 1 : 0, launch: you.manual && you.lgrade === 'P' ? 1 : 0, tree: !you.foul && you.reaction != null && you.reaction >= 0 && you.reaction < 0.1 ? 1 : 0, bracket: bracket && win ? 1 : 0, champ: race.kind === 'champ' ? 1 : 0, wet: win && trk.wet ? 1 : 0, eighth: win && !quarter ? 1 : 0, nos: win && you.nosUsed ? 1 : 0, clean: clean ? 1 : 0, rating: rating >= 95 ? 1 : 0, estate: win && trk.id === 'estate' ? 1 : 0, city: win && trk.id === 'city' ? 1 : 0, air: win && trk.id === 'air' ? 1 : 0, salt: win && trk.id === 'salt' ? 1 : 0, saltwk: win && race.kind === 'saltwk' ? 1 : 0, market: win && race.kind === 'market' ? 1 : 0, parcel: win && race.kind === 'club' && race.club === 'parcel' ? 1 : 0, reunion: win && race.kind === 'club' && race.club === 'reunion' ? 1 : 0, bush: win && race.kind === 'club' && race.club === 'bush' ? 1 : 0, muster: win && race.kind === 'club' && race.club === 'muster' ? 1 : 0 });
    save(); paintCash();
    let head;
    const rankNote = rank === 0 ? ' Fastest on this device for the ' + trk.short + '.' : rank > 0 && rank < 3 ? ' Number ' + (rank + 1) + ' on the ' + trk.short + ' board.' : '';
    if (solo) head = you.foul ? 'Red light.' : dnf ? 'Did not finish.' : you.et.toFixed(3) + 's at ' + Math.round(you.trap) + ' km/h.';
    else if (bracket && clean) head = win ? (cpu.foul ? 'You win. ' + r.name + ' red lit.' : 'You win the bracket!') : youBO ? 'Breakout. You ran under your dial.' : r.name + ' wins the bracket.';
    else head = you.foul ? (dragIsStreet(race.kind) ? 'You jumped the flag.' : dragIsRoll(race.kind) ? 'You went before the third horn.' : 'Red light. You jumped the start.') : dnf ? (you.launched ? 'Did not finish. Keep the Gas down to the line.' : dragIsStreet(race.kind) ? 'Did not finish. Launch the moment the flag drops.' : dragIsRoll(race.kind) ? 'Did not finish. Go on the third horn.' : 'Did not finish. Tap Launch when the light goes green.') : win ? 'You win!' : r.name + ' wins.';
    if (race.kind === 'duel') {
      if (duel.p === 1) {
        duel.a = { label: 'Player 1', name: you.spec.name, spec: you.spec, track: trk.id, foul: !!you.foul, dnf: !!dnf, et: you.finished ? +you.et.toFixed(3) : 0, cross: you.finished ? +you.cross.toFixed(3) : 0, rt: you.reaction != null ? +Math.max(0, you.reaction).toFixed(3) : 0, trap: Math.round(you.trap || 0), marks: you.marks, d: clean ? race.samples.map(v => Math.round(v * 10) / 10).concat([trk.dist]) : null };
        duel.p = 2; race.duelMsg = 'Player 1 ' + (clean ? 'ran ' + you.et.toFixed(3) + 's, ' + you.cross.toFixed(3) + ' to the line with reaction.' : you.foul ? 'red lit.' : 'did not finish.') + ' Pass the device to Player 2.';
      } else {
        const a = duel.a, p1 = a.foul || a.dnf ? Infinity : a.cross, p2 = clean ? you.cross : Infinity;
        race.duelWin = p2 < p1 ? 2 : p1 < p2 ? 1 : 0;
        race.duelMsg = race.duelWin ? 'Player ' + race.duelWin + ' wins' + (isFinite(p1) && isFinite(p2) ? ' by ' + Math.abs(p1 - p2).toFixed(3) + 's.' : '.') : 'Nobody made it clean. Call it a draw.';
        duel = { p: 1, a: null };
      }
    }
    race.banner = solo ? { text: you.foul ? 'RED LIGHT' : dnf ? 'DNF' : you.et.toFixed(3) + 's', col: you.foul ? '#e5242b' : '#d9a441' } : { text: you.foul ? 'RED LIGHT' : dnf ? 'DNF' : win ? 'WIN' : 'LOSS', col: win ? '#d9a441' : '#e5242b', sub: race.ladderWon ? 'LADDER CHAMPION' : bracket && youBO && !win ? 'BREAKOUT' : race.deadOn ? 'DEAD ON YOUR DIAL' : photo ? 'PHOTO FINISH, ' + margin.toFixed(3) + 's' : win && isFinite(cpuCross) ? 'by ' + (cpuCross - youCross).toFixed(3) + 's' : (!win && clean && isFinite(cpuCross) ? 'by ' + (youCross - cpuCross).toFixed(3) + 's' : '') };
    const line = solo ? '' : race.kind === 'pink' ? (win ? r.name + ': Keys are on the seat. Look after it.' : r.name + ': Thanks for the car.') : win ? r.win : (you.foul || dnf ? '' : r.lose);
    if (race.duelMsg) { readEl.textContent = race.duelMsg + ' ' + (race.duelWin ? 'Run it back: Player 1 is up again.' : ''); race.banner = race.duelWin ? { text: 'PLAYER ' + race.duelWin + ' WINS', col: '#d9a441' } : race.banner; } else
    readEl.textContent = head + (purse > 0 ? ' +' + dragMoney(purse) + '.' : purse < 0 ? ' ' + dragMoney(purse) + '.' : '') + (pb ? ' New best for this car on the ' + trk.short + '.' : '') + rankNote + ghostNote + extra + (race.flagNote || '') + (unlocked ? ' ' + unlocked : '') + got + (rating ? ' Driver rating ' + rating.toFixed(1) + '%.' : '') + (xp ? ' +' + xp + ' skill.' : '') + rankUp;
    const cell = (car, k, speed) => car && car.marks && car.marks[k] ? (speed ? Math.round(car.marks[k].v) : car.marks[k].t.toFixed(3)) : '-';
    const rows = [
      ['Reaction', c => !c || c.reaction == null ? '-' : (c.reaction < 0 ? 'Red' : c.reaction.toFixed(3))],
      ['60 ft', c => cell(c, 'ft60')],
      ['330 ft', c => cell(c, 'ft330')],
      ...(quarter || half ? [['1/8 mile', c => cell(c, 'eighth')], ['1/8 km/h', c => cell(c, 'eighth', 1)]] : []),
      ...(quarter || half ? [['1000 ft', c => cell(c, 'ft1000')]] : []),
      ...(half ? [['1/4 mile', c => cell(c, 'quarter')], ['1/4 km/h', c => cell(c, 'quarter', 1)]] : []),
      [half ? '1/2 mile' : quarter ? '1/4 mile' : '1/8 ET', c => c && c.finished ? c.et.toFixed(3) : 'DNF'],
      ['Trap km/h', c => c && c.finished ? Math.round(c.trap) : '-'],
      ...(bracket ? [['Dial in', c => (c === you ? race.dialYou : race.dialCpu).toFixed(2)], ['Off dial', c => { if (!c || !c.finished) return '-'; const d = c.et - (c === you ? race.dialYou : race.dialCpu); return d < 0 ? '<b class="drag-bo">Breakout ' + d.toFixed(3) + '</b>' : '+' + d.toFixed(3); }]] : []),
      ['Launch', c => !c || c.ghost || !c.lgrade ? '-' : '<span class="drag-gr is-' + c.lgrade + '">' + ({ P: 'Perfect', G: 'Good', S: 'Wheelspin', B: 'Bogged', R: 'Red' })[c.lgrade] + '</span>'],
      ...(you.manual ? [['Shifts', c => c === you ? (grades.length ? '<span class="drag-chips">' + grades.map(g => '<i class="drag-gr is-' + g + '" title="' + ({ P: 'Perfect', G: 'Good', E: 'Early', L: 'Late' })[g] + '">' + g + '</i>').join('') + '</span>' : '-') : '-']] : []),
      ['Driver rating', c => c === you && rating ? '<b class="drag-rate">' + rating.toFixed(1) + '%</b>' : '-']
    ];
    const other = cpu ? (cpu.ghost ? cpu.name || 'Ghost' : r.name) : '';
    slipEl.innerHTML = '<div class="drag-slip-h ' + (win || (solo && clean) ? 'is-win' : 'is-lose') + (r && line ? ' has-face' : '') + '">' + (r && line ? '<span class="drag-slip-f">' + dragFace(dragFaceId(r), r.boss, 44) + '</span>' : '') + '<span class="drag-slip-w"><b>' + dragEsc(head) + '</b>' + (line ? '<span>' + dragEsc(line) + '</span>' : '') + '</span><em class="drag-slip-k">' + trk.name + (race.heat != null ? ' · ' + tyreWord(race.heat).toLowerCase() : '') + '</em></div><table><thead><tr><th>Time slip</th><th>' + (race.kind === 'duel' ? (race.duelMsg && race.duelMsg.indexOf('Pass the device') >= 0 ? 'Player 1' : 'Player 2') : 'You') + '</th>' + (cpu ? '<th>' + dragEsc(other) + '</th>' : '') + '</tr></thead><tbody>' +
      rows.map(([name, fn]) => '<tr><th>' + name + '</th><td>' + fn(you) + '</td>' + (cpu ? '<td>' + fn(cpu) + '</td>' : '') + '</tr>').join('') + '</tbody></table>' + '<div class="drag-slip-acts">' + (race.rs.length > 10 ? '<button type="button" class="drag-replay" data-replay="1">Watch the replay</button>' : '') + '<button type="button" class="drag-replay" data-shareslip="1">Save the slip</button></div>';
    slipEl.hidden = false;
    idle();
    if (race.kind === 'quick') goBtn.textContent = 'Another quick race';
    else if (race.kind === 'street') goBtn.textContent = 'Another street race';
    else if (race.kind === 'roll') goBtn.textContent = 'Another roll race';
    else if (race.kind === 'midnight') paintGo();
    else if (race.kind === 'bracket') goBtn.textContent = 'Another bracket race, dial ' + bracketDial().toFixed(2);
    else if (race.kind === 'ladder' || race.kind === 'champ') paintGo();
    else if (race.kind === 'story' && !unlocked) goBtn.textContent = 'Rematch ' + r.name;
    else if (race.kind === 'saltwk') { if (unlocked && !race.saltWon && !race.saltYr) paintGo(); else goBtn.textContent = 'Rematch ' + r.name; }
    else if (race.kind === 'market') { if (unlocked && !race.marketWon && !race.marketWk) paintGo(); else goBtn.textContent = 'Rematch ' + r.name; }
    else if (race.kind === 'club') { if (unlocked && !race.clubWon && !race.clubAgainN) paintGo(); else goBtn.textContent = 'Rematch ' + r.name; }
    else if (race.kind === 'nitro') { if (unlocked && !race.nitroWon) paintGo(); else goBtn.textContent = 'Rematch ' + r.name; }
    else if (race.kind === 'test') goBtn.textContent = 'Run it again';
    else if (race.kind === 'speed') goBtn.textContent = 'Another speed week pass';
    else if (race.kind === 'duel') paintGo();
    else if (race.kind === 'cup' || isEvent(race.kind)) paintGo();
    else if (race.kind === 'pink') { pick = { kind: 'story', idx: Math.min(garage.story.beaten, DRAG_RIVALS.length - 1) }; paintGo(); }
    paintTabs();
    if (win || (solo && clean && pb)) {
      if (!(calm && calm.matches)) race.fx = { flash: 1, bits: Array.from({ length: win ? 90 : 40 }, () => ({ x: Math.random(), y: -Math.random() * 0.4, vx: (Math.random() - 0.5) * 0.25, vy: 0.25 + Math.random() * 0.35, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 8, c: ['#d9a441', '#f2f2f2', '#e5242b', '#2f7bff', '#19d35a'][(Math.random() * 5) | 0] })) };
      beep(880, 0.12, 0.07); beep(1108, 0.12, 0.07, 0.12); beep(1318, 0.26, 0.08, 0.24);
      try { if (navigator.vibrate) navigator.vibrate([20, 40, 20]); } catch (e) {}
    }
    if (race.kind === 'story' && win && unlocked && r.boss) {
      const nb = garage.story.beaten, after = [['them', r.win]];
      if (nb < DRAG_RIVALS.length) { const ch = DRAG_STORY[DRAG_RIVALS[nb].ch - 1]; after.push(['story', ch.intro, 'Chapter ' + ch.ch + ': ' + ch.title]); }
      else after.push(['story', 'National champion. Nobody left to beat. The bosses will still race you for pink slips, and the cups never stop.', 'The end, for now']);
      setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene(after, r, null); }, fullOn ? 3300 : 500);
    }
    if (race.champWon) { const cw = race.champWon; setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene([['story', 'Six rounds, ' + cw.pts + ' points' + (cw.series && cw.series !== 'open' ? ', one class' : '') + '. Nobody scored more. The trophy goes on the shelf and ' + dragMoney(cw.prize) + ' goes in the bank.', (cw.tag || 'Season ') + cw.n + ' champion']], r, null); }, fullOn ? 3300 : 500); }
    if (race.kind === 'pink' && win && r.id === 'zero') { const S = garage.stats, nb = DRAG_BADGES.filter(b => garage.badges[b.id]).length, nc = DRAG_CARS.filter(c => garage.cars[c.id].owned).length; setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene([['slip', 'Signed over. The Apex EV is in your garage, and your ' + selName() + ' stays right where it is.', 'Pink slips · Transferred', 'won'], ['them', 'You heard me that time. Keep it charged.'], ['story', S.races + ' races, ' + S.wins + ' wins, ' + S.perfects + ' perfect shifts. ' + nc + ' of ' + DRAG_CARS.length + ' cars and ' + nb + ' of ' + DRAG_BADGES.length + ' badges. Thanks for driving. The cups, the championships and the pink slips never stop.', 'The end']], r, null); }, fullOn ? 3300 : 500); }
    if (race.saltWon) setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene([['them', r.win], ['story', 'Three passes, three wins, and a camp record that finally changed hands. Ray hands over a folder of drawings with salt in the staples. The Lakester is in the garage shop.', 'Salt week champion']], r, null); }, fullOn ? 3300 : 500);
    if (race.nitroWon) setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene([['them', r.win], ['story', 'Three Funny Car passes under the lights and the grandstand shook every time. The Burner peels the patch off his fire suit and hands it over. His colours are yours: the Nitro night livery is in the Garage for every car.', 'Nitro night champion']], r, null); }, fullOn ? 3300 : 500);
    if (race.clubWon) setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene([['them', r.win], ['story', dragClub(race.club).finale, dragClub(race.club).title]], r, null); }, fullOn ? 3300 : 500);
    if (race.marketWon) setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene([['them', r.win], ['story', 'Forty Mini Trucks flash their hazard lights at once. The Kei King lowers a polished hubcap onto your head and the whole car park cheers. Not one watermelon was lost. The hubcap crown goes on the shelf in Career.', 'The new Kei King']], r, null); }, fullOn ? 3300 : 500);
    if (race.nitroWk) setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene([['them', r.win], ['story', race.nitroWk === 1 ? 'The Burner beaten on his own night, twice now. The Nitro night rematch trophy goes on the shelf in Career.' : 'Week ' + race.nitroWk + ' of beating The Burner. The grandstand has started bringing signs with your name on them.', 'Nitro night rematch']], r, null); }, fullOn ? 3300 : 500);
    if (race.saltYr) setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene([['them', r.win], ['story', 'Another year, another camp record. The Salt week ' + race.saltYr + ' trophy goes on the shelf in Career, and Ray is already talking about next year.', 'Salt week ' + race.saltYr]], r, null); }, fullOn ? 3300 : 500);
    if (race.ladderWon) setTimeout(() => { if (mode === 'done' && root.isConnected && !scene) showScene([['story', 'Three rounds, three dials, no mistakes. The bracket ladder trophy is yours and it is on the shelf in Career.', 'Bracket ladder champion']], r, null); }, fullOn ? 3300 : 500);
    if (fullOn) { root.classList.add('is-done'); fullTimer = setTimeout(exitFull, 2800); }
  }

  /* Concept v3: photoreal side profile cars (generated, no brands), tinted to the paint, with spinning wheels. */
  const SIDE_META = {"kei":{"w":1100,"h":561,"wheels":[[0.1836,0.8431,0.0755],[0.7609,0.8431,0.0755]]},"keivan":{"w":1100,"h":648,"wheels":[[0.1727,0.8565,0.078],[0.7545,0.8565,0.078]]},"rotute":{"w":1100,"h":343,"wheels":[[0.2277,0.768,0.0636],[0.8323,0.771,0.0636]]},"hardtop":{"w":1100,"h":308,"wheels":[[0.2386,0.7354,0.0636],[0.8318,0.7435,0.06]]},"panelvan":{"w":1100,"h":320,"wheels":[[0.2873,0.7484,0.0716],[0.8514,0.7859,0.0598]]},"funny":{"w":1100,"h":264,"wheels":[[0.1821,0.654,0.0871],[0.8332,0.7899,0.0479]]},"lakester":{"w":1100,"h":226,"wheels":[[0.2313,0.7158,0.0575],[0.8563,0.7417,0.0554]]},"touring":{"w":1100,"h":311,"wheels":[[0.2522,0.7586,0.0774],[0.8418,0.7625,0.073]]},"gasser":{"w":1100,"h":316,"wheels":[[0.2846,0.742,0.075],[0.8465,0.7512,0.0724]]},"rally":{"w":1100,"h":359,"wheels":[[0.1652,0.7464,0.0831],[0.8,0.7479,0.0855]]},"apex":{"w":1100,"h":281,"wheels":[[0.2302,0.6777,0.0791],[0.8093,0.6983,0.0782]]},"daily":{"w":1124,"h":388,"wheels":[[0.1666,0.7745,0.0778],[0.8038,0.7745,0.0778]]},"4x4":{"w":1101,"h":442,"wheels":[[0.1932,0.7851,0.0874],[0.8313,0.7851,0.0874]]},"hatch":{"w":1034,"h":351,"wheels":[[0.1671,0.7585,0.0798],[0.8054,0.7585,0.0798]]},"ute":{"w":1169,"h":343,"wheels":[[0.2312,0.7653,0.0706],[0.845,0.758,0.0706]]},"performance":{"w":1104,"h":331,"wheels":[[0.2061,0.7538,0.0736],[0.8243,0.7538,0.0736]]},"jdm":{"w":1140,"h":320,"wheels":[[0.2118,0.7453,0.0735],[0.7985,0.7453,0.0724]]},"muscle":{"w":1144,"h":308,"wheels":[[0.2266,0.7427,0.0699],[0.8134,0.7508,0.0677]]},"supercar":{"w":1102,"h":284,"wheels":[[0.1822,0.6919,0.0794],[0.7822,0.7051,0.0771]]},"hyper":{"w":1156,"h":274,"wheels":[[0.1752,0.6752,0.0779],[0.7785,0.6889,0.0757]]},"rotary":{"w":1142,"h":320,"wheels":[[0.211,0.7281,0.0722],[0.7973,0.7297,0.0722]]},"wagon":{"w":1141,"h":348,"wheels":[[0.213,0.7471,0.0728],[0.8155,0.7471,0.0728]]},"promod":{"w":1158,"h":307,"wheels":[[0.2677,0.7492,0.0715],[0.8286,0.7671,0.0675]]}};
  /* Chrome and bare metal parts that must keep their photo colour (x0, y0, x1, y1 as a share of the sprite). */
  const SIDE_KEEP = { gasser: [[0.725, 0, 0.89, 0.3], [0.925, 0.62, 1, 0.8], [0.06, 0.585, 0.125, 0.72]], promod: [[0.7, 0, 0.87, 0.34]], lakester: [[0, 0.2, 0.075, 0.8]], panelvan: [[0.7, 0.12, 0.88, 0.4], [0.94, 0.62, 1, 0.8], [0.06, 0.58, 0.12, 0.72]], funny: [[0.6, 0.06, 0.69, 0.38], [0.6, 0.62, 0.73, 0.9]], touring: [[0.31, 0.78, 0.43, 0.9]] };
  /* wheelie bar cars lift the nose much higher off the line; chute cars pop a parachute after the stripe */
  const SIDE_WHEELIE = { gasser: 3, promod: 3.4, panelvan: 2.4, funny: 2.6, muscle: 1.4, ute: 1.2 }, SIDE_CHUTE = { gasser: 1, promod: 1, apex: 1, lakester: 1, panelvan: 1, funny: 1 };
  /* blown cars: fender exit header tips (x along the car, y), behind the front arch, and the blower scoop mouth, as shares of the sprite */
  const SIDE_HEADERS = { gasser: { tips: [0.754, 0.764, 0.774], y: 0.68, scoop: [0.856, 0.155] }, panelvan: { tips: [0.76, 0.77, 0.78], y: 0.7, scoop: [0.847, 0.211] } };
  /* real length in metres for small cars that would look huge at their body shape length (cab over kei truck and van, small ute) */
  const SIDE_LEN = { kei: 3.6, keivan: 3.6, rotute: 4.5 };
  const sideImg = {}, sideCache = new Map();
  function sideLoad(id) { if (!SIDE_META[id] || sideImg[id]) return; const im = new Image(); im.onload = () => { im.ok = true; }; im.src = 'img/drag/side/' + id + '.webp?v=2'; sideImg[id] = im; }
  DRAG_CARS.forEach(c => sideLoad(c.id));
  function sideTint(id, paint, livery, plate, livCol, pfont) {
    livery = livery || 'none'; plate = plate || ''; livCol = livCol || ''; pfont = pfont || 'italic|m|';
    const key = id + paint + livery + '|' + plate + '|' + livCol + '|' + pfont; let c = sideCache.get(key); if (c) return c;
    const im = sideImg[id]; if (!im || !im.ok) return null;
    const m = SIDE_META[id], w = im.naturalWidth, h = im.naturalHeight;
    const body = document.createElement('canvas'); body.width = w; body.height = h; const x = body.getContext('2d'); x.drawImage(im, 0, 0);
    try {
      const d = x.getImageData(0, 0, w, h), p = d.data, n = parseInt(paint.slice(1), 16), pr = n >> 16, pg = (n >> 8) & 255, pb = n & 255;
      const wh = m.wheels.map(([a, b, r]) => [a * w, b * h, r * w * 1.04]);
      const kp = (SIDE_KEEP[id] || []).map(([a, b, c, e]) => [a * w, b * h, c * w, e * h]);
      const mask = livery !== 'none' || plate ? new Float32Array(w * h) : null, shade = mask ? new Float32Array(w * h) : null;
      for (let i = 0, N = w * h; i < N; i++) {
        const o = i * 4; if (p[o + 3] < 8) continue;
        const px = i % w, py = (i / w) | 0;
        if (wh.some(([cx, cy, r]) => (px - cx) * (px - cx) + (py - cy) * (py - cy) < r * r)) continue;
        if (kp.length && kp.some(([a, b, c, e]) => px >= a && px <= c && py >= b && py <= e)) continue;
        const r = p[o], g = p[o + 1], b = p[o + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (r + g + b) / 3, sat = (mx - mn) / (mx + 1);
        const k = Math.min(1, Math.max(0, (l - 95) / 55)) * Math.min(1, Math.max(0, 1 - (sat - 0.1) / 0.12));
        if (k <= 0) continue;
        if (mask) { mask[i] = k; shade[i] = l / 225; }
        const L = Math.pow(l / 255, 1.6) * 1.15, hl = Math.min(1, Math.max(0, (l - 236) / 19)) * 0.8;
        p[o] = r * (1 - k) + (Math.min(255, pr * L) * (1 - hl) + 255 * hl) * k;
        p[o + 1] = g * (1 - k) + (Math.min(255, pg * L) * (1 - hl) + 255 * hl) * k;
        p[o + 2] = b * (1 - k) + (Math.min(255, pb * L) * (1 - hl) + 255 * hl) * k;
      }
      if (mask) sideLivery(p, mask, shade, w, h, m, livery, pr, pg, pb, id, plate, livCol, pfont);
      x.putImageData(d, 0, 0);
    } catch (e) {}
    /* wheel discs cut out so they can spin */
    const wheels = m.wheels.map(([a, b, r]) => { const R = Math.ceil(r * w), c2 = document.createElement('canvas'); c2.width = c2.height = R * 2; const y = c2.getContext('2d'); y.beginPath(); y.arc(R, R, R * 0.97, 0, Math.PI * 2); y.clip(); y.drawImage(body, a * w - R, b * h - R, R * 2, R * 2, 0, 0, R * 2, R * 2); return c2; });
    c = { body, wheels, w, h, m };
    if (sideCache.size > 30) sideCache.delete(sideCache.keys().next().value);
    sideCache.set(key, c); return c;
  }
  /* Liveries are painted on a scratch canvas and blended only onto painted body panels, keeping the photo's shading. */
  function sideLivery(p, mask, shade, w, h, m, livery, pr, pg, pb, id, plate, livCol, pfont) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const light = pr * 0.3 + pg * 0.59 + pb * 0.11 > 150, ink = livCol || (light ? '#111114' : '#F2F2F2');
    const ax = m.wheels[0][0] * w, bx = m.wheels[1][0] * w, wy = m.wheels[0][1] * h, wr = m.wheels[0][2] * w;
    const beltY = wy - wr * 1.25, mid = (ax + bx) / 2;
    if (livery === 'side') { x.fillStyle = ink; x.fillRect(w * 0.02, beltY - h * 0.03, w * 0.96, h * 0.05); }
    else if (livery === 'stripes') { x.fillStyle = ink; x.fillRect(w * 0.02, beltY - h * 0.06, w * 0.96, h * 0.028); x.fillRect(w * 0.02, beltY, w * 0.96, h * 0.028); }
    else if (livery === 'number') {
      const r = h * 0.14; x.fillStyle = '#F2F2F2'; x.beginPath(); x.arc(mid, beltY + r * 0.2, r, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#111114'; x.font = '800 ' + Math.round(r * 1.25) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(String(dragHash(id) % 89 + 10), mid, beltY + r * 0.28);
    } else if (livery === 'checker') {
      const sq = h * 0.045; for (let r = 0; r < 3; r++) for (let k = 0; ax * 0.4 + k * sq < ax + wr * 1.6; k++) { x.fillStyle = (r + k) % 2 ? '#111114' : '#F2F2F2'; x.fillRect(ax * 0.4 + k * sq, beltY - sq * 1.5 + r * sq, sq, sq); }
      x.fillStyle = ink; x.fillRect(ax + wr * 1.7, beltY - h * 0.01, (bx - ax) - wr * 2.6, h * 0.02);
    } else if (livery === 'flames') {
      const g = x.createLinearGradient(w, 0, w * 0.45, 0); g.addColorStop(0, '#FFE14A'); g.addColorStop(0.45, '#FF8A1F'); g.addColorStop(1, '#E5242B');
      x.fillStyle = g; x.beginPath(); x.moveTo(w, beltY - h * 0.1); const tips = 6;
      for (let i = 0; i <= tips; i++) { const ty = beltY - h * 0.1 + (h * 0.26) * i / tips, len = w * (0.3 + ((i * 37) % 5) * 0.04); x.quadraticCurveTo(w - len * 0.6, ty - h * 0.05, w - len, ty + h * 0.012); x.quadraticCurveTo(w - len * 0.55, ty + h * 0.03, w * 0.98, ty + h * 0.04); }
      x.lineTo(w, beltY + h * 0.18); x.closePath(); x.fill();
    } else if (livery === 'imdrivn') {
      x.fillStyle = light && pr > 180 && pg > 140 && pb < 120 ? '#111114' : '#D9A441';
      x.fillRect(w * 0.02, beltY + h * 0.07, w * 0.96, h * 0.018);
      x.font = 'italic 800 ' + Math.round(h * 0.11) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('IM DRIVN', mid, beltY + h * 0.005);
    } else if (livery === 'split') {
      x.fillStyle = light ? '#17171A' : '#C9CCD2'; x.fillRect(0, beltY + h * 0.035, w, h);
      x.fillStyle = '#D9A441'; x.fillRect(0, beltY + h * 0.028, w, Math.max(1, h * 0.008));
    } else if (livery === 'pin') {
      x.strokeStyle = light ? '#7A1418' : '#D9A441'; x.lineWidth = Math.max(1, h * 0.007); x.lineCap = 'round';
      for (const o of [0, h * 0.022]) { x.beginPath(); x.moveTo(w * 0.9, beltY - h * 0.03 + o); x.lineTo(w * 0.22, beltY - h * 0.03 + o); x.bezierCurveTo(w * 0.12, beltY - h * 0.03 + o, w * 0.1, beltY + h * 0.05 + o, w * 0.17, beltY + h * 0.06 + o); x.stroke(); }
    } else if (livery === 'retro') {
      ['#FFC83D', '#FF8A1F', '#E5242B'].forEach((col, i) => { const y = beltY + h * (0.02 + i * 0.026); x.fillStyle = col; x.beginPath(); x.moveTo(w, y); x.lineTo(ax + wr * 1.6, y); x.lineTo(ax + wr * 0.6, y - h * 0.12); x.lineTo(ax + wr * 0.6 - h * 0.02, y - h * 0.12 + h * 0.02); x.lineTo(ax + wr * 1.6 - h * 0.02, y + h * 0.02); x.lineTo(w, y + h * 0.02); x.fill(); });
    } else if (livery === 'sunset') {
      const g = x.createLinearGradient(0, 0, w * 0.75, 0); g.addColorStop(0, 'rgba(229,36,43,1)'); g.addColorStop(0.35, 'rgba(255,138,31,0.95)'); g.addColorStop(0.65, 'rgba(255,200,61,0.6)'); g.addColorStop(1, 'rgba(255,200,61,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    } else if (livery === 'carbon') {
      const sq = Math.max(2, Math.round(h * 0.014));
      for (let yy = Math.round(beltY + h * 0.04); yy < h; yy += sq) for (let xx = 0; xx < w; xx += sq) { const t = ((xx / sq | 0) + (yy / sq | 0)) % 2; const gr = x.createLinearGradient(xx, yy, xx + sq, yy + sq); gr.addColorStop(0, t ? '#2E2F35' : '#16161A'); gr.addColorStop(1, t ? '#16161A' : '#2E2F35'); x.fillStyle = gr; x.fillRect(xx, yy, sq, sq); }
      x.fillStyle = '#9A9AA2'; x.fillRect(0, beltY + h * 0.034, w, Math.max(1, h * 0.005));
    } else if (livery === 'gold') {
      const y0 = beltY - h * 0.055, bh = h * 0.12, g = x.createLinearGradient(0, y0, 0, y0 + bh);
      g.addColorStop(0, '#7A5518'); g.addColorStop(0.25, '#F6D77A'); g.addColorStop(0.45, '#C9952E'); g.addColorStop(0.6, '#FFF1B8'); g.addColorStop(1, '#8A6420');
      x.fillStyle = g; x.fillRect(0, y0, w, bh); x.fillStyle = '#3A2A0C'; x.fillRect(0, y0 - 1, w, Math.max(1, h * 0.005)); x.fillRect(0, y0 + bh, w, Math.max(1, h * 0.005));
    }
    else if (livery === 'volt') {
      const c1 = livCol || '#2F7BFF', c2 = livCol || '#8FD3FF', y1 = beltY + h * 0.055, y2 = y1 + h * 0.022;
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.strokeStyle = c1; x.lineWidth = Math.max(1, h * 0.009); x.beginPath(); x.moveTo(w * 0.04, y1); x.lineTo(w * 0.96, y1); x.stroke();
      x.strokeStyle = c2; x.lineWidth = Math.max(1, h * 0.005); x.beginPath(); x.moveTo(w * 0.04, y2); x.lineTo(w * 0.96, y2); x.stroke();
      x.fillStyle = c2; const span = bx - ax - wr * 2.4, sx0 = ax + wr * 1.2;
      for (let i = 0; i < 6; i++) { const tx = sx0 + span * (0.08 + i * 0.16), up = h * (0.03 + ((i * 37) % 3) * 0.018), run = w * 0.025 * (i % 2 ? 1 : -1); x.beginPath(); x.moveTo(tx, y1); x.lineTo(tx, y1 - up); x.lineTo(tx + run, y1 - up); x.stroke(); x.beginPath(); x.arc(tx + run, y1 - up, Math.max(1.2, h * 0.009), 0, Math.PI * 2); x.fill(); }
      const lx = mid + (bx - mid) * 0.38, ly = beltY - h * 0.03, s = h * 0.075;
      x.fillStyle = c1; x.beginPath(); x.moveTo(lx + s * 0.5, ly - s); x.lineTo(lx - s * 0.1, ly + s * 0.1); x.lineTo(lx + s * 0.25, ly + s * 0.1); x.lineTo(lx - s * 0.2, ly + s); x.lineTo(lx + s * 0.6, ly - s * 0.15); x.lineTo(lx + s * 0.22, ly - s * 0.15); x.closePath(); x.fill();
    }
    else if (livery === 'neon') {
      /* Neon run: Raven's colours. A pink and a cyan neon tube along the doors, kicking up over the rear arch, and a skyline on the sill */
      const pk = livCol || '#FF3FA4', cy = '#3FE0FF', y1 = beltY + h * 0.02, y2 = y1 + h * 0.034, kx = bx - wr * 1.6;
      x.lineCap = 'round'; x.lineJoin = 'round';
      [[pk, y1, h * 0.03, 0.35], [cy, y2, h * 0.022, 0.3]].forEach(([c, y, lw, ga]) => {
        x.strokeStyle = c; x.globalAlpha = ga; x.lineWidth = lw * 2.4; x.beginPath(); x.moveTo(w * 0.03, y); x.lineTo(kx, y); x.lineTo(kx + wr * 0.8, y - h * 0.06); x.lineTo(w * 0.97, y - h * 0.06); x.stroke();
        x.globalAlpha = 1; x.lineWidth = lw; x.stroke(); x.strokeStyle = '#FFFFFF'; x.globalAlpha = 0.55; x.lineWidth = Math.max(1, lw * 0.3); x.stroke(); x.globalAlpha = 1;
      });
      const sy = wy - wr * 0.35, s0 = ax + wr * 1.25, s1 = bx - wr * 1.25; x.fillStyle = cy; x.globalAlpha = 0.85;
      for (let tx = s0, k = 0; tx < s1; k++) { const tw = wr * (0.22 + ((k * 7) % 4) * 0.06), th2 = h * (0.03 + ((k * 13) % 5) * 0.012); x.fillRect(tx, sy - th2, tw, th2); tx += tw + wr * 0.05; }
      x.globalAlpha = 1;
    }
    else if (livery === 'hockey') {
      /* seventies hockey stick: a fat stripe down the beltline from the nose that kicks up over the rear wheel toward the roof, with a pinstripe under it */
      const t = h * 0.065, kx = ax + wr * 1.9, ex = ax + wr * 0.7, ey = beltY - h * 0.22;
      x.fillStyle = ink; x.beginPath(); x.moveTo(w * 0.985, beltY - t / 2); x.lineTo(kx, beltY - t / 2); x.lineTo(ex, ey); x.lineTo(ex - t * 1.1, ey + t * 0.2); x.lineTo(kx - t * 0.9, beltY + t / 2); x.lineTo(w * 0.985, beltY + t / 2); x.closePath(); x.fill();
      x.fillRect(kx - t * 0.6, beltY + t * 0.9, w * 0.985 - kx + t * 0.6, h * 0.01);
    }
    else if (livery === 'strobe') {
      /* seventies strobe: blocks that get thinner and further apart as they run back from the front guard, in three shades of the stripe colour */
      const bh = h * 0.022, y0s = beltY - bh * 1.7;
      [1, 0.7, 0.45].forEach((al, r) => {
        x.globalAlpha = al; x.fillStyle = ink;
        let px = w * 0.97, k = 0;
        while (px > ax + wr * 0.4 && k < 40) { const t = k / 18, bw = wr * Math.max(0.06, 1.05 - t * 1.05), gap = wr * (0.05 + t * 0.32); x.fillRect(px - bw, y0s + r * bh * 1.35, bw, bh); px -= bw + gap; k++; }
      });
      x.globalAlpha = 1;
    }
    else if (livery === 'gtsill') {
      /* seventies GT sill stripe between the arches, with GT lettering in front of the rear wheel */
      const sy = wy - wr * 0.2, x1 = ax + wr * 1.15, x2 = bx - wr * 1.15;
      x.fillStyle = ink; x.fillRect(x1, sy, x2 - x1, h * 0.045); x.fillRect(x1, sy + h * 0.055, x2 - x1, h * 0.012);
      x.font = 'italic 900 ' + Math.round(h * 0.1) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'bottom'; x.fillText('GT', x1 + wr * 0.1, sy - h * 0.01);
    }
    else if (livery === 'sev') {
      /* Seventies sunrise (Seventies week reward): brown, orange and gold bands down the doors that bend up into a half sun on the rear quarter. Livery colour swaps the middle band. */
      const cols = ['#3B2414', livCol || '#E07B24', '#F6D36B'], t = h * 0.045, sx = ax + wr * 0.2, sy = beltY + t * 1.5;
      cols.forEach((c, i) => { const y = beltY - t * 1.5 + i * t; x.fillStyle = c; x.fillRect(ax + wr * 1.5, y, w * 0.975 - ax - wr * 1.5, t * 0.92); });
      cols.forEach((c, i) => { x.strokeStyle = c; x.lineWidth = t * 0.92; x.beginPath(); x.arc(sx + wr * 1.3, sy, wr * 1.3 - t * 0.5 - i * t, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); });
      x.fillStyle = '#F2C23A'; x.beginPath(); x.arc(sx + wr * 1.3, sy, Math.max(2, wr * 1.3 - t * 3.2), Math.PI, 0); x.closePath(); x.fill();
    }
    else if (livery === 'nitro') {
      /* Nitro night: The Burner's colours. A purple fade up from the sills, a lime lightning bolt down the doors and NITRO on the rear quarter */
      const top = beltY + h * 0.02, g = x.createLinearGradient(0, top, 0, h); g.addColorStop(0, 'rgba(118,44,214,0)'); g.addColorStop(0.35, 'rgba(118,44,214,.85)'); g.addColorStop(1, 'rgba(44,8,104,.95)');
      x.fillStyle = g; x.fillRect(0, top, w, h - top);
      const lc = livCol || '#B6FF3B', y1 = beltY + h * 0.035, y2 = wy - wr * 0.25, x2 = bx - wr * 1.25, x1 = ax + wr * 1.5, seg = 5;
      x.lineJoin = 'miter'; x.lineCap = 'butt';
      const bolt = () => { x.beginPath(); x.moveTo(x2, y1); for (let i = 1; i <= seg; i++) { const t = i / seg; x.lineTo(x2 + (x1 - x2) * t, i % 2 ? y2 : y1 + (y2 - y1) * 0.25); } };
      x.strokeStyle = lc; x.globalAlpha = 0.35; x.lineWidth = h * 0.05; bolt(); x.stroke(); x.globalAlpha = 1; x.lineWidth = h * 0.018; bolt(); x.stroke();
      x.fillStyle = '#F2F2F2'; x.font = 'italic 900 ' + Math.round(h * 0.085) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('NITRO', ax - wr * 0.6, beltY - h * 0.02);
    }
    else if (livery === 'hoop') {
      /* endurance hoop: a wide band over the doors with a white roundel and the race number */
      const bw = (bx - ax) * 0.3, hx = mid - bw / 2 + (bx - ax) * 0.04;
      x.fillStyle = livCol || (light ? '#111114' : '#F2F2F2'); x.fillRect(hx, 0, bw, h);
      x.fillStyle = '#D9A441'; x.fillRect(hx - Math.max(1, h * 0.01), 0, Math.max(1, h * 0.008), h); x.fillRect(hx + bw + Math.max(1, h * 0.002), 0, Math.max(1, h * 0.008), h);
      const r = Math.min(bw * 0.4, h * 0.11), cx2 = hx + bw / 2, cy2 = beltY + h * 0.05;
      x.fillStyle = '#F2F2F2'; x.beginPath(); x.arc(cx2, cy2, r, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#111114'; x.lineWidth = Math.max(1, h * 0.008); x.stroke();
      x.fillStyle = '#111114'; x.font = '800 ' + Math.round(r * 1.2) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(dragHash(id + 'h') % 89 + 10), cx2, cy2 + r * 0.06);
    } else if (livery === 'claw') {
      /* claw marks: three torn slashes raking back from the front wheel */
      x.fillStyle = livCol || (light ? '#17171A' : '#E5242B');
      const fx = bx - wr * 1.25, top = beltY - w * 0.04, len = (bx - ax) * 0.5;
      for (let i = 0; i < 3; i++) {
        const x0 = fx - i * w * 0.02, y0 = top + i * w * 0.026, x1 = x0 - len * (1 - i * 0.12), y1 = y0 + w * 0.055, wd = w * (0.017 - i * 0.002);
        /* a tapered slash: thick at the front, a sharp tail at the back */
        x.beginPath(); x.moveTo(x0, y0 - wd / 2); x.quadraticCurveTo((x0 + x1) / 2, y0 - wd * 0.2, x1, y1); x.quadraticCurveTo((x0 + x1) / 2, y0 + wd * 1.1, x0 - wd * 0.3, y0 + wd / 2); x.closePath(); x.fill();
      }
    }
    else if (livery === 'wizard') {
      /* round 65: Mural Mick's airbrushed mural. A wizard in a starry night sky throws a lightning bolt at a green dragon, across the whole van side */
      const top = beltY - h * 0.3, bot = wy - wr * 0.35, x1 = ax - wr * 0.9, x2 = bx - wr * 1.05, mw = x2 - x1, mh = bot - top;
      const sky = x.createLinearGradient(0, top, 0, bot); sky.addColorStop(0, '#120a3a'); sky.addColorStop(0.6, '#3b1f78'); sky.addColorStop(1, '#a0306a');
      x.save(); x.beginPath(); x.ellipse(x1 + mw / 2, top + mh / 2, mw * 0.52, mh * 0.62, 0, 0, Math.PI * 2); x.clip();
      x.fillStyle = sky; x.fillRect(x1 - mw * 0.1, top - mh * 0.2, mw * 1.2, mh * 1.4);
      x.fillStyle = '#fff6c8'; for (let i = 0; i < 26; i++) { const sx2 = x1 + ((i * 97) % 100) / 100 * mw, sy2 = top + ((i * 61) % 100) / 100 * mh * 0.6, r = Math.max(0.8, h * (0.004 + (i % 3) * 0.002)); x.beginPath(); x.arc(sx2, sy2, r, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#f4e9b0'; x.beginPath(); x.arc(x1 + mw * 0.5, top + mh * 0.2, mh * 0.12, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#120a3a'; x.beginPath(); x.arc(x1 + mw * 0.53, top + mh * 0.18, mh * 0.1, 0, Math.PI * 2); x.fill();
      /* the rocks they stand on */
      x.fillStyle = '#2a1640'; x.beginPath(); x.moveTo(x1, bot); x.lineTo(x1 + mw * 0.06, top + mh * 0.78); x.lineTo(x1 + mw * 0.3, top + mh * 0.72); x.lineTo(x1 + mw * 0.42, bot); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(x1 + mw * 0.6, bot); x.lineTo(x1 + mw * 0.72, top + mh * 0.8); x.lineTo(x2, top + mh * 0.75); x.lineTo(x2, bot); x.closePath(); x.fill();
      /* the wizard at the back: purple robe, pointy hat with a star, white beard, a staff with a glowing orb */
      const wx = x1 + mw * 0.2, wb = top + mh * 0.76, wh = mh * 0.62;
      x.fillStyle = '#6a2fc0'; x.beginPath(); x.moveTo(wx - wh * 0.26, wb); x.lineTo(wx, wb - wh * 0.72); x.lineTo(wx + wh * 0.26, wb); x.closePath(); x.fill();
      x.fillStyle = '#f0c9a0'; x.beginPath(); x.arc(wx, wb - wh * 0.74, wh * 0.08, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#f2f2f2'; x.beginPath(); x.moveTo(wx - wh * 0.08, wb - wh * 0.72); x.lineTo(wx + wh * 0.08, wb - wh * 0.72); x.lineTo(wx + wh * 0.02, wb - wh * 0.45); x.closePath(); x.fill();
      x.fillStyle = '#6a2fc0'; x.beginPath(); x.moveTo(wx - wh * 0.14, wb - wh * 0.78); x.lineTo(wx + wh * 0.14, wb - wh * 0.78); x.lineTo(wx - wh * 0.04, wb - wh * 1.08); x.closePath(); x.fill();
      x.fillStyle = '#ffd84a'; x.font = '900 ' + Math.max(6, Math.round(wh * 0.12)) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', wx - wh * 0.02, wb - wh * 0.88);
      x.strokeStyle = '#8a5a2b'; x.lineWidth = Math.max(1.5, wh * 0.035); x.beginPath(); x.moveTo(wx + wh * 0.2, wb); x.lineTo(wx + wh * 0.32, wb - wh * 0.9); x.stroke();
      const ox = wx + wh * 0.33, oy = wb - wh * 0.94, og = x.createRadialGradient(ox, oy, 0, ox, oy, wh * 0.2); og.addColorStop(0, '#ffffff'); og.addColorStop(0.3, '#7fe8ff'); og.addColorStop(1, 'rgba(127,232,255,0)');
      x.fillStyle = og; x.beginPath(); x.arc(ox, oy, wh * 0.2, 0, Math.PI * 2); x.fill();
      /* the dragon at the front: green, wings up, breathing fire back at the bolt */
      const dx = x1 + mw * 0.78, db = top + mh * 0.8, dh = mh * 0.6;
      x.fillStyle = '#1f8a3a'; x.beginPath(); x.ellipse(dx, db - dh * 0.3, dh * 0.3, dh * 0.2, -0.2, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.moveTo(dx - dh * 0.1, db - dh * 0.4); x.lineTo(dx - dh * 0.35, db - dh * 0.62); x.lineTo(dx - dh * 0.42, db - dh * 0.58); x.lineTo(dx - dh * 0.3, db - dh * 0.35); x.closePath(); x.fill();
      x.fillStyle = '#2fb350'; x.beginPath(); x.moveTo(dx, db - dh * 0.42); x.lineTo(dx - dh * 0.1, db - dh * 1.05); x.lineTo(dx + dh * 0.12, db - dh * 0.82); x.lineTo(dx + dh * 0.3, db - dh * 1.0); x.lineTo(dx + dh * 0.22, db - dh * 0.45); x.closePath(); x.fill();
      x.fillStyle = '#1f8a3a'; x.beginPath(); x.ellipse(dx - dh * 0.44, db - dh * 0.64, dh * 0.12, dh * 0.08, 0.3, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#ffde3a'; x.beginPath(); x.arc(dx - dh * 0.47, db - dh * 0.67, Math.max(1, dh * 0.02), 0, Math.PI * 2); x.fill();
      const fg = x.createLinearGradient(dx - dh * 0.5, 0, x1 + mw * 0.5, 0); fg.addColorStop(0, '#ffe14a'); fg.addColorStop(0.5, '#ff8a1f'); fg.addColorStop(1, 'rgba(229,36,43,0)');
      x.fillStyle = fg; x.beginPath(); x.moveTo(dx - dh * 0.54, db - dh * 0.64); x.quadraticCurveTo(x1 + mw * 0.55, db - dh * 0.9, x1 + mw * 0.45, db - dh * 0.75); x.quadraticCurveTo(x1 + mw * 0.55, db - dh * 0.55, dx - dh * 0.54, db - dh * 0.6); x.closePath(); x.fill();
      /* the bolt from the orb into the dragon's fire */
      x.strokeStyle = '#bff6ff'; x.lineWidth = Math.max(1.5, mh * 0.03); x.lineJoin = 'miter'; x.beginPath(); x.moveTo(ox, oy);
      for (let i = 1; i <= 5; i++) { const t2 = i / 5; x.lineTo(ox + (x1 + mw * 0.47 - ox) * t2, oy + (db - dh * 0.74 - oy) * t2 + (i % 2 ? -1 : 1) * mh * 0.06); } x.stroke();
      x.restore();
      x.strokeStyle = '#f2c23a'; x.lineWidth = Math.max(1, h * 0.008); x.beginPath(); x.ellipse(x1 + mw / 2, top + mh / 2, mw * 0.52, mh * 0.62, 0, 0, Math.PI * 2); x.stroke();
    }
    else if (livery === 'oldskool') {
      /* round 68: Old school lettering (yearly Gasser reunion reward): sign written gold leaf script with a drop shadow, a pinstripe scroll and the shop line under it */
      const gold = livCol || '#E8B83A', ty = beltY - h * 0.02, cx2 = mid - (bx - ax) * 0.02, fs = Math.round(h * 0.18), word = plate ? 'Speed Shop' : 'Blown & Going';
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 900 ' + fs + 'px Georgia, "Times New Roman", serif';
      x.fillStyle = 'rgba(120,10,16,.9)'; x.fillText(word, cx2 + fs * 0.07, ty + fs * 0.07);
      x.lineWidth = Math.max(1, fs * 0.08); x.strokeStyle = '#111114'; x.strokeText(word, cx2, ty);
      const gg = x.createLinearGradient(0, ty - fs * 0.5, 0, ty + fs * 0.5); gg.addColorStop(0, '#fff3b0'); gg.addColorStop(0.5, gold); gg.addColorStop(1, '#8a5a12');
      x.fillStyle = gg; x.fillText(word, cx2, ty);
      x.font = '800 ' + Math.round(fs * 0.3) + 'px Inter, system-ui, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = Math.round(fs * 0.08) + 'px';
      x.fillStyle = '#F2F2F2'; x.fillText('EST. 1968 · GOLD COAST', cx2, ty + fs * 0.6); if ('letterSpacing' in x) x.letterSpacing = '0px';
      x.strokeStyle = gold; x.lineWidth = Math.max(1, h * 0.007); x.lineCap = 'round';
      const sw = (bx - ax) * 0.42;
      for (const s2 of [-1, 1]) { x.beginPath(); x.moveTo(cx2 + s2 * sw * 0.18, ty + fs * 0.92); x.bezierCurveTo(cx2 + s2 * sw * 0.5, ty + fs * 1.1, cx2 + s2 * sw * 0.7, ty + fs * 0.7, cx2 + s2 * sw * 0.62, ty + fs * 0.55); x.bezierCurveTo(cx2 + s2 * sw * 0.56, ty + fs * 0.45, cx2 + s2 * sw * 0.48, ty + fs * 0.6, cx2 + s2 * sw * 0.54, ty + fs * 0.68); x.stroke(); }
    }
    if (plate) {
      /* pfont carries font|size|colour, for example 'block|l|#E5242B' */
      const pp = String(pfont).split('|'), PF = DRAG_PLATE_FONTS.find(f => f.id === pp[0]) || DRAG_PLATE_FONTS[0], PZ = DRAG_PLATE_SIZES.find(z => z.id === pp[1]) || DRAG_PLATE_SIZES[1], pcol = DRAG_PLATE_COLS.includes(pp[2]) ? pp[2] : '', fs = Math.round(h * 0.07 * (PF.k || 1) * PZ.k);
      x.font = PF.font.replace('{s}', fs); x.textAlign = 'center'; x.textBaseline = 'middle'; if ('letterSpacing' in x) x.letterSpacing = Math.round(fs * (PF.sp || 0)) + 'px';
      const tx = ax + (bx - ax) * (0.2 + (PZ.k - 1) * 0.12), ty = beltY + h * (0.1 + (PZ.k - 1) * 0.03);
      x.lineWidth = Math.max(1, h * 0.012); const fillC = pcol || (livery === 'gold' || livery === 'imdrivn' ? '#D9A441' : ink), lightC = pcol ? (parseInt(pcol.slice(1, 3), 16) * 0.3 + parseInt(pcol.slice(3, 5), 16) * 0.59 + parseInt(pcol.slice(5, 7), 16) * 0.11) < 110 : light;
      x.strokeStyle = lightC ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)'; x.strokeText(plate, tx, ty);
      x.fillStyle = fillC; x.fillText(plate, tx, ty); if ('letterSpacing' in x) x.letterSpacing = '0px';
    }
    const L = x.getImageData(0, 0, w, h).data;
    for (let i = 0, N = w * h; i < N; i++) {
      const k = mask[i]; if (k < 0.3) continue;
      const o = i * 4, a = L[o + 3] / 255 * Math.min(1, (k - 0.3) * 2.5); if (a <= 0) continue;
      const sh = Math.min(1.15, Math.max(0.35, Math.pow(shade[i], 1.4)));
      p[o] = p[o] * (1 - a) + Math.min(255, L[o] * sh) * a; p[o + 1] = p[o + 1] * (1 - a) + Math.min(255, L[o + 1] * sh) * a; p[o + 2] = p[o + 2] * (1 - a) + Math.min(255, L[o + 2] * sh) * a;
    }
  }
  /* returns null when the sprite is not ready, so the drawn car is used instead */
  /* Market day watermelons: a big hop off the line that settles, and a smaller hop on every shift */
  /* tray rail height (share of the sprite height) and the dog box front and back (share of the length) for each ute sprite */
  const DOG_TRAY = { ute: [0.262, 0.2, 0.378], rotute: [0.341, 0.235, 0.415] };
  function dogBox(ctx, car, x0, y0, L, H) {
    const dt = DOG_TRAY[car.spec.id], rail = y0 + dt[0] * H, bx0 = x0 + dt[1] * L, bx1 = x0 + dt[2] * L, bh = H * 0.26, top = rail - bh, hop = melonHop(car, 3) * H * 0.06;
    const spd = Math.min(1, (car.speed || 0) / 45), wob = Math.sin(performance.now() / 70) * 0.5 + 0.5;
    ctx.save();
    /* the kelpie: head and shoulders up out of the open top of the box, facing forward */
    const hr0 = H * 0.095, hr = Math.max(hr0, 6), hx = bx1 - L * 0.05, hy = top - H * 0.1 - hop - (hr - hr0) * 0.9;
    /* round 64: on phones (far lane especially) the kelpie is drawn at least 6px across the head with a light outline so he still reads */
    if (hr > hr0 * 1.15) { ctx.fillStyle = 'rgba(255,236,210,.85)'; ctx.beginPath(); ctx.ellipse(hx, hy, hr + 1.5, hr * 0.85 + 1.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx + hr * 1.1, hy + hr * 0.2, hr * 0.75, hr * 0.45 + 1.2, 0.15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#7a3f1d'; ctx.beginPath(); ctx.ellipse(hx - hr * 0.6, top + H * 0.01 - hop * 0.5, hr * 1.25, hr * 1.1, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx, hy, hr, hr * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx + hr * 0.6, hy - hr * 0.25); ctx.lineTo(hx + hr * 1.75, hy + hr * 0.1); ctx.lineTo(hx + hr * 1.7, hy + hr * 0.45); ctx.lineTo(hx + hr * 0.5, hy + hr * 0.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c98a4b'; ctx.beginPath(); ctx.moveTo(hx + hr * 0.7, hy + hr * 0.3); ctx.lineTo(hx + hr * 1.65, hy + hr * 0.4); ctx.lineTo(hx + hr * 0.6, hy + hr * 0.62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hx + hr * 1.72, hy + hr * 0.18, hr * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + hr * 0.45, hy - hr * 0.2, hr * 0.12, 0, Math.PI * 2); ctx.fill();
    /* ears: up when parked, swept back with speed and flapping a little */
    const ear = (ox, lean) => { const a = -Math.PI / 2 - (0.15 + spd * (1.0 + wob * 0.25)) + lean; ctx.fillStyle = '#5e2f14'; ctx.beginPath(); ctx.moveTo(hx + ox - hr * 0.22, hy - hr * 0.55); ctx.lineTo(hx + ox + Math.cos(a) * hr * 1.1, hy - hr * 0.55 + Math.sin(a) * hr * 1.1); ctx.lineTo(hx + ox + hr * 0.25, hy - hr * 0.6); ctx.closePath(); ctx.fill(); };
    ear(-hr * 0.35, 0.1); ear(hr * 0.05, 0);
    /* tongue flapping out the side of the mouth */
    ctx.fillStyle = '#e85a7a'; ctx.beginPath(); ctx.ellipse(hx + hr * 1.0 - spd * hr * 0.3, hy + hr * (0.8 + wob * 0.15 * spd), hr * 0.18, hr * 0.38, -0.4 - spd * 0.6, 0, Math.PI * 2); ctx.fill();
    /* the alloy box: checker plate sides with mesh vents, drawn over the dog's shoulders */
    const g = ctx.createLinearGradient(0, top, 0, rail); g.addColorStop(0, '#e3e6ea'); g.addColorStop(0.5, '#aeb3ba'); g.addColorStop(1, '#8a9097');
    ctx.fillStyle = g; ctx.fillRect(bx0, top, bx1 - bx0, bh);
    ctx.strokeStyle = 'rgba(40,44,50,.75)'; ctx.lineWidth = Math.max(1, H * 0.008); ctx.strokeRect(bx0, top, bx1 - bx0, bh);
    ctx.fillStyle = '#2b2f35'; const vw = (bx1 - bx0) * 0.7, vx = bx0 + (bx1 - bx0) * 0.15;
    for (let k = 0; k < 6; k++) ctx.fillRect(vx + k * vw / 6, top + bh * 0.25, Math.max(1, vw / 14), bh * 0.5);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(bx0, top, bx1 - bx0, Math.max(1, H * 0.01));
    /* round 64: Blue barks on the launch: a WOOF bubble over his head for a moment */
    const bAge = car.barkT ? (performance.now() - car.barkT) / 1000 : 9;
    if (bAge < 0.9) {
      const fs = Math.max(10, Math.round(hr * 1.6)), bxw = hx + hr * 1.4, byw = hy - hr * 1.9 - bAge * hr * 0.8;
      ctx.globalAlpha = Math.min(1, (0.9 - bAge) * 3); ctx.font = '900 ' + fs + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(2, fs * 0.18); ctx.strokeStyle = '#111114'; ctx.strokeText('WOOF!', bxw, byw); ctx.fillStyle = '#FFE14A'; ctx.fillText('WOOF!', bxw, byw); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function melonHop(car, seed) {
    if (!car.launched) return 0;
    const t = Math.max(0, car.run || 0), ph = seed * 0.7;
    if (car.shifting > 0 && car.melonG !== car.gear) { car.melonG = car.gear; car.melonT = t; }
    let h = t < 1.6 ? Math.abs(Math.sin(t * 11 + ph)) * Math.exp(-t * 2.4) : 0;
    if (car.melonT != null) { const b = t - car.melonT; if (b >= 0 && b < 0.9) h += 0.6 * Math.abs(Math.sin(b * 13 + ph)) * Math.exp(-b * 4); }
    return h;
  }
  function drawSideCar(car, frontX, ground, scale, depth) {
    const s = sideTint(car.spec.id, car.spec.color || '#ffffff', car.spec.livery, car.spec.plate, car.spec.livCol, car.spec.pfont); if (!s) return null;
    const sh = SHAPES[car.spec.body] || SHAPES.sedan, L = (SIDE_LEN[car.spec.id] || sh.len) * scale * depth * (ctx === mainCtx ? 1.4 : 1.02), k = L / s.w, H = s.h * k, x0 = frontX - L;
    const m = s.m, base = Math.max(...m.wheels.map(([a, b, r]) => b * s.h + r * s.w)) * k;
    const y0 = ground - base, wr = m.wheels[0][2] * L;
    const wf = SIDE_WHEELIE[car.spec.id] || 1, wt = wf > 1.5 ? 1.25 : 0.6;
    const lift = car.launched && car.run < wt && car.gear === 1 ? Math.min(1, car.run * 4) * (1 - car.run / wt) * (wf > 1.5 ? 0.042 : 0.05) * wf : 0;
    if (wf > 1.5 && car === you && ctx === mainCtx) { if (lift > 0.02) car.wlUp = 1; else if (car.wlUp) { car.wlUp = 0; thud(); } }
    const tk = you && (car === you || car === cpu) && car.track ? car.track : curTrack(), dark = ctx === mainCtx && (tk.sky === 'night' || tk.sky === 'estate' || tk.sky === 'city' || !!tk.wet), fin = tk.dist || 402;
    ctx.save();
    /* contact shadow: wide soft pool plus dark cores under each tyre */
    const sg = ctx.createRadialGradient(x0 + L / 2, ground, 0, x0 + L / 2, ground, L * 0.56);
    sg.addColorStop(0, 'rgba(0,0,0,.55)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(0, ground); ctx.scale(1, 0.09); ctx.fillStyle = sg; ctx.fillRect(x0 - L * 0.1, -L * 0.6, L * 1.2, L * 1.2); ctx.restore();
    m.wheels.forEach(([a]) => { ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.beginPath(); ctx.ellipse(x0 + a * L, ground, wr * 0.95, Math.max(1.5, wr * 0.12), 0, 0, Math.PI * 2); ctx.fill(); });
    const rear = m.wheels[0];
    ctx.translate(x0 + rear[0] * L, ground); ctx.rotate(-lift); ctx.translate(-(x0 + rear[0] * L), -ground);
    if (dark && !car.ghost && !lowFx) {
      /* headlight spill on the track ahead, then the body, then the tail lights */
      const hx = x0 + L * 0.985, hy = ground - wr * 1.15, hl = ctx.createLinearGradient(hx, 0, hx + L * 0.9, 0);
      hl.addColorStop(0, 'rgba(255,248,225,.22)'); hl.addColorStop(1, 'rgba(255,248,225,0)');
      ctx.fillStyle = hl; ctx.beginPath(); ctx.moveTo(hx, hy - wr * 0.2); ctx.lineTo(hx + L * 0.9, ground - wr * 0.35); ctx.lineTo(hx + L * 0.9, ground + wr * 0.35); ctx.lineTo(hx, hy + wr * 0.3); ctx.closePath(); ctx.fill();
    }
    /* Funny Car lift at the stripe starts here, so the body pop below and the flames further down share one clock */
    if (car.spec.id === 'funny' && !car.ghost && car.launched && (car.finished || (car.dist || 0) >= fin) && car.liftT == null && ctx === mainCtx) {
      car.liftT = performance.now();
      if (car === you || car === cpu) flameSnd(car === you ? 1 : 0.4, 'roar');
    }
    /* Funny Car body pop: the lift fireball blows the one piece body up off its pins for a moment, showing the chassis rails and cage underneath */
    const fpAge = car.spec.id === 'funny' && car.liftT != null && !car.ghost && !lowFx ? (performance.now() - car.liftT) / 1000 : 9;
    const fpop = fpAge < 0.9 ? Math.sin(Math.min(1, fpAge / 0.9) * Math.PI) * (fpAge < 0.45 ? 1 : 1 - (fpAge - 0.45) * 0.6) : 0;
    if (fpop > 0.01) {
      const gy = y0 + 0.62 * H, rx = x0 + L * 0.1, fx = x0 + L * 0.93;
      ctx.save(); ctx.strokeStyle = '#1b1c20'; ctx.lineWidth = Math.max(2, H * 0.05); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(rx, gy); ctx.lineTo(fx, gy + H * 0.04); ctx.stroke();
      ctx.lineWidth = Math.max(1.5, H * 0.03); ctx.strokeStyle = '#3a3c44';
      ctx.beginPath(); ctx.moveTo(x0 + L * 0.3, gy); ctx.lineTo(x0 + L * 0.34, gy - H * 0.3); ctx.lineTo(x0 + L * 0.47, gy - H * 0.3); ctx.lineTo(x0 + L * 0.5, gy); ctx.moveTo(x0 + L * 0.34, gy - H * 0.3); ctx.lineTo(x0 + L * 0.5, gy); ctx.stroke();
      ctx.fillStyle = '#5a5d66'; ctx.fillRect(x0 + L * 0.55, gy - H * 0.22, L * 0.16, H * 0.2);
      ctx.restore();
      ctx.save(); const px = x0 + L * 0.06, py = y0 + H * 0.7;
      ctx.translate(px, py - fpop * H * 0.16); ctx.rotate(-fpop * 0.05); ctx.translate(-px, -py);
      /* the tyres stay on the track: cut the baked tyres out of the lifted body so only the empty arches rise */
      ctx.beginPath(); ctx.rect(x0 - L, y0 - H, L * 3, H * 3); m.wheels.forEach(([a, b, r]) => { ctx.moveTo(x0 + a * L + r * L * 1.04, y0 + b * H); ctx.arc(x0 + a * L, y0 + b * H, r * L * 1.04, 0, Math.PI * 2); }); ctx.clip('evenodd');
      ctx.drawImage(s.body, x0, y0, L, H); ctx.restore();
    } else ctx.drawImage(s.body, x0, y0, L, H);
    /* Market day: a tray full of watermelons on your Mini Truck */
    /* Market day loads: watermelons in your Mini Truck, tomatoes in a rival Mini Truck (Nonna Rosa, The Kei King), banana boxes on any Kei Van roof rack */
    const parcelRun = race && race.kind === 'club' && race.club === 'parcel';
    /* Kei cup weekly races (round 58) carry the Market day loads too */
    const keiCup = race && race.kind === 'weekly' && race.theme === 'kei', loadRace = race && (race.kind === 'market' || keiCup);
    if (car.spec.id === 'keivan' && !car.ghost && race && (loadRace || parcelRun) && ctx === mainCtx) {
      /* round 53: the load sits straight on the sprite's own roof rack (rails at 0.17 to 0.56 of the length, top at 0.01 of the height), no extra posts */
      const ry = y0 + 0.01 * H, bw = L * 0.096, bh = H * 0.1, rx0 = 0.17, rx1 = 0.558;
      ctx.save(); ctx.fillStyle = '#2b2d33';
      ctx.fillRect(x0 + rx0 * L, ry - H * 0.012, (rx1 - rx0) * L, H * 0.016);
      for (let i = 0; i < 4; i++) for (let row = 0; row < (i === 3 ? 1 : 2); row++) {
        const bx = x0 + L * (rx0 + 0.004 + i * 0.096), by = ry - H * 0.012 - bh * (row + 1) - melonHop(car, i * 3 + row * 5) * bh * 0.45;
        ctx.fillStyle = parcelRun ? (row ? '#b07a45' : '#9c6a3a') : row ? '#d8b56a' : '#c9a253'; ctx.fillRect(bx, by, bw - L * 0.006, bh);
        ctx.fillStyle = parcelRun ? '#e9d9b8' : '#f2d23c'; if (parcelRun) ctx.fillRect(bx + bw * 0.42, by, bw * 0.12, bh); else ctx.fillRect(bx + bw * 0.12, by + bh * 0.32, bw * 0.66, bh * 0.3);
        ctx.strokeStyle = 'rgba(80,55,20,.7)'; ctx.lineWidth = Math.max(1, H * 0.006); ctx.strokeRect(bx, by, bw - L * 0.006, bh);
      }
      const sy = ry - H * 0.012;
      ctx.strokeStyle = '#d23a2a'; ctx.lineWidth = Math.max(1, H * 0.01); ctx.beginPath(); ctx.moveTo(x0 + (rx0 + 0.01) * L, sy); ctx.lineTo(x0 + 0.3 * L, sy - bh * 2.1); ctx.lineTo(x0 + 0.47 * L, sy - bh * 2.1); ctx.lineTo(x0 + (rx1 - 0.01) * L, sy); ctx.stroke();
      ctx.restore();
    }
    if (car.spec.id === 'kei' && !car.ghost && (car === you || car === cpu) && loadRace && ctx === mainCtx) {
      const tom = car !== you, mr = L * (tom ? 0.03 : 0.042), ty = y0 + 0.476 * H;
      const per = tom ? 8 : 6, step = tom ? 0.066 : 0.088;
      for (let row = 0; row < 2; row++) for (let i = 0; i < (row ? per - 1 : per); i++) {
        const hop = melonHop(car, i * 2 + row * 7) * mr * (row ? 1.5 : 1.1);
        const cx = x0 + L * (0.07 + i * step + row * step / 2), cy = ty - mr * (0.75 + row * 1.25) - hop, ang = (i * 1.7 + row) % 3 - 1.5;
        const g = ctx.createRadialGradient(cx - mr * 0.35, cy - mr * 0.35, mr * 0.1, cx, cy, mr * 1.15); g.addColorStop(0, tom ? '#ff6a4d' : '#6fbf4a'); g.addColorStop(1, tom ? '#a3170c' : '#1f5a1e');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, mr * (tom ? 1 : 1.15), mr * 0.9, 0, 0, Math.PI * 2); ctx.fill();
        if (tom) { ctx.fillStyle = '#2f7a24'; ctx.fillRect(cx - mr * 0.25, cy - mr * 1.0, mr * 0.5, mr * 0.25); continue; }
        ctx.strokeStyle = 'rgba(20,50,18,.75)'; ctx.lineWidth = Math.max(1, mr * 0.16);
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.ellipse(cx, cy, mr * 1.1 * (0.35 + Math.abs(k) * 0.3), mr * 0.86, ang * 0.1, -Math.PI / 2, Math.PI / 2, k < 0); ctx.stroke(); }
      }
    }
    /* round 55: Jacko's kelpie rides in an alloy dog box on the V8 Ute tray at the Ute muster, ears back and tongue out, bouncing on every shift */
    if (DOG_TRAY[car.spec.id] && !car.ghost && (car.spec.dog || (car === cpu && race && race.kind === 'club' && race.club === 'muster' && race.rival && race.rival.id === 'jacko' && ctx === mainCtx))) {
      if (car.launched && !car.barkT && ctx === mainCtx && (car === you || car === cpu)) { car.barkT = performance.now(); barkSnd(car === you ? 1 : 0.5); }
      dogBox(ctx, car, x0, y0, L, H);
    }
    if (dark && !car.ghost) {
      const braking = car.finished || (car.dist || 0) > fin, tx = x0 + L * 0.02, ty = y0 + H * 0.36, tr = wr * (braking ? 1.2 : 0.7);
      const tg = ctx.createRadialGradient(tx, ty, 0, tx, ty, tr); tg.addColorStop(0, braking ? 'rgba(255,60,60,.85)' : 'rgba(255,40,40,.5)'); tg.addColorStop(1, 'rgba(255,0,0,0)');
      ctx.fillStyle = tg; ctx.fillRect(tx - tr, ty - tr, tr * 2, tr * 2);
    }
    const spin = (car.dist || 0) / Math.max(0.2, wr / scale / depth);
    m.wheels.forEach(([a, b, r], i) => {
      const cx = x0 + a * L, cy = y0 + b * H, R = r * L;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(spin); ctx.drawImage(s.wheels[i], -R, -R, R * 2, R * 2);
      if (car.speed > 8) { ctx.globalAlpha = Math.min(0.55, car.speed / 120); ctx.fillStyle = '#2a2a30'; ctx.beginPath(); ctx.arc(0, 0, R * 0.72, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
    /* Funny Car zoomie headers: nitro flames out of all five pipe tips on the run (blue cores, orange tongues), bigger in the dark */
    if (car.spec.id === 'funny' && !car.ghost && car.launched && !car.finished && (car.dist || 0) < fin && !lowFx) {
      const on = car.shifting > 0 ? 0.35 : 1, fl = L * 0.11 * on * (dark ? 1.35 : 1);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      [0.617, 0.636, 0.655, 0.674, 0.693].forEach(px => {
        const tx = x0 + px * L, ty = y0 + 0.86 * H, ln = fl * (0.7 + Math.random() * 0.6), dx = -ln, dy = ln * 0.32;
        const g = ctx.createLinearGradient(tx, ty, tx + dx, ty + dy); g.addColorStop(0, 'rgba(140,190,255,.95)'); g.addColorStop(0.3, 'rgba(255,200,90,.85)'); g.addColorStop(1, 'rgba(255,80,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(tx, ty - L * 0.006); ctx.quadraticCurveTo(tx + dx * 0.5, ty + dy * 0.2 - L * 0.012, tx + dx, ty + dy); ctx.quadraticCurveTo(tx + dx * 0.5, ty + dy * 0.8 + L * 0.01, tx, ty + L * 0.006); ctx.closePath(); ctx.fill();
      });
      ctx.restore();
    }
    /* Funny Car lift at the stripe: the driver lifts, unburnt nitro lights in the headers and a fireball rolls up over the body for under a second */
    if (car.spec.id === 'funny' && car.liftT != null && !car.ghost && !lowFx) {
      const age = (performance.now() - car.liftT) / 1000;
      if (age < 1.1) {
        const k = age < 0.12 ? age / 0.12 : 1 - (age - 0.12) / 0.98, glow = dark ? 1.3 : 1;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        [0.617, 0.636, 0.655, 0.674, 0.693].forEach((px, j) => {
          const tx = x0 + px * L, ty = y0 + 0.86 * H, rise = L * (0.06 + 0.2 * k) * glow * (0.75 + Math.random() * 0.5);
          const g = ctx.createLinearGradient(tx, ty, tx - rise * 0.35, ty - rise); g.addColorStop(0, 'rgba(150,200,255,' + (0.9 * k) + ')'); g.addColorStop(0.25, 'rgba(255,225,120,' + (0.9 * k) + ')'); g.addColorStop(0.7, 'rgba(255,110,10,' + (0.7 * k) + ')'); g.addColorStop(1, 'rgba(230,40,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(tx - L * 0.008, ty); ctx.quadraticCurveTo(tx - rise * 0.1 - L * 0.02, ty - rise * 0.55, tx - rise * 0.35, ty - rise); ctx.quadraticCurveTo(tx - rise * 0.05 + L * 0.02, ty - rise * 0.5, tx + L * 0.008, ty); ctx.closePath(); ctx.fill();
        });
        const bx = x0 + 0.655 * L, by = y0 + 0.62 * H - L * 0.07 * (age / 1.1), br = L * (0.08 + 0.14 * Math.min(1, age / 0.3)) * glow;
        const fg = ctx.createRadialGradient(bx, by, 0, bx, by, br); fg.addColorStop(0, 'rgba(255,245,200,' + (0.85 * k) + ')'); fg.addColorStop(0.4, 'rgba(255,160,40,' + (0.65 * k) + ')'); fg.addColorStop(1, 'rgba(255,60,0,0)');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    /* Gasser and Panel Van: short header flames off the blown motor on the run, and a backfire out of the blower scoop on launch and every shift */
    const HF = SIDE_HEADERS[car.spec.id];
    if ((HF || car.spec.id === 'funny') && !car.ghost && car.launched && ctx === mainCtx && (car === you || car === cpu) && car.flG !== car.gear) {
      const first = car.flG == null; car.flG = car.gear; car.flT = performance.now();
      if (!car.finished) flameSnd(car === you ? 1 : 0.4, first && car.spec.id === 'funny' ? 'roar' : 'pop');
    }
    if (HF && !car.ghost && car.launched && !car.finished && (car.dist || 0) < fin && !lowFx) {
      const age = (performance.now() - (car.flT || -1e9)) / 1000, pop = age < 0.24 ? 1 - age / 0.24 : 0;
      const fl = L * 0.055 * (dark ? 1.3 : 1) * (car.shifting > 0 ? 0.55 : 1) + L * 0.08 * pop;
      ctx.save();
      HF.tips.forEach(px => {
        const tx = x0 + px * L, ty = y0 + HF.y * H, ln = fl * (0.65 + Math.random() * 0.7), dx = -ln, dy = ln * 0.14;
        const g = ctx.createLinearGradient(tx, ty, tx + dx, ty + dy); g.addColorStop(0, 'rgba(120,170,255,.95)'); g.addColorStop(0.2, 'rgba(255,215,90,.95)'); g.addColorStop(0.6, 'rgba(255,110,10,.8)'); g.addColorStop(1, 'rgba(230,40,0,0)');
        ctx.fillStyle = '#1a1a1e'; ctx.fillRect(tx - L * 0.002, ty - L * 0.005, L * 0.007, L * 0.01);
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(tx, ty - L * 0.005); ctx.quadraticCurveTo(tx + dx * 0.5, ty + dy * 0.5 - L * 0.012, tx + dx, ty + dy); ctx.quadraticCurveTo(tx + dx * 0.5, ty + dy * 0.5 + L * 0.01, tx, ty + L * 0.005); ctx.closePath(); ctx.fill();
      });
      ctx.globalCompositeOperation = 'lighter';
      if (pop > 0) {
        const sx = x0 + HF.scoop[0] * L, sy = y0 + HF.scoop[1] * H, rr = L * 0.034 * (0.7 + pop * 0.9);
        for (let i = 0; i < 3; i++) {
          const cx = sx + rr * (0.5 + i * 0.45) * (0.8 + Math.random() * 0.4), cy = sy - rr * (0.4 + i * 0.55), r2 = rr * (1 - i * 0.22);
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r2); g.addColorStop(0, 'rgba(255,240,190,' + (0.9 * pop) + ')'); g.addColorStop(0.45, 'rgba(255,150,40,' + (0.75 * pop) + ')'); g.addColorStop(1, 'rgba(255,60,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r2, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
    ctx.restore();
    /* parachute after the finish line, filling as it drags */
    if (SIDE_CHUTE[car.spec.id] && !car.ghost && (car.finished || (car.dist || 0) > fin + 4)) {
      if (!car.chuteSnd && ctx === mainCtx && (car === you || car === cpu)) { car.chuteSnd = 1; chuteSnd(car === you ? 1 : 0.45); if (car === you) { try { if (navigator.vibrate) navigator.vibrate([22, 40, 14]); } catch (e) {} } }
      const k = car.finished ? Math.min(1, 0.55 + (car.chuteT = (car.chuteT || 0) + 0.02)) : Math.min(1, ((car.dist || 0) - fin - 4) / 22), cx = x0 - L * (0.25 + 0.35 * k), cy = ground - wr * (1.6 + 0.6 * k), cr = wr * (0.5 + 1.1 * k);
      ctx.strokeStyle = 'rgba(230,230,235,.8)'; ctx.lineWidth = Math.max(1, wr * 0.05);
      ctx.beginPath(); ctx.moveTo(x0 + L * 0.02, ground - wr * 1.3); ctx.lineTo(cx + cr * 0.35, cy - cr * 0.8); ctx.moveTo(x0 + L * 0.02, ground - wr * 1.3); ctx.lineTo(cx + cr * 0.35, cy + cr * 0.8); ctx.stroke();
      ctx.save(); ctx.translate(cx, cy); ctx.scale(0.55 + 0.25 * k, 1);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#f2f2f2' : (car.spec.id === 'apex' ? '#2f7bff' : '#e5242b'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, cr, Math.PI / 2 + i * Math.PI / 4, Math.PI / 2 + (i + 1) * Math.PI / 4); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, cr * 0.22, cr * 0.98, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    /* exhaust sits just under the rear bumper */
    const ex = x0 + L * 0.015, ey = ground - wr * 0.85;
    if (car.popT > 0) {
      const fl = car.popT * L * 0.45 * (0.7 + Math.random() * 0.5), fg = ctx.createLinearGradient(ex, 0, ex - fl, 0);
      fg.addColorStop(0, 'rgba(255,230,140,.95)'); fg.addColorStop(0.5, 'rgba(255,120,30,.8)'); fg.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(ex, ey - wr * 0.18); ctx.lineTo(ex - fl, ey); ctx.lineTo(ex, ey + wr * 0.18); ctx.closePath(); ctx.fill();
    }
    if (car.nos > 0) {
      const fl = (0.6 + Math.random() * 0.5) * L * 0.3, fg = ctx.createLinearGradient(ex, 0, ex - fl, 0);
      fg.addColorStop(0, 'rgba(255,255,255,.95)'); fg.addColorStop(0.2, 'rgba(120,190,255,.95)'); fg.addColorStop(1, 'rgba(90,60,255,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(ex, ey - wr * 0.25); ctx.lineTo(ex - fl, ey); ctx.lineTo(ex, ey + wr * 0.25); ctx.closePath(); ctx.fill();
      const g2 = ctx.createRadialGradient(ex, ey, 0, ex, ey, wr * 1.2); g2.addColorStop(0, 'rgba(160,210,255,.6)'); g2.addColorStop(1, 'rgba(80,120,255,0)'); ctx.fillStyle = g2; ctx.fillRect(ex - wr * 1.2, ey - wr * 1.2, wr * 2.4, wr * 2.4);
    }
    return { x0, L, wr, rearX: x0 + m.wheels[0][0] * L, frontX: x0 + m.wheels[1][0] * L, ex, ey };
  }

  /* Track scene: parallax sky, grandstands with a crowd, light towers, signage wall with catch fence, concrete launch pad,
     rubbered lanes, burnout box, a physical tree, distance boards, scoreboard and finish gantry. Tiles are drawn once per size. */
  const sceneCache = new Map();
  let jetLast = -1;
  function sceneTile(key, tw, th, paint) {
    let c = sceneCache.get(key); if (c) return c;
    const dpr = Math.min(lowFx ? 1.25 : 2, window.devicePixelRatio || 1);
    c = document.createElement('canvas'); c.width = Math.max(1, Math.round(tw * dpr)); c.height = Math.max(1, Math.round(th * dpr));
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); paint(x, tw, th);
    if (sceneCache.size > 32) sceneCache.delete(sceneCache.keys().next().value);
    sceneCache.set(key, c); return c;
  }
  function tileRow(img, tw, y, th, off, w) {
    let x0 = -(((off % tw) + tw) % tw);
    for (let x = x0; x < w; x += tw) ctx.drawImage(img, x, y, tw, th);
  }
  /* like tileRow, but each repeat picks one of three variants by its tile number, so the pattern does not repeat every tile */
  function tileRowV(get, tw, y, th, off, w) {
    let x0 = -(((off % tw) + tw) % tw), k = Math.floor(off / tw);
    for (let x = x0; x < w; x += tw, k++) { const v = ((k * 2 + (k >> 2)) % 3 + 3) % 3; ctx.drawImage(get(v), x, y, tw, th); }
  }
  /* the street race flagger: state 0 ready (flag down at the side), 1 set (flag up high), 2 go (flag swept down). x is the feet, y the ground */
  function flagger(x, y, hh, state) {
    const u = hh / 10;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y, u * 2.2, u * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#141418'; ctx.lineWidth = u * 0.9; ctx.beginPath(); ctx.moveTo(x - u * 0.7, y); ctx.lineTo(x - u * 0.4, y - u * 4.4); ctx.moveTo(x + u * 0.7, y); ctx.lineTo(x + u * 0.4, y - u * 4.4); ctx.stroke();
    ctx.fillStyle = '#0d0d10'; dragRR(ctx, x - u * 1.25, y - u * 7.6, u * 2.5, u * 3.6, u * 0.5); ctx.fill();
    ctx.fillStyle = '#d9a441'; ctx.fillRect(x - u * 1.25, y - u * 5.9, u * 2.5, u * 0.45);
    ctx.fillStyle = '#c99872'; ctx.beginPath(); ctx.arc(x, y - u * 8.6, u * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1a1e'; ctx.beginPath(); ctx.arc(x, y - u * 8.85, u * 0.88, Math.PI, Math.PI * 2); ctx.fill();
    const sh = [x + u * 1.1, y - u * 7.2], hand = state === 1 ? [x + u * 1.6, y - u * 11.2] : state === 2 ? [x + u * 3.4, y - u * 5.2] : [x + u * 1.5, y - u * 4.4];
    ctx.strokeStyle = '#c99872'; ctx.lineWidth = u * 0.6; ctx.beginPath(); ctx.moveTo(x - u * 1.1, y - u * 7.2); ctx.lineTo(x - u * 1.5, y - u * 4.6); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(hand[0], hand[1]); ctx.stroke();
    /* flag: black and gold chequer on a short stick */
    const ang = state === 1 ? -Math.PI / 2 + 0.25 : state === 2 ? 0.5 : Math.PI / 2 - 0.15, len = u * 2.2, fx = hand[0] + Math.cos(ang) * len, fy = hand[1] + Math.sin(ang) * len;
    ctx.strokeStyle = '#d8d8dc'; ctx.lineWidth = u * 0.25; ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.translate(fx, fy); ctx.rotate(ang + Math.PI / 2);
    const fw = u * 2.6, fh = u * 1.8, q = fw / 4, wave = state === 2 ? u * 0.4 : u * 0.15;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { ctx.fillStyle = (i + j) % 2 ? '#d9a441' : '#0b0b0d'; ctx.fillRect(i * q, j * fh / 3 + Math.sin(i * 1.3) * wave, q + 0.5, fh / 3 + 0.5); }
    ctx.restore();
  }
  function dragRR(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  /* a tram or a bus every so often, driving along the street between the shopfronts and the footpath crowd */
  const cityVeh = { on: false, sx: 0, dir: -1, kind: 0, last: 0, next: 1.5, n: 0 };
  function cityTraffic(w, stY, stH, off) {
    const now = performance.now() / 1000, dt = cityVeh.last ? Math.min(0.1, Math.max(0, now - cityVeh.last)) : 0; cityVeh.last = now;
    const len = Math.min(stH * 2.6, 300), vh = Math.min(stH * 0.5, 120);
    if (!cityVeh.on) {
      cityVeh.next -= dt; if (cityVeh.next > 0) return;
      cityVeh.on = true; cityVeh.kind = cityVeh.n++ % 2; cityVeh.dir = cityVeh.kind ? 1 : -1;
      cityVeh.sx = off + (cityVeh.dir < 0 ? w + 20 : -len - 20);
    }
    cityVeh.sx += cityVeh.dir * stH * (cityVeh.kind ? 1.1 : 1.5) * dt;
    const px = cityVeh.sx - off;
    if (px > w + len + 60 || px < -len * 2 - 60 || Math.abs(px) > w * 4) { cityVeh.on = false; cityVeh.next = 5 + Math.random() * 6; return; }
    const by = stY + stH * 0.93, ty = by - vh;
    ctx.save();
    if (cityVeh.kind === 0) {
      /* tram: white and gold body, black window band, pantograph to an overhead wire */
      ctx.strokeStyle = 'rgba(190,200,220,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px - 20, ty - vh * 0.32); ctx.lineTo(px + len + 20, ty - vh * 0.32); ctx.stroke();
      ctx.strokeStyle = '#2a2a33'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px + len * 0.45, ty); ctx.lineTo(px + len * 0.5, ty - vh * 0.32); ctx.lineTo(px + len * 0.55, ty); ctx.stroke();
      const tg = ctx.createLinearGradient(0, ty, 0, ty + vh); tg.addColorStop(0, '#d8dce6'); tg.addColorStop(1, '#8d93a2'); ctx.fillStyle = tg; dragRR(ctx, px, ty, len, vh, vh * 0.22); ctx.fill();
      ctx.fillStyle = '#d9a441'; ctx.fillRect(px + 2, ty + vh * 0.78, len - 4, vh * 0.07);
      ctx.fillStyle = '#121218'; ctx.fillRect(px + vh * 0.25, ty + vh * 0.18, len - vh * 0.5, vh * 0.42);
      const segs = 3; for (let k = 1; k < segs; k++) { ctx.fillStyle = '#2a2a33'; ctx.fillRect(px + k * len / segs - 1.5, ty + 2, 3, vh - 4); }
      let q = 0; for (let wx = px + vh * 0.3; wx < px + len - vh * 0.4; wx += vh * 0.42, q++) { const wg = ctx.createLinearGradient(0, ty + vh * 0.22, 0, ty + vh * 0.56); wg.addColorStop(0, 'rgba(255,236,196,.95)'); wg.addColorStop(1, 'rgba(230,170,110,.8)'); ctx.fillStyle = wg; ctx.fillRect(wx, ty + vh * 0.22, vh * 0.32, vh * 0.34);
        if ((q * 7) % 3) { ctx.fillStyle = 'rgba(20,16,26,.75)'; const hx = wx + vh * (0.08 + ((q * 5) % 4) * 0.05); ctx.beginPath(); ctx.arc(hx, ty + vh * 0.38, vh * 0.05, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(hx - vh * 0.06, ty + vh * 0.43, vh * 0.12, vh * 0.13); } }
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(px + 4, ty + 2, len - 8, vh * 0.06);
      ctx.font = '800 ' + Math.max(7, Math.round(vh * 0.13)) + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffb347'; ctx.fillText('BROADBEACH', px + 6, ty + vh * 0.09, len * 0.3);
    } else {
      /* night bus: black and gold, lit saloon, LED route sign */
      ctx.fillStyle = '#18181e'; dragRR(ctx, px, ty, len * 0.8, vh, vh * 0.12); ctx.fill();
      ctx.fillStyle = '#d9a441'; ctx.fillRect(px, ty + vh * 0.7, len * 0.8, vh * 0.08);
      ctx.fillStyle = 'rgba(255,236,200,.85)'; for (let wx = px + vh * 0.2; wx < px + len * 0.8 - vh * 0.5; wx += vh * 0.46) ctx.fillRect(wx, ty + vh * 0.2, vh * 0.38, vh * 0.38);
      ctx.fillStyle = '#0a0a0e'; ctx.fillRect(px + len * 0.8 - vh * 0.55, ty + vh * 0.04, vh * 0.48, vh * 0.12);
      ctx.font = '800 ' + Math.max(7, Math.round(vh * 0.1)) + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ff9a2a'; ctx.fillText('777 NIGHT', px + len * 0.8 - vh * 0.53, ty + vh * 0.1, vh * 0.45);
      ctx.font = 'italic 800 ' + Math.max(7, Math.round(vh * 0.16)) + 'px Inter, system-ui, sans-serif'; ctx.fillStyle = '#0a0a0e'; ctx.fillText('IM DRIVN', px + vh * 0.25, ty + vh * 0.74 + vh * 0.04, len * 0.4);
      ctx.fillStyle = '#fff4d6'; ctx.shadowColor = '#fff4d6'; ctx.shadowBlur = lowFx ? 0 : 8; ctx.fillRect(px + len * 0.8 - 4, ty + vh * 0.62, 4, vh * 0.1); ctx.shadowBlur = 0;
    }
    ctx.restore();
  }
  function standsPaint(day, wet) {
    return (x, tw, th) => {
      const rnd = dragRng(7 + (day ? 1 : 0));
      /* roof */
      const roofH = Math.max(8, Math.min(34, th * 0.16));
      x.fillStyle = day ? '#2a2c31' : '#0d0d10'; x.fillRect(0, 0, tw, roofH);
      x.fillStyle = '#d9a441'; x.fillRect(0, roofH - 2, tw, 2);
      x.fillStyle = day ? 'rgba(255,255,255,.08)' : 'rgba(255,240,200,.06)'; x.fillRect(0, 0, tw, roofH * 0.35);
      x.font = 'italic 800 ' + Math.round(roofH * 0.62) + 'px Inter, system-ui, sans-serif'; x.textBaseline = 'middle';
      x.fillStyle = '#d9a441'; x.fillText('IM DRIVN', tw * 0.08, roofH * 0.55); x.fillStyle = day ? '#c9c9cf' : '#7a7a82'; x.fillText('DRAG', tw * 0.58, roofH * 0.55);
      /* seating bowl */
      const top = roofH, bot = th;
      const g = x.createLinearGradient(0, top, 0, bot);
      if (day) { g.addColorStop(0, '#3b3e46'); g.addColorStop(1, '#55585f'); } else { g.addColorStop(0, '#121216'); g.addColorStop(1, '#22222a'); }
      x.fillStyle = g; x.fillRect(0, top, tw, bot - top);
      /* columns */
      x.fillStyle = day ? '#202227' : '#08080a';
      for (let c = 0; c < tw; c += tw / 4) x.fillRect(c + 2, top, Math.max(3, tw * 0.008), bot - top);
      /* rows of fans */
      const rows = Math.max(5, Math.min(16, Math.round((bot - top) / 13)));
      const rh = (bot - top) / rows;
      const shirts = day ? ['#e5242b', '#f2f2f2', '#2f7bff', '#d9a441', '#19a34a', '#111114', '#ff8a1f', '#8e5bff'] : ['#7a1d20', '#8a8a90', '#1d4a99', '#a07a30', '#146b35', '#1a1a1e', '#9a5a1a', '#5a3aa0'];
      const skin = day ? ['#f1c7a0', '#d9a07a', '#a8714c', '#6b4429', '#ffdcb8'] : ['#9a7a62', '#86624a', '#6a4a34', '#44301f', '#a8886c'];
      for (let r = 0; r < rows; r++) {
        const y = top + r * rh;
        x.fillStyle = day ? 'rgba(0,0,0,.18)' : 'rgba(0,0,0,.35)'; x.fillRect(0, y + rh - 1.5, tw, 1.5);
        const sp = Math.max(4, rh * 0.62), sz = rh * (0.42 + r / rows * 0.18);
        for (let px = (r % 2) * sp * 0.5; px < tw; px += sp * (0.75 + rnd() * 0.6)) {
          if (rnd() < 0.12) continue;
          x.fillStyle = shirts[(rnd() * shirts.length) | 0]; x.fillRect(px, y + rh - sz * 0.9, sz * 0.9, sz * 0.75);
          x.fillStyle = skin[(rnd() * skin.length) | 0]; x.beginPath(); x.arc(px + sz * 0.45, y + rh - sz * 1.05, sz * 0.3, 0, Math.PI * 2); x.fill();
          if (rnd() < 0.06) { x.fillStyle = rnd() < 0.5 ? '#d9a441' : '#f2f2f2'; x.fillRect(px + sz * 0.7, y + rh - sz * 2.2, sz * 0.6, sz * 0.4); }
        }
      }
      /* front fascia */
      const fh = Math.max(5, Math.min(16, th * 0.07));
      x.fillStyle = '#050505'; x.fillRect(0, bot - fh, tw, fh);
      x.fillStyle = 'rgba(217,164,65,.9)'; x.font = '700 ' + Math.round(fh * 0.7) + 'px Inter, system-ui, sans-serif';
      x.fillText('IMDRIVN.COM.AU', tw * 0.3, bot - fh / 2 + 0.5);
      if (!day) { const lg = x.createLinearGradient(0, top, 0, bot); lg.addColorStop(0, 'rgba(255,230,170,.10)'); lg.addColorStop(1, 'rgba(255,230,170,0)'); x.fillStyle = lg; x.fillRect(0, top, tw, bot - top); }
    };
  }
  /* Industrial estate: corrugated warehouses, roller doors (some open and lit), stacked containers, a crowd at the fence */
  function estatePaint() {
    return (x, tw, th) => {
      const rnd = dragRng(77);
      /* tall phones only (upright, 768px and under): smaller unit signs that fit their text */
      const tallPh = typeof innerWidth === 'number' && innerWidth <= 768 && innerHeight > innerWidth * 1.25;
      const g = x.createLinearGradient(0, 0, 0, th); g.addColorStop(0, '#15120f'); g.addColorStop(1, '#2a221b'); x.fillStyle = g; x.fillRect(0, 0, tw, th);
      x.fillStyle = 'rgba(255,190,120,.05)'; for (let px = 0; px < tw; px += 3) x.fillRect(px, 0, 1, th);
      x.fillStyle = '#0b0a09'; x.fillRect(0, 0, tw, Math.max(3, th * 0.05)); x.fillStyle = 'rgba(255,170,90,.25)'; x.fillRect(0, Math.max(3, th * 0.05), tw, 1);
      const fenceTop = th * 0.6, ground = th;
      const cols = ['#7a2a1e', '#1f4a6b', '#2f5a2a', '#8a6a1e', '#5a5a60', '#6b3a5a'];
      let px = 6;
      const signs = ['UNIT 4', 'TYRES', 'IM DRIVN', 'UNIT 7', 'DYNO', 'PANEL'];
      let si = 0;
      while (px < tw - 20) {
        if (rnd() < 0.55) {
          /* roller door */
          const dw = Math.min(tw - px - 6, 46 + rnd() * 30), dh = th * (0.5 + rnd() * 0.12), dy = ground - dh;
          x.fillStyle = '#0c0b0a'; x.fillRect(px - 2, dy - 3, dw + 4, dh + 3);
          if (rnd() < 0.45) {
            const ig = x.createLinearGradient(0, dy, 0, ground); ig.addColorStop(0, 'rgba(255,196,110,.85)'); ig.addColorStop(1, 'rgba(160,90,40,.9)'); x.fillStyle = ig; x.fillRect(px, dy + dh * 0.22, dw, dh * 0.78);
            x.fillStyle = '#3b3530'; x.fillRect(px, dy, dw, dh * 0.22); for (let k = 1; k < 4; k++) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(px, dy + k * dh * 0.055, dw, 1); }
            x.fillStyle = 'rgba(20,14,10,.85)'; const cy = ground - dh * 0.2; x.beginPath(); x.moveTo(px + dw * 0.12, cy + dh * 0.12); x.lineTo(px + dw * 0.2, cy - dh * 0.05); x.lineTo(px + dw * 0.5, cy - dh * 0.1); x.lineTo(px + dw * 0.75, cy - dh * 0.02); x.lineTo(px + dw * 0.9, cy + dh * 0.04); x.lineTo(px + dw * 0.9, cy + dh * 0.12); x.closePath(); x.fill();
            x.fillStyle = 'rgba(255,200,120,.12)'; x.beginPath(); x.moveTo(px, ground); x.lineTo(px + dw, ground); x.lineTo(px + dw + 14, ground + 6); x.lineTo(px - 14, ground + 6); x.fill();
          } else {
            x.fillStyle = '#4a4440'; x.fillRect(px, dy, dw, dh); x.fillStyle = 'rgba(0,0,0,.4)'; for (let yy = dy + 3; yy < ground; yy += 3) x.fillRect(px, yy, dw, 1);
            x.fillStyle = 'rgba(255,170,90,.18)'; x.fillRect(px, dy, dw, dh * 0.3);
          }
          if (rnd() < 0.6) { const s = signs[si++ % signs.length], gold = s === 'IM DRIVN', sh = tallPh ? Math.max(7, Math.min(th * 0.08, 10)) : Math.max(7, th * 0.08); let sw = 30 + rnd() * 10; const sy = dy - sh - 4;
            if (tallPh) { x.font = (gold ? 'italic ' : '') + '800 ' + Math.round(sh * 0.62) + 'px Inter, system-ui, sans-serif'; sw = Math.min(dw, Math.max(sw * 0.8, x.measureText(s).width + 6)); }
            x.fillStyle = gold ? '#0a0a0a' : '#d8d2c4'; x.fillRect(px + (dw - sw) / 2, sy, sw, sh); if (gold) { x.strokeStyle = '#d9a441'; x.lineWidth = 1; x.strokeRect(px + (dw - sw) / 2, sy, sw, sh); }
            x.fillStyle = gold ? '#d9a441' : '#2a2622'; x.font = (gold ? 'italic ' : '') + '800 ' + Math.round(sh * 0.62) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, px + dw / 2, sy + sh / 2 + 0.5); x.textAlign = 'left'; }
          px += dw + 10 + rnd() * 14;
        } else {
          /* stacked shipping containers */
          const cw = Math.min(tw - px - 6, 50 + rnd() * 18), chh = th * 0.2, n = rnd() < 0.5 ? 2 : 3;
          for (let k = 0; k < n; k++) { const cy = ground - chh * (k + 1), off = k ? (rnd() - 0.5) * 8 : 0; x.fillStyle = cols[(rnd() * cols.length) | 0]; x.fillRect(px + off, cy, cw, chh - 1);
            x.fillStyle = 'rgba(0,0,0,.28)'; for (let r = px + off + 3; r < px + off + cw - 2; r += 3) x.fillRect(r, cy + 2, 1, chh - 5);
            x.fillStyle = 'rgba(255,180,100,.16)'; x.fillRect(px + off, cy, cw, 1.5); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(px + off + cw - 6, cy + 3, 1, chh - 7); x.fillRect(px + off + cw - 9, cy + 3, 1, chh - 7); }
          px += cw + 8 + rnd() * 10;
        }
      }
      /* crowd standing along the fence, lit from the street lights */
      for (let cx = 2; cx < tw; cx += 4 + rnd() * 9) { if (rnd() < 0.18) continue; const s = th * (0.13 + rnd() * 0.05), bx = cx, by = ground;
        x.fillStyle = rnd() < 0.5 ? '#14110e' : '#211a14'; x.fillRect(bx - s * 0.22, by - s * 0.78, s * 0.44, s * 0.78); x.beginPath(); x.arc(bx, by - s * 0.92, s * 0.16, 0, Math.PI * 2); x.fill();
        x.fillStyle = 'rgba(255,170,80,.35)'; x.fillRect(bx - s * 0.22, by - s * 0.78, s * 0.08, s * 0.6);
        if (rnd() < 0.12) { x.fillStyle = 'rgba(235,245,255,.9)'; x.fillRect(bx + s * 0.1, by - s * 1.12, s * 0.12, s * 0.16); } }
      /* chain link fence */
      x.strokeStyle = 'rgba(200,190,170,.16)'; x.lineWidth = 0.7; x.beginPath();
      for (let k = -th; k < tw; k += 6) { x.moveTo(k, ground); x.lineTo(k + (ground - fenceTop), fenceTop); x.moveTo(k + (ground - fenceTop), ground); x.lineTo(k, fenceTop); }
      x.stroke(); x.fillStyle = '#6a645c'; x.fillRect(0, fenceTop, tw, 1.5); for (let k = 0; k < tw; k += 40) x.fillRect(k, fenceTop, 2, ground - fenceTop);
    };
  }
  /* City night strip: shopfronts under neon signs, apartments above, a packed footpath behind steel barriers */
  /* city street front: three variants (signs in a different order each repeat), drawn as a back layer (shops) and a front layer
     (footpath crowd and barriers) so a tram or bus can pass between them */
  const CITY_SIGNS = [['IM DRIVN', '#d9a441'], ['KEBABS', '#ff3fa4'], ['TATTOO', '#3fe0ff'], ['24/7', '#7dff6a'], ['NOODLE BAR', '#ff7a3f'], ['PAWN', '#9b5cff'], ['CAR AUDIO', '#3fe0ff'], ['KARAOKE', '#ff3fa4'],
    ['PHO', '#7dff6a'], ['PIZZA', '#ff5a4f'], ['BARBER', '#3fe0ff'], ['GYM 24', '#ff7a3f'], ['TYRES', '#d9a441'], ['DUMPLINGS', '#ff3fa4'], ['LAUNDRY', '#9b5cff'], ['BOTTLE-O', '#7dff6a'], ['WRAPS', '#3fe0ff'], ['ARCADE', '#ff3fa4']];
  function citySigns(v) {
    const rnd = dragRng(131 + v * 17), a = CITY_SIGNS.slice(1);
    for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    a.splice(1 + v * 2, 0, CITY_SIGNS[0]); return a;
  }
  function cityTall() { return typeof innerWidth === 'number' && innerWidth <= 768 && innerHeight > innerWidth * 1.25; }
  function cityPaint(v, layer) {
    return (x, tw, th) => {
      const rnd = dragRng(91 + v * 7);
      const ground = th, band = Math.min(th * 0.13, 22), shopTop = Math.max(th * 0.3, th - Math.max(th * 0.62, 150));
      if (layer === 'front') { cityFront(x, tw, th, v); return; }
      const g = x.createLinearGradient(0, 0, 0, th); g.addColorStop(0, '#0d0b18'); g.addColorStop(1, '#1a1426'); x.fillStyle = g; x.fillRect(0, 0, tw, th);
      const signs = citySigns(v);
      let px = 4, si = 0;
      while (px < tw - 30) {
        const sw = Math.min(tw - px - 4, 62 + rnd() * 40), [s, c] = signs[si++ % signs.length];
        x.fillStyle = rnd() < 0.5 ? '#16122a' : '#1d1732'; x.fillRect(px, 0, sw, shopTop);
        for (let wy = 4; wy < shopTop - 6; wy += 8) for (let wx = px + 4; wx < px + sw - 7; wx += 9) { x.fillStyle = rnd() < 0.33 ? (rnd() < 0.8 ? 'rgba(255,214,150,.7)' : 'rgba(140,210,255,.7)') : 'rgba(0,0,0,.45)'; x.fillRect(wx, wy, 5, 4); }
        const lit = rnd() < 0.75;
        if (lit) { const ig = x.createLinearGradient(0, shopTop + band, 0, ground); ig.addColorStop(0, 'rgba(255,232,196,.6)'); ig.addColorStop(1, 'rgba(110,70,60,.65)'); x.fillStyle = ig; } else x.fillStyle = '#100d18';
        x.fillRect(px + 2, shopTop + band, sw - 4, ground - shopTop - band);
        x.fillStyle = 'rgba(0,0,0,.5)'; for (let k = 1; k < 3; k++) x.fillRect(px + 2 + k * (sw - 4) / 3, shopTop + band, 1.5, ground - shopTop - band);
        if (!lit) { x.fillStyle = 'rgba(80,80,100,.35)'; for (let yy = shopTop + band + 2; yy < ground; yy += 3) x.fillRect(px + 2, yy, sw - 4, 1); }
        x.fillStyle = '#0a0812'; x.fillRect(px, shopTop, sw, band);
        const fh = Math.max(7, band * 0.62); x.font = (s === 'IM DRIVN' ? 'italic ' : '') + '800 ' + Math.round(fh) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.shadowColor = c; x.shadowBlur = 10; x.fillStyle = c; x.fillText(s, px + sw / 2, shopTop + band / 2 + 0.5, sw - 8); x.shadowBlur = 0; x.textAlign = 'left';
        x.globalAlpha = 0.55; x.strokeStyle = c; x.lineWidth = 1; x.strokeRect(px + 1.5, shopTop + 1, sw - 3, band - 2);
        x.globalAlpha = 0.14; x.fillStyle = c; x.fillRect(px, ground - th * 0.1, sw, th * 0.1); x.globalAlpha = 1;
        px += sw + 3;
      }
    };
  }
  function cityFront(x, tw, th, v) {
      /* the footpath crowd: dark figures with neon rim light and the odd phone screen */
      const rnd = dragRng(301 + v * 5), ground = th, tall = cityTall(), gapMin = tall ? 7 : 4, gapVar = tall ? 13 : 8, skip = tall ? 0.32 : 0.15, sz = tall ? 0.11 : 0.14;
      const rims = ['rgba(255,63,164,.4)', 'rgba(63,224,255,.4)', 'rgba(217,164,65,.4)'];
      for (let cx = 2; cx < tw; cx += gapMin + rnd() * gapVar) { if (rnd() < skip) continue; const s = th * (sz + rnd() * 0.05), by = ground;
        x.fillStyle = rnd() < 0.5 ? '#0c0a12' : '#17121e'; x.fillRect(cx - s * 0.22, by - s * 0.78, s * 0.44, s * 0.78); x.beginPath(); x.arc(cx, by - s * 0.92, s * 0.16, 0, Math.PI * 2); x.fill();
        x.fillStyle = rims[(rnd() * 3) | 0]; x.fillRect(cx + s * 0.14, by - s * 0.78, s * 0.08, s * 0.6);
        if (rnd() < 0.14) { x.fillStyle = 'rgba(235,245,255,.9)'; x.fillRect(cx + s * 0.1, by - s * 1.12, s * 0.12, s * 0.16); } }
      /* steel crowd barriers */
      const bt = th * 0.84; x.fillStyle = 'rgba(190,200,220,.45)'; x.fillRect(0, bt, tw, 1.5); x.fillRect(0, ground - 2, tw, 1);
      x.fillStyle = 'rgba(190,200,220,.18)'; for (let k = 0; k < tw; k += 3) x.fillRect(k, bt, 0.8, ground - bt);
      x.fillStyle = 'rgba(190,200,220,.5)'; for (let k = 0; k < tw; k += 32) x.fillRect(k, bt - 1, 1.5, ground - bt + 1);
  }
  function palm(px, base, ph) {
    ctx.strokeStyle = '#1a1020'; ctx.fillStyle = '#1a1020'; ctx.lineWidth = Math.max(2, ph * 0.035); ctx.lineCap = 'round';
    const tx = px + ph * 0.12, ty = base - ph;
    ctx.beginPath(); ctx.moveTo(px, base); ctx.quadraticCurveTo(px + ph * 0.02, base - ph * 0.6, tx, ty); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, ph * 0.025);
    for (let k = 0; k < 7; k++) { const a = -Math.PI + k * Math.PI / 6 + 0.1, L = ph * (0.32 + (k % 2) * 0.08); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.6 - ph * 0.06, tx + Math.cos(a) * L, ty + Math.sin(a) * L * 0.5 + ph * 0.1); ctx.stroke(); }
  }
  function gum(px, base, ph) {
    ctx.strokeStyle = '#6b5a4a'; ctx.lineWidth = Math.max(2, ph * 0.04); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, base); ctx.lineTo(px + ph * 0.05, base - ph * 0.55); ctx.lineTo(px - ph * 0.12, base - ph * 0.8); ctx.moveTo(px + ph * 0.05, base - ph * 0.55); ctx.lineTo(px + ph * 0.2, base - ph * 0.85); ctx.stroke();
    ctx.fillStyle = 'rgba(92,110,72,.92)';
    for (const [ox, oy, r] of [[-0.12, -0.85, 0.16], [0.2, -0.88, 0.18], [0.04, -0.98, 0.17], [-0.02, -0.72, 0.12]]) { ctx.beginPath(); ctx.ellipse(px + ox * ph, base + oy * ph, r * ph * 1.3, r * ph * 0.8, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  /* far haze layer for the scenic strips: sunset towers fading into the glow, or distant blue ranges */
  /* a side on jet silhouette: x is the nose, s the length, facing left when dir is -1 */
  function jetShape(c, nx, ny, s, dir, col, lit) {
    const d = dir || 1, L = s, H = s * 0.11;
    c.save(); c.translate(nx, ny); c.scale(d, 1); c.fillStyle = col;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.03, -H * 0.9, L * 0.12, -H); c.lineTo(L * 0.86, -H * 0.9); c.lineTo(L * 0.98, -H * 3.2); c.lineTo(L * 1.04, -H * 3.2); c.lineTo(L * 1.0, -H * 0.4); c.lineTo(L * 0.9, H * 0.35); c.lineTo(L * 0.1, H * 0.5); c.quadraticCurveTo(L * 0.02, H * 0.45, 0, 0); c.fill();
    c.beginPath(); c.moveTo(L * 0.38, 0); c.lineTo(L * 0.62, H * 1.6); c.lineTo(L * 0.7, H * 1.6); c.lineTo(L * 0.56, 0); c.fill();
    c.fillRect(L * 0.44, H * 0.3, L * 0.1, H * 0.7);
    if (lit) { c.fillStyle = 'rgba(255,230,170,.85)'; for (let k = 0; k < 12; k++) c.fillRect(L * (0.16 + k * 0.055), -H * 0.45, Math.max(1, L * 0.018), Math.max(1, H * 0.3)); }
    c.restore();
  }
  /* airstrip stands: two arched hangars per tile with warm lit doors, a plane inside, utes and a crowd on the fence */
  /* salt lake stands: speed week pit row. Gazebos in team colours, a streamliner under one, caravans, utes with swags, fuel drums, flags and a crowd on the rope line */
  function saltPaint() {
    return (x, tw, th) => {
      const rnd = dragRng(73), gy = th, rope = gy - th * 0.12;
      /* far salt meeting the camp, bright and flat */
      const sg = x.createLinearGradient(0, th * 0.55, 0, gy); sg.addColorStop(0, 'rgba(236,240,245,0)'); sg.addColorStop(1, 'rgba(236,240,245,.95)'); x.fillStyle = sg; x.fillRect(0, th * 0.55, tw, th * 0.45);
      /* caravans and a timing trailer at the back */
      for (let px = 10; px < tw - 60; px += 120 + rnd() * 90) { const cw = 46 + rnd() * 20, chh = th * 0.16, cy = gy - th * 0.3; x.fillStyle = '#f4f4f2'; x.beginPath(); x.moveTo(px, cy); x.lineTo(px, cy - chh * 0.8); x.quadraticCurveTo(px + 2, cy - chh, px + 8, cy - chh); x.lineTo(px + cw - 6, cy - chh); x.quadraticCurveTo(px + cw, cy - chh, px + cw, cy - chh * 0.7); x.lineTo(px + cw, cy); x.closePath(); x.fill(); x.fillStyle = rnd() < 0.5 ? '#2f7bff' : '#d9a441'; x.fillRect(px, cy - chh * 0.42, cw, 2); x.fillStyle = 'rgba(40,60,90,.55)'; x.fillRect(px + cw * 0.2, cy - chh * 0.75, cw * 0.25, chh * 0.25); x.fillStyle = '#2a2a30'; x.beginPath(); x.arc(px + cw * 0.55, cy, 3, 0, Math.PI * 2); x.fill(); }
      /* gazebos: team colour canopies on thin legs, a car or the streamliner underneath */
      const cans = [['#e5242b', '#f2f2f2'], ['#2f7bff', '#f2f2f2'], ['#d9a441', '#111114'], ['#111114', '#d9a441'], ['#19a34a', '#f2f2f2']];
      let k = 0;
      for (let px = 6; px < tw - 70; px += 104 + rnd() * 40, k++) {
        const gw = 78 + rnd() * 16, gh = th * 0.34, top = gy - th * 0.12 - gh, c = cans[k % cans.length];
        x.fillStyle = 'rgba(60,70,90,.16)'; x.fillRect(px, gy - th * 0.13, gw, th * 0.03);
        x.fillStyle = '#9aa0a8'; x.fillRect(px + 2, top, 2, gh); x.fillRect(px + gw - 4, top, 2, gh);
        x.fillStyle = c[0]; x.beginPath(); x.moveTo(px - 4, top + 5); x.lineTo(px + gw / 2, top - 8); x.lineTo(px + gw + 4, top + 5); x.closePath(); x.fill(); x.fillRect(px - 4, top + 5, gw + 8, 6);
        x.fillStyle = c[1]; for (let s = 0; s < gw + 8; s += 10) x.fillRect(px - 4 + s, top + 11, 5, 3);
        if (k % cans.length === 2) { x.fillStyle = c[1]; x.font = 'italic 800 ' + Math.max(7, Math.round(th * 0.07)) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('IM DRIVN', px + gw / 2, top + 8); }
        const by = gy - th * 0.13;
        if (k % 3 === 1) { /* streamliner: a long white bullet with a fin and a tiny canopy */ x.fillStyle = '#f2f2f2'; x.beginPath(); x.ellipse(px + gw / 2, by - th * 0.05, gw * 0.48, th * 0.045, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = c[0]; x.fillRect(px + gw * 0.1, by - th * 0.055, gw * 0.8, 2); x.fillStyle = '#f2f2f2'; x.beginPath(); x.moveTo(px + gw * 0.08, by - th * 0.07); x.lineTo(px + gw * 0.02, by - th * 0.15); x.lineTo(px + gw * 0.2, by - th * 0.08); x.fill(); x.fillStyle = 'rgba(30,50,80,.8)'; x.beginPath(); x.ellipse(px + gw * 0.62, by - th * 0.085, gw * 0.07, th * 0.018, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#111'; x.font = '800 ' + Math.max(6, Math.round(th * 0.05)) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(String(100 + ((rnd() * 800) | 0)), px + gw * 0.4, by - th * 0.035); }
        else { x.fillStyle = ['#d9d9de', '#7a2a1e', '#141418', '#8a6a1e'][(rnd() * 4) | 0]; const cw = gw * 0.62, cx = px + (gw - cw) / 2, ch = th * 0.06; x.beginPath(); x.moveTo(cx, by); x.lineTo(cx, by - ch); x.lineTo(cx + cw * 0.3, by - ch * 1.7); x.lineTo(cx + cw * 0.65, by - ch * 1.7); x.lineTo(cx + cw * 0.85, by - ch); x.lineTo(cx + cw, by - ch * 0.8); x.lineTo(cx + cw, by); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(cx + cw * 0.2, by, ch * 0.45, 0, Math.PI * 2); x.arc(cx + cw * 0.8, by, ch * 0.45, 0, Math.PI * 2); x.fill(); }
        x.fillStyle = '#3b3f46'; x.beginPath(); x.ellipse(px + gw - 6, gy - th * 0.14, 4, 6, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#c0392b'; x.fillRect(px + gw - 9, gy - th * 0.2, 6, th * 0.06);
      }
      /* flags on poles */
      for (let px = 50; px < tw; px += 150 + rnd() * 60) { x.strokeStyle = '#8a9099'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, gy - th * 0.12); x.lineTo(px, gy - th * 0.72); x.stroke(); const fc = ['#e5242b', '#d9a441', '#2f7bff', '#f2f2f2'][(rnd() * 4) | 0]; x.fillStyle = fc; x.beginPath(); x.moveTo(px, gy - th * 0.72); x.quadraticCurveTo(px + 9, gy - th * 0.74, px + 18, gy - th * 0.69); x.lineTo(px + 18, gy - th * 0.62); x.quadraticCurveTo(px + 9, gy - th * 0.66, px, gy - th * 0.63); x.fill(); }
      /* crowd on the rope line in hats and shirts */
      const shirts = ['#d9a441', '#2f7bff', '#e5242b', '#f2f2f2', '#19a34a', '#8a5cff', '#ff8a1f', '#2a2a30'];
      for (let px = 2; px < tw; px += 7 + rnd() * 9) { if (rnd() < 0.3) continue; const ph = th * (0.12 + rnd() * 0.04), sh = shirts[(rnd() * shirts.length) | 0]; x.fillStyle = sh; x.fillRect(px, gy - ph * 0.62, 5, ph * 0.45); x.fillStyle = '#3a3330'; x.fillRect(px + 0.5, gy - ph * 0.17, 4, ph * 0.17); x.fillStyle = '#e0b090'; x.fillRect(px + 1, gy - ph * 0.8, 3, ph * 0.18); x.fillStyle = rnd() < 0.5 ? '#f2f2f2' : '#5a4a3a'; x.fillRect(px - 1, gy - ph * 0.83, 7, 1.6); }
      /* the rope line on star pickets */
      x.fillStyle = '#5a5f66'; for (let px = 0; px < tw; px += 32) x.fillRect(px, rope - 2, 2, gy - rope + 2);
      x.strokeStyle = '#ff7a1f'; x.lineWidth = 1.2; x.beginPath(); for (let px = 0; px < tw; px += 32) { x.moveTo(px, rope); x.quadraticCurveTo(px + 16, rope + 4, px + 32, rope); } x.stroke();
    };
  }
  let airNightNow = false;
  function airPaint() {
    return (x, tw, th) => {
      const night = airNightNow;
      const rnd = dragRng(41), gy = th;
      const tallPh = typeof innerWidth === 'number' && innerWidth <= 768 && innerHeight > innerWidth * 1.25;
      const hh = th * (tallPh ? 0.5 : 0.64);
      [[16, 268, 0], [338, 236, 1]].forEach(([hx, hw, k]) => {
        const top = gy - hh, shoulder = top + hh * 0.34;
        const bg = x.createLinearGradient(0, top - hh * 0.2, 0, gy); bg.addColorStop(0, night ? '#1d2034' : '#3a2f45'); bg.addColorStop(1, night ? '#0b0b12' : '#1a1620'); x.fillStyle = bg;
        x.beginPath(); x.moveTo(hx, gy); x.lineTo(hx, shoulder); x.quadraticCurveTo(hx + hw / 2, top - hh * 0.24, hx + hw, shoulder); x.lineTo(hx + hw, gy); x.closePath(); x.fill();
        x.save(); x.clip(); x.strokeStyle = 'rgba(255,190,140,.10)'; x.lineWidth = 1; for (let r = 1; r < 14; r++) { const rx = hx + hw * r / 14; x.beginPath(); x.moveTo(rx, top - hh * 0.3); x.lineTo(rx, gy); x.stroke(); } x.restore();
        x.strokeStyle = night ? 'rgba(150,175,255,.55)' : 'rgba(255,170,110,.7)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(hx, shoulder); x.quadraticCurveTo(hx + hw / 2, top - hh * 0.24, hx + hw, shoulder); x.stroke();
        const dw = hw * 0.66, dx = hx + (hw - dw) / 2, dh = hh * 0.6, dy = gy - dh;
        const ig = x.createLinearGradient(0, dy, 0, gy); ig.addColorStop(0, '#ffe3a8'); ig.addColorStop(0.6, '#e0a060'); ig.addColorStop(1, '#8a5530'); x.fillStyle = ig; x.fillRect(dx, dy, dw, dh);
        x.fillStyle = 'rgba(255,240,200,.9)'; for (let l = 0; l < 4; l++) x.fillRect(dx + dw * (0.12 + l * 0.25), dy + 2, dw * 0.08, 1.5);
        x.save(); x.beginPath(); x.rect(dx, dy, dw, dh); x.clip();
        if (k === 0) jetShape(x, dx + dw * 0.08, gy - dh * 0.32, dw * 1.1, 1, '#2a2430', true);
        else { /* a vintage taildragger: round cowl, high wing, prop blur */ const px0 = dx + dw * 0.18, py0 = gy - dh * 0.4, L = dw * 0.7; x.fillStyle = '#2a2430'; x.beginPath(); x.ellipse(px0 + L * 0.45, py0, L * 0.45, dh * 0.09, -0.08, 0, Math.PI * 2); x.fill(); x.fillRect(px0 + L * 0.2, py0 - dh * 0.2, L * 0.4, dh * 0.05); x.beginPath(); x.moveTo(px0 + L * 0.82, py0); x.lineTo(px0 + L * 0.95, py0 - dh * 0.22); x.lineTo(px0 + L, py0 - dh * 0.22); x.lineTo(px0 + L * 0.95, py0); x.fill(); x.fillRect(px0 + L * 0.2, py0, 2, dh * 0.28); x.beginPath(); x.arc(px0 + L * 0.21, py0 + dh * 0.3, dh * 0.07, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(42,36,48,.35)'; x.fillRect(px0 - 3, py0 - dh * 0.16, 3, dh * 0.32); }
        x.restore();
        if (night) { /* door floodlights: a lamp over each door corner, a cone of light down the apron */ [dx + dw * 0.1, dx + dw * 0.9].forEach(lx => { const cg = x.createLinearGradient(0, dy - 6, 0, gy); cg.addColorStop(0, 'rgba(255,236,190,.35)'); cg.addColorStop(1, 'rgba(255,236,190,0)'); x.fillStyle = cg; x.beginPath(); x.moveTo(lx - 2, dy - 6); x.lineTo(lx + 2, dy - 6); x.lineTo(lx + 22, gy); x.lineTo(lx - 22, gy); x.closePath(); x.fill(); x.fillStyle = '#fff4d8'; x.fillRect(lx - 3, dy - 8, 6, 3); }); }
        x.fillStyle = '#16121a'; x.fillRect(dx - 4, dy - 3, dw + 8, 4); x.fillRect(dx - 4, dy, 4, dh); x.fillRect(dx + dw, dy, 4, dh);
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = k === 0 ? '#d9a441' : 'rgba(242,242,242,.8)'; x.font = (k === 0 ? 'italic ' : '') + '800 ' + Math.max(8, Math.round(hh * 0.13)) + 'px Inter, system-ui, sans-serif';
        x.fillText(k === 0 ? 'IM DRIVN' : 'HANGAR 4', hx + hw / 2, top + hh * 0.2);
      });
      /* parked utes and cars nose to the fence, people on the fence */
      const fy = gy - th * 0.2, cols = ['#7a2a1e', '#1f4a6b', '#d9d9de', '#2f5a2a', '#141418', '#8a6a1e'];
      for (let px = 4; px < tw - 40; px += 70 + rnd() * 50) { const cw = 46 + rnd() * 14, ch = th * 0.09; x.fillStyle = cols[(rnd() * cols.length) | 0]; x.beginPath(); x.moveTo(px, gy - th * 0.02); x.lineTo(px, gy - ch); x.lineTo(px + cw * 0.25, gy - ch); x.lineTo(px + cw * 0.36, gy - ch * 1.7); x.lineTo(px + cw * 0.62, gy - ch * 1.7); x.lineTo(px + cw * 0.7, gy - ch); x.lineTo(px + cw, gy - ch * 0.9); x.lineTo(px + cw, gy - th * 0.02); x.fill(); x.fillStyle = 'rgba(255,190,140,.35)'; x.fillRect(px + cw * 0.36, gy - ch * 1.7, cw * 0.26, 1); x.fillStyle = '#0c0b0e'; x.beginPath(); x.arc(px + cw * 0.2, gy - th * 0.02, ch * 0.3, 0, Math.PI * 2); x.arc(px + cw * 0.8, gy - th * 0.02, ch * 0.3, 0, Math.PI * 2); x.fill(); }
      const shirts = ['#d9a441', '#2f7bff', '#e5242b', '#f2f2f2', '#19a34a', '#8a5cff', '#ff8a1f', '#2a2a30'], step = tallPh ? 11 : 8;
      for (let px = 2; px < tw; px += step + rnd() * step) { if (rnd() < 0.25) continue; const ph = th * (0.13 + rnd() * 0.04), sh = shirts[(rnd() * shirts.length) | 0]; x.fillStyle = sh; x.fillRect(px, gy - ph * 0.62, 5, ph * 0.5); x.fillStyle = '#1a1418'; x.fillRect(px + 0.5, gy - ph * 0.14, 4, ph * 0.14); x.fillStyle = '#c08a62'; x.beginPath(); x.arc(px + 2.5, gy - ph * 0.72, 2.6, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(255,180,120,.5)'; x.fillRect(px + 4, gy - ph * 0.62, 1, ph * 0.4); if (rnd() < 0.15) { x.fillStyle = '#e8e8ec'; x.fillRect(px + 4, gy - ph * 1.0, 1.4, ph * 0.3); } }
      x.strokeStyle = 'rgba(160,150,170,.45)'; x.lineWidth = 0.6; x.beginPath(); for (let px = 0; px < tw; px += 5) { x.moveTo(px, fy); x.lineTo(px + 5, gy); x.moveTo(px + 5, fy); x.lineTo(px, gy); } x.stroke();
      x.fillStyle = '#4a4450'; for (let px = 0; px < tw; px += 40) x.fillRect(px, fy - 2, 2, gy - fy + 2); x.fillRect(0, fy - 2, tw, 1.5);
    };
  }
  function hazePaint(sk) {
    return (x, tw, th) => {
      const rnd = dragRng(57);
      if (sk === 'salt') {
        /* low blue ranges across the lake, with a mirage: a faint upside down copy under the ground line */
        const base = th * 0.86;
        [[0.12, 'rgba(120,128,160,.55)', 1], [0.08, 'rgba(98,104,140,.7)', 3]].forEach(([amp, col, ph]) => { const ridge = px => base - th * amp * (0.5 + 0.5 * Math.sin(px / tw * Math.PI * 2 * 2 + ph)) - th * amp * 0.4 * Math.abs(Math.sin(px / tw * Math.PI * 2 * 7 + ph * 2));
          x.fillStyle = col; x.beginPath(); x.moveTo(0, base); for (let px = 0; px <= tw; px += 6) x.lineTo(px, ridge(px)); x.lineTo(tw, base); x.closePath(); x.fill();
          x.globalAlpha = 0.28; x.beginPath(); x.moveTo(0, base); for (let px = 0; px <= tw; px += 6) x.lineTo(px, base + (base - ridge(px)) * 0.55); x.lineTo(tw, base); x.closePath(); x.fill(); x.globalAlpha = 1; });
        x.fillStyle = 'rgba(235,240,246,.8)'; x.fillRect(0, base - 1, tw, 2);
        return;
      }
      if (sk === 'air') {
        /* the hinterland ranges going purple in the dusk */
        [[0.55, airNightNow ? 'rgba(26,30,58,.65)' : 'rgba(92,62,110,.55)', 0.22], [0.75, airNightNow ? 'rgba(16,18,38,.85)' : 'rgba(70,46,88,.75)', 0.15]].forEach(([base, col, amp]) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, th); for (let px = 0; px <= tw; px += 10) x.lineTo(px, th * base - Math.sin(px / tw * Math.PI * 2 * 2 + base * 7) * th * amp * 0.5 - Math.sin(px / tw * Math.PI * 2 * 5 + base) * th * amp * 0.2 - th * amp * 0.4); x.lineTo(tw, th); x.closePath(); x.fill(); });
        return;
      }
      if (sk === 'estate') {
        /* far warehouse roofline: sawtooth roofs, chimneys with red lights, a water tower, all in the sodium glow */
        x.fillStyle = 'rgba(58,40,30,.85)';
        for (let px = 0; px < tw; px += 40 + rnd() * 50) { const bw = 36 + rnd() * 50, bh = th * (0.25 + rnd() * 0.3), top = th - bh; x.fillRect(px, top, bw, bh); const n = Math.max(2, Math.round(bw / 12)); x.beginPath(); for (let k = 0; k < n; k++) { const a = px + k * bw / n; x.moveTo(a, top); x.lineTo(a + bw / n * 0.8, top - th * 0.07); x.lineTo(a + bw / n, top); } x.fill(); }
        for (let k = 0; k < 3; k++) { const cx = tw * (0.15 + k * 0.33) + rnd() * 30, ch = th * (0.6 + rnd() * 0.3); x.fillStyle = 'rgba(48,33,25,.9)'; x.fillRect(cx, th - ch, 5, ch); x.fillStyle = 'rgba(255,60,50,.95)'; x.fillRect(cx + 1, th - ch - 2, 3, 2); }
        const wx = tw * 0.66, wt = th * 0.2; x.fillStyle = 'rgba(52,36,27,.92)'; x.fillRect(wx - 9, wt, 18, th * 0.16); x.beginPath(); x.moveTo(wx - 11, wt); x.lineTo(wx, wt - th * 0.08); x.lineTo(wx + 11, wt); x.fill();
        x.strokeStyle = 'rgba(52,36,27,.92)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(wx - 7, wt + th * 0.16); x.lineTo(wx - 10, th); x.moveTo(wx + 7, wt + th * 0.16); x.lineTo(wx + 10, th); x.moveTo(wx - 9, th * 0.6); x.lineTo(wx + 9, th * 0.75); x.moveTo(wx + 9, th * 0.6); x.lineTo(wx - 9, th * 0.75); x.stroke();
        const gg = x.createLinearGradient(0, th * 0.4, 0, th); gg.addColorStop(0, 'rgba(255,150,70,0)'); gg.addColorStop(1, 'rgba(255,150,70,.22)'); x.fillStyle = gg; x.fillRect(0, th * 0.4, tw, th * 0.6);
        return;
      }
      if (sk === 'city') {
        /* far skyline: tall glass towers in the haze, a few lit floors, red lights on the tallest */
        for (let px = 0; px < tw; px += 8 + rnd() * 14) { const bh = th * (0.3 + rnd() * 0.62), bw = 10 + rnd() * 16, top = th - bh;
          x.fillStyle = 'rgba(42,30,84,.82)'; x.fillRect(px, top, bw, bh);
          for (let wy = top + 3; wy < th - 2; wy += 4) if (rnd() < 0.22) { x.fillStyle = rnd() < 0.7 ? 'rgba(170,190,255,.35)' : 'rgba(255,200,140,.4)'; x.fillRect(px + 2, wy, bw - 4, 1); }
          if (bh > th * 0.72) { x.fillStyle = 'rgba(255,60,60,.95)'; x.fillRect(px + bw / 2 - 1, top - 2, 2, 2); } }
        const gg = x.createLinearGradient(0, th * 0.4, 0, th); gg.addColorStop(0, 'rgba(255,60,170,0)'); gg.addColorStop(1, 'rgba(255,60,170,.2)'); x.fillStyle = gg; x.fillRect(0, th * 0.4, tw, th * 0.6);
        return;
      }
      if (sk === 'coast') {
        for (let px = 0; px < tw; px += 6 + rnd() * 12) { const bh = th * (0.18 + rnd() * 0.45) * (rnd() < 0.08 ? 1.5 : 1), bw = 6 + rnd() * 11; x.fillStyle = 'rgba(120,70,125,.55)'; x.fillRect(px, th - bh, bw, bh); if (rnd() < 0.5) { x.fillStyle = 'rgba(255,190,140,.25)'; x.fillRect(px, th - bh, 1.5, bh); } }
        const g = x.createLinearGradient(0, th * 0.5, 0, th); g.addColorStop(0, 'rgba(255,160,110,0)'); g.addColorStop(1, 'rgba(255,170,110,.35)'); x.fillStyle = g; x.fillRect(0, th * 0.5, tw, th * 0.5);
        return;
      }
      x.fillStyle = 'rgba(150,120,165,.85)'; x.beginPath(); x.moveTo(0, th);
      for (let px = 0; px <= tw; px += 15) x.lineTo(px, th * (0.62 - 0.16 * Math.sin(px / tw * Math.PI * 3) - rnd() * 0.08));
      x.lineTo(tw, th); x.closePath(); x.fill();
      x.fillStyle = 'rgba(178,120,112,.8)'; x.beginPath(); x.moveTo(0, th);
      for (let px = 0; px <= tw; px += 12) x.lineTo(px, th * (0.8 - 0.1 * Math.sin(px / tw * Math.PI * 5 + 1) - rnd() * 0.06));
      x.lineTo(tw, th); x.closePath(); x.fill();
    };
  }
  /* sky detail: lit cloud streaks and gulls at sunset, wispy cloud and a circling hawk over the outback */
  function skyDetail(w, h, top, cam, sk) {
    const t = (performance.now() / 1000) % 1000;
    for (let k = 0; k < 4; k++) {
      const cw = w * (0.18 + (k % 3) * 0.07), cx = ((k * w * 0.31 - cam * 0.012 + t * (lowFx ? 0 : 3)) % (w + cw) + w + cw) % (w + cw) - cw, cy = top * (0.18 + k * 0.13);
      const g = ctx.createLinearGradient(0, cy - 3, 0, cy + 4);
      if (sk === 'air' && airNightNow) { g.addColorStop(0, 'rgba(20,24,50,.5)'); g.addColorStop(1, 'rgba(60,60,100,.35)'); } else if (sk === 'coast' || sk === 'air') { g.addColorStop(0, 'rgba(120,60,120,.5)'); g.addColorStop(1, 'rgba(255,150,110,.65)'); } else if (sk === 'estate') { g.addColorStop(0, 'rgba(40,28,22,.5)'); g.addColorStop(1, 'rgba(150,90,50,.35)'); } else if (sk === 'city') { g.addColorStop(0, 'rgba(70,30,100,.45)'); g.addColorStop(1, 'rgba(255,90,180,.22)'); } else { g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,240,220,.12)'); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx + cw / 2, cy, cw / 2, Math.max(2, top * 0.03), 0, 0, Math.PI * 2); ctx.fill();
    }
    if (lowFx) return;
    if (sk === 'air' && airNightNow) {
      /* the airport beacon on the control tower: a beam sweeping round, green then white, on every far tile repeat */
      const nrH = top * 0.78, ty = top + h * 0.02 - nrH + nrH * 0.02, off = cam * 0.08, x0 = -(((off % 520) + 520) % 520);
      for (let bx = x0 + 260; bx < w + 300; bx += 520) { if (bx < -300) continue; const a = (t * 1.6) % (Math.PI * 2), on = Math.cos(a), col = Math.floor(t * 1.6 / Math.PI) % 2 ? '160,255,170' : '255,255,240';
        if (on > 0) { const L = w * 0.35 * on; const bg = ctx.createLinearGradient(bx, ty, bx + (Math.sin(a) > 0 ? L : -L), ty); bg.addColorStop(0, 'rgba(' + col + ',.22)'); bg.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(bx, ty); ctx.lineTo(bx + (Math.sin(a) > 0 ? L : -L), ty - L * 0.08); ctx.lineTo(bx + (Math.sin(a) > 0 ? L : -L), ty + L * 0.05); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = 'rgba(' + col + ',' + (0.4 + Math.max(0, on) * 0.6).toFixed(2) + ')'; ctx.fillRect(bx - 1.5, ty - 1.5, 3, 3); }
    }
    if (sk === 'air') {
      /* a jet climbing out over the far end every 24 seconds, landing lights and a strobe, and a light plane in the circuit */
      const cyc = t % 24, p = cyc / 24, jn = Math.floor(t / 24); if (jn !== jetLast) { if (jetLast >= 0 && you) jetRoar(); jetLast = jn; } if (p < 0.6) { const q = p / 0.6, jx = w * (1.05 - q * 1.3), jy = top * (0.95 - q * 0.75), s = Math.max(40, w * 0.07) * (0.6 + q * 0.5); ctx.save(); ctx.translate(jx, jy); ctx.rotate(0.12); jetShape(ctx, 0, 0, s, 1, 'rgba(24,18,34,.92)', false); ctx.restore(); ctx.fillStyle = 'rgba(255,250,220,.95)'; ctx.shadowColor = '#fff6d0'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(jx + 2, jy, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; if ((t * 1.3) % 1 < 0.12) { ctx.fillStyle = '#fff'; ctx.fillRect(jx + s * 0.97, jy - s * 0.35, 2.5, 2.5); } }
      const lx = ((t * 7) % (w + 80)) - 40, ly = top * 0.28 + Math.sin(t * 0.4) * 4, on = (t * 1.1) % 1 < 0.15; ctx.fillStyle = 'rgba(30,22,40,.85)'; ctx.fillRect(lx - 6, ly, 12, 1.6); ctx.fillRect(lx - 2, ly - 1, 6, 1); ctx.fillStyle = on ? 'rgba(255,70,70,.95)' : 'rgba(255,255,255,.5)'; ctx.fillRect(lx - 7, ly, 1.5, 1.5);
      return;
    }
    if (sk === 'city') {
      /* two searchlights sweeping over the towers and a plane on approach */
      for (let k = 0; k < 2; k++) { const a = Math.sin(t * 0.35 + k * 2.1) * 0.45 + (k ? 0.28 : -0.28), bx = w * (0.28 + k * 0.42) - cam * 0.02 % w, L = top * 1.3;
        ctx.save(); ctx.translate(bx, top); ctx.rotate(a); const bg = ctx.createLinearGradient(0, 0, 0, -L); bg.addColorStop(0, 'rgba(200,220,255,.16)'); bg.addColorStop(1, 'rgba(200,220,255,0)'); ctx.fillStyle = bg;
        ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.lineTo(L * 0.14, -L); ctx.lineTo(-L * 0.14, -L); ctx.closePath(); ctx.fill(); ctx.restore(); }
      const qx = w - ((t * 11) % (w + 60)) + 30, qy = top * 0.16, on = (t * 1.1) % 1 < 0.15; ctx.fillStyle = on ? 'rgba(80,255,120,.95)' : 'rgba(255,255,255,.6)'; ctx.fillRect(qx, qy, 2, 2);
      return;
    }
    if (sk === 'estate') { const px = ((t * 9) % (w + 60)) - 30, py = top * 0.22, on = (t * 1.2) % 1 < 0.15; ctx.fillStyle = on ? 'rgba(255,70,70,.95)' : 'rgba(255,255,255,.55)'; ctx.fillRect(px, py, 2, 2); if (on) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(px + 7, py, 1.5, 1.5); } return; }
    ctx.strokeStyle = sk === 'coast' ? 'rgba(40,20,50,.75)' : 'rgba(60,35,25,.7)'; ctx.lineWidth = 1.2;
    const n = sk === 'coast' ? 4 : 1;
    for (let k = 0; k < n; k++) {
      const bx = sk === 'coast' ? ((w * 0.55 + k * 23 + t * 14) % (w + 40)) - 20 : w * 0.7 + Math.cos(t * 0.5) * w * 0.06, by = sk === 'coast' ? top * (0.35 + (k % 2) * 0.12) + Math.sin(t * 2 + k) * 2 : top * 0.3 + Math.sin(t * 0.5) * top * 0.08;
      const fl = Math.sin(t * 8 + k) * 2, s = sk === 'coast' ? 4 : 6;
      ctx.beginPath(); ctx.moveTo(bx - s, by - fl); ctx.quadraticCurveTo(bx - s * 0.4, by - 2, bx, by); ctx.quadraticCurveTo(bx + s * 0.4, by - 2, bx + s, by - fl); ctx.stroke();
    }
  }
  function farPaint(day, wet, sk) {
    return (x, tw, th) => {
      const rnd = dragRng(31);
      if (sk === 'salt') {
        /* far start camp shimmering on the salt: a scaffold timing tower, white tents and tiny vehicles, all on a bright mirage line */
        x.fillStyle = 'rgba(225,232,240,.9)'; x.fillRect(0, th * 0.9, tw, th * 0.1);
        const tx = tw * 0.3; x.strokeStyle = 'rgba(90,96,110,.8)'; x.lineWidth = 1; for (let k = 0; k < 4; k++) { x.strokeRect(tx - 8, th * (0.42 + k * 0.12), 16, th * 0.12); x.beginPath(); x.moveTo(tx - 8, th * (0.42 + k * 0.12)); x.lineTo(tx + 8, th * (0.54 + k * 0.12)); x.stroke(); }
        x.fillStyle = 'rgba(80,86,100,.85)'; x.fillRect(tx - 11, th * 0.34, 22, th * 0.08); x.fillStyle = '#d9a441'; x.fillRect(tx - 11, th * 0.34, 22, 2);
        for (let px = 6; px < tw; px += 26 + rnd() * 30) { if (Math.abs(px - tx) < 20) continue; const r = rnd(); if (r < 0.45) { x.fillStyle = 'rgba(250,250,250,.95)'; x.beginPath(); x.moveTo(px, th * 0.9); x.lineTo(px + 7, th * 0.78); x.lineTo(px + 14, th * 0.9); x.fill(); } else if (r < 0.8) { x.fillStyle = ['rgba(60,64,80,.8)', 'rgba(170,60,50,.8)', 'rgba(40,90,160,.8)'][(rnd() * 3) | 0]; x.fillRect(px, th * 0.84, 12, th * 0.06); } else { x.fillStyle = 'rgba(240,240,240,.9)'; x.fillRect(px, th * 0.8, 18, th * 0.1); } }
        return;
      }
      if (sk === 'air') {
        /* the terminal, the control tower with its lit cab and beacon, a radar, fuel tanks and parked airliner tails */
        const col = airNightNow ? '#151726' : '#2b2234';
        x.fillStyle = col; x.fillRect(tw * 0.05, th * 0.72, tw * 0.38, th * 0.28); x.fillStyle = 'rgba(255,214,150,.8)'; for (let k = 0; k < 14; k++) if (rnd() < 0.7) x.fillRect(tw * 0.06 + k * tw * 0.026, th * 0.8, tw * 0.016, th * 0.05);
        const tx = tw * 0.5; x.fillStyle = col; x.fillRect(tx - 5, th * 0.2, 10, th * 0.8); x.beginPath(); x.moveTo(tx - 16, th * 0.2); x.lineTo(tx + 16, th * 0.2); x.lineTo(tx + 12, th * 0.06); x.lineTo(tx - 12, th * 0.06); x.fill();
        x.fillStyle = 'rgba(150,220,200,.75)'; x.beginPath(); x.moveTo(tx - 14, th * 0.18); x.lineTo(tx + 14, th * 0.18); x.lineTo(tx + 11, th * 0.09); x.lineTo(tx - 11, th * 0.09); x.fill(); x.fillStyle = col; x.fillRect(tx - 12, th * 0.035, 24, th * 0.03); x.fillRect(tx - 1, 0, 2, th * 0.04);
        const rx = tw * 0.64; x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.moveTo(rx, th); x.lineTo(rx, th * 0.55); x.stroke(); x.fillStyle = col; x.beginPath(); x.ellipse(rx, th * 0.52, 12, 4, -0.3, 0, Math.PI * 2); x.fill();
        for (let k = 0; k < 2; k++) { x.fillStyle = col; x.beginPath(); x.ellipse(tw * 0.74 + k * 26, th * 0.84, 11, 4, 0, 0, Math.PI * 2); x.fill(); x.fillRect(tw * 0.74 + k * 26 - 11, th * 0.84, 22, th * 0.16); }
        for (let k = 0; k < 3; k++) { const fx = tw * (0.86 + k * 0.05), fh = th * (0.38 + k * 0.05); x.fillStyle = col; x.beginPath(); x.moveTo(fx, th); x.lineTo(fx + 4, th - fh); x.lineTo(fx + 12, th - fh); x.lineTo(fx + 16, th); x.fill(); x.fillStyle = 'rgba(217,164,65,.5)'; x.fillRect(fx + 5, th - fh + 4, 6, 3); }
        return;
      }
      if (sk === 'estate') {
        /* nearer sheds with lit office windows, a gantry crane and power poles */
        for (let px = 0; px < tw; px += 60 + rnd() * 70) { const bw = 50 + rnd() * 60, bh = th * (0.3 + rnd() * 0.35), top = th - bh;
          x.fillStyle = '#1e1712'; x.beginPath(); x.moveTo(px, th); x.lineTo(px, top + 6); x.lineTo(px + bw / 2, top); x.lineTo(px + bw, top + 6); x.lineTo(px + bw, th); x.fill();
          x.fillStyle = 'rgba(255,170,90,.2)'; x.fillRect(px, top + 6, bw, 1);
          for (let k = 0; k < 4; k++) if (rnd() < 0.5) { x.fillStyle = 'rgba(255,214,150,.8)'; x.fillRect(px + 5 + k * (bw - 10) / 4, top + bh * 0.4, (bw - 10) / 4 - 4, 3); } }
        const cx0 = tw * 0.3, ct = th * 0.15; x.strokeStyle = '#2a1f17'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(cx0, th); x.lineTo(cx0, ct); x.moveTo(cx0 + 70, th); x.lineTo(cx0 + 70, ct); x.moveTo(cx0 - 10, ct); x.lineTo(cx0 + 80, ct); x.stroke();
        x.lineWidth = 1; x.beginPath(); for (let k = 0; k < 7; k++) { x.moveTo(cx0 + k * 12, ct); x.lineTo(cx0 + k * 12 + 6, ct + 6); } x.stroke(); x.fillStyle = '#d9a441'; x.fillRect(cx0 + 40, ct + 1, 8, 6);
        x.strokeStyle = '#241a14'; x.lineWidth = 1.5; for (let px = 20; px < tw; px += 130) { x.beginPath(); x.moveTo(px, th); x.lineTo(px, th * 0.1); x.moveTo(px - 8, th * 0.16); x.lineTo(px + 8, th * 0.16); x.stroke(); }
        x.strokeStyle = 'rgba(30,22,16,.8)'; x.lineWidth = 0.7; x.beginPath(); for (let px = 20; px < tw; px += 130) { x.moveTo(px - 8, th * 0.16); x.quadraticCurveTo(px + 57, th * 0.26, px + 122, th * 0.16); } x.stroke();
        return;
      }
      if (sk === 'city') {
        /* nearer towers: lit window grids, neon rooftop signs, a spire with a beacon */
        const neon = [['IM DRIVN', '#d9a441'], ['HOTEL', '#ff3fa4'], ['NOODLES', '#3fe0ff'], ['OPEN 24', '#9b5cff'], ['BAR', '#ff7a3f']];
        let ni = 0;
        for (let px = 0; px < tw - 10; px += 26 + rnd() * 30) { const bw = Math.min(tw - px - 2, 22 + rnd() * 26), bh = th * (0.32 + rnd() * 0.5), top = th - bh;
          x.fillStyle = '#120f22'; x.fillRect(px, top, bw, bh); x.fillStyle = 'rgba(120,140,255,.14)'; x.fillRect(px, top, 2, bh);
          for (let wy = top + 4; wy < th - 3; wy += 4) for (let wx = px + 3; wx < px + bw - 3; wx += 4) if (rnd() < 0.3) { x.fillStyle = rnd() < 0.8 ? 'rgba(255,220,160,.7)' : 'rgba(150,220,255,.75)'; x.fillRect(wx, wy, 2, 1.6); }
          if (bw > 32 && rnd() < 0.55 && top > th * 0.12) { const [s, c] = neon[ni++ % neon.length], fh = Math.max(6, Math.min(11, th * 0.08)); x.font = (s === 'IM DRIVN' ? 'italic ' : '') + '800 ' + Math.round(fh) + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.shadowColor = c; x.shadowBlur = 8; x.fillStyle = c; x.fillText(s, px + bw / 2, top - 1, bw - 2); x.shadowBlur = 0; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; }
        }
        const sp = tw * 0.62, sw2 = 18, st0 = th * 0.06; x.fillStyle = '#150f28'; x.beginPath(); x.moveTo(sp, th); x.lineTo(sp + 2, st0 + th * 0.12); x.lineTo(sp + sw2 / 2, st0); x.lineTo(sp + sw2 - 2, st0 + th * 0.12); x.lineTo(sp + sw2, th); x.fill();
        x.fillRect(sp + sw2 / 2 - 0.8, st0 - th * 0.06, 1.6, th * 0.06); x.fillStyle = 'rgba(63,224,255,.5)'; for (let yy = st0 + th * 0.14; yy < th; yy += 6) x.fillRect(sp + 3, yy, sw2 - 6, 1);
        x.fillStyle = 'rgba(255,70,70,.95)'; x.fillRect(sp + sw2 / 2 - 1, st0 - th * 0.07, 2, 2);
        return;
      }
      if (sk === 'coast') {
        /* beachfront towers: sun lit west faces, warm windows, balconies, one tall spire tower and a crane */
        for (let px = 0; px < tw; px += 10 + rnd() * 16) {
          const bh = th * (0.25 + rnd() * 0.5), bw = 9 + rnd() * 14, top = th - bh;
          x.fillStyle = '#2a1f3d'; x.fillRect(px, top, bw, bh);
          x.fillStyle = 'rgba(255,140,90,.32)'; x.fillRect(px, top, Math.max(1.5, bw * 0.22), bh);
          if (rnd() < 0.4) { x.fillStyle = '#2a1f3d'; x.fillRect(px + bw * 0.2, top - 3, bw * 0.6, 3); }
          for (let wy = top + 3; wy < th - 2; wy += 3.5) { if (rnd() < 0.18) { x.fillStyle = 'rgba(255,200,120,.75)'; x.fillRect(px + 2 + rnd() * (bw - 4), wy, 1.6, 1.4); } else if (rnd() < 0.25) { x.fillStyle = 'rgba(255,170,130,.12)'; x.fillRect(px + 1, wy, bw - 2, 0.8); } }
        }
        const sx0 = tw * 0.4, sw = 16, stop = th * 0.04;
        x.fillStyle = '#231a35'; x.beginPath(); x.moveTo(sx0, th); x.lineTo(sx0 + 1, stop + th * 0.1); x.quadraticCurveTo(sx0 + sw * 0.5, stop + th * 0.03, sx0 + sw - 1, stop + th * 0.1); x.lineTo(sx0 + sw, th); x.fill();
        x.fillRect(sx0 + sw * 0.5 - 0.8, stop - th * 0.04, 1.6, th * 0.08);
        x.fillStyle = 'rgba(255,150,100,.38)'; x.fillRect(sx0 + 1, stop + th * 0.1, 3, th);
        x.fillStyle = 'rgba(255,70,70,.9)'; x.fillRect(sx0 + sw * 0.5 - 1, stop - th * 0.05, 2, 2);
        for (let wy = stop + th * 0.14; wy < th; wy += 3) if (rnd() < 0.3) { x.fillStyle = 'rgba(255,210,140,.7)'; x.fillRect(sx0 + 3 + rnd() * (sw - 6), wy, 1.5, 1.3); }
        const cx0 = tw * 0.78, ctop = th * 0.18; x.strokeStyle = '#2a1f3d'; x.lineWidth = 1.4;
        x.beginPath(); x.moveTo(cx0, th); x.lineTo(cx0, ctop); x.moveTo(cx0 - 14, ctop + 2); x.lineTo(cx0 + 34, ctop + 2); x.moveTo(cx0, ctop - 6); x.lineTo(cx0 + 28, ctop + 2); x.moveTo(cx0 + 26, ctop + 2); x.lineTo(cx0 + 26, ctop + 16); x.stroke();
        x.fillStyle = 'rgba(255,200,120,.35)'; x.fillRect(0, th - 2, tw, 1);
        return;
      }
      if (sk === 'outback') {
        /* red mesas with strata and a sun lit face, a windmill, a water tank and scrub */
        for (let px = 0; px < tw; px += 70 + rnd() * 110) {
          const mw = 50 + rnd() * 120, mh = th * (0.22 + rnd() * 0.42), cap = 0.25 + rnd() * 0.12, L = px + mw * (0.12 + rnd() * 0.08), R = px + mw * (0.82 + rnd() * 0.06);
          const body = (x0, x1) => { x.beginPath(); x.moveTo(x0, th); x.quadraticCurveTo(L - mw * 0.02, th - mh * 0.45, L, th - mh * (1 - cap)); x.lineTo(L + mw * 0.05, th - mh); x.lineTo(R - mw * 0.05, th - mh); x.lineTo(R, th - mh * (1 - cap)); x.quadraticCurveTo(R + mw * 0.02, th - mh * 0.45, x1, th); x.fill(); };
          x.fillStyle = rnd() < 0.5 ? '#b5683a' : '#a95c33'; body(px, px + mw);
          x.fillStyle = 'rgba(255,190,120,.28)'; x.beginPath(); x.moveTo((L + R) / 2, th); x.lineTo((L + R) / 2 + mw * 0.08, th - mh); x.lineTo(R - mw * 0.05, th - mh); x.lineTo(R, th - mh * (1 - cap)); x.quadraticCurveTo(R + mw * 0.02, th - mh * 0.45, px + mw, th); x.fill();
          x.fillStyle = 'rgba(110,45,20,.5)'; for (let k = 0; k < 3; k++) x.fillRect(L + mw * 0.03, th - mh * (1 - cap * (0.3 + k * 0.3)), R - L - mw * 0.06, 1.3);
          x.fillStyle = 'rgba(80,30,15,.25)'; for (let k = 0; k < 4; k++) { const gx = L + (R - L) * (0.15 + rnd() * 0.7); x.fillRect(gx, th - mh * (1 - cap), 1, mh * (0.4 + rnd() * 0.4)); }
        }
        const wx = tw * 0.62, wt = th * 0.3; x.strokeStyle = '#4a2a1a'; x.lineWidth = 1.2;
        x.beginPath(); x.moveTo(wx - 4, th); x.lineTo(wx, wt); x.lineTo(wx + 4, th); x.moveTo(wx - 2.5, th * 0.7); x.lineTo(wx + 2.5, th * 0.7); x.stroke();
        for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; x.beginPath(); x.moveTo(wx, wt); x.lineTo(wx + Math.cos(a) * 7, wt + Math.sin(a) * 7); x.stroke(); }
        x.beginPath(); x.moveTo(wx, wt); x.lineTo(wx + 10, wt + 1); x.stroke();
        x.fillStyle = '#5a3524'; x.fillRect(tw * 0.2, th * 0.72, 12, th * 0.18); x.fillRect(tw * 0.2 + 1, th * 0.9, 2, th * 0.1); x.fillRect(tw * 0.2 + 9, th * 0.9, 2, th * 0.1);
        x.fillStyle = 'rgba(255,200,150,.25)'; x.fillRect(tw * 0.2, th * 0.72, 3, th * 0.18);
        x.fillStyle = '#9b4f2a'; x.fillRect(0, th * 0.86, tw, th * 0.14);
        x.fillStyle = '#6e5a3a'; for (let px = 0; px < tw; px += 6 + rnd() * 14) { const r = 1.5 + rnd() * 3; x.beginPath(); x.ellipse(px, th * 0.87, r * 1.6, r, 0, Math.PI, 0); x.fill(); }
        return;
      }
      x.fillStyle = day ? '#7f8a95' : '#0b0c10';
      x.beginPath(); x.moveTo(0, th);
      for (let px = 0; px <= tw; px += 20) x.lineTo(px, th * (0.35 + 0.25 * Math.sin(px / tw * Math.PI * 4) * 0.5 + rnd() * 0.15));
      x.lineTo(tw, th); x.closePath(); x.fill();
      x.fillStyle = day ? '#6a747e' : '#08090c';
      for (let px = 0; px < tw; px += 26 + rnd() * 30) { const bh = th * (0.3 + rnd() * 0.5); x.fillRect(px, th - bh, 14 + rnd() * 16, bh); if (!day && rnd() < 0.7) { x.fillStyle = 'rgba(217,164,65,.35)'; x.fillRect(px + 4, th - bh + 4, 2, 2); x.fillStyle = '#08090c'; } }
    };
  }
  function asphaltPaint(day, wet, sk) {
    return (x, tw, th) => {
      const rnd = dragRng(99);
      const base = sk === 'salt' ? '#dfe3e8' : sk === 'air' ? (airNightNow ? '#26252d' : '#34323a') : sk === 'city' ? '#131318' : sk === 'estate' ? '#1d1b19' : sk === 'outback' ? '#4a3d36' : sk === 'coast' ? '#24222a' : day ? '#3d3d42' : wet ? '#0e1116' : '#16161a';
      x.fillStyle = base; x.fillRect(0, 0, tw, th);
      for (let i = 0; i < tw * th / 22; i++) { const v = rnd(); x.fillStyle = v < 0.5 ? 'rgba(0,0,0,.22)' : day ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.05)'; x.fillRect(rnd() * tw, rnd() * th, 1 + (rnd() < 0.2), 1); }
      x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1;
      for (let i = 0; i < 3; i++) { let px = rnd() * tw, py = rnd() * th; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (rnd() - 0.3) * 18; py += (rnd() - 0.5) * 6; x.lineTo(px, py); } x.stroke(); }
      if (sk === 'estate') {
        /* patched street: tar patches, oil stains and a worn white edge line */
        for (let i = 0; i < 2; i++) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(rnd() * tw, rnd() * th, 20 + rnd() * 30, 8 + rnd() * 10); }
        for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(10,8,6,.35)'; x.beginPath(); x.ellipse(rnd() * tw, rnd() * th, 6 + rnd() * 10, 2 + rnd() * 3, 0, 0, Math.PI * 2); x.fill(); }
        x.fillStyle = 'rgba(120,90,60,.08)'; for (let i = 0; i < tw * th / 60; i++) x.fillRect(rnd() * tw, rnd() * th, 1, 1);
      }
      if (sk === 'salt') {
        /* salt crust: polygon ridges, a few darker wet patches and sparkle */
        x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < tw * th / 30; i++) x.fillRect(rnd() * tw, rnd() * th, 1, 1);
        x.strokeStyle = 'rgba(150,160,178,.45)'; x.lineWidth = 1;
        for (let cy = 0; cy < th + 20; cy += 22) for (let cx = (cy / 22) % 2 ? 0 : 14; cx < tw + 30; cx += 28) { const j = () => (rnd() - 0.5) * 6; x.beginPath(); x.moveTo(cx + j(), cy - 11 + j()); x.lineTo(cx + 13 + j(), cy - 5 + j()); x.lineTo(cx + 13 + j(), cy + 6 + j()); x.lineTo(cx + j(), cy + 11 + j()); x.lineTo(cx - 13 + j(), cy + 6 + j()); x.lineTo(cx - 13 + j(), cy - 5 + j()); x.closePath(); x.stroke(); }
        x.fillStyle = 'rgba(140,150,170,.12)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(rnd() * tw, rnd() * th, 18 + rnd() * 26, 5 + rnd() * 6, 0, 0, Math.PI * 2); x.fill(); }
      }
      if (sk === 'air') {
        /* grooved runway concrete: slab joints, rubber deposits and fine grooves */
        x.fillStyle = 'rgba(255,255,255,.035)'; for (let py = 0; py < th; py += 3) x.fillRect(0, py, tw, 1);
        x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 1.5, th); x.fillRect(tw / 2, 0, 1, th); x.fillRect(0, th * 0.5, tw, 1);
        x.fillStyle = 'rgba(10,8,12,.18)'; for (let i = 0; i < 5; i++) x.fillRect(rnd() * tw, th * (0.2 + rnd() * 0.6), 30 + rnd() * 40, 3 + rnd() * 4);
      }
      if (sk === 'city') {
        /* city tarmac: a manhole cover, patched trenches and a slick sheen */
        x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(rnd() * tw, 0, 10 + rnd() * 8, th);
        const mx = tw * 0.6, my = th * 0.5; x.fillStyle = '#1e1e24'; x.beginPath(); x.ellipse(mx, my, 7, 3.5, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = 'rgba(160,160,180,.25)'; x.lineWidth = 1; x.stroke();
        x.fillStyle = 'rgba(120,140,200,.05)'; for (let i = 0; i < tw * th / 50; i++) x.fillRect(rnd() * tw, rnd() * th, 1.5, 1);
      }
    };
  }
  function drawScene(w, h, trk, camX, scale, anchor, sx, day, wet) {
    /* tall portrait screens keep a car sized strip and give the extra height to the grandstands */
    const H = Math.min(h, w * 1.1), trackH = Math.min(h * 0.5, w * 0.75), wallH = Math.min(h * 0.1, Math.max(34, w * 0.09));
    const tTop = h - trackH, hz = tTop - wallH;
    const sk = trk.sky, an = sk === 'air' && !!trk.night, theme = (sk === 'coast' ? 'c' : sk === 'outback' ? 'o' : sk === 'estate' ? 'e' : sk === 'city' ? 'y' : sk === 'air' ? (an ? 'A' : 'a') : sk === 'salt' ? 's' : '') + (day ? 'd' : wet ? 'w' : 'n');
    airNightNow = an;
    /* sky */
    const sky = ctx.createLinearGradient(0, 0, 0, hz);
    if (sk === 'coast') { sky.addColorStop(0, '#1d1b4a'); sky.addColorStop(0.45, '#7a3b6e'); sky.addColorStop(0.8, '#f0744a'); sky.addColorStop(1, '#ffc06a'); }
    else if (an) { sky.addColorStop(0, '#02040c'); sky.addColorStop(0.5, '#08102a'); sky.addColorStop(0.85, '#18203f'); sky.addColorStop(1, '#3a2c4a'); }
    else if (sk === 'air') { sky.addColorStop(0, '#141d3d'); sky.addColorStop(0.42, '#4b3568'); sky.addColorStop(0.75, '#d9694a'); sky.addColorStop(1, '#ffbf73'); }
    else if (sk === 'city' && wet) { sky.addColorStop(0, '#06070d'); sky.addColorStop(0.5, '#171a2b'); sky.addColorStop(1, '#3b2546'); }
    else if (sk === 'city') { sky.addColorStop(0, '#04040c'); sky.addColorStop(0.55, '#1c1238'); sky.addColorStop(1, '#5c2160'); }
    else if (sk === 'estate') { sky.addColorStop(0, '#05050a'); sky.addColorStop(0.6, '#1a120e'); sky.addColorStop(1, '#4a2c16'); }
    else if (sk === 'salt') { sky.addColorStop(0, '#2f6fc4'); sky.addColorStop(0.55, '#86b9e8'); sky.addColorStop(0.9, '#dbe9f5'); sky.addColorStop(1, '#f2f6fa'); }
    else if (sk === 'outback') { sky.addColorStop(0, '#3d78b5'); sky.addColorStop(0.7, '#e9b77c'); sky.addColorStop(1, '#f3c98f'); }
    else if (day) { sky.addColorStop(0, '#4f7fae'); sky.addColorStop(1, '#d8c7a2'); } else if (wet) { sky.addColorStop(0, '#05070a'); sky.addColorStop(1, '#161c25'); } else { sky.addColorStop(0, '#020203'); sky.addColorStop(1, '#14141c'); }
    ctx.fillStyle = sky; ctx.fillRect(-4, -4, w + 8, hz + 8);
    if (sk === 'city' && wet) { /* low rain cloud lit pink from the city underneath */ const cg = ctx.createLinearGradient(0, 0, 0, hz * 0.5); cg.addColorStop(0, 'rgba(70,66,92,.55)'); cg.addColorStop(1, 'rgba(120,60,120,0)'); ctx.fillStyle = cg; ctx.fillRect(-4, -4, w + 8, hz * 0.5 + 4); }
    if (sk === 'coast') { const sr = Math.max(14, h * 0.05), sgx = w * 0.2 - camX * scale * 0.01, sgy = h * 0.075; const sg = ctx.createRadialGradient(sgx, sgy, sr * 0.2, sgx, sgy, sr * 4); sg.addColorStop(0, 'rgba(255,190,90,.75)'); sg.addColorStop(1, 'rgba(255,120,60,0)'); ctx.fillStyle = sg; ctx.fillRect(sgx - sr * 4, sgy - sr * 4, sr * 8, sr * 8); ctx.fillStyle = '#ffcf7a'; ctx.beginPath(); ctx.arc(sgx, sgy, sr, 0, Math.PI * 2); ctx.fill(); }
    if (an) { /* a high moon with a soft halo over the ranges */ const mx = w * 0.24 - camX * scale * 0.004, my = h * 0.05, mr = Math.max(7, h * 0.022); const mg = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 5); mg.addColorStop(0, 'rgba(200,215,255,.35)'); mg.addColorStop(1, 'rgba(200,215,255,0)'); ctx.fillStyle = mg; ctx.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10); ctx.fillStyle = '#e8ecf8'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(160,170,200,.35)'; ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.25, 0, Math.PI * 2); ctx.arc(mx + mr * 0.35, my + mr * 0.3, mr * 0.18, 0, Math.PI * 2); ctx.fill(); }
    else if (sk === 'air') { /* the sun sitting on the hangar roofs, a wide glow and a soft disc */ const sgx = w * 0.68 - camX * scale * 0.006, sgy = h * 0.17 * 0.98, sr = Math.max(16, h * 0.055); const sg = ctx.createRadialGradient(sgx, sgy, sr * 0.3, sgx, sgy, sr * 6); sg.addColorStop(0, 'rgba(255,214,140,.85)'); sg.addColorStop(0.3, 'rgba(255,150,90,.35)'); sg.addColorStop(1, 'rgba(255,110,70,0)'); ctx.fillStyle = sg; ctx.fillRect(sgx - sr * 6, sgy - sr * 6, sr * 12, sr * 12); ctx.fillStyle = 'rgba(255,236,190,.95)'; ctx.beginPath(); ctx.arc(sgx, sgy, sr, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(217,105,74,.35)'; for (let k = 0; k < 3; k++) ctx.fillRect(sgx - sr * 1.2, sgy - sr * 0.2 + k * sr * 0.3, sr * 2.4, Math.max(1, sr * 0.08)); }
    if (!day && !wet && sk !== 'coast' && sk !== 'city' && (sk !== 'air' || an)) { ctx.fillStyle = 'rgba(242,242,242,.55)'; for (let k = 0; k < 40; k++) { const x = ((k * 211.7 - camX * scale * 0.02) % w + w) % w, y = (k * 97.1) % (h * 0.1); ctx.fillRect(x, y, k % 7 ? 1 : 2, k % 7 ? 1 : 2); } }
    if (day) { ctx.fillStyle = sk === 'outback' ? 'rgba(255,226,160,.95)' : 'rgba(255,244,200,.9)'; ctx.shadowColor = '#fff4c8'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(w * 0.82, h * 0.06, Math.max(8, h * 0.035), 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
    /* far hills and town */
    /* the sunset and outback strips have lower stands so their skylines show: a hazy far layer, a near layer and sky detail */
    const scenic = sk === 'coast' || sk === 'outback' || sk === 'estate' || sk === 'city' || sk === 'air' || sk === 'salt', stTop = sk === 'estate' || sk === 'city' ? h * 0.15 : scenic ? h * 0.17 : h * 0.1;
    if (scenic) {
      skyDetail(w, h, stTop, camX * scale, sk);
      const hzH = stTop * 0.95, nrH = stTop * 0.78;
      if (!lowFx) tileRow(sceneTile('hz' + theme + Math.round(hzH), 600, hzH, hazePaint(sk)), 600, stTop + h * 0.015 - hzH, hzH, camX * scale * 0.035, w);
      tileRow(sceneTile('nr' + theme + Math.round(nrH), 520, nrH, farPaint(day, wet, sk)), 520, stTop + h * 0.02 - nrH, nrH, camX * scale * 0.08, w);
    } else {
      const farH = h * 0.12, farY = h * 0.03;
      tileRow(sceneTile('far' + theme + Math.round(farH), 520, farH, farPaint(day, wet, sk)), 520, farY, farH, camX * scale * 0.08, w);
    }
    /* light towers behind the stands */
    const towerP = 0.45, towerGap = 34;
    for (let i = -1; sk !== 'estate' && sk !== 'city' && sk !== 'air' && sk !== 'salt' && i < Math.ceil(w / (towerGap * scale * towerP)) + 2; i++) {
      const m = Math.floor(camX * towerP / towerGap) * towerGap + i * towerGap;
      const px = anchor + (m - camX * towerP) * scale;
      if (px < -40 || px > w + 40) continue;
      const topY = h * 0.015, poleH = hz - topY;
      ctx.fillStyle = day ? '#4a4e57' : '#1c1c22'; ctx.fillRect(px - 1.5, topY + 8, 3, poleH);
      const bw = Math.max(16, H * 0.05), bh = Math.max(6, H * 0.018);
      ctx.fillStyle = day ? '#5c616b' : '#26262c'; ctx.fillRect(px - bw / 2, topY, bw, bh);
      if (!day) {
        ctx.fillStyle = '#fff6dc'; ctx.shadowColor = '#fff3cf'; ctx.shadowBlur = 14;
        for (let k = 0; k < 4; k++) ctx.fillRect(px - bw / 2 + 2 + k * (bw - 4) / 4, topY + 1.5, (bw - 4) / 4 - 2, bh - 3);
        ctx.shadowBlur = 0;
        if (!lowFx) { const cone = ctx.createLinearGradient(0, topY, 0, tTop + (h - tTop) * 0.6); cone.addColorStop(0, 'rgba(255,243,207,.10)'); cone.addColorStop(1, 'rgba(255,243,207,0)');
        ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(px - bw / 2, topY + bh); ctx.lineTo(px + bw / 2, topY + bh); ctx.lineTo(px + bw * 3, h); ctx.lineTo(px - bw * 3, h); ctx.closePath(); ctx.fill(); }
      }
    }
    /* grandstands with the crowd */
    const stY = stTop, stH = hz - stY;
    if (sk === 'city') {
      const tall = cityTall() ? 't' : '', key = 'st' + theme + tall + Math.round(stH), off = camX * scale * 0.6;
      tileRowV(v => sceneTile(key + 'b' + v, 640, stH, cityPaint(v, 'back')), 640, stY, stH, off, w);
      cityTraffic(w, stY, stH, off);
      tileRowV(v => sceneTile(key + 'f' + v, 640, stH, cityPaint(v, 'front')), 640, stY, stH, off, w);
    } else tileRow(sceneTile('st' + theme + Math.round(stH), 640, stH, sk === 'estate' ? estatePaint() : sk === 'air' ? airPaint() : sk === 'salt' ? saltPaint() : standsPaint(day, wet)), 640, stY, stH, camX * scale * 0.6, w);
    if (sk === 'coast' || sk === 'outback') { const tint = ctx.createLinearGradient(0, stY, 0, hz); if (sk === 'coast') { tint.addColorStop(0, 'rgba(255,120,70,.22)'); tint.addColorStop(1, 'rgba(120,40,90,.12)'); } else { tint.addColorStop(0, 'rgba(230,140,70,.28)'); tint.addColorStop(1, 'rgba(160,70,30,.10)'); } ctx.fillStyle = tint; ctx.fillRect(0, stY, w, stH); }
    if (sk === 'coast') { const pg = 26, pp = 0.62; for (let i = -1; i < Math.ceil(w / (pg * scale * pp)) + 2; i++) { const m = Math.floor(camX * pp / pg) * pg + i * pg, px = anchor + (m - camX * pp) * scale + 20; if (px < -60 || px > w + 60) continue; palm(px, hz, Math.min(stH * 0.9, H * 0.3)); } }
    if (sk === 'salt' && !lowFx) { /* heat shimmer over the far salt: thin bright streaks wobbling along the horizon */ const t = performance.now() / 1000; ctx.fillStyle = 'rgba(255,255,255,.22)'; for (let k = 0; k < 14; k++) { const yy = stY + stH * (0.62 + (k % 5) * 0.07), xx = ((k * 173 + t * 22 - camX * scale * 0.3) % (w + 200) + w + 200) % (w + 200) - 100, ww = 60 + (k % 4) * 30; ctx.fillRect(xx, yy + Math.sin(t * 3 + k) * 1.5, ww, 1.2); } }
    if (sk === 'outback') { const pg = 70, pp = 0.62; for (let i = -1; i < Math.ceil(w / (pg * scale * pp)) + 2; i++) { const m = Math.floor(camX * pp / pg) * pg + i * pg, px = anchor + (m - camX * pp) * scale + 35; if (px < -60 || px > w + 60) continue; gum(px, hz, Math.min(stH * 0.7, H * 0.22)); } }
    /* crowd camera flashes near the finish at night */
    if (!day && !lowFx && you && you.dist > trk.dist * 0.7 && Math.random() < 0.5) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(Math.random() * w, stY + stH * (0.3 + Math.random() * 0.6), 2, 2); }
    /* scoreboard tower at the finish (in stand space, moves with the track) */
    const sbx = sx(trk.dist - 30) - Math.max(32, Math.min(54, H * 0.11)) * 3.7;
    if (sbx > -260 && sbx < w + 40) {
      const bh = Math.max(32, Math.min(54, H * 0.11)), bw = bh * 3.7, by = hz - bh - 2;
            ctx.fillStyle = '#050505'; ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2; ctx.fillRect(sbx, by, bw, bh); ctx.strokeRect(sbx, by, bw, bh);
      ctx.textBaseline = 'middle'; const f = Math.round(bh * 0.2);
      ctx.font = '800 ' + f + 'px Inter, system-ui, sans-serif'; ctx.fillStyle = '#d9a441'; ctx.textAlign = 'center'; ctx.fillText('IM DRIVN TIMING', sbx + bw / 2, by + bh * 0.18);
      const line = (c, y, label) => { ctx.textAlign = 'left'; ctx.fillStyle = '#9a9aa2'; ctx.font = '700 ' + Math.round(f * 0.8) + 'px Inter, system-ui, sans-serif'; ctx.fillText(label, sbx + 8, y); ctx.textAlign = 'right'; ctx.fillStyle = '#ff9c1a'; ctx.font = '700 ' + f + 'px ui-monospace, Menlo, monospace'; ctx.fillText(c && c.finished ? c.et.toFixed(3) + '  ' + Math.round(c.trap) : c && c.launched && !c.ghost ? Math.max(0, c.run).toFixed(2) + '   ' + Math.round(c.speed * 3.6) : '-.---  ---', sbx + bw - 8, y); };
      line(cpu, by + bh * 0.5, 'LANE 1'); line(you, by + bh * 0.8, 'LANE 2'); ctx.textAlign = 'left';
    }
    /* wall with signage and catch fence */
    const wg = ctx.createLinearGradient(0, hz, 0, tTop);
    if (sk === 'estate') { wg.addColorStop(0, '#5a5048'); wg.addColorStop(1, '#2e2924'); } else if (sk === 'city') { wg.addColorStop(0, '#2c2638'); wg.addColorStop(1, '#141019'); } else if (sk === 'air') { wg.addColorStop(0, '#3b3040'); wg.addColorStop(1, '#1c1820'); } else if (sk === 'salt') { wg.addColorStop(0, '#c8ced6'); wg.addColorStop(1, '#9aa2ad'); } else if (day) { wg.addColorStop(0, '#9a9aa0'); wg.addColorStop(1, '#6f6f76'); } else { wg.addColorStop(0, '#2a2a30'); wg.addColorStop(1, '#17171b'); }
    ctx.fillStyle = wg; ctx.fillRect(0, hz, w, wallH);
    ctx.fillStyle = day ? 'rgba(40,40,46,.6)' : 'rgba(80,80,90,.5)';
    for (let m = Math.floor((camX - anchor / scale) / 4) * 4; m < camX + w / scale; m += 4) { const x = sx(m); ctx.fillRect(x, hz - H * 0.05, 1.5, H * 0.05); }
    ctx.fillRect(0, hz - H * 0.05, w, 1); ctx.fillRect(0, hz - H * 0.025, w, 1);
    const panelW = 18;
    ctx.textBaseline = 'middle';
    if (sk === 'estate') {
      /* jersey barriers with hazard chevrons and stencilled tags */
      const bw = 6;
      for (let m = Math.floor((camX - anchor / scale) / bw) * bw - bw; m < camX + w / scale + bw; m += bw) {
        const x = sx(m), pw = bw * scale, k = ((m / bw) % 5 + 5) % 5;
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x, hz, 2, wallH);
        ctx.fillStyle = 'rgba(255,190,120,.10)'; ctx.fillRect(x + 2, hz + 1, pw - 2, wallH * 0.2);
        if (k === 0) { ctx.save(); ctx.beginPath(); ctx.rect(x + 4, hz + wallH * 0.3, Math.min(pw - 8, wallH * 1.6), wallH * 0.4); ctx.clip(); for (let s = -wallH; s < wallH * 2; s += wallH * 0.3) { ctx.fillStyle = '#e8b02a'; ctx.beginPath(); ctx.moveTo(x + 4 + s, hz + wallH * 0.7); ctx.lineTo(x + 4 + s + wallH * 0.15, hz + wallH * 0.7); ctx.lineTo(x + 4 + s + wallH * 0.55, hz + wallH * 0.3); ctx.lineTo(x + 4 + s + wallH * 0.4, hz + wallH * 0.3); ctx.fill(); } ctx.restore(); }
        else if (k === 2 || k === 4) { ctx.fillStyle = k === 2 ? 'rgba(217,164,65,.8)' : 'rgba(235,235,235,.55)'; ctx.font = (k === 2 ? 'italic ' : '') + '800 ' + Math.round(wallH * 0.3) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(k === 2 ? 'IM DRIVN' : 'NO STANDING', x + pw / 2, hz + wallH * 0.52); }
      }
      ctx.textAlign = 'left';
    }
    for (let m = Math.floor((camX - anchor / scale) / panelW) * panelW - panelW; sk !== 'estate' && m < camX + w / scale + panelW; m += panelW) {
      const x = sx(m), pw = panelW * scale - 6, kind = ((m / panelW) % 3 + 3) % 3;
      ctx.fillStyle = kind === 1 ? '#d9a441' : '#050505'; ctx.fillRect(x + 3, hz + wallH * 0.18, pw, wallH * 0.6);
      ctx.fillStyle = kind === 1 ? '#050505' : kind === 0 ? '#d9a441' : '#f2f2f2';
      ctx.font = (kind === 0 ? 'italic ' : '') + '800 ' + Math.round(wallH * 0.36) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(kind === 0 ? 'IM DRIVN' : kind === 1 ? 'BUY . SELL . DRIVE' : trk.dist > 500 ? '1/2 MILE' : '1/4 MILE', x + 3 + pw / 2, hz + wallH * 0.49);
    }
    if (sk === 'estate' || sk === 'city') {
      /* street lights along the kerb, moving with the track: orange sodium on the estate, cool white LED in the city */
      const lc = sk === 'city' ? ['#eef6ff', '#bfe0ff', '190,220,255'] : ['#ffb347', '#ff9a2a', '255,170,70'];
      const gap = 45, topY = stTop + (hz - stTop) * 0.05;
      for (let m = Math.floor((camX - anchor / scale) / gap) * gap - gap; m < camX + w / scale + gap; m += gap) {
        const px = sx(m + 12); if (px < -60 || px > w + 60) continue;
        ctx.fillStyle = '#2a2622'; ctx.fillRect(px - 1.5, topY, 3, tTop - topY);
        ctx.strokeStyle = '#2a2622'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px, topY + 2); ctx.quadraticCurveTo(px + 2, topY - 8, px + 20, topY - 6); ctx.stroke();
        ctx.fillStyle = lc[0]; ctx.shadowColor = lc[1]; ctx.shadowBlur = lowFx ? 0 : 18; ctx.beginPath(); ctx.ellipse(px + 22, topY - 4, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        if (!lowFx) { const cone = ctx.createLinearGradient(0, topY, 0, h); cone.addColorStop(0, 'rgba(' + lc[2] + ',.16)'); cone.addColorStop(1, 'rgba(' + lc[2] + ',0)'); ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(px + 16, topY - 2); ctx.lineTo(px + 28, topY - 2); ctx.lineTo(px + 22 + (h - topY) * 0.5, h); ctx.lineTo(px + 22 - (h - topY) * 0.5, h); ctx.closePath(); ctx.fill(); }
      }
    }
    if (sk === 'city') { ctx.fillStyle = '#ff3fa4'; ctx.shadowColor = '#ff3fa4'; ctx.shadowBlur = lowFx ? 0 : 10; ctx.fillRect(0, hz + 1, w, 2); ctx.fillStyle = '#3fe0ff'; ctx.shadowColor = '#3fe0ff'; ctx.fillRect(0, tTop - 6, w, 1.5); ctx.shadowBlur = 0; }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9a441'; ctx.fillRect(0, tTop - 3, w, 3);
    /* distance boards on the wall */
    DRAG_MARKS.forEach(mark => {
      if (mark.m > trk.dist + 0.5) return;
      const x = sx(mark.m); if (x < -80 || x > w + 80) return;
      const bw = Math.max(44, H * 0.13), bh = Math.max(16, H * 0.05), by = hz - H * 0.05 - bh;
      ctx.fillStyle = '#3a3a40'; ctx.fillRect(x - 1, by + bh, 3, hz - by - bh);
      ctx.fillStyle = mark.label === 'FINISH' ? '#d9a441' : '#050505'; ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.5;
      ctx.fillRect(x - bw / 2, by, bw, bh); ctx.strokeRect(x - bw / 2, by, bw, bh);
      ctx.fillStyle = mark.label === 'FINISH' ? '#050505' : '#f2f2f2'; ctx.font = '800 ' + Math.round(bh * 0.55) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(mark.label.toUpperCase(), x, by + bh / 2 + 0.5); ctx.textAlign = 'left';
    });
    /* track surface */
    const th = h - tTop;
    tileRow(sceneTile('as' + theme + Math.round(th), 256, th, asphaltPaint(day, wet, sk)), 256, tTop, th, camX * scale, w);
    if (sk === 'air') {
      /* runway: threshold piano keys and numbers at both ends, a dashed centreline and edge lights along both sides */
      const keys = (m0, len) => { const x0 = sx(m0), x1 = sx(m0 + len); if (x1 < -10 || x0 > w + 10) return; ctx.fillStyle = 'rgba(236,236,240,.42)'; for (let k = 0; k < 8; k++) ctx.fillRect(x0, tTop + th * (0.06 + k * 0.115), x1 - x0, th * 0.055); };
      if (an) { ctx.fillStyle = 'rgba(4,8,26,.38)'; ctx.fillRect(0, tTop, w, th); }
      keys(-78, 26); keys(trk.dist + 26, 26);
      if (an) {
        /* approach strobes: a run of flashes racing toward each threshold twice a second, beyond both ends */
        const ph = (performance.now() / 1000 * 2) % 1, strobe = (m0, dir) => { for (let k = 0; k < 11; k++) { const m = m0 + dir * k * 15, xx = sx(m); if (xx < -20 || xx > w + 20) continue; const lit = Math.abs(ph - (1 - k / 11)) < 0.06; ctx.fillStyle = lit ? '#ffffff' : 'rgba(255,250,230,.35)'; if (lit && !lowFx) { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 26; } ctx.beginPath(); ctx.arc(xx, tTop + th * 0.5, lit ? 4.5 : 2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; } };
        strobe(-100, -1); strobe(trk.dist + 80, 1);
      }
      const num = (m, t) => { const xx = sx(m); if (xx < -120 || xx > w + 120) return; ctx.save(); ctx.fillStyle = 'rgba(236,236,240,.38)'; ctx.font = '900 ' + Math.round(th * 0.4) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.translate(xx, tTop + th * 0.5); ctx.scale(1, 0.55); ctx.fillText(t, 0, 0); ctx.restore(); };
      num(-92, '36'); num(trk.dist + 66, '18');
      ctx.fillStyle = 'rgba(236,236,240,.28)'; for (let m = Math.floor((camX - anchor / scale) / 30) * 30; m < camX + w / scale + 30; m += 30) { const xx = sx(m); ctx.fillRect(xx, tTop + th * 0.5 - 1, 14 * scale, 2); }
      const lg = 15; for (let m = Math.floor((camX - anchor / scale) / lg) * lg - lg; m < camX + w / scale + lg; m += lg) { const xx = sx(m), end = m > trk.dist + 20, st = m < -40;
        const c = end ? '#ff4a3a' : st ? '#5cff8a' : '#fff1c9'; ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = lowFx ? 0 : an ? 24 : 14; ctx.beginPath(); ctx.arc(xx, tTop + 3, 2.6, 0, Math.PI * 2); ctx.arc(xx, h - 4, 3.4, 0, Math.PI * 2); ctx.fill(); if (!lowFx) { ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.ellipse(xx, tTop + 6, 10, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; } }
      ctx.shadowBlur = 0;
    }
    const laneA = tTop + th * 0.42, laneB = tTop + th * 0.9, mid = (laneA + laneB) / 2 - th * 0.06;
    /* concrete launch pad for the first 100 m with seams */
    const padA = sx(-30), padB = sx(100);
    if (padB > 0 && padA < w) {
      ctx.fillStyle = day ? 'rgba(200,200,205,.30)' : wet ? 'rgba(120,130,150,.16)' : 'rgba(150,150,160,.16)';
      ctx.fillRect(Math.max(0, padA), tTop, Math.min(w, padB) - Math.max(0, padA), th);
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      for (let m = -30; m <= 100; m += 5) { const x = sx(m); if (x > -2 && x < w + 2) ctx.fillRect(x, tTop, 1, th); }
    }
    /* rubbered in launch grooves, heavy at the line and fading by 200 m */
    const rubA = Math.max(-20, camX - anchor / scale - 2), rubB = Math.min(trk.dist + 60, camX + w / scale + 2);
    if (rubB > rubA) {
      const rg = ctx.createLinearGradient(sx(0), 0, sx(200), 0);
      rg.addColorStop(0, 'rgba(0,0,0,.72)'); rg.addColorStop(0.3, 'rgba(0,0,0,.45)'); rg.addColorStop(1, 'rgba(0,0,0,.16)');
      ctx.fillStyle = rg;
      [laneA, laneB].forEach(y => { const tw = Math.max(5, th * 0.07); ctx.fillRect(sx(rubA), y - tw * 1.6, (rubB - rubA) * scale, tw); ctx.fillRect(sx(rubA), y - tw * 0.4, (rubB - rubA) * scale, tw); });
    }
    /* expansion joints every 15 m past the pad */
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    for (let m = Math.max(105, Math.floor((camX - anchor / scale) / 15) * 15); m < camX + w / scale; m += 15) { const x = sx(m); ctx.fillRect(x, tTop + 4, 1.5, th - 8); }
    /* lane lines */
    ctx.fillStyle = sk === 'salt' ? 'rgba(20,24,32,.75)' : day ? 'rgba(255,255,255,.75)' : 'rgba(242,242,242,.55)';
    ctx.fillRect(0, tTop + 3, w, 2); ctx.fillRect(0, h - 4, w, 2);
    ctx.fillStyle = day ? 'rgba(245,190,40,.85)' : 'rgba(217,164,65,.7)'; ctx.fillRect(0, mid, w, 3);
    /* burnout box: wet sheen behind the line */
    const bbA = sx(-30), bbB = sx(-6), street = !!(race && dragIsStreet(race.kind)), rollR = !!(race && dragIsRoll(race.kind));
    if (!street && !rollR && bbB > 0 && bbA < w) {
      const sh = ctx.createLinearGradient(0, tTop, 0, h); sh.addColorStop(0, 'rgba(140,180,230,.16)'); sh.addColorStop(1, 'rgba(140,180,230,.05)');
      ctx.fillStyle = sh; ctx.fillRect(bbA, tTop + 5, bbB - bbA, th - 9);
      ctx.strokeStyle = 'rgba(242,242,242,.5)'; ctx.lineWidth = 2; ctx.strokeRect(bbA, tTop + 5, bbB - bbA, th - 9);
      ctx.fillStyle = 'rgba(242,242,242,.28)'; ctx.font = '800 ' + Math.round(th * 0.08) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('BURNOUT BOX', (bbA + bbB) / 2, mid + 2);
      ctx.fillStyle = 'rgba(217,164,65,.3)'; ctx.font = '800 ' + Math.round(th * 0.2) + 'px Inter, system-ui, sans-serif';
      ctx.fillText('1', (bbA + bbB) / 2, laneA - th * 0.14); ctx.fillText('2', (bbA + bbB) / 2, laneB - th * 0.14); ctx.textAlign = 'left';
    }
    /* live windsocks on the open tracks: orange and white bands on a pole at the wall. Calm hangs limp, 15 km/h flies flat.
       A headwind (race.wind > 0) blows back down the strip, so the sock points at the start line. */
    if (sk === 'salt' || sk === 'air') {
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      const wk = race ? race.wind || 0 : 4, str = Math.min(1, Math.abs(wk) / 15), dir = wk > 0 ? -1 : 1, tt = performance.now() / 1000;
      const poleH = Math.min(th * 0.7, Math.max(wallH * 2.6, h * 0.13)), sl = Math.max(18, poleH * 0.55);
      (sk === 'salt' ? [-6, 150, 330, 600] : [-6, 200]).forEach((d, n) => {
        const px = sx(d); if (px < -sl - 10 || px > w + sl + 10) return;
        const base = tTop + 2, top = base - poleH;
        ctx.fillStyle = an ? '#3a3a48' : '#77707e'; ctx.fillRect(px - 1.5, top, 3, poleH);
        ctx.fillStyle = '#d4d0d8'; ctx.beginPath(); ctx.arc(px, top + 3, 4, 0, Math.PI * 2); ctx.fill();
        /* angle from hanging straight down (0) to flying flat (pi/2), with a flutter that grows with the wind */
        const fl = lowFx ? 0 : Math.sin(tt * (4 + str * 7) + n * 1.7) * (0.05 + str * 0.09);
        const ang = (0.18 + str * 1.3) + fl, seg = 5, len = sl / seg;
        let x0 = px, y0 = top + 3;
        for (let k = 0; k < seg; k++) {
          const a2 = ang + (lowFx ? 0 : Math.sin(tt * (6 + str * 9) - k * 0.9 + n) * 0.06 * (k + 1) * (0.4 + str)) - (1 - str) * k * 0.08;
          const dx = Math.sin(a2) * len * dir, dy = Math.cos(a2) * len, r0 = (sl * 0.16) * (1 - k * 0.12), r1 = (sl * 0.16) * (1 - (k + 1) * 0.12);
          const nx = Math.cos(a2), ny = -Math.sin(a2) * dir;
          ctx.fillStyle = k % 2 ? (an ? '#c9c6d4' : '#f4f4f4') : (an ? '#c2541a' : '#ff6a13');
          ctx.beginPath(); ctx.moveTo(x0 + nx * r0, y0 + ny * r0 * dir * dir); ctx.lineTo(x0 + dx + nx * r1, y0 + dy + ny * r1); ctx.lineTo(x0 + dx - nx * r1, y0 + dy - ny * r1); ctx.lineTo(x0 - nx * r0, y0 - ny * r0); ctx.closePath(); ctx.fill();
          x0 += dx; y0 += dy;
        }
        if (an) { ctx.fillStyle = '#ff3b2f'; ctx.globalAlpha = 0.55 + 0.45 * Math.sin(tt * 3 + n); ctx.beginPath(); ctx.arc(px, top, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      });
      ctx.restore();
    }
    /* start line, staging beam posts and the tree on the wall side */
    const s0 = sx(0);
    if (rollR && s0 > -80 && s0 < w + 80) {
      /* roll race go line: a white line, orange cones on both edges and the starter's horn tower on the wall side */
      ctx.fillStyle = '#f2f2f2'; ctx.fillRect(s0 - 2, tTop + 4, 3, th);
      const cone = (x, y, s) => { ctx.fillStyle = '#ff6a13'; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.42, y); ctx.lineTo(x - s * 0.42, y); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#f2f2f2'; ctx.fillRect(x - s * 0.24, y - s * 0.55, s * 0.48, s * 0.14); ctx.fillStyle = '#1a1a1e'; ctx.fillRect(x - s * 0.55, y - s * 0.06, s * 1.1, s * 0.1); };
      const cs = Math.max(7, th * 0.075); cone(s0 - cs * 0.9, tTop + 6, cs); cone(s0 - cs * 0.9, h - 3, cs);
      const k = clock, tH = Math.min(wallH * 1.4, th * 0.55), px = s0 + 14, top = tTop + th * 0.04 - tH;
      ctx.fillStyle = '#2a2a30'; ctx.fillRect(px - 1.5, top, 3, tH + th * 0.04);
      const bw = Math.max(9, tH * 0.18), bh = bw * 2.9, bx = px - bw / 2, by = top - bh * 0.2;
      ctx.fillStyle = '#0b0b0d'; ctx.strokeStyle = '#3a3a40'; ctx.lineWidth = 1; ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      const g = !!(k && k.green), n1 = !!(k && k.now >= k.start && !g), n2 = !!(k && k.h2 && k.now >= k.h2 && !g);
      bulb(px, by + bh * 0.2, bw * 0.28, '#f5a300', n1); bulb(px, by + bh * 0.5, bw * 0.28, '#f5a300', n2); bulb(px, by + bh * 0.8, bw * 0.28, '#19d35a', g);
      /* the horn on top of the tower */
      ctx.fillStyle = '#c9ccd2'; const hy = by - bw * 0.5; ctx.beginPath(); ctx.moveTo(px - bw * 0.3, hy - bw * 0.14); ctx.lineTo(px + bw * 0.1, hy - bw * 0.14); ctx.lineTo(px + bw * 0.75, hy - bw * 0.45); ctx.lineTo(px + bw * 0.75, hy + bw * 0.45); ctx.lineTo(px + bw * 0.1, hy + bw * 0.14); ctx.lineTo(px - bw * 0.3, hy + bw * 0.14); ctx.closePath(); ctx.fill();
      if (k && race.hornT != null && k.now - race.hornT < 0.5) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5; for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(px + bw * 0.75, hy, bw * 0.4 * i, -0.6, 0.6); ctx.stroke(); } }
    } else if (street && s0 > -80 && s0 < w + 80) {
      ctx.fillStyle = '#f2f2f2'; ctx.fillRect(s0 - 2, tTop + 4, 3, th);
      const k = clock, st = !k ? 0 : k.green ? 2 : k.now >= k.start ? 1 : 0;
      flagger(s0 + th * 0.05, mid + th * 0.05, Math.min(th * 0.3, 96), st);
    } else if (s0 > -60 && s0 < w + 60) {
      ctx.fillStyle = '#f2f2f2'; ctx.fillRect(s0 - 2, tTop + 4, 3, th);
      ctx.fillStyle = '#d9a441'; [laneA, laneB].forEach(y => { ctx.fillRect(s0 + 6, y - th * 0.28, 4, th * 0.1); ctx.fillRect(s0 - 12, y - th * 0.28, 4, th * 0.1); });
      const bodyH = Math.min(wallH * 0.95, th * 0.4), tw2 = Math.max(8, bodyH * 0.24), tx = s0 + 16, ty = tTop + th * 0.06 - bodyH;
      ctx.fillStyle = '#2a2a30'; ctx.fillRect(tx + tw2 / 2 - 1.5, ty + bodyH, 3, th * 0.06);
      ctx.fillStyle = '#0b0b0d'; ctx.strokeStyle = '#3a3a40'; ctx.lineWidth = 1; ctx.fillRect(tx, ty, tw2, bodyH); ctx.strokeRect(tx, ty, tw2, bodyH);
      const k = clock, r0 = tw2 * 0.24, st = k ? k.start : 99, t = k ? k.now : 0, step = bodyH / 6;
      bulb(tx + tw2 / 2, ty + step * 0.6, r0 * 0.7, '#fff7d6', !!k);
      for (let i = 0; i < 3; i++) bulb(tx + tw2 / 2, ty + step * (1.6 + i), r0, '#f5a300', !!k && t >= st + (k.pro ? 0 : i * 0.5) && !k.green);
      bulb(tx + tw2 / 2, ty + step * 4.6, r0, '#19d35a', !!(k && k.green));
    }
    /* finish line: checkers across the track and a gantry */
    const fx = sx(trk.dist);
    if (fx > -200 && fx < w + 200) {
      const sq = Math.max(5, th * 0.035);
      for (let y = tTop, r = 0; y < h; y += sq, r++) for (let c = 0; c < 2; c++) { ctx.fillStyle = (r + c) % 2 ? '#f2f2f2' : '#050505'; ctx.fillRect(fx + c * sq, y, sq, sq); }
      const gh = H * 0.07, gy = hz - H * 0.13;
      ctx.fillStyle = '#2a2a30'; ctx.fillRect(fx - 3, gy, 5, tTop - gy); ctx.fillRect(fx + Math.max(90, H * 0.36), gy, 5, tTop - gy);
      ctx.fillStyle = '#050505'; ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2; const gw = Math.max(95, H * 0.37);
      ctx.fillRect(fx - 3, gy, gw, gh); ctx.strokeRect(fx - 3, gy, gw, gh);
      ctx.fillStyle = '#d9a441'; ctx.font = 'italic 800 ' + Math.round(gh * 0.55) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('FINISH', fx - 3 + gw / 2, gy + gh / 2 + 1); ctx.textAlign = 'left';
    }
    /* depth: soft shadow under the wall onto the track */
    const ds = ctx.createLinearGradient(0, tTop, 0, tTop + th * 0.12); ds.addColorStop(0, 'rgba(0,0,0,.45)'); ds.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ds; ctx.fillRect(0, tTop, w, th * 0.12);
    if ((sk === 'estate' || sk === 'city') && !lowFx) {
      const gap = 45, pc = sk === 'city' ? '190,220,255' : '255,165,70';
      for (let m = Math.floor((camX - anchor / scale) / gap) * gap - gap; m < camX + w / scale + gap; m += gap) {
        const px = sx(m + 12) + 22; if (px < -200 || px > w + 200) continue;
        const pr = Math.max(60, th * 0.9), pg = ctx.createRadialGradient(px, tTop + th * 0.55, 0, px, tTop + th * 0.55, pr); pg.addColorStop(0, 'rgba(' + pc + ',.20)'); pg.addColorStop(1, 'rgba(' + pc + ',0)');
        ctx.save(); ctx.translate(px, tTop + th * 0.55); ctx.scale(1.6, 0.5); ctx.translate(-px, -(tTop + th * 0.55)); ctx.fillStyle = pg; ctx.fillRect(px - pr, tTop + th * 0.55 - pr, pr * 2, pr * 2); ctx.restore();
      }
    }
    if (sk === 'city' && !lowFx) {
      /* neon from the shopfronts reflected in the slick tarmac */
      const cols = ['255,63,164', '63,224,255', '217,164,65', '155,92,255'], gap = wet ? 11.5 : 23, pp = 0.6;
      for (let i = -1; i < Math.ceil(w / (gap * scale * pp)) + 2; i++) { const m = Math.floor(camX * pp / gap) * gap + i * gap, px = anchor + (m - camX * pp) * scale + 30; if (px < -40 || px > w + 40) continue;
        const c = cols[((Math.round(m / gap) % 4) + 4) % 4], rl = wet ? th : th * 0.75, rg = ctx.createLinearGradient(0, tTop, 0, tTop + rl); rg.addColorStop(0, 'rgba(' + c + ',' + (wet ? '.42' : '.2') + ')'); if (wet) rg.addColorStop(0.55, 'rgba(' + c + ',.16)'); rg.addColorStop(1, 'rgba(' + c + ',0)'); ctx.fillStyle = rg;
        if (wet) { /* rain: long broken streaks that shimmer like the light is in the puddles */ const ph = performance.now() / 260 + i; for (let y = 0; y < rl; y += 7) { const wob = Math.sin(y * 0.21 + ph) * 3; ctx.fillRect(px - 7 + wob, tTop + y, 14 - Math.abs(wob), 5); } } else ctx.fillRect(px - 9, tTop, 18, th * 0.75); }
      if (wet) { /* puddles with rain rings and drops splashing on the tarmac */ const pt = performance.now() / 1000; ctx.strokeStyle = 'rgba(200,220,255,.28)'; ctx.lineWidth = 1;
        for (let k = 0; k < 26; k++) { const life = (pt * 1.4 + k * 0.137) % 1, x = ((k * 173.3 + Math.floor(pt * 1.4 + k * 0.137) * 61) % (w + 40)) - 20, y = tTop + 4 + ((k * 61.7) % Math.max(10, th - 8)); ctx.globalAlpha = 1 - life; ctx.beginPath(); ctx.ellipse(x, y, 1 + life * 9, 0.4 + life * 2.2, 0, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = 1; }
    }
    if (wet && sk !== 'city') {
      for (let i = -1; i < 7; i++) {
        const m = Math.floor(camX * towerP / towerGap) * towerGap + i * towerGap, px = anchor + (m - camX * towerP) * scale;
        const rg = ctx.createLinearGradient(0, tTop, 0, h); rg.addColorStop(0, 'rgba(255,243,207,.18)'); rg.addColorStop(1, 'rgba(255,243,207,0)');
        ctx.fillStyle = rg; ctx.fillRect(px - 6, tTop, 14, th);
      }
    }
    if (day) { ctx.strokeStyle = 'rgba(255,240,210,.07)'; ctx.lineWidth = 2; const ph = performance.now() / 400; for (let k = 0; k < 4; k++) { const y = tTop + 6 + k * 5; ctx.beginPath(); for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x / 40 + ph + k) * 1.5); ctx.stroke(); } }
    /* speed streaks on the surface */
    const v = you ? you.speed : 0;
    if (v > 15) {
      ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(0.14, v / 800) + ')'; ctx.lineWidth = 1;
      for (let i = 0; i < 12; i++) { const y = tTop + ((i * 53 + (camX * 7) % 53) % th); const x = ((i * 131 - camX * scale * 1.4) % w + w) % w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + v * 1.6, y); ctx.stroke(); }
    }
    return { hz, tTop, laneA, laneB, mid };
  }
  /* Drawing */
  const SHAPES = {
    hatch: { len: 4.2, ht: 1.45, wr: 0.32, body: [[0, .25], [0, .6], [.08, .95], [.55, 1], [.76, .62], [.97, .5], [1, .25]], win: [[.12, .88], [.52, .92], [.69, .63], [.12, .63]] },
    sedan: { len: 4.8, ht: 1.42, wr: 0.33, body: [[0, .3], [.02, .62], [.22, .66], [.35, .98], [.62, .98], [.78, .64], [.98, .55], [1, .3]], win: [[.27, .66], [.37, .92], [.6, .92], [.73, .66]] },
    suv: { len: 4.8, ht: 1.85, wr: 0.38, body: [[0, .25], [0, .9], [.05, 1], [.62, 1], [.78, .66], [.98, .58], [1, .25]], win: [[.06, .9], [.6, .92], [.73, .66], [.06, .66]] },
    ute: { len: 5.1, ht: 1.5, wr: 0.34, body: [[0, .25], [0, .62], [.45, .62], [.48, 1], [.66, 1], [.78, .64], [.98, .56], [1, .25]], win: [[.5, .92], [.64, .92], [.74, .66], [.5, .66]] },
    coupe: { len: 4.7, ht: 1.36, wr: 0.34, body: [[0, .3], [.02, .66], [.25, .7], [.42, 1], [.62, .98], [.8, .62], [.99, .5], [1, .3]], win: [[.33, .72], [.44, .94], [.6, .92], [.74, .66]] },
    super: { len: 4.5, ht: 1.15, wr: 0.34, body: [[0, .3], [.01, .72], [.3, .82], [.45, 1], [.6, .98], [.82, .55], [1, .38], [1, .25]], win: [[.4, .84], [.47, .95], [.59, .93], [.72, .64], [.45, .7]] }
  };
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }
  function drawCar(car, frontX, ground, scale, depth) {
    { const sp = drawSideCar(car, frontX, ground, scale, depth); if (sp) return sp; }
    const sh = SHAPES[car.spec.body] || SHAPES.sedan;
    const L = sh.len * scale * depth, H = sh.ht * scale * depth, wr = sh.wr * scale * depth;
    const x0 = frontX - L;
    const lift = car.launched && car.run < 0.6 && car.gear === 1 ? Math.min(1, car.run * 4) * (1 - car.run / 0.6) * 0.06 : 0;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.beginPath(); ctx.ellipse(x0 + L / 2, ground + 2, L * 0.55, Math.max(3, wr * 0.35), 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(x0, ground - wr * 0.25);
    ctx.rotate(-lift);
    const pt = p => [p[0] * L, -p[1] * H];
    const grad = ctx.createLinearGradient(0, -H, 0, 0);
    grad.addColorStop(0, shade(car.spec.color, 0.25)); grad.addColorStop(0.55, car.spec.color); grad.addColorStop(1, shade(car.spec.color, -0.45));
    ctx.fillStyle = grad;
    ctx.beginPath(); sh.body.forEach((p, i) => { const q = pt(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill();
    const liv = car.spec.livery;
    if (liv && liv !== 'none') {
      ctx.save();
      ctx.beginPath(); sh.body.forEach((p, i) => { const q = pt(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.clip();
      const dark = parseInt(car.spec.color.slice(1), 16) < 0x777777 ? 'rgba(242,242,242,.85)' : 'rgba(10,10,12,.85)';
      ctx.fillStyle = liv === 'flames' ? '#ff8a1f' : dark;
      if (liv === 'stripes') { ctx.fillRect(0, -H * 0.66, L, H * 0.07); ctx.fillRect(0, -H * 0.54, L, H * 0.07); }
      else if (liv === 'side') { ctx.fillRect(0, -H * 0.45, L, H * 0.09); }
      else if (liv === 'number') { ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.arc(L * 0.5, -H * 0.42, H * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#111'; ctx.font = '800 ' + Math.max(7, Math.round(H * 0.22)) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(car.num || 7), L * 0.5, -H * 0.41); ctx.textAlign = 'left'; }
      else if (liv === 'flames') { for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(L, -H * (0.32 + k * 0.06)); ctx.lineTo(L * (0.45 - k * 0.04), -H * (0.38 + k * 0.05)); ctx.lineTo(L * 0.8, -H * (0.3 + k * 0.05)); ctx.closePath(); ctx.fill(); ctx.fillStyle = k % 2 ? '#ff8a1f' : '#f5d000'; } }
      ctx.restore();
    }
    ctx.fillStyle = '#0b0d12';
    ctx.beginPath(); sh.win.forEach((p, i) => { const q = pt(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); const a = pt(sh.win[0]), b = pt(sh.win[1]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    const up = car.spec.ups || {};
    if ((up.turbo >= 3 || up.engine >= 4) && car.spec.body !== 'suv') {
      /* rear wing for built cars */
      const wy = -H * (car.spec.body === 'ute' ? 0.7 : 0.78), wx = L * 0.02;
      ctx.fillStyle = shade(car.spec.color, -0.55); ctx.fillRect(wx + L * 0.05, wy, Math.max(1.5, L * 0.012), H * 0.16);
      ctx.fillStyle = shade(car.spec.color, -0.3); ctx.fillRect(wx - L * 0.01, wy - H * 0.05, L * 0.14, Math.max(2, H * 0.06));
    }
    if (up.engine >= 3 && car.spec.body !== 'super') { ctx.fillStyle = shade(car.spec.color, -0.35); const hx = L * (car.spec.body === 'hatch' ? 0.8 : 0.82), hy = -H * (car.spec.body === 'suv' ? 0.6 : 0.62); ctx.fillRect(hx, hy - H * 0.05, L * 0.08, H * 0.05); }
    ctx.fillStyle = '#e5242b'; ctx.fillRect(-1, -H * 0.55, Math.max(2, L * 0.025), H * 0.12);
    ctx.fillStyle = '#fff6d8'; ctx.fillRect(L - Math.max(2, L * 0.03), -H * 0.45, Math.max(2, L * 0.03), H * 0.08);
    ctx.restore();
    const spin = car.dist / (sh.wr);
    const fat = (car.spec.ups && car.spec.ups.tyres >= 3) ? 1.1 : 1;
    [0.2, 0.8].forEach(fx => {
      const cx = x0 + fx * L, cy = ground - wr;
      ctx.fillStyle = '#080808'; ctx.beginPath(); ctx.arc(cx, cy, wr * (fx < 0.5 ? fat : 1), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9a9aa2'; ctx.beginPath(); ctx.arc(cx, cy, wr * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = Math.max(1, wr * 0.14);
      for (let i = 0; i < 5; i++) { const an = spin + i * Math.PI * 0.4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an) * wr * 0.58, cy + Math.sin(an) * wr * 0.58); ctx.stroke(); }
    });
    if (car.popT > 0) {
      const fl = car.popT * L * 0.5 * (0.7 + Math.random() * 0.5);
      const fg = ctx.createLinearGradient(x0, 0, x0 - fl, 0);
      fg.addColorStop(0, 'rgba(255,220,120,.95)'); fg.addColorStop(0.5, 'rgba(255,120,30,.8)'); fg.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(x0, ground - wr * 1.25); ctx.lineTo(x0 - fl, ground - wr * 1.0); ctx.lineTo(x0, ground - wr * 0.75); ctx.closePath(); ctx.fill();
    }
    if (car.nos > 0) {
      const fl = (0.6 + Math.random() * 0.5) * L * 0.28;
      const fg = ctx.createLinearGradient(x0, 0, x0 - fl, 0);
      fg.addColorStop(0, 'rgba(120,180,255,.95)'); fg.addColorStop(1, 'rgba(120,80,255,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(x0, ground - wr * 1.1); ctx.lineTo(x0 - fl, ground - wr * 0.9); ctx.lineTo(x0, ground - wr * 0.6); ctx.closePath(); ctx.fill();
    }
    return { x0, L, wr };
  }
  function puff(x, y, s, vx, c) { if (parts.length < 240) parts.push({ x, y, r: s, vx, vy: -s * (0.4 + Math.random() * 0.6), life: 1, c: c || '200,200,205' }); }
  function bulb(x, y, r, color, lit) {
    ctx.fillStyle = lit ? color : '#141416';
    if (lit) { ctx.shadowColor = color; ctx.shadowBlur = r * 2.2; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  function anchorOf(w) { return w * 0.42; }
  let camPush = 0;
  function draw(dt) {
    const snap = mode === 'done' && race && race.snap && you ? race.snap : null;
    if (!snap) return drawFrame(dt);
    const yd = you.dist, cd = cpu ? cpu.dist : 0;
    you.dist = snap.y; if (cpu) cpu.dist = snap.c;
    try { drawFrame(dt); } finally { you.dist = yd; if (cpu) cpu.dist = cd; }
  }
  function drawFrame(dt) {
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 280;
    const nowT = performance.now();
    if (lastDrawT && racing()) { const ft = nowT - lastDrawT; if (ft < 250) frameEma = frameEma * 0.96 + ft * 0.04; if (!lowFx && frameEma > 30) lowFx = true; }
    lastDrawT = nowT;
    const dpr = Math.min(lowFx ? 1.25 : 2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) { canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const trk = you ? you.track : curTrack();
    const scale = fullOn ? Math.max(14, Math.min(34, w / (w < 560 ? 19 : 30))) : Math.max(11, Math.min(26, w / 28));
    const lead = you ? you.dist : 0;
    const camX = lead;
    const camT = you && w <= 768 && SIDE_CHUTE[you.spec.id] && (you.finished || you.dist > trk.dist) ? w * 0.24 : 0;
    camPush = !camT ? 0 : mode === 'done' ? camT : camPush + (camT - camPush) * Math.min(1, (dt || 0.016) * 2.5);
    const anchor = anchorOf(w) + camPush;
    const sx = m => anchor + (m - camX) * scale;
    let jx = 0, jy = 0;
    if (shake > 0) { jx = (Math.random() - 0.5) * shake * 3; jy = (Math.random() - 0.5) * shake * 3; shake = Math.max(0, shake - dt * 2); }
    ctx.save(); ctx.translate(jx, jy);
    const day = trk.sky === 'day' || trk.sky === 'outback' || trk.sky === 'salt', wet = !!trk.wet;
    const scn = drawScene(w, h, trk, camX, scale, anchor, sx, day, wet);
    const hz = scn.hz, tTop = scn.tTop, laneA = scn.laneA, laneB = scn.laneB, mid = scn.mid;
    const hu = Math.min(h, w * 1.1); /* HUD sizing stays the same on tall portrait screens */
    /* cars */
    const depthA = 0.82;
    if (!cpu && !race && rivalFor(pick)) {
      const r = rivalFor(pick);
      const ghost = dragCar(dragTune(r.car, null), true);
      ctx.globalAlpha = 0.55; drawCar(ghost, sx(0), laneA, scale, depthA); ctx.globalAlpha = 1;
    }
    /* after dark: headlight beams on the track ahead of each car (drawn under the car), lamps and tail lights on top, brake lights when off the gas */
    const lit = !day, lampOf = (c, lane, dep) => { const sh = SHAPES[c.spec.body] || SHAPES.sedan, L = (SIDE_LEN[c.spec.id] || sh.len) * scale * dep, fx = sx(c.dist); return { fx, rx: fx - L, ly: lane - sh.ht * scale * dep * 0.4, L, dep }; };
    const beam = (c, lane, dep) => { if (!lit || !c || c.ghost) return; const q = lampOf(c, lane, dep); if (q.fx < -40 || q.rx > w + 40) return; const len = Math.min(w * 0.4, 15 * scale * dep), gb = ctx.createLinearGradient(q.fx, 0, q.fx + len, 0); gb.addColorStop(0, 'rgba(255,244,214,.2)'); gb.addColorStop(0.5, 'rgba(255,244,214,.07)'); gb.addColorStop(1, 'rgba(255,244,214,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gb; ctx.beginPath(); ctx.moveTo(q.fx - 2, q.ly); ctx.lineTo(q.fx + len, lane - 4 * dep - len * 0.06); ctx.lineTo(q.fx + len, lane + len * 0.05); ctx.lineTo(q.fx - 2, lane - 1); ctx.closePath(); ctx.fill(); ctx.restore(); };
    const lamps = (c, lane, dep, gasOn) => { if (!lit || !c || c.ghost) return; const q = lampOf(c, lane, dep); if (q.fx < -20 || q.rx > w + 20) return; const r = Math.max(1.6, q.L * 0.012), brake = c.finished || (c.launched && !gasOn) || (!c.launched && !c.roll && mode === 'stage');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const hg = ctx.createRadialGradient(q.fx - r, q.ly, 0, q.fx - r, q.ly, r * 6); hg.addColorStop(0, 'rgba(255,250,235,.95)'); hg.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = hg; ctx.fillRect(q.fx - r * 7, q.ly - r * 6, r * 12, r * 12);
      const tr = brake ? r * 7 : r * 4, tg = ctx.createRadialGradient(q.rx + r, q.ly - r, 0, q.rx + r, q.ly - r, tr); tg.addColorStop(0, brake ? 'rgba(255,40,40,.95)' : 'rgba(255,40,40,.6)'); tg.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = tg; ctx.fillRect(q.rx + r - tr, q.ly - r - tr, tr * 2, tr * 2); ctx.restore(); };
    const cpuGas = c => !!(c && c.launched && !c.finished && c.shifting <= 0);
    if (!lowFx) { beam(cpu, laneA, depthA); beam(you, laneB, 1); }
    if (cpu) {
      if (cpu.ghost) ctx.globalAlpha = 0.4;
      const g = drawCar(cpu, sx(cpu.dist), laneA, scale, depthA);
      ctx.globalAlpha = 1; lamps(cpu, laneA, depthA, cpuGas(cpu));
      ctx.globalAlpha = 1;
      if ((cpu.spin > 0 || (cpu.launched && cpu.run < 0.35)) && Math.random() < 0.7) puff(g.x0 + g.L * 0.2, laneA - 2, 4 + Math.random() * 4, -20);
      if (sx(cpu.dist) > w + 4) {
        ctx.fillStyle = '#f2f2f2'; ctx.font = '600 ' + Math.round(Math.max(11, hu * 0.045)) + 'px Inter, system-ui, sans-serif';
        const gap = '+' + Math.round(cpu.dist - you.dist) + ' m';
        ctx.textAlign = 'right'; ctx.fillText(cpu.name + ' ' + gap + ' ▶', w - 8, laneA - 14 * depthA - hu * 0.06); ctx.textAlign = 'left';
      } else if (you && sx(cpu.dist) < 0 && cpu.launched) {
        ctx.fillStyle = '#9a9aa2'; ctx.font = '600 ' + Math.round(Math.max(11, hu * 0.045)) + 'px Inter, system-ui, sans-serif';
        ctx.fillText('◀ ' + cpu.name + ' -' + Math.round(you.dist - cpu.dist) + ' m', 8, laneA - 14 * depthA - hu * 0.06);
      }
      /* ghost runs: live time gap to the ghost, green when you are ahead */
      if (cpu.ghost && you && you.launched && !you.finished && clock && clock.green) {
        const gdt = (cpu.dist - you.dist) / Math.max(5, you.speed || 0), txt = (gdt > 0 ? '+' : '-') + Math.abs(gdt).toFixed(2) + 's';
        const fs = Math.round(Math.max(12, hu * 0.05)), gx = Math.min(w - 50, Math.max(50, sx(Math.min(cpu.dist, you.dist + (w - anchor) / scale - 4)) - 30)), gy = laneA - 14 * depthA - hu * 0.13;
        ctx.font = '800 ' + fs + 'px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center';
        const tw = ctx.measureText(txt).width + 14; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(gx - tw / 2, gy - fs * 0.8, tw, fs * 1.3);
        ctx.fillStyle = gdt > 0 ? '#ff6b6b' : '#46d38a'; ctx.fillText(txt, gx, gy); ctx.textAlign = 'left';
      }
    }
    const car = you || dragCar(dragTune(garage.selected, garage.cars[garage.selected]), garage.trans === 'manual');
    const gy = drawCar(car, sx(car.dist), laneB, scale, 1);
    if (you) lamps(you, laneB, 1, !!(keys.gas || gasTouch) && you.shifting <= 0);
    if (!you || !you.launched) {
      ctx.font = '700 ' + Math.round(Math.max(10, hu * 0.036)) + 'px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      const r = cpu ? cpu.name : race ? '' : (rivalFor(pick) || {}).name || '';
      ctx.fillStyle = 'rgba(242,242,242,.75)'; ctx.fillText(r.toUpperCase(), sx(cpu ? cpu.dist : 0) - gy.L * 0.82 / 2, laneA - SHAPES[(cpu ? cpu.spec.body : 'sedan')].ht * scale * 0.82 - 12);
      ctx.fillStyle = '#d9a441'; ctx.fillText(race && race.kind === 'duel' ? (duel.p === 2 ? 'PLAYER 2' : 'PLAYER 1') : car.spec.plate || 'YOU', gy.x0 + gy.L / 2, laneB - (SHAPES[car.spec.body] || SHAPES.sedan).ht * scale - 12);
      ctx.textAlign = 'left';
    }
    if (you && (you.spin > 0 || (you.launched && you.run < 0.35)) && Math.random() < 0.9) puff(gy.x0 + gy.L * 0.2, laneB - 2, 5 + Math.random() * 6, -30, you.spec.smoke);
    const tyreX = (c, g) => g.rearX ? (c.spec.drive === 'fwd' ? g.frontX : g.rearX) : g.x0 + g.L * (c.spec.drive === 'fwd' ? 0.8 : 0.2);
    if (you && mode === 'burn' && (keys.gas || gasTouch)) for (let k = 0; k < (race && race.bo ? 5 : 3); k++) puff(tyreX(you, gy) + (Math.random() - 0.5) * 8, laneB - 3, 7 + Math.random() * 9, -70 - Math.random() * 60, you.spec.smoke);
    if (cpu && cpu.burning) { const cg = { x0: sx(cpu.dist) - (SHAPES[cpu.spec.body] || SHAPES.sedan).len * scale * depthA, L: (SHAPES[cpu.spec.body] || SHAPES.sedan).len * scale * depthA }; for (let k = 0; k < 2; k++) puff(tyreX(cpu, cg) + (Math.random() - 0.5) * 8, laneA - 3, 6 + Math.random() * 7, -60 - Math.random() * 50); }
    if (wet && you && you.speed > 6 && Math.random() < 0.8) puff(gy.x0 - 2, laneB - 2, 3 + Math.random() * 4, -10, '170,195,225');
    if (wet && cpu && !cpu.ghost && cpu.speed > 6 && sx(cpu.dist) > 0 && Math.random() < 0.6) puff(sx(cpu.dist) - (SHAPES[cpu.spec.body] || SHAPES.sedan).len * scale * depthA, laneA - 2, 3 + Math.random() * 3, -10, '170,195,225');
    if (trk.sky === 'salt' && !lowFx) { if (you && you.speed > 8 && Math.random() < 0.6) puff(gy.x0 - 2, laneB - 2, 2.5 + Math.random() * 3 + you.speed * 0.03, -14, '238,240,244'); if (cpu && !cpu.ghost && cpu.speed > 8 && sx(cpu.dist) > 0 && Math.random() < 0.45) puff(sx(cpu.dist) - (SHAPES[cpu.spec.body] || SHAPES.sedan).len * scale * depthA, laneA - 2, 2 + Math.random() * 2.5 + cpu.speed * 0.02, -14, '238,240,244'); }
    /* round 67: Bush bash runs throw a proper red dust trail off the back wheels, thicker with speed and hanging in the air behind */
    const bushDust = race && race.kind === 'club' && race.club === 'bush';
    if (trk.sky === 'outback' && bushDust && !lowFx) { const dust = (car, x, y, k) => { if (car && !car.ghost && car.speed > 3 && x > -40) for (let n = 0; n < 2; n++) if (Math.random() < 0.85 * k) puff(x - Math.random() * 6, y - 1 - Math.random() * 3, (3 + Math.random() * 4 + Math.min(car.speed, 90) * 0.07) * k, -8 - Math.random() * 18, Math.random() < 0.5 ? '186,74,36' : '204,104,58'); }; dust(you, gy.x0 + 4, laneB - 2, 1); if (cpu) dust(cpu, sx(cpu.dist) - (SHAPES[cpu.spec.body] || SHAPES.sedan).len * scale * depthA + 4, laneA - 2, 0.75); }
    else if (trk.sky === 'outback' && !lowFx) { if (you && you.speed > 8 && Math.random() < 0.45) puff(gy.x0 - 2, laneB - 2, 2 + Math.random() * 2.5, -12, '170,104,66'); if (cpu && !cpu.ghost && cpu.speed > 8 && sx(cpu.dist) > 0 && Math.random() < 0.35) puff(sx(cpu.dist) - (SHAPES[cpu.spec.body] || SHAPES.sedan).len * scale * depthA, laneA - 2, 2 + Math.random() * 2, -12, '170,104,66'); }
    if (you && !you.launched && you.rpm > you.spec.red * 0.8 && Math.random() < 0.3) puff(gy.ex || gy.x0, gy.ey || laneB - gy.wr, 3, -10);
    /* particles */
    parts.forEach(p => { p.x += (p.vx - (you ? you.speed * scale * 0.6 : 0)) * dt; p.y += p.vy * dt; p.r += 18 * dt; p.life -= dt * 0.9; });
    parts = parts.filter(p => p.life > 0);
    parts.forEach(p => { ctx.fillStyle = 'rgba(' + p.c + ',' + (p.life * 0.35).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); });
    if (wet) { ctx.strokeStyle = 'rgba(180,200,230,.28)'; ctx.lineWidth = 1; const ph = performance.now() / 1000; ctx.beginPath(); for (let k = 0; k < 70; k++) { const x = ((k * 97.3 + ph * 120 - (you ? you.speed : 0) * ph * 8) % (w + 40) + w + 40) % (w + 40) - 20, y = ((k * 53.7 + ph * 620) % (h + 40)) - 20; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); } ctx.stroke(); }
    ctx.restore();

    /* tree */
    const tr = Math.max(4, Math.min(fullOn ? Math.min(11, Math.max(8, w * 0.0085)) : 8, hu * 0.022));
    const treeX = w / 2;
    const yv = viewOf(you);
    const showTree = clock && (!yv.green || clock.now - yv.green < 2.5 || (cpu && viewOf(cpu) && !viewOf(cpu).green));
    if (race && dragIsRoll(race.kind) && (showTree || !clock)) {
      /* roll race: a horn panel in place of the tree, three lamps (horn one, horn two, go) and the horn pulsing on each blast */
      const pw = tr * 9, ph = tr * 15, k = clock, foul = you && you.foul && !(k && k.green);
      const st = !k ? 0 : foul ? 4 : k.green ? 3 : k.now >= k.h2 ? 2 : k.now >= k.start ? 1 : 0;
      ctx.fillStyle = 'rgba(10,10,12,.9)'; ctx.strokeStyle = st === 3 ? '#19d35a' : st === 4 ? '#e5242b' : st ? '#f5a300' : '#2a2a2e'; ctx.lineWidth = st ? 2 : 1;
      ctx.fillRect(treeX - pw / 2, 8, pw, ph); ctx.strokeRect(treeX - pw / 2, 8, pw, ph);
      const blast = k && race.hornT != null && k.now - race.hornT < (st === 3 ? 0.8 : 0.34), hx = treeX, hy = 8 + tr * 2.6;
      ctx.fillStyle = blast ? '#f2f2f2' : '#6b6b72';
      ctx.beginPath(); ctx.moveTo(hx - tr * 2.4, hy - tr * 0.5); ctx.lineTo(hx - tr * 0.6, hy - tr * 0.5); ctx.lineTo(hx + tr * 1.6, hy - tr * 1.5); ctx.lineTo(hx + tr * 1.6, hy + tr * 1.5); ctx.lineTo(hx - tr * 0.6, hy + tr * 0.5); ctx.lineTo(hx - tr * 2.4, hy + tr * 0.5); ctx.closePath(); ctx.fill();
      if (blast) { ctx.strokeStyle = 'rgba(242,242,242,.75)'; ctx.lineWidth = Math.max(1, tr * 0.25); const p = (k.now - race.hornT) / 0.34; for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(hx + tr * 1.6, hy, tr * (0.6 + i * 0.7 + (p % 1) * 0.6), -0.7, 0.7); ctx.stroke(); } }
      for (let i = 0; i < 3; i++) bulb(treeX, 8 + tr * (5.6 + i * 2.5), tr, i < 2 ? '#f5a300' : st === 4 ? '#e5242b' : '#19d35a', i < 2 ? st >= i + 1 && st < 3 : st >= 3);
      ctx.font = '800 ' + Math.round(tr * 1.4) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = st === 3 ? '#19d35a' : st === 4 ? '#e5242b' : st ? '#f5a300' : '#f2f2f2'; ctx.fillText(['ROLLING', 'HORN 1', 'HORN 2', 'GO', 'JUMPED'][st], treeX, 8 + ph - tr * 1.5); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    } else if (race && dragIsStreet(race.kind) && (showTree || !clock)) {
      /* street race: a flag panel in place of the tree */
      const pw = tr * 9, ph = tr * 15, k = clock, st = !k ? 0 : (you && you.foul) ? 3 : k.green ? 2 : k.now >= k.start ? 1 : 0;
      ctx.fillStyle = 'rgba(10,10,12,.9)'; ctx.strokeStyle = st === 2 ? '#19d35a' : st === 3 ? '#e5242b' : st === 1 ? '#f5a300' : '#2a2a2e'; ctx.lineWidth = st ? 2 : 1;
      ctx.fillRect(treeX - pw / 2, 8, pw, ph); ctx.strokeRect(treeX - pw / 2, 8, pw, ph);
      flagger(treeX - tr * 0.8, 8 + ph - tr * 3.2, ph * 0.55, Math.min(2, st));
      ctx.font = '800 ' + Math.round(tr * 1.5) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = ctx.strokeStyle === '#2a2a2e' ? '#f2f2f2' : ctx.strokeStyle; ctx.fillText(['READY', 'SET', 'GO', 'JUMPED'][st], treeX, 8 + ph - tr * 1.5); ctx.textAlign = 'left';
    } else if ((showTree || !clock) && !(race && race.bo)) {
      const tH = tr * 15;
      ctx.fillStyle = 'rgba(10,10,12,.9)'; ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = 1;
      ctx.fillRect(treeX - tr * 4, 8, tr * 8, tH); ctx.strokeRect(treeX - tr * 4, 8, tr * 8, tH);
      [[-1, cpu], [1, you]].forEach(([side, c]) => {
        const k = (c && viewOf(c)) || clock, t = k ? k.now : 0, st = k ? k.start : 99;
        const x = treeX + side * tr * 1.9;
        let y = 8 + tr * 1.6;
        bulb(x, y, tr * 0.6, '#fff7d6', true); y += tr * 1.6;
        bulb(x, y, tr * 0.6, '#fff7d6', !!k && t > 0.5); y += tr * 2.1;
        for (let i = 0; i < 3; i++) { bulb(x, y, tr, '#f5a300', !!k && t >= st + (k.pro ? 0 : i * 0.5) && (!k.green || t - k.green < 0.25)); y += tr * 2.4; }
        bulb(x, y, tr, '#19d35a', !!(k && k.green && !(c && c.foul))); y += tr * 2.4;
        bulb(x, y, tr, '#e5242b', !!(c && c.foul));
      });
    }
    /* progress */
    if (you) {
      const px0 = 10, px1 = treeX - tr * 6, py = h - 10;
      ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(px0, py, px1 - px0, 2);
      [[cpu, '#9a9aa2'], [you, '#d9a441']].forEach(([c, col]) => { if (!c) return; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px0 + (px1 - px0) * Math.min(1, c.dist / trk.dist), py + 1, 4, 0, Math.PI * 2); ctx.fill(); });
    }
    /* tach */
    const R = Math.max(34, Math.min(fullOn ? (w >= 1220 ? Math.min(78, Math.max(62, w * 0.055)) : Math.min(80, Math.max(62, w * 0.09))) : 66, hu * 0.19));
    const cx = w - R - 12, cy = R + 14;
    const max = car.spec.red + 1000;
    const ang = r => Math.PI * 0.8 + (r / max) * Math.PI * 1.4;
    ctx.fillStyle = 'rgba(5,5,6,.82)'; ctx.beginPath(); ctx.arc(cx, cy, R + 6, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(3, R * 0.1);
    ctx.strokeStyle = '#26262b'; ctx.beginPath(); ctx.arc(cx, cy, R, ang(0), ang(max)); ctx.stroke();
    if (!car.launched && !car.roll) { const sw = dragSweet(car.spec, car); ctx.strokeStyle = '#19a34a'; ctx.beginPath(); ctx.arc(cx, cy, R, ang(sw.lo), ang(sw.hi)); ctx.stroke(); }
    else if (car.manual && car.gear < car.spec.gears) {
      /* perfect shift window for this gear, from the analyzer shift points */
      const opt = car.spec.shiftOpt[car.gear - 1], wlo = opt - car.spec.red * 0.03, whi = Math.min(car.spec.red, opt + car.spec.red * 0.03);
      ctx.strokeStyle = 'rgba(217,164,65,.35)'; ctx.beginPath(); ctx.arc(cx, cy, R, ang(opt - car.spec.red * 0.09), ang(wlo)); ctx.stroke();
      ctx.strokeStyle = '#d9a441'; ctx.beginPath(); ctx.arc(cx, cy, R, ang(wlo), ang(whi)); ctx.stroke();
    }
    ctx.strokeStyle = '#e5242b'; ctx.beginPath(); ctx.arc(cx, cy, R, ang(car.spec.red), ang(max)); ctx.stroke();
    ctx.fillStyle = '#6b6b72'; ctx.font = '600 ' + Math.max(8, Math.round(R * 0.15)) + 'px Inter, system-ui, sans-serif'; ctx.textAlign = 'center';
    for (let r = 0; r <= max; r += 1000) { const an = ang(r); ctx.fillText(String(r / 1000), cx + Math.cos(an) * R * 0.74, cy + Math.sin(an) * R * 0.74 + 1); }
    ctx.textAlign = 'left';
    ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = Math.max(2, R * 0.05);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang(car.rpm)) * R * 0.92, cy + Math.sin(ang(car.rpm)) * R * 0.92); ctx.stroke();
    ctx.fillStyle = '#d9a441'; ctx.textAlign = 'center';
    ctx.font = '700 ' + Math.round(R * 0.5) + 'px Inter, system-ui, sans-serif';
    ctx.fillText(car.launched || car.roll ? String(car.gear) : 'N', cx, cy + R * 0.08);
    ctx.fillStyle = '#f2f2f2'; ctx.font = '600 ' + Math.round(R * 0.22) + 'px Inter, system-ui, sans-serif';
    ctx.fillText(Math.round(car.speed * 3.6) + ' km/h', cx, cy + R * 0.5);
    ctx.fillStyle = '#9a9aa2'; ctx.font = '500 ' + Math.round(R * 0.17) + 'px Inter, system-ui, sans-serif';
    ctx.fillText(car.manual ? 'MANUAL' : 'AUTO', cx, cy + R * 0.78);
    /* shift lights */
    const optR = car.launched && car.gear < car.spec.gears && car.spec.shiftOpt ? car.spec.shiftOpt[car.gear - 1] : car.spec.red * 0.985;
    const q = car.rpm / optR, inWin = car.launched && car.manual && car.gear < car.spec.gears && car.rpm >= optR - car.spec.red * 0.03;
    const steps = [0.8, 0.86, 0.91, 0.95, 0.975];
    const flash = (inWin || q >= 1.02) && Math.floor(performance.now() / 80) % 2;
    steps.forEach((s, i) => bulb(cx - R * 0.6 + i * R * 0.3, cy - R - 2 + (i === 0 || i === 4 ? 4 : i === 2 ? -2 : 0), Math.max(2.5, R * 0.07), inWin ? '#5aa9ff' : i < 2 ? '#19d35a' : i < 4 ? '#f5a300' : '#e5242b', car.launched && (inWin ? !flash : q >= s && !flash)));
    ctx.textAlign = 'left';
    /* clock and distance */
    if (yv && (yv.green || (mode === 'replay' && clock.green))) {
      const el = Math.max(0, mode === 'done' && you.finished ? you.cross : clock.now - yv.green);
      ctx.fillStyle = 'rgba(5,5,6,.75)'; const bw = Math.max(92, hu * 0.34), bh = Math.max(20, hu * 0.075);
      ctx.fillRect(10, 10, bw, bh);
      ctx.fillStyle = '#f2f2f2'; ctx.font = '700 ' + Math.round(bh * 0.55) + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
      ctx.fillText(el.toFixed(2) + 's  ' + Math.round(you.dist) + ' m', 16, 10 + bh / 2 + 1);
      /* bracket pace readout: lets you ease off before the stripe instead of breaking out */
      if (race && dragIsBracket(race.kind) && race.dialYou && you.launched && !you.finished && you.dist > trk.dist * 0.45 && you.speed > 5) {
        const eta = you.run + (trk.dist - you.dist) / you.speed, under = eta < race.dialYou;
        ctx.fillStyle = 'rgba(5,5,6,.75)'; ctx.fillRect(10, 12 + bh, Math.max(bw * 1.5, 190), bh * 0.85);
        ctx.fillStyle = under ? '#e5242b' : '#d9a441'; ctx.font = '700 ' + Math.round(bh * 0.42) + 'px Inter, system-ui, sans-serif';
        ctx.fillText('Dial ' + race.dialYou.toFixed(2) + '  pace ' + eta.toFixed(2) + (under ? '  ease off' : ''), 16, 12 + bh + bh * 0.43);
      }
    }
    /* tyre temperature from the burnout box, shown until the launch */
    let tyreR = 0;
    if (you && !you.launched && !you.roll && (mode === 'burn' || mode === 'roll' || (mode === 'stage' && !clock.green))) {
      const gw0 = Math.max(120, Math.min(220, w * 0.3)), gh = Math.max(10, hu * 0.03), gx = 12, gy0 = 12 + Math.max(12, hu * 0.045);
      ctx.fillStyle = '#9a9aa2'; ctx.font = '700 ' + Math.round(Math.max(10, hu * 0.036)) + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
      const boT = race && race.bo, hw = boT ? (you.heat < 0.6 ? 'Warming' : you.heat <= 1.15 ? 'Hot' : 'Popping') : tyreWord(you.heat);
      const gw = Math.max(gw0, ctx.measureText('TYRES  ' + hw.split(' ')[0].toUpperCase()).width + 14);
      ctx.fillStyle = 'rgba(5,5,6,.8)'; ctx.fillRect(gx - 6, 6, gw + 12, gy0 + gh + 10 - 6); ctx.fillStyle = '#9a9aa2'; tyreR = gx + gw + 6;
      ctx.fillText('TYRES', gx, 6 + (gy0 - 6) / 2 + 2);
      ctx.fillStyle = boT ? (you.heat < 0.6 ? '#d9a441' : you.heat <= 1.15 ? '#19d35a' : '#e5242b') : you.heat < 0.6 ? '#5b8cff' : you.heat <= 0.9 ? '#19d35a' : '#e5242b'; ctx.textAlign = 'right'; ctx.fillText(hw.split(' ')[0].toUpperCase(), gx + gw, 6 + (gy0 - 6) / 2 + 2); ctx.textAlign = 'left';
      const X = v => gx + gw * Math.min(1, v / 1.4);
      ctx.fillStyle = 'rgba(91,140,255,.35)'; ctx.fillRect(gx, gy0, X(0.6) - gx, gh);
      ctx.fillStyle = 'rgba(25,211,90,.45)'; ctx.fillRect(X(0.6), gy0, X(0.9) - X(0.6), gh);
      ctx.fillStyle = 'rgba(229,36,43,.4)'; ctx.fillRect(X(0.9), gy0, gx + gw - X(0.9), gh);
      ctx.fillStyle = '#f2f2f2'; ctx.fillRect(X(you.heat) - 2, gy0 - 3, 4, gh + 6);
    }
    /* street race: the cops turn up at the top end, red and blue flashing across the strip for a few seconds */
    if (race && race.cops && performance.now() - race.cops < 4500) {
      const ph = Math.floor((performance.now() - race.cops) / 220) % 2, g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, ph ? 'rgba(255,40,50,.32)' : 'rgba(40,90,255,.32)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, ph ? 'rgba(40,90,255,.32)' : 'rgba(255,40,50,.32)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    /* burnout contest: smoke haze over the strip, a rev meter with the gold smoke zone and the clock */
    if (race && race.bo && (mode === 'burn' || mode === 'done')) {
      const B = race.bo, sm = Math.min(1, B.smoke / 6.6);
      if (sm > 0) { ctx.fillStyle = 'rgba(' + (you.spec.smoke || '200,200,205') + ',' + (sm * (lowFx ? 0.25 : 0.4)).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h); }
      if (mode === 'burn') {
        let mw = Math.max(170, Math.min(340, w * 0.46)); const mh = Math.max(12, hu * 0.035), my = w <= 768 ? h * 0.3 : Math.max(12, hu * 0.04), r = you.rpm / you.spec.red;
        /* tablets only (769 to 1219px windows): keep at least 34px between the tyre gauge and the smoke meter */
        const tabW = typeof innerWidth === 'number' && innerWidth >= 769 && innerWidth <= 1219, lo = tyreR + 34 + 10, hi = w - 2 * R - 24 - 10, mx0 = (w - mw) / 2;
        if (tabW && tyreR && (mx0 < lo || mx0 + mw > hi)) mw = Math.max(150, Math.min(mw, hi - lo));
        let mx = tabW && tyreR && (mx0 < lo || mx0 + mw > hi) ? lo + Math.max(0, (hi - lo - mw) / 2) : mx0;
        /* phones sideways only: small phones (667px) put the meter under the rev counter, so slide it left of the dial */
        const phLand = !tabW && window.matchMedia && window.matchMedia('(max-height:500px) and (orientation:landscape) and (pointer:coarse)').matches;
        const phHi = hi - 16; if (phLand && mx + mw > phHi) { mx = Math.max(12, phHi - mw); if (mx + mw > phHi) mw = Math.max(120, phHi - mx); }
        ctx.fillStyle = 'rgba(5,5,6,.82)'; ctx.fillRect(mx - 10, my - 8, mw + 20, mh * 3.4);
        ctx.fillStyle = '#2a2a30'; ctx.fillRect(mx, my + mh * 1.3, mw, mh);
        ctx.fillStyle = 'rgba(217,164,65,.75)'; ctx.fillRect(mx + mw * 0.66, my + mh * 1.3, mw * 0.24, mh);
        ctx.fillStyle = 'rgba(229,36,43,.8)'; ctx.fillRect(mx + mw * 0.97, my + mh * 1.3, mw * 0.03, mh);
        ctx.fillStyle = B.onLim ? '#e5242b' : r >= 0.66 && r <= 0.9 ? '#fff6dc' : '#9a9aa2'; ctx.fillRect(mx + mw * Math.min(1, r) - 2, my + mh * 1.05, 4, mh * 1.5);
        ctx.font = '800 ' + Math.round(mh * 0.95) + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#d9a441'; ctx.textAlign = 'left'; ctx.fillText('SMOKE ' + Math.round(sm * 100) + '%', mx, my + mh * 0.45);
        ctx.textAlign = 'right'; ctx.fillStyle = '#f2f2f2'; ctx.fillText(Math.max(0, 9 - B.t).toFixed(1) + 's', mx + mw, my + mh * 0.45);
        if (race.battle && race.foe) {
          /* the boss's smoke builds toward the final score; the number stays hidden until the judges read it out */
          const fk = Math.min(1, B.t / 8.6) * Math.min(1, race.foe / 27), by2 = my + mh * 3.4;
          ctx.fillStyle = 'rgba(5,5,6,.82)'; ctx.fillRect(mx - 10, by2 - 4, mw + 20, mh * 1.9);
          ctx.fillStyle = '#2a2a30'; ctx.fillRect(mx + mw * 0.3, by2 + mh * 0.35, mw * 0.7, mh * 0.7);
          ctx.fillStyle = 'rgba(255,138,31,.85)'; ctx.fillRect(mx + mw * 0.3, by2 + mh * 0.35, mw * 0.7 * fk, mh * 0.7);
          ctx.font = '800 ' + Math.round(mh * 0.8) + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#ff8a1f'; ctx.fillText(String(race.foeName || 'RIVAL').toUpperCase(), mx, by2 + mh * 0.7, mw * 0.28);
        }
        if (B.hits) { ctx.textAlign = 'center'; ctx.fillStyle = '#ff6b6b'; ctx.font = '700 ' + Math.round(mh * 0.7) + 'px Inter, system-ui, sans-serif'; ctx.fillText('LIMITER x' + B.hits, mx + mw / 2, my + mh * 2.75); ctx.textAlign = 'left'; }
      }
    }
    /* result banner, kept clear of the tach on the right and the finish board below */
    if (mode === 'done' && race && race.banner) {
      const areaR = cx - R - 14, bw = Math.min(areaR - 20, Math.max(150, w * 0.36)), bx = Math.max(10, (areaR - bw) / 2), by = hu * 0.1, bh = Math.max(34, hu * 0.15);
      ctx.fillStyle = 'rgba(5,5,6,.85)'; ctx.strokeStyle = race.banner.col; ctx.lineWidth = 2;
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = race.banner.col; ctx.textAlign = 'center';
      ctx.font = 'italic 800 ' + Math.round(bh * (race.banner.sub ? 0.46 : 0.58)) + 'px Inter, system-ui, sans-serif';
      ctx.fillText(race.banner.text, bx + bw / 2, by + bh * (race.banner.sub ? 0.4 : 0.52));
      if (race.banner.sub) { ctx.fillStyle = '#f2f2f2'; ctx.font = '600 ' + Math.round(bh * 0.22) + 'px Inter, system-ui, sans-serif'; ctx.fillText(race.banner.sub, bx + bw / 2, by + bh * 0.76); }
      ctx.textAlign = 'left';
    }
    /* notes */
    if (mode === 'replay') { ctx.fillStyle = Math.floor(performance.now() / 500) % 2 ? '#e5242b' : '#5a1013'; ctx.beginPath(); ctx.arc(w / 2 - tr * 7, 8 + tr * 17, Math.max(4, tr * 0.7), 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#f2f2f2'; ctx.font = '700 ' + Math.round(Math.max(11, hu * 0.04)) + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('REPLAY 0.5x', w / 2 - tr * 5.6, 8 + tr * 17); }
    const n = mode === 'done' || mode === 'replay' ? '' : car.noteT > 0 ? car.note : (clock && !you.launched && yv && yv.green ? 'GO' : '');
    if (n) {
      ctx.globalAlpha = car.noteT > 0 ? Math.min(1, car.noteT * 2) : 1;
      ctx.fillStyle = /Lift|Clutch|Over rev|Bogged|Wheelspin|Early|Red|Cold|Cooked/.test(n) ? '#e5242b' : '#d9a441';
      const col = ctx.fillStyle, fs = Math.round(Math.max(12, Math.min(19, w * 0.034, hu * 0.042))), label = n.toUpperCase();
      ctx.font = 'italic 800 ' + fs + 'px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
      const pw = ctx.measureText(label).width + fs * 1.6, ph = fs * 1.9, py = h > w * 1.25 ? tTop + 10 : (showTree || !clock ? 8 + tr * 15 + 8 : 18 + Math.max(20, hu * 0.075)), pxl = Math.max(10, Math.min(w * 0.5 - pw / 2, cx - R - 14 - pw));
      ctx.fillStyle = 'rgba(5,5,6,.82)'; ctx.strokeStyle = col; ctx.lineWidth = 1.5;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(pxl, py, pw, ph, ph / 2); else ctx.rect(pxl, py, pw, ph); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(label, w * 0.5, py + ph / 2 + 1); ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
    /* win juice: flash and confetti */
    if (race && race.fx) {
      const fx = race.fx;
      if (fx.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (fx.flash * 0.35).toFixed(3) + ')'; ctx.fillRect(0, 0, w, h); fx.flash = Math.max(0, fx.flash - dt * 2.5); }
      let live = 0;
      fx.bits.forEach(b => { b.vy += dt * 0.25; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.y < 1.1) { live++; ctx.save(); ctx.translate(b.x * w, b.y * h); ctx.rotate(b.r); ctx.fillStyle = b.c; ctx.fillRect(-4, -2, 8, 4); ctx.restore(); } });
      if (!live && fx.flash <= 0) race.fx = null;
    }
  }

  let lastHint = '';
  /* Bracket racing staggers the tree: each car sees its own green. Everything else shares one clock. */
  function viewOf(car) {
    if (!clock || !car || !car.stagger) return clock;
    const g = clock.greenDue + car.stagger;
    return { now: clock.now, start: clock.start + car.stagger, pro: clock.pro, staged: clock.staged, greenDue: g, green: clock.now >= g ? g : 0 };
  }
  function inWindow(car) { const s = car.spec, opt = s.shiftOpt && s.shiftOpt[car.gear - 1]; return !!opt && car.gear < s.gears && car.rpm >= opt - s.red * 0.03 && car.rpm <= opt + s.red * 0.03; }
  function frame(now) {
    if (!root.isConnected) { document.documentElement.classList.remove('drag-full-lock'); clearTimeout(fullTimer); if (ac) ac.abort(); audioStop(); if (audio) try { audio.a.close(); } catch (e) {} cancelAnimationFrame(raf); return; }
    raf = requestAnimationFrame(frame);
    const t = now / 1000;
    const dt = Math.min(0.04, last ? t - last : 0.016);
    last = t;
    const gas = keys.gas || gasTouch;
    if (you && you.popT > 0) you.popT -= dt;
    if (cpu && cpu.popT > 0) cpu.popT -= dt;
    if (mode === 'replay') replayTick(dt);
    else if (mode === 'burn' || mode === 'roll') {
      burnTick(dt, gas);
      edge.shift = edge.launch = edge.nos = edge.down = edge.kb = false;
    } else if (mode === 'stage' || mode === 'race') {
      /* slow motion when it is going to be a photo finish */
      const fin = you.track.dist, close = cpu && !cpu.ghost && !you.finished && !cpu.finished && you.dist > fin - 14 && cpu.dist > fin - 14 && Math.abs(you.dist - cpu.dist) < 2.2;
      if (close && !race.slow) { race.slow = true; dragNote(you, 'Photo finish', 1.4); }
      const steps = 4, h = dt * (close ? 0.3 : 1) / steps;
      if (!you.launched) you.heat = Math.max(0, you.heat - dt * 0.02);
      for (let i = 0; i < steps; i++) {
        clock.now += h;
        if (!clock.green && clock.now >= clock.greenDue) { clock.green = clock.greenDue; mode = 'race'; }
        const yin = { gas, shift: i === 0 && edge.shift, launch: i === 0 && edge.launch, nos: i === 0 && edge.nos, down: i === 0 && edge.down, kb: edge.kb, clutch: keys.clutch || clutchTouch || (i === 0 && edge.kb && !!edge.cl) };
        const wasLaunched = you.launched;
        const gearBefore = you.gear, cpuGear = cpu ? cpu.gear : 0;
        dragStep(you, h, yin, viewOf(you));
        if (you.finished && !race.snap) race.snap = { y: you.track.dist, c: cpu ? Math.max(0, cpu.dist - (you.dist - you.track.dist)) : 0 };
        if (!wasLaunched && you.launched) { shake = 1; if (you.foul) dragNote(you, 'Red light', 1.6); }
        if (you.gear !== gearBefore) { shake = Math.max(shake, 0.35); you.popT = 0.22; pssh(you); }
        if (cpu && !cpu.ghost && cpu.foul && !race.cpuRed) { race.cpuRed = true; readEl.textContent = cpu.name + ' red lit. Get to the line clean and it is yours.'; }
        if (cpu) { if (cpu.ghost) ghostTick(cpu); else { const cv = viewOf(cpu); dragStep(cpu, h, dragAi(cpu, brain, cv), cv); } }
        if (cpu && !cpu.ghost && cpu.gear !== cpuGear) cpu.popT = 0.22;
        if (clock.green && race.rs.length < 1500 && !(you.finished && (!cpu || cpu.finished || cpu.ghost))) { const want = Math.floor((clock.now - clock.green) * 20); while (race.rs.length <= want) { race.rs.push(you.dist); race.rc.push(cpu ? cpu.dist : 0); } }
        if (clock.green && !you.finished) { const want = Math.floor((clock.now - clock.green) * 20); while (race.samples.length <= want) race.samples.push(you.dist); }
      }
      if (edge.launch && you.launched) { setShiftLabel(you.manual ? 'Shift' : 'Auto'); shiftBtn.classList.toggle('is-auto', !you.manual); }
      if (edge.nos && you.nosUsed) { nosBtn.disabled = true; nosBtn.classList.add('is-used'); }
      edge.shift = edge.launch = edge.nos = edge.down = edge.kb = false;
      const yv = viewOf(you);
      if (!yv.green) { const lit = yv.now < yv.start ? 0 : clock.roll ? (yv.now < clock.h2 ? 1 : 2) : yv.pro || clock.flag ? 3 : Math.min(3, 1 + Math.floor((yv.now - yv.start) / 0.5)); if (lit > race.lit) { race.lit = lit; race.hornT = clock.now; if (clock.roll) horn(0.34); else beep(640, 0.09); } }
      else if (race.lit < 4) { race.lit = 4; race.hornT = clock.now; if (clock.roll) horn(0.8); else beep(1280, 0.22, 0.1); if (!race.cpuRed) readEl.textContent = you.manual ? (kbUser ? 'Green. Clutch in with Space, Up to shift, let Space go.' : 'Green. Lift the Gas or hold the Clutch, tap the Shifter, back on.') + ' Shift when the gold arc lights.' + (you.spec.nitro ? ' NOS once you are rolling.' : '') : 'Green. Keep the Gas down, the auto does the shifts.' + (you.spec.nitro ? ' NOS once you are rolling.' : ''); }
      shiftBtn.classList.toggle('is-on', you.launched && you.manual && inWindow(you));
      gasBtn.classList.toggle('is-down', !!gas); clutchBtn.classList.toggle('is-down', !!(keys.clutch || clutchTouch)); nosBtn.classList.toggle('is-live', you.nos > 0);
      const kg = you.launched || you.roll ? String(you.gear) : 'N';
      if (knobEl.textContent !== kg) { knobEl.textContent = kg; shiftBtn.setAttribute('data-gear', kg); if (kg !== 'N') { shiftBtn.classList.remove('is-kick'); void shiftBtn.offsetWidth; shiftBtn.classList.add('is-kick'); } }
      const rivalDone = !cpu || cpu.ghost || cpu.finished;
      if (yv.green && !you.launched && clock.now - yv.green > 4) finish('dnf');
      else if (you.finished && rivalDone) finish();
      else if (cpu && !cpu.ghost && cpu.finished && !you.finished && clock.now - clock.green > cpu.cross + 10) finish('dnf');
      else if ((!cpu || cpu.ghost) && clock.green && !you.finished && clock.now - clock.green > 40) finish('dnf');
    } else if (you && mode === 'done') {
      dragStep(you, dt, { gas: false }, clock || { now: 0 });
      if (cpu && !cpu.ghost) dragStep(cpu, dt, { gas: false }, clock || { now: 0 });
    }
    /* coaching pulses on the right button for the first few races */
    let hint = '';
    if (garage.stats.races < 3 && you && racing()) {
      if (mode === 'burn') hint = you.heat < 0.6 ? 'gas' : 'shift';
      else if (mode === 'stage' || mode === 'race') {
        const sw = dragSweet(you.spec, you);
        if (!you.launched) hint = viewOf(you).green ? 'shift' : (gas && you.rpm >= sw.lo - 300 ? '' : 'gas');
        else if (!gas && you.shifting <= 0) hint = 'gas';
      }
    }
    if (hint !== lastHint) { gasBtn.classList.toggle('is-hint', hint === 'gas'); shiftBtn.classList.toggle('is-hint', hint === 'shift'); lastHint = hint; }
    audioTick(gas, dt);
    draw(dt);
  }

  paintCash(); paintTrans(); paintSound(); paintTabs(); idle(); idleRead();
  /* First visit: a short walk through before the first race. */
  if (!garage.seenHelp) {
    garage.seenHelp = true; save();
    const ctl = kbUser ? [['story', 'Hold Enter for gas and keep the needle in the green zone. Hold Space for the clutch while the tree counts down, then let it go on green.', 'Launch'], ['story', 'Shift when the gold arc lights on the rev counter: hold Space and press Up. Press N for nitrous once you are rolling.', 'Shifting']]
      : [['story', 'Hold the Gas pedal to rev into the green zone. Hold the Clutch pedal with your other thumb while the tree counts down, then let it go on green.', 'Launch'], ['story', 'Shift when the gold arc lights on the rev counter: tap the Shifter. Tap NOS once you are rolling.', 'Shifting']];
    setTimeout(() => { if (root.isConnected && !scene && !racing()) showScene([['story', 'Win races, earn cash and build your car in the Garage. Start with Story or a Quick race.', 'Welcome to IM DRIVN Drag']].concat(ctl, [['story', 'Three daily jobs every day. Finish all three to build a streak, and your streak adds up to 50% to championship prize money.', 'Daily jobs']]), {}, null); }, 300);
  }
  raf = requestAnimationFrame(frame);
  if (/[?&]dragdebug=1/.test(location.search)) window.__dragDebug = { card: () => slipCard(true), get lowFx() { return lowFx; }, get you() { return you; }, get cpu() { return cpu; }, get mode() { return mode; }, get race() { return race; }, get clock() { return clock; }, garage, finish, stage: () => { tryStage(true); if (mode === 'burn') { you.heat = 0.75; rollIn(true); } }, burn: () => tryStage(true), roll: rollIn, get scene() { return scene; }, tryStage, showScene: (l, r) => showScene(l, r, null) };
}

window.dragRace = dragRace;

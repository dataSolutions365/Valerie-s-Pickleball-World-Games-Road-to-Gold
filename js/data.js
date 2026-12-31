// All game content: worlds, opponents, items, tournaments, achievements.
// Everything hangs off one global, G, so files stay plain scripts.
window.G = window.G || {};

// ---------- small helpers ----------
G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
G.lerp = (a, b, t) => a + (b - a) * t;
G.rng = seed => { // mulberry32
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
};
G.hash = str => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
G.pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
G.today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// ---------- worlds ----------
// g gravity, bounce ball bounciness, grip how fast feet respond, speed foot speed,
// wx weather options: [id, label, wind strength, note]
// lv difficulty from 0 to 10, after the world to beat first (some worlds share one, so paths branch)
G.WORLDS = [
  { id: 'beach', lv: 0, name: 'Sunny Shores', kind: 'Beach', sky: ['#2f9fe0', '#c9f1f5'], fog: '#c9f1f5', ground: '#f3d9a0', court: '#1f8fc8', kitchen: '#ff7a59', apron: '#e8c47e', sun: '#fff3d0', hemi: ['#dff6ff', '#e9c98d'], light: 1,
    g: 9.8, bounce: .72, grip: 9, speed: .96, hazard: 'crabs', hazardName: 'Scuttling crabs',
    wx: [['clear', 'Clear skies', 0, 'No wind. Learn the court.'], ['breeze', 'Sea breeze', 1.1, 'Wind pushes the ball sideways.'], ['gust', 'Beach gusts', 2, 'Strong wind that changes direction.']],
    foes: ['Sandy Castillo', 'Finn Marlowe', 'Coral Okafor', 'Duke Kahale', 'Captain Tide'] },
  { id: 'meadow', lv: .5, after: 'beach', name: 'Windmill Meadows', kind: 'Meadow', sky: ['#3f9be8', '#e2f5ff'], fog: '#d9f0ea', ground: '#7fbf4d', court: '#2c6fb5', kitchen: '#ffd34d', apron: '#5f9e58', sun: '#fff4cf', hemi: ['#f2fbff', '#7fae4a'], light: 1,
    g: 9.8, bounce: .72, grip: 8, speed: .98, hazard: 'sheep', hazardName: 'Wandering sheep',
    wx: [['clear', 'Blue skies', 0, 'A calm day in the fields.'], ['breeze', 'Meadow breeze', 1.2, 'Enough wind to turn the sails.'], ['petals', 'Petal gale', 2, 'Strong gusts full of petals.']],
    foes: ['Clover Haynes', 'Barley Quinn', 'Daisy Oyelaran', 'Bram Molenaar', 'Miller McGale'] },
  { id: 'jungle', lv: 1, after: 'beach', name: 'Emerald Jungle', kind: 'Jungle', sky: ['#1f7a6b', '#bfe6a8'], fog: '#a9d59a', ground: '#4b8b3b', court: '#2f7d4f', kitchen: '#e2a13b', apron: '#7a5a35', sun: '#fff2b8', hemi: ['#d9ffd0', '#3c5a2a'], light: .95,
    g: 9.8, bounce: .72, grip: 7, speed: 1, hazard: 'coconuts', hazardName: 'Falling coconuts',
    wx: [['clear', 'Dappled sun', 0, 'Still air under the canopy.'], ['rain', 'Warm rain', .5, 'Wet court: feet slide a little.'], ['storm', 'Monsoon', 1.4, 'Heavy rain, slippery and windy.']],
    foes: ['Koa Banerjee', 'Ivy Montoya', 'Tariq Fern', 'Luna Adeyemi', 'Mama Jaguar'] },
  { id: 'forest', lv: 1.5, after: 'jungle', name: 'Maple Hollow', kind: 'Autumn forest', sky: ['#6fa3d8', '#ffe6bd'], fog: '#f3d6a4', ground: '#b5793a', court: '#2f6f8f', kitchen: '#f0a030', apron: '#8a5a34', sun: '#ffe3ad', hemi: ['#fff1d6', '#c98a50'], light: 1,
    g: 9.8, bounce: .7, grip: 7, speed: 1, hazard: 'acorns', hazardName: 'Falling acorns and slippery leaf piles',
    wx: [['leaves', 'Golden hour', 0, 'Leaves drift down on a still day.'], ['breeze', 'Harvest wind', 1.1, 'A steady push across the court.'], ['rain', 'Autumn rain', .8, 'Wet leaves: feet slide a little.']],
    foes: ['Hazel Whitlock', 'Rowan Achebe', 'Maple Tremblay', 'Aspen Kowalski', 'Old Man Oak'] },
  { id: 'snow', lv: 2, after: 'jungle', name: 'Frostpeak', kind: 'Snowy mountain', sky: ['#5a8fd0', '#eaf4ff'], fog: '#e3effb', ground: '#f4f9ff', court: '#3d74c4', kitchen: '#bfe4ff', apron: '#cfe0f0', sun: '#fff8ec', hemi: ['#ffffff', '#a9c4e4'], light: .95,
    g: 9.8, bounce: .62, grip: 3.2, speed: 1.04, hazard: 'ice', hazardName: 'Ice patches and penguins',
    wx: [['clear', 'Crisp air', 0, 'Cold ball bounces low.'], ['snow', 'Snowfall', .6, 'Slick feet, lower bounce.'], ['blizzard', 'Blizzard', 1.8, 'Wind, ice and poor visibility.']],
    foes: ['Nils Berg', 'Yuki Tanabe', 'Anya Petrova', 'Tuuli Virtanen', 'The Yeti'] },
  { id: 'desert', lv: 3, after: 'snow', name: 'Mirage Dunes', kind: 'Desert', sky: ['#e07b39', '#ffe0a8'], fog: '#ffd596', ground: '#e2a55c', court: '#b5522b', kitchen: '#f2cf74', apron: '#c98a48', sun: '#ffe2a6', hemi: ['#fff0cf', '#b8733a'], light: 1.05,
    g: 9.8, bounce: .8, grip: 8, speed: .94, hazard: 'tumbleweeds', hazardName: 'Rolling tumbleweeds',
    wx: [['clear', 'Dry heat', 0, 'Hard court, high bounce.'], ['breeze', 'Hot wind', 1.3, 'Steady desert wind.'], ['sand', 'Sandstorm', 2.2, 'Blinding sand and hard wind.']],
    foes: ['Amira Haddad', 'Cactus Jack', 'Omar Suleiman', 'Zahra Wells', 'Pharaoh Smash'] },
  { id: 'ruins', lv: 3.5, after: 'desert', name: 'Lost Temple', kind: 'Temple ruins', sky: ['#4f9c8c', '#f3ecbf'], fog: '#dde0b4', ground: '#7f9150', court: '#2f5f8f', kitchen: '#d9a441', apron: '#8c8468', sun: '#fff0be', hemi: ['#fdffe9', '#a39a6e'], light: .95,
    g: 9.8, bounce: .77, grip: 7.5, speed: 1, hazard: 'stones', hazardName: 'Crumbling stones and golden scarabs',
    wx: [['clear', 'Shafts of light', 0, 'Quiet stone, true bounce.'], ['mist', 'Temple mist', .7, 'The mist hides long balls.'], ['storm', 'Ancient storm', 1.7, 'Rain, wind and slick stone.']],
    foes: ['Indira Stone', 'Dax Ruiz', 'Saffron Lim', 'Tomb Taylor', 'The Stone Guardian'] },
  { id: 'volcano', lv: 4, after: 'desert', name: 'Ember Isle', kind: 'Volcano', sky: ['#2b1220', '#e4572e'], fog: '#7a2a24', ground: '#3a2a2e', court: '#5b2333', kitchen: '#ff8a3c', apron: '#241a1f', sun: '#ffb27a', hemi: ['#ffb38a', '#3b1620'], light: .9,
    g: 9.8, bounce: .76, grip: 8, speed: 1, hazard: 'vents', hazardName: 'Erupting lava vents',
    wx: [['clear', 'Smoulder', 0, 'Watch the glowing vents.'], ['ash', 'Ashfall', .8, 'Drifting ash and warm updraughts.'], ['eruption', 'Eruption', 1.4, 'Vents fire twice as often.']],
    foes: ['Ash Moreau', 'Pele Kealoha', 'Bruno Scoria', 'Cinder Vale', 'Magnus Magma'] },
  { id: 'city', lv: 5, after: 'volcano', name: 'Neo Metro', kind: 'Futuristic city', sky: ['#0d1238', '#7b3fa0'], fog: '#2b1f5c', ground: '#1c2145', court: '#20307a', kitchen: '#e0379a', apron: '#12163a', sun: '#c7d4ff', hemi: ['#9fb4ff', '#3a1c5c'], light: .85, night: true,
    g: 9.8, bounce: .74, grip: 9, speed: 1.05, hazard: 'drones', hazardName: 'Delivery drones and speed pads',
    wx: [['clear', 'Neon night', 0, 'Drones deflect the ball.'], ['rain', 'Neon rain', .5, 'Slick court, bright lights.'], ['storm', 'Ion storm', 1.6, 'Static wind and more drones.']],
    foes: ['Pixel Reyes', 'Juno Cortex', 'Max Voltage', 'Echo Tran', 'A.C.E. Unit 9'] },
  { id: 'space', lv: 6, after: 'city', name: 'Lunar Orbit', kind: 'Outer space', sky: ['#05060f', '#141a3c'], fog: '#0b0e22', ground: '#8d8f9e', court: '#39406e', kitchen: '#7fd6d0', apron: '#6a6c7c', sun: '#ffffff', hemi: ['#b9c4ff', '#32344a'], light: .95, night: true,
    g: 4.6, bounce: .8, grip: 4.5, speed: .92, hazard: 'asteroids', hazardName: 'Drifting asteroids',
    wx: [['clear', 'Calm orbit', 0, 'Low gravity: the ball floats.'], ['solar', 'Solar wind', 1, 'A steady push from the sun.'], ['meteor', 'Meteor shower', .7, 'Asteroids cross the net.']],
    foes: ['Nova Lindqvist', 'Orbit Osei', 'Stella Kim', 'Cosmo Rossi', 'Zorblax the Swift'] },
  { id: 'arena', lv: 7, after: 'space', name: 'Grand Arena', kind: 'Championship arena', sky: ['#132a63', '#f0a64a'], fog: '#5a5d8f', ground: '#27407f', court: '#1457d9', kitchen: '#ffc531', apron: '#0f2f7d', sun: '#fff6df', hemi: ['#fff4d8', '#3d5596'], light: 1.05,
    g: 9.8, bounce: .73, grip: 10, speed: 1.02, hazard: 'none', hazardName: 'None: pure pickleball',
    wx: [['clear', 'Perfect night', 0, 'No excuses. Just play.'], ['breeze', 'Open roof', .8, 'A light swirl of wind.'], ['clear', 'Finals night', 0, 'The whole world is watching.']],
    foes: ['Priya Raman', 'Mateo Cruz', 'Ingrid Dahl', 'Kwame Mensah', 'Aurelia Gold'] },
  { id: 'candy', lv: 8, name: 'Candy Cloud Kingdom', kind: 'Secret world', secret: 'Find 5 hidden golden paddles in Adventure mode', sky: ['#ff9ecb', '#fff2d9'], fog: '#ffe0ec', ground: '#ffc4dd', court: '#b57be0', kitchen: '#7fe0c8', apron: '#ff8fbf', sun: '#fff5f0', hemi: ['#ffffff', '#ffb6d5'], light: 1,
    g: 7.4, bounce: .92, grip: 7, speed: 1.05, hazard: 'gummies', hazardName: 'Wandering gummy bears',
    wx: [['clear', 'Sugar sky', 0, 'The court is a trampoline.'], ['sprinkle', 'Sprinkle shower', .6, 'Sprinkles everywhere.'], ['breeze', 'Cotton candy gale', 1.6, 'Sweet, sticky wind.']],
    foes: ['Poppy Fizz', 'Baron Bonbon', 'Taffy Twist', 'Minty Lane', 'Queen Marzipan'] },
  { id: 'atlantis', lv: 9, name: 'Sunken Atlantis', kind: 'Secret world', secret: 'Win gold on 4 obstacle courses', sky: ['#04304f', '#2aa7a7'], fog: '#13717f', ground: '#4f9a8f', court: '#0f5e7a', kitchen: '#f3c65f', apron: '#2f7f80', sun: '#c8fff4', hemi: ['#b8fff2', '#0c4a5c'], light: .95,
    g: 5.6, bounce: .66, grip: 3.6, speed: .9, hazard: 'jellies', hazardName: 'Bouncy jellyfish',
    wx: [['bubbles', 'Still water', 0, 'Everything drifts down here.'], ['bubbles', 'Gentle current', 1, 'The current carries the ball.'], ['bubbles', 'Riptide', 2, 'A strong, shifting current.']],
    foes: ['Marina Shell', 'Triton Webb', 'Pearl Nakamura', 'Kelpie Shaw', 'King Neptune'] },
  { id: 'golden', lv: 10, name: 'The Golden Summit', kind: 'Secret world', secret: 'Win the World Games tournament', sky: ['#5fb4ee', '#fff0c2'], fog: '#fff0cf', ground: '#e9c558', court: '#ffffff', kitchen: '#ffc531', apron: '#d79a2b', sun: '#fff3c9', hemi: ['#ffffff', '#e8c263'], light: 1.05,
    g: 8.2, bounce: .8, grip: 8, speed: 1.08, hazard: 'mixed', hazardName: 'A bit of everything',
    wx: [['clear', 'Dawn of legends', 0, 'Above the clouds.'], ['sprinkle', 'Confetti fall', .8, 'The mountain celebrates you.'], ['gust', 'Summit winds', 2, 'Thin air, thick wind.']],
    foes: ['Halo Freeman', 'Sir Dinksalot', 'Lady Lobelia', 'The Twin Suns', 'The First Champion'] },
];
G.OPEN_WORLDS = G.WORLDS.filter(w => !w.secret);
G.MAX_STARS = G.WORLDS.length * 15;
G.world = id => G.WORLDS.find(w => w.id === id);

// Five stages in every world.
G.STAGES = [
  { t: 'Opening match', mode: 'singles', to: 5, wx: 0, haz: false },
  { t: 'Obstacle course', mode: 'course' },
  { t: 'Doubles clash', mode: 'doubles', to: 5, wx: 1, haz: true },
  { t: 'Hazard match', mode: 'singles', to: 7, wx: 2, haz: true, sure: true },
  { t: 'World champion', mode: 'singles', to: 11, wx: 1, haz: true, boss: true },
];
G.stageSkill = (lv, si) => G.clamp(.06 + (lv * 5 + si) / 55 * .92 + (si === 4 ? .06 : 0), 0, 1);

// ---------- looks ----------
G.SKINS = ['#ffe0c7', '#f6c9a2', '#e3a878', '#c98a5a', '#a86b3f', '#7f4b2a', '#5b3420', '#3d2417'];
G.HAIRCOLS = ['#1d1614', '#4a2c1a', '#8a5528', '#c98a3c', '#f0cf7a', '#b5401f', '#8f8f97', '#f4f4f4', '#ff5f9e', '#2bb7c9', '#7a4fd0', '#54b848'];
G.COLS = ['#ff5a4f', '#ff8a3c', '#ffc531', '#d8f03a', '#3fb95a', '#17a398', '#2aa7e0', '#1457d9', '#6a4bd6', '#d6409f', '#ff9ec4', '#ffffff', '#8d95a8', '#1d2440'];

// cost = coins; get = [how, value] unlock rule shown to the player; g = only for this gender ("Neither" can wear everything)
G.ITEMS = {
  gender: [['girl', 'Girl'], ['boy', 'Boy'], ['none', 'Neither']].map(([id, n]) => ({ id, n, cost: 0 })),
  // Body choices only change how a player looks, never how they play.
  bod: [['slim', 'Slim'], ['mid', 'Medium'], ['big', 'Big'], ['xl', 'Extra big']].map(([id, n]) => ({ id, n, cost: 0 })),
  mus: [['0', 'Normal'], ['1', 'Fit'], ['2', 'Strong'], ['3', 'Super strong']].map(([id, n]) => ({ id, n, cost: 0 })),
  chair: [{ id: 'none', n: 'Standing', cost: 0 }, { id: 'sport', n: 'In a wheelchair', cost: 0 }],
  tall: [['short', 'Short'], ['mid', 'Medium'], ['tall', 'Tall']].map(([id, n]) => ({ id, n, cost: 0 })),
  hair: [['pony', 'Ponytail', 'girl'], ['long', 'Long', 'girl'], ['bob', 'Bob', 'girl'], ['short', 'Short', 'girl'], ['buns', 'Twin buns', 'girl'], ['braids', 'Braids', 'girl'], ['crop', 'Crew cut', 'boy'], ['buzz', 'Buzz cut', 'boy'], ['side', 'Side part', 'boy'], ['quiff', 'Swoop', 'boy'], ['curls', 'Curly top', 'boy'], ['spiky', 'Spiky'], ['afro', 'Afro'], ['bald', 'Bald']].map(([id, n, g]) => ({ id, n, g, cost: 0 })),
  face: [['smile', 'Smile'], ['freckles', 'Freckles'], ['fierce', 'Fierce'], ['lashes', 'Lashes', 'girl']].map(([id, n, g]) => ({ id, n, g, cost: 0 })),
  // Full outfits, at least one for each world, many rebuilt from Brynny's dress up game. Worn over the top and bottoms. Drawn in art.js.
  outfit: [
    { id: 'none', n: 'My own clothes', cost: 0 }, { id: 'bgtank', brand: 1, n: 'BG tank and shorts', w: 'arena', cost: 0 }, { id: 'bgtee', brand: 1, n: 'BG team shirt', w: 'arena', cost: 0 }, { id: 'bgwhite', brand: 1, n: 'BG white tank', w: 'arena', cost: 0 }, { id: 'bgdress', brand: 1, g: 'girl', n: 'BG court dress', w: 'arena', cost: 0 }, { id: 'tracksuit', n: 'Tracksuit', w: 'arena', cost: 0 }, { id: 'hawaiian', n: 'Hawaiian shirt', w: 'beach', cost: 0 }, { id: 'courtdress', g: 'girl', n: 'Court dress', w: 'arena', cost: 0 }, { id: 'courtkit', g: 'boy', n: 'Court kit', w: 'arena', cost: 0 }, { id: 'varsity', g: 'boy', n: 'Varsity jacket', w: 'arena', cost: 180 }, { id: 'suit', g: 'boy', n: 'Sharp suit', w: 'city', cost: 350 },
    { id: 'island', g: 'girl', n: 'Island dress', w: 'beach', cost: 80 }, { id: 'gingham', g: 'girl', n: 'Gingham dress', w: 'meadow', cost: 120 }, { id: 'overalls', n: 'Garden overalls', w: 'meadow', cost: 120 }, { id: 'utility', n: 'Utility vest', w: 'jungle', cost: 160 },
    { id: 'field', n: 'Field uniform', w: 'jungle', cost: 0 }, { id: 'flight', n: 'Flight suit', w: 'desert', cost: 250 }, { id: 'parade', n: 'Parade uniform', w: 'arena', get: ['rank', 5] },
    { id: 'flannel', n: 'Flannel and jeans', w: 'forest', cost: 180 }, { id: 'fairy', g: 'girl', n: 'Forest fairy', w: 'forest', cost: 200 }, { id: 'puffer', n: 'Puffer jacket', w: 'snow', cost: 220 }, { id: 'skisuit', n: 'Ski suit', w: 'snow', cost: 240 },
    { id: 'trekker', n: 'Desert trekker', w: 'desert', cost: 220 }, { id: 'mummy', n: 'Mummy wraps', w: 'ruins', cost: 300 }, { id: 'toga', g: 'girl', n: 'Champion toga', w: 'ruins', cost: 300 }, { id: 'moto', n: 'Moto jacket', w: 'volcano', cost: 350 },
    { id: 'firefighter', n: 'Firefighter', w: 'volcano', cost: 350 }, { id: 'windbreaker', n: 'Windbreaker', w: 'city', cost: 350 }, { id: 'basketball', n: 'Basketball kit', w: 'city', cost: 300 }, { id: 'starry', g: 'girl', n: 'Starry dress', w: 'space', cost: 400 },
    { id: 'astronaut', n: 'Astronaut', w: 'space', cost: 450 }, { id: 'ballerina', g: 'girl', n: 'Ballerina', w: 'candy', get: ['world', 'candy'] }, { id: 'candystripe', n: 'Candy stripes', w: 'candy', get: ['world', 'candy'] }, { id: 'mermaid', g: 'girl', n: 'Mermaid dress', w: 'atlantis', get: ['world', 'atlantis'] },
    { id: 'wetsuit', n: 'Wetsuit', w: 'atlantis', get: ['world', 'atlantis'] }, { id: 'gown', g: 'girl', n: 'Golden gown', w: 'golden', get: ['world', 'golden'] }, { id: 'royal', n: 'Royal suit', w: 'golden', get: ['world', 'golden'] }],
  top: [
    { id: 'tee', n: 'T-shirt', cost: 0 }, { id: 'tank', n: 'Tank top', cost: 0 }, { id: 'polo', n: 'Club polo', cost: 120 }, { id: 'jersey', n: 'Striped jersey', cost: 200 },
    { id: 'hoodie', n: 'Hoodie', cost: 350 }, { id: 'tux', n: 'Tuxedo', cost: 900 }, { id: 'space', n: 'Space suit', get: ['world', 'space'] }, { id: 'gold', n: 'Champion gold', get: ['world', 'arena'] }],
  bottom: [{ id: 'shorts', n: 'Shorts', cost: 0 }, { id: 'skirt', g: 'girl', n: 'Skirt', cost: 0 }, { id: 'leggings', g: 'girl', n: 'Leggings', cost: 80 }, { id: 'cargo', g: 'boy', n: 'Cargo shorts', cost: 80 }, { id: 'joggers', n: 'Joggers', cost: 120 }, { id: 'jeans', n: 'Jeans', cost: 150 }, { id: 'tutu', g: 'girl', n: 'Tutu', cost: 400 }],
  hat: [
    { id: 'none', n: 'No hat', cost: 0 }, { id: 'bgband', brand: 1, n: 'BG headband', cost: 0 }, { id: 'bgcap', brand: 1, n: 'BG cap', cost: 0 }, { id: 'headband', n: 'Headband', cost: 0 }, { id: 'visor', n: 'Visor', cost: 60 }, { id: 'cap', n: 'Cap', cost: 80 }, { id: 'vetcap', n: 'Veteran cap', cost: 0 }, { id: 'beret', n: 'Beret', cost: 60 }, { id: 'party', n: 'Party hat', cost: 250 },
    { id: 'sunhat', n: 'Sun hat', get: ['world', 'beach'] }, { id: 'flowers', g: 'girl', n: 'Flower crown', get: ['world', 'meadow'] }, { id: 'bucket', g: 'boy', n: 'Bucket hat', get: ['world', 'meadow'] }, { id: 'explorer', n: 'Explorer hat', get: ['world', 'jungle'] }, { id: 'acorn', n: 'Acorn cap', get: ['world', 'forest'] }, { id: 'beanie', n: 'Bobble hat', get: ['world', 'snow'] }, { id: 'fedora', n: 'Desert fedora', get: ['world', 'desert'] },
    { id: 'headdress', n: 'Temple headdress', get: ['world', 'ruins'] }, { id: 'horns', n: 'Magma horns', get: ['world', 'volcano'] }, { id: 'antenna', n: 'Neon antenna', get: ['world', 'city'] }, { id: 'helmet', n: 'Space helmet', get: ['world', 'space'] }, { id: 'crown', n: 'Crown', get: ['world', 'arena'] },
    { id: 'laurel', n: 'Laurel wreath', get: ['cup', 'games'] }, { id: 'unicorn', n: 'Unicorn horn', get: ['world', 'candy'] }, { id: 'tiara', g: 'girl', n: 'Coral tiara', get: ['world', 'atlantis'] }, { id: 'captain', g: 'boy', n: 'Captain hat', get: ['world', 'atlantis'] }, { id: 'halo', n: 'Golden halo', get: ['world', 'golden'] }],
  glasses: [{ id: 'none', n: 'No glasses', cost: 0 }, { id: 'round', n: 'Round', cost: 60 }, { id: 'shades', n: 'Shades', cost: 100 }, { id: 'star', n: 'Star glasses', cost: 250 }, { id: 'goggles', n: 'Sport goggles', cost: 180 }],
  extra: [{ id: 'none', n: 'Nothing', cost: 0 }, { id: 'bgbands', brand: 1, n: 'BG wristbands', cost: 0 }, { id: 'bands', n: 'Wristbands', cost: 50 }, { id: 'scarf', n: 'Scarf', cost: 90 }, { id: 'backpack', n: 'Backpack', cost: 200 }, { id: 'cape', n: 'Hero cape', cost: 500 }, { id: 'wings', n: 'Champion wings', cost: 1500 }, { id: 'jetpack', n: 'Jetpack', get: ['stars', 60] }, { id: 'medal', n: 'Gold medal', get: ['cup', 'gold'] }],
};
// Paddles: power, control, spin, reach from 1 to 5
G.PADDLES = [
  { id: 'classic', n: 'Backyard Classic', cost: 0, c: ['#ff5a4f', '#ffffff'], s: [2, 3, 2, 2] },
  { id: 'dinker', n: 'Soft Touch', cost: 0, c: ['#ff9ec4', '#7a4fd0'], s: [1, 4, 3, 2] },
  { id: 'wave', n: 'Wave Rider', cost: 180, c: ['#2aa7e0', '#ffffff'], s: [3, 3, 2, 2] },
  { id: 'vine', n: 'Vine Whip', cost: 300, c: ['#3fb95a', '#d8f03a'], s: [2, 3, 5, 2] },
  { id: 'long', n: 'Long Reach', cost: 420, c: ['#ff8a3c', '#1d2440'], s: [2, 3, 2, 5] },
  { id: 'frost', n: 'Frostbite', cost: 600, c: ['#bfe4ff', '#1457d9'], s: [3, 4, 3, 2] },
  { id: 'hammer', n: 'Dune Hammer', cost: 800, c: ['#b5522b', '#f2cf74'], s: [5, 2, 2, 3] },
  { id: 'magma', n: 'Magma Core', get: ['world', 'volcano'], c: ['#3a1218', '#ff6a2a'], s: [5, 3, 3, 2] },
  { id: 'neon', n: 'Neon Edge', get: ['world', 'city'], c: ['#e0379a', '#3ff0e0'], s: [3, 4, 5, 3] },
  { id: 'comet', n: 'Comet Tail', get: ['cup', 'silver'], c: ['#6a4bd6', '#ffc531'], s: [4, 4, 3, 4] },
  { id: 'gold', n: 'Road to Gold', get: ['cup', 'games'], c: ['#ffc531', '#fff2b8'], s: [5, 5, 4, 4] },
  { id: 'lolly', n: 'Lollipop', get: ['world', 'candy'], c: ['#ff5f9e', '#7fe0c8'], s: [4, 5, 5, 3] },
  { id: 'turbo', n: 'Turbo Twist', cost: 1200, c: ['#17a398', '#ffc531'], s: [3, 3, 5, 4] },
  { id: 'heavy', n: 'Heavy Hitter', cost: 1500, c: ['#5a2d82', '#ff8a3c'], s: [5, 3, 3, 4] },
  { id: 'thunder', n: 'Thunder Tap', get: ['stat', 'wins', 10], c: ['#ffc531', '#1d2440'], s: [4, 3, 3, 2] },
  { id: 'cyclone', n: 'Cyclone', get: ['stat', 'wins', 30], c: ['#2aa7e0', '#d8f03a'], s: [3, 4, 5, 3] },
  { id: 'titan', n: 'Titan', get: ['stat', 'wins', 75], c: ['#8f1d2c', '#cfd9e8'], s: [5, 4, 4, 3] },
  { id: 'silver1', n: 'Silver Streak', get: ['week', 1], c: ['#cfd9e8', '#1457d9'], s: [4, 4, 3, 3] },
  { id: 'silver2', n: 'Silver Moon', get: ['week', 2], c: ['#dfe6f2', '#6a4bd6'], s: [3, 5, 4, 3] },
  { id: 'silver3', n: 'Silver Storm', get: ['week', 3], c: ['#aebccf', '#10264a'], s: [5, 3, 4, 3] },
  { id: 'bg', brand: 1, n: 'BG Paddle', cost: 0, c: ['#1b1b20', '#ffc531'], s: [3, 2, 2, 2] },
];
G.EVEN_PADDLE = [3, 3, 3, 3]; // with No powers every paddle plays like this, so nobody can buy an edge
G.paddle = id => G.PADDLES.find(p => p.id === id) || G.PADDLES[0];
G.STATS = ['Power', 'Control', 'Spin', 'Reach'];
G.SKILLS = [['speed', 'Speed', 'Run down more balls'], ['power', 'Strength', 'Hit harder swings and faster serves'], ['control', 'Control', 'Miss less when rushed'], ['reach', 'Reach', 'Get to wide shots']];

// Serve styles. time: flight time (lower is faster), meter: how fast the serve meter runs, curve: sideways
// bend in the air, kick: [sideways push, bounce height, forward speed] after it lands, short: lands nearer the net.
G.SERVES = [
  { id: 'classic', n: 'Classic serve', d: 'Steady and easy to place.', cost: 0, time: 1, meter: 1, show: [2, 1, 1] },
  { id: 'moon', n: 'Moon serve', d: 'Floats high, then bounces up over their paddle.', cost: 0, time: 1.55, meter: .9, kick: [0, 1.25, 1], show: [1, 1, 1] },
  { id: 'power', n: 'Power serve', d: 'Fast and flat. The meter runs quicker, so time it well.', get: ['level', 3], time: .74, meter: 1.45, show: [5, 1, 4] },
  { id: 'slice', n: 'Slice serve', d: 'Bends in the air and skids wide off the bounce.', get: ['world', 'beach'], time: .95, meter: 1.15, curve: 5, kick: [2, .85, 1], show: [3, 5, 3] },
  { id: 'drop', n: 'Drop serve', d: 'Lands short and barely bounces. Easy to leave in the kitchen.', cost: 500, time: .95, meter: 1.2, short: 1.3, kick: [0, .6, .6], show: [2, 1, 4] },
  { id: 'topspin', n: 'Topspin serve', d: 'Dips over the net and jumps forward.', get: ['stat', 'aces', 10], time: .9, meter: 1.2, kick: [0, 1.15, 1.45], show: [4, 2, 3] },
  { id: 'comet', n: 'Comet serve', d: 'Blazing speed with a wicked curve. For champions only.', get: ['world', 'arena'], time: .7, meter: 1.6, curve: 6, kick: [1.6, 1, 1.2], fire: 1, show: [5, 4, 5] },
];
G.serveStyle = id => G.SERVES.find(s => s.id === id) || G.SERVES[0];

G.defaultLook = () => ({ gender: '', skin: '#e3a878', hair: 'pony', hairCol: '#4a2c1a', face: 'smile', top: 'tee', topCol: '#ff5a4f', bottom: 'skirt', botCol: '#ffffff', outfit: 'none', shoeCol: '#d8f03a', hat: 'none', hatCol: '#ffffff', glasses: 'none', extra: 'none', extraCol: '#ffc531', paddle: 'classic', padArt: '', rank: '', group: '', vet: '', bod: 'mid', mus: '0', tall: 'mid', chair: 'none', chairCol: '#ffc531', size: 1 });

// Girls and boys have their own hair and clothes, plus the ones both share.
G.fits = (look, it) => !it?.g || !look.gender || look.gender === 'none' || it.g === look.gender;
// What each piece turns into on the other side. Someone who already owned the first one gets its match free.
G.MATCH = {
  hair: { girl: {}, boy: { pony: 'side', long: 'quiff', bob: 'crop', short: 'crop', buns: 'curls', braids: 'curls' } },
  face: { boy: { lashes: 'smile' } },
  outfit: { boy: { courtdress: 'courtkit', bgdress: 'bgtank', island: 'hawaiian', gingham: 'overalls', fairy: 'flannel', toga: 'mummy', starry: 'astronaut', ballerina: 'candystripe', mermaid: 'wetsuit', gown: 'royal' }, girl: { courtkit: 'courtdress', varsity: 'gingham', suit: 'starry' } },
  bottom: { boy: { skirt: 'shorts', leggings: 'cargo', tutu: 'jeans' }, girl: { cargo: 'leggings' } },
  hat: { boy: { flowers: 'bucket', tiara: 'captain' }, girl: { bucket: 'flowers', captain: 'tiara' } },
};
G.STARTER = { girl: { hair: 'pony', bottom: 'skirt' }, boy: { hair: 'crop', bottom: 'shorts' }, none: { hair: 'short', bottom: 'shorts' } };
// Swaps anything a look wears that belongs to the other side. Returns the look.
G.suitUp = look => { for (const k in G.MATCH) { const it = G.ITEMS[k].find(i => i.id === look[k]); if (it && !G.fits(look, it)) look[k] = G.MATCH[k][look.gender]?.[look[k]] || G.STARTER[look.gender][k] || (k === 'face' ? 'smile' : 'none'); } return look; };
// Each gender remembers its own clothes in `past`, so switching there and back loses nothing.
G.setGender = (look, g, past) => {
  const was = look.gender, keys = Object.keys(G.MATCH); if (past && was) past[was] = Object.fromEntries(keys.map(k => [k, look[k]])); look.gender = g;
  if (past?.[g]) Object.assign(look, past[g]); else { const d = G.STARTER[was] || G.STARTER.girl; for (const k in d) if (look[k] === d[k]) look[k] = G.STARTER[g][k]; } return G.suitUp(look);
};

// Everyone else in the game is a girl or a woman.
G.FOE_BOYS = ['Finn', 'Duke', 'Captain', 'Barley', 'Bram', 'Miller', 'Koa', 'Tariq', 'Rowan', 'Old Man', 'Nils', 'The Yeti', 'Cactus Jack', 'Omar', 'Pharaoh', 'Dax', 'Tomb', 'The Stone', 'Ash', 'Pele', 'Bruno', 'Magnus', 'Max', 'Orbit', 'Cosmo', 'Mateo', 'Kwame', 'Baron', 'Triton', 'King', 'Sir', 'Coach'];
G.FOE_NONE = ['A.C.E. Unit 9', 'Zorblax the Swift', 'The Twin Suns', 'The First Champion'];
// These players use a wheelchair wherever you meet them, as opponents or partners. They play exactly as well as everyone else.
G.FOE_CHAIR = ['Coral Okafor', 'Bram Molenaar', 'Ivy Montoya', 'Anya Petrova', 'Zahra Wells', 'Dax Ruiz', 'Juno Cortex', 'Ingrid Dahl', 'Pearl Nakamura'];
// Opponents get a repeatable look from their name and world.
G.foeLook = (name, wid) => {
  const r = G.rng(G.hash(name)), w = G.world(wid) || G.WORLDS[0], wi = w.lv, boss = w.foes[4] === name;
  const hats = ['none', 'headband', 'visor', 'cap', 'none', 'none'];
  const themed = { meadow: 'flowers', forest: 'acorn', ruins: 'headdress', beach: 'sunhat', jungle: 'explorer', snow: 'beanie', desert: 'fedora', volcano: 'horns', city: 'antenna', space: 'helmet', arena: 'crown', candy: 'unicorn', atlantis: 'tiara', golden: 'halo' }[w.id];
  const g = G.FOE_NONE.includes(name) ? 'none' : G.FOE_BOYS.some(n => name.startsWith(n)) ? 'boy' : 'girl', boy = g === 'boy', own = k => G.ITEMS[k].filter(i => i.g === g || !i.g && i.id !== 'bald');
  const l = { gender: g, hair: G.pick(own('hair'), r).id, bod: G.pick(['slim', 'mid', 'mid', 'mid', 'big', 'xl'], r), mus: G.pick(boss ? ['2', '3'] : ['0', '0', '1', '1', '2'], r), tall: G.pick(['short', 'mid', 'mid', 'tall'], r), skin: G.pick(G.SKINS, r), hairCol: G.pick(G.HAIRCOLS, r), face: boss ? 'fierce' : G.pick(own('face'), r).id, top: G.pick(['tee', 'tank', 'polo', 'jersey', 'hoodie'], r), topCol: G.pick(G.COLS, r), bottom: G.pick(boy ? ['shorts', 'shorts', 'joggers', 'cargo'] : ['shorts', 'skirt', 'skirt', 'leggings'], r), botCol: G.pick(G.COLS, r), shoeCol: G.pick(G.COLS, r), hat: boss ? themed : G.pick(hats, r), hatCol: G.pick(G.COLS, r), glasses: G.pick(['none', 'none', 'none', 'round', 'shades', 'goggles'], r), extra: boss ? 'cape' : G.pick(['none', 'none', 'bands', 'scarf'], r), extraCol: G.pick(G.COLS, r), paddle: G.PADDLES[Math.min(11, Math.floor(wi * 1.1 + r() * 2))].id, size: boss ? 1.22 : .95 + r() * .12 };
  const special = { 'Miller McGale': { hair: 'side', hairCol: '#f4f4f4', topCol: '#ffffff', botCol: '#1457d9' }, 'Old Man Oak': { skin: '#7f4b2a', hair: 'afro', hairCol: '#54b848', topCol: '#8a5528', botCol: '#4a2c1a', size: 1.35 }, 'The Stone Guardian': { skin: '#9aa08c', hair: 'bald', top: 'tank', topCol: '#7f8670', botCol: '#ffc531', size: 1.42 }, 'The Yeti': { skin: '#eaf4ff', hair: 'spiky', hairCol: '#ffffff', top: 'hoodie', topCol: '#ffffff', bottom: 'joggers', botCol: '#ffffff', size: 1.4 }, 'A.C.E. Unit 9': { skin: '#9fb0c8', hair: 'bald', top: 'space', topCol: '#3ff0e0', glasses: 'goggles' }, 'Zorblax the Swift': { skin: '#7be07a', hair: 'bald', top: 'space', topCol: '#6a4bd6' }, 'Aurelia Gold': { top: 'gold', skin: '#a86b3f', hair: 'braids', hairCol: '#f0cf7a', bottom: 'skirt', botCol: '#ffffff' }, 'Queen Marzipan': { hairCol: '#ff5f9e', hair: 'long', bottom: 'tutu', botCol: '#ff9ec4' }, 'King Neptune': { skin: '#54c9b8', hairCol: '#2bb7c9', hair: 'curls' }, 'The First Champion': { top: 'gold', extra: 'wings' }, 'Magnus Magma': { skin: '#7a2a24', hairCol: '#ff8a3c', hair: 'spiky', topCol: '#1d2440' }, 'Pharaoh Smash': { topCol: '#ffc531', botCol: '#ffffff', hat: 'crown', hatCol: '#2aa7e0' }, 'Captain Tide': { topCol: '#1457d9', botCol: '#ffffff' } }[name];
  if (G.FOE_CHAIR.includes(name)) Object.assign(l, { chair: 'sport', chairCol: G.COLS[G.hash(name + 'chair') % G.COLS.length] });
  return G.suitUp(Object.assign(l, special || {}));
};

// ---------- official rules ----------
// What a match changes when the player picks Official: only the serving side scores, to 11, win by two with no limit.
G.OFFICIAL = { to: 11, scoring: 'side', hazards: false, powers: false };

// ---------- power-ups ----------
G.POWERS = {
  fire: { n: 'Fireball', c: '#ff6a2a', d: 'Your next shot is blazing fast' },
  big: { n: 'Giant paddle', c: '#ffc531', d: 'Huge reach for 10 seconds' },
  shoes: { n: 'Turbo speed', c: '#3fb95a', d: 'Move much faster for 10 seconds' },
  ice: { n: 'Deep freeze', c: '#7fd0ff', d: 'Opponents slow down for 5 seconds' },
  curve: { n: 'Banana spin', c: '#d8f03a', d: 'Your next 3 shots curve' },
  shield: { n: 'Second chance', c: '#d6409f', d: 'Your next lost rally is replayed' },
  slow: { n: 'Time bubble', c: '#9a7bff', d: 'Balls come to you in slow motion' },
  // One special for each world (w). It only turns up there, and more often than the others.
  wave: { w: 'beach', n: 'Big wave', c: '#25a9c9', d: 'A wave sweeps your opponents back' },
  twirl: { w: 'meadow', n: 'Windmill spin', c: '#6fbf4a', d: 'Your next shot weaves through the air' },
  vines: { w: 'jungle', n: 'Creeping vines', c: '#2f8f4e', d: 'Vines tangle your opponents’ side' },
  leaf: { w: 'forest', n: 'Leaf storm', c: '#e0742a', d: 'Leaves hide your next shot' },
  frost: { w: 'snow', n: 'Frozen ball', c: '#58b7f0', d: 'Your next shot skids low and leaves ice' },
  mirage: { w: 'desert', n: 'Mirage', c: '#e0a848', d: 'Your next shot looks like three balls' },
  stone: { w: 'ruins', n: 'Stone ball', c: '#8a8f7c', d: 'Your next shot barely bounces' },
  lava: { w: 'volcano', n: 'Lava ball', c: '#e8371f', d: 'Your next shot leaves a burning patch' },
  warp: { w: 'city', n: 'Warp ball', c: '#e23fd0', d: 'Your next shot jumps sideways at the net' },
  hang: { w: 'space', n: 'Gravity flip', c: '#6a5cff', d: 'Your next shot hangs in the air' },
  crowd: { w: 'arena', n: 'Crowd roar', c: '#1457d9', d: 'The crowd lifts you: 3 perfect shots' },
  gum: { w: 'candy', n: 'Bubblegum ball', c: '#ff5f9e', d: 'Your next shot bounces sky high' },
  whirl: { w: 'atlantis', n: 'Whirlpool', c: '#0f8f9c', d: 'A whirlpool drags your opponents in' },
  gold: { w: 'golden', n: 'Golden touch', c: '#d79a00', d: 'Your next point counts double' },
};
G.worldPower = id => Object.keys(G.POWERS).find(k => G.POWERS[k].w === id);

// ---------- tournaments ----------
G.CUPS = [
  { id: 'bronze', n: 'Backyard Bronze Open', w: 'beach', skill: .12, to: 5, prize: 250, need: 0, c: '#c9803f' },
  { id: 'silver', n: 'Silver Paddle Classic', w: 'jungle', skill: .36, to: 7, prize: 500, need: 12, c: '#b9c4d2' },
  { id: 'gold', n: 'Golden Dink Masters', w: 'desert', skill: .6, to: 7, prize: 900, need: 30, c: '#ffc531' },
  { id: 'games', n: 'Pickleball World Games', w: 'arena', skill: .82, to: 11, prize: 2000, need: 55, c: '#ff5a4f' },
];

// ---------- achievements: stat, target ----------
G.ACH = [
  ['First win', 'Win a match', 'wins', 1, 50], ['On a roll', 'Win 10 matches', 'wins', 10, 150], ['Unstoppable', 'Win 50 matches', 'wins', 50, 600],
  ['Kitchen magic', 'Hit 50 dinks', 'dinks', 50, 100], ['Dink legend', 'Hit 500 dinks', 'dinks', 500, 500], ['Smash hit', 'Land 25 smashes', 'smashes', 25, 150], ['Moon ball', 'Hit 40 lobs', 'lobs', 40, 120],
  ['Ace', 'Serve an ace', 'aces', 1, 50], ['Serving machine', 'Serve 25 aces', 'aces', 25, 300], ['Rally time', 'Play a 10-shot rally', 'longRally', 10, 80], ['Marathon rally', 'Play a 25-shot rally', 'longRally', 25, 300],
  ['Sweet spot', 'Hit 100 perfect shots', 'perfects', 100, 250], ['Powered up', 'Use 20 power-ups', 'powers', 20, 120], ['Off the blocks', 'Finish an obstacle course', 'courses', 1, 50], ['Course master', 'Win 5 course golds', 'courseGolds', 5, 400],
  ['Explorer', 'Finish 3 adventure quests', 'quests', 3, 150], ['World traveller', 'Finish 16 adventure quests', 'quests', 16, 700], ['Treasure hunter', 'Find 5 golden paddles', 'golden', 5, 300], ['Champion', 'Win a tournament', 'cups', 1, 300], ['Road to Gold', 'Win the World Games', 'games', 1, 1500],
  ['Daily habit', 'Finish 10 daily challenges', 'dailies', 10, 250], ['Star player', 'Earn 50 career stars', 'stars', 50, 400], ['Better together', 'Win 10 doubles matches', 'doublesWins', 10, 200], ['Flawless', 'Win a match without losing a point', 'flawless', 1, 200], ['Big saver', 'Earn 5,000 coins in total', 'coinsTotal', 5000, 300],
  ['Lift off', 'Hit a fire slam', 'slams', 1, 80], ['Human torch', 'Hit 50 fire slams', 'slams', 50, 400], ['Show-off', 'Hit 10 shots between the legs', 'tricks', 10, 200], ['Grass stains', 'Save 10 balls with a dive', 'dives', 10, 200],
].map(([n, d, stat, goal, coins], i) => ({ id: 'a' + i, n, d, stat, goal, coins }));

// ---------- daily challenge templates ----------
G.DAILIES = [
  ['Win 2 matches', 'wins', 2, 120], ['Hit 15 dinks', 'dinks', 15, 100], ['Land 5 smashes', 'smashes', 5, 120], ['Hit 8 lobs', 'lobs', 8, 90], ['Hit 12 perfect shots', 'perfects', 12, 120], ['Win 15 points', 'points', 15, 110],
  ['Use 4 power-ups', 'powers', 4, 100], ['Finish 2 obstacle courses', 'courses', 2, 120], ['Finish an adventure quest', 'quests', 1, 130], ['Win a doubles match', 'doublesWins', 1, 130], ['Earn 200 coins', 'coinsTotal', 200, 80], ['Hit 10 practice targets', 'targets', 10, 90],
].map(([n, stat, goal, coins]) => ({ n, stat, goal, coins }));
G.DAILY_MODS = [
  { n: 'Moon day', d: 'Low gravity everywhere', g: 4.6 }, { n: 'Super bounce', d: 'The ball bounces like rubber', bounce: .92 }, { n: 'Gale warning', d: 'Very strong wind', wind: 2.4 },
  { n: 'Ice rink', d: 'Almost no grip', grip: 2.2 }, { n: 'Power party', d: 'Power-ups appear three times as often', powerRate: 3 }, { n: 'Dash day', d: 'Everyone runs faster', speed: 1.35 }, { n: 'Hazard havoc', d: 'Twice the hazards', hazRate: 2 },
];
G.dailyFor = date => {
  const r = G.rng(G.hash('valerie' + date)), t = G.DAILIES.slice(), list = [];
  while (list.length < 3) list.push(t.splice(Math.floor(r() * t.length), 1)[0]);
  const w = G.pick(G.OPEN_WORLDS, r);
  return { list, mod: G.pick(G.DAILY_MODS, r), world: w.id, foe: G.pick(w.foes, r) };
};

// ---------- team creation ----------
G.EMBLEMS = ['star', 'bolt', 'flame', 'wave', 'leaf', 'crown', 'heart', 'moon'];
G.PARTNERS = [['Mateo Cruz', 'arena', 'beach', .45, 'All-rounder'], ['Yuki Tanabe', 'snow', 'beach', .4, 'Dink expert'], ['Coral Okafor', 'beach', 'beach', .5, 'Serves big'], ['Luna Adeyemi', 'jungle', 'jungle', .58, 'Quick feet'], ['Tuuli Virtanen', 'snow', 'snow', .64, 'Never slips'], ['Zahra Wells', 'desert', 'desert', .7, 'Power hitter'], ['Cinder Vale', 'volcano', 'volcano', .76, 'Loves a smash'], ['Echo Tran', 'city', 'city', .82, 'Reads the game'], ['Cosmo Rossi', 'space', 'space', .88, 'Lob artist'], ['Aurelia Gold', 'arena', 'arena', .96, 'World champion']]
  .map(([n, w, after, skill, d]) => ({ n, w, after, skill, d })); // after: beat this world to recruit; first three are free

// ---------- age groups ----------
// What the age question turns into. See G.setAge in save.js.
// born is a birth month such as '2014-05'. Without the day, a birthday only counts once its whole month is over.
G.AGES = ['13-15', '16-17', '18+'];
G.ageFrom = (born, now = new Date()) => { const [y, m] = born.split('-').map(Number); return now.getFullYear() - y - (now.getMonth() + 1 <= m ? 1 : 0); };
G.ageGroup = n => n < 13 ? 'under 13' : n < 16 ? '13-15' : n < 18 ? '16-17' : '18+';

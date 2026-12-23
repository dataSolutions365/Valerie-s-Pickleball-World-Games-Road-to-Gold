// Every song in the game, and where it plays. The files are in the music folder.
//
// To swap a song: put the new MP3 in the music folder and change `f` to its name without .mp3.
// Leave out `len` and the whole song plays, then starts again. A song for a dance also needs `bpm`, its speed in beats per minute.
// (`len` is only for the clips cut to repeat without a gap: the length of the loop in seconds, starting .1 s into the file.)
// Keep files small, since players download them: 96 kbps is plenty, and match the loudness of the others (about -16 LUFS).
(() => {
  G.SONGS = {
    menu: { f: 'menu', len: 80 }, // Funshine
    worlds: {
      beach: { f: 'beach', len: 85.91095 }, // Be Jammin
      meadow: { f: 'meadow', len: 73.84048 }, // Happy Whistling Ukulele
      jungle: { f: 'jungle', len: 80 }, // Jungle Mission
      forest: { f: 'forest', len: 76.8 }, // Still Pickin
      snow: { f: 'snow', len: 77.40687 }, // And Just Like That
      desert: { f: 'desert', len: 68.57143 }, // The Desert
      ruins: { f: 'ruins', len: 80 }, // Desert Conflict
      volcano: { f: 'volcano', len: 73.84048 }, // Hit n Smash
      city: { f: 'city', len: 75 }, // Shenzhen Nightlife
      space: { f: 'space', len: 80 }, // Chronos
      arena: { f: 'arena', len: 76.78465 }, // Video Game Blockbuster
      candy: { f: 'candy', len: 76.79694 }, // Wakka Wakka
      atlantis: { f: 'atlantis', len: 65.45454 }, // Aquatic City Vanished
      golden: { f: 'golden', len: 80 }, // Celebration
    },
    dances: {
      hop: { f: 'hop', bpm: 130, len: 29.54073 }, // Going Bananas
      funk: { f: 'funk', bpm: 112, len: 34.28571 }, // Funkeriffic
      house: { f: 'house', bpm: 124, len: 30.96773 }, // House H The Builder
      twist: { f: 'twist', bpm: 150, len: 25.5983 }, // Vintage Party
      boogie: { f: 'boogie', bpm: 105, len: 36.56968 }, // Downtown Boogie
      disco: { f: 'disco', bpm: 124, len: 30.96773 }, // Electronic L Discoed
      silly: { f: 'silly', bpm: 105, len: 36.56968 }, // Silly Boy
      hiphop: { f: 'hiphop', bpm: 140, len: 27.42857 }, // Hippety Hop
      rap: { f: 'rap', bpm: 95, len: 40.42317 }, // Rap Light and Heavy
      club: { f: 'club', bpm: 115, len: 33.39277 }, // House D Reasonably Cool
      rock: { f: 'rock', bpm: 150, len: 25.6017 }, // Metaltania
      country: { f: 'country', bpm: 120, len: 24 }, // Lukewarm Banjo
      robot: { f: 'robot', bpm: 120, len: 32 }, // Electronic Q 80s Incarnate
      reggaeton: { f: 'reggaeton', bpm: 86.5, len: 44.39179 }, // Sunny Rasta
      latin: { f: 'latin', bpm: 120, len: 32 }, // Cumbish
      afro: { f: 'afro', bpm: 107, len: 35.88281 }, // Latinish
      parade: { f: 'parade', bpm: 120, len: 24.00399 }, // Fanfare X
    },
  };
  // Which song each dance uses.
  const USES = {
    hop: 'hop',
    funk: 'side glide',
    house: 'pump shuffle',
    twist: 'twist',
    boogie: 'shoulder break',
    disco: 'disco bus',
    silly: 'stink',
    hiphop: 'fly skip swing',
    rap: 'sway lean',
    club: 'run piano cart flip',
    rock: 'bang guitar',
    country: 'two',
    robot: 'robot',
    reggaeton: 'dembow',
    latin: 'fiesta',
    afro: 'afro',
    parade: 'strut',
  }, of = {};
  for (const n in USES) for (const id of USES[n].split(' ')) of[id] = G.SONGS.dances[n];
  G.danceSong = id => of[G.danceOf(id).id] || G.SONGS.dances.hop;
})();

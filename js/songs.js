// Every song in the game, and where it plays. The files are in the music folder.
//
// To swap a song: put the new MP3 in the music folder and change `f` to its name without .mp3 and `n` to its title.
// Leave out `len` and the whole song plays, then starts again. A song for a dance also needs `bpm`, its speed in beats per minute.
// (`len` is only for the clips cut to repeat without a gap: the length of the loop in seconds, starting .1 s into the file.)
// Keep files small, since players download them: 96 kbps is plenty, and match the loudness of the others (about -16 LUFS).
(() => {
  G.SONGS = {
    menu: { n: 'The Final Whistle', f: 'final-whistle', made: 1 },
    worlds: {
      beach: { n: 'Where The Wild Rivers Flow', f: 'wild-rivers', made: 1 },
      meadow: { n: 'Meadow Dash', f: 'meadow-dash', made: 1 },
      jungle: { n: 'Canopy Kickoff', f: 'canopy-kickoff', made: 1 },
      forest: { n: 'Chasing October Light', f: 'chasing-october-light', made: 1 },
      snow: { n: 'Glacial Sprint', f: 'glacial-sprint', made: 1 },
      desert: { n: 'Across The Golden Line', f: 'across-the-golden-line', made: 1 },
      ruins: { n: 'Lost Temple', f: 'lost-temple', made: 1 },
      volcano: { n: 'Point of Impact', f: 'point-of-impact', made: 1 },
      city: { n: 'Fourth Quarter Surge', f: 'fourth-quarter-surge', made: 1 },
      space: { n: 'Apex Over Mare', f: 'apex-over-mare', made: 1 },
      arena: { n: 'Iron Rule', f: 'iron-rule', made: 1 },
      candy: { n: 'Candy Kingdom Rush', f: 'candy-kingdom-rush', made: 1 },
      atlantis: { n: 'Azure Velocity', f: 'azure-velocity', made: 1 },
      golden: { n: 'Crown of the Peak', f: 'crown-of-the-peak', made: 1 },
    },
    // The final of the biggest tournament, the Pickleball World Games.
    final: { n: 'Steel and Lightning', f: 'steel-and-lightning', made: 1 },
    dances: {
      hop: { n: 'Going Bananas', f: 'hop', bpm: 130, len: 29.54073 },
      funk: { n: 'Funkeriffic', f: 'funk', bpm: 112, len: 34.28571 },
      house: { n: 'House H The Builder', f: 'house', bpm: 124, len: 30.96773 },
      twist: { n: 'Vintage Party', f: 'twist', bpm: 150, len: 25.5983 },
      boogie: { n: 'Downtown Boogie', f: 'boogie', bpm: 105, len: 36.56968 },
      disco: { n: 'Electronic L Discoed', f: 'disco', bpm: 124, len: 30.96773 },
      silly: { n: 'Silly Boy', f: 'silly', bpm: 105, len: 36.56968 },
      hiphop: { n: 'Hippety Hop', f: 'hiphop', bpm: 140, len: 27.42857 },
      rap: { n: 'Rap Light and Heavy', f: 'rap', bpm: 95, len: 40.42317 },
      club: { n: 'House D Reasonably Cool', f: 'club', bpm: 115, len: 33.39277 },
      rock: { n: 'Metaltania', f: 'rock', bpm: 150, len: 25.6017 },
      country: { n: 'Lukewarm Banjo', f: 'country', bpm: 120, len: 24 },
      robot: { n: 'Electronic Q 80s Incarnate', f: 'robot', bpm: 120, len: 32 },
      reggaeton: { n: 'Sunny Rasta', f: 'reggaeton', bpm: 86.5, len: 44.39179 },
      latin: { n: 'Cumbish', f: 'latin', bpm: 120, len: 32 },
      afro: { n: 'Latinish', f: 'afro', bpm: 107, len: 35.88281 },
      parade: { n: 'Fanfare X', f: 'parade', bpm: 120, len: 24.00399 },
    },
    // Hip hop. When a player turns it on (Music page), matches play these in any world, along with the songs for the menu, Neo Metro and the Grand Arena.
    hiphop: [
      { n: 'Rap Deep Groove', f: 'rap-deep-groove', len: 62.60882 },
      { n: 'Rap Funk', f: 'rap-funk', len: 74.66361 },
      { n: 'Hip Hop Driver', f: 'hip-hop-driver', len: 63.29662 },
      { n: 'Hip Hop Thick Beat', f: 'hip-hop-thick-beat', len: 64.71338 },
      { n: 'Hip Hop Corp', f: 'hip-hop-corp', len: 90.35156 },
      { n: 'Rap Low Down', f: 'rap-low-down', len: 79.16927 },
    ],
    // Not used anywhere yet. The Music page lists them so they can be picked.
    spare: [
      { n: 'Celebration', f: 'golden', len: 80 },
      { n: 'Aquatic City Vanished', f: 'atlantis', len: 65.45454 },
      { n: 'Wakka Wakka', f: 'candy', len: 76.79694 },
      { n: 'Chronos', f: 'space', len: 80 },
      { n: 'Desert Conflict', f: 'ruins', len: 80 },
      { n: 'The Desert', f: 'desert', len: 68.57143 },
      { n: 'And Just Like That', f: 'snow', len: 77.40687 },
      { n: 'Still Pickin', f: 'forest', len: 76.8 },
      { n: 'Happy Whistling Ukulele', f: 'meadow', len: 73.84048 },
      { n: 'Jungle Mission', f: 'jungle', len: 80 },
      { n: 'The Final Whistle (blue version)', f: 'final-whistle-blue', made: 1 },
      { n: 'Be Jammin', f: 'beach', len: 85.91095 },
      { n: 'Hit n Smash', f: 'volcano', len: 73.84048 },
      { n: 'Shenzhen Nightlife', f: 'city', len: 75 },
      { n: 'Funshine', f: 'menu', len: 80 },
      { n: 'Video Game Blockbuster', f: 'arena', len: 76.78465 },
      { n: 'Inspiration', f: 'inspiration', len: 80 },
      { n: 'Gotta Keep On Movin', f: 'keep-on-movin', len: 69.81184 },
      { n: 'Take the Ride', f: 'take-the-ride', len: 79.33556 },
      { n: 'Pickled Pink', f: 'pickled-pink', len: 76.8 },
      { n: 'Groovin', f: 'groovin', len: 80 },
      { n: 'Limit 70', f: 'limit-70', len: 74.8137 },
      { n: 'Breaking Bollywood', f: 'breaking-bollywood', len: 68.57143 },
      { n: 'Be Chillin', f: 'be-chillin', len: 71.62909 },
      { n: 'Mall Soundtrack', f: 'starcourt-mall', len: 74.56673 },
      { n: 'Land of Pirates', f: 'land-of-pirates', len: 59.07238 },
    ],
  };
  // The songs made for this game (`made: 1` above), shown first on the Music page.
  G.SONGS.made = [G.SONGS.menu, ...Object.values(G.SONGS.worlds), G.SONGS.final, ...G.SONGS.spare].filter(s => s.made);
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
  G.songDances = s => G.DANCES.filter(d => of[d.id] === s);
  G.danceSong = id => of[G.danceOf(id).id] || G.SONGS.dances.hop;
})();

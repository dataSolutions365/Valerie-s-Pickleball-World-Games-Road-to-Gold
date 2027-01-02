// Updates that are being tried out. While `live` is false, players don't get an update: only an admin does, on the devices and account where they
// switch it on under Admin, Testing. One with `own` goes through the check-off steps instead: the owner, then the tester, then the owner's last check (js/locked.js). `own` is its id
// there, small letters and digits, and `hold` keeps it from going live. `page` means it is only something to read. To give one to everyone, set its `live` to true. Ask with G.update('id').
(() => {
  G.UPDATES = [
    { id: 'power', live: false, n: 'Power hits', d: 'Hold Swing (space bar, click or the button) to fill a bar and hit harder. More Strength makes it harder still. The red part may fly out.', go: [['match', 'Try a match'], ['target', 'Try target practice']] },
    { id: 'mouse', live: false, n: 'Mouse play', d: 'On a computer, your player follows the mouse everywhere, and clicks and the wheel do the moves.', go: [['match', 'Try a match'], ['course', 'Try a race'], ['explore', 'Try Adventure']] },
    { id: 'bar', own: 'homebar', live: true, n: 'New Home Screen', d: 'A tidier Home Screen with a bar of five pages: Home, Games, My player, Friends and More. My section and Admin are at the top of More.', go: [['bar', 'See it']] },
    { id: 'desk', own: 'deskhome', live: false, n: 'Home Screen for computers', d: 'On a computer, the game modes are back on Home, with a bigger bar on the left, and everything grows with the window. Phones stay as they are, so try this one on a computer.', go: [['desk', 'See it']] },
    { id: 'rarehaz', own: 'rarehaz', live: false, n: 'Crabs only now and then', d: 'Crabs, sheep, falling coconuts and the other hazards come in about 1 match in 3, in every world. They still always come in the Hazard match in Career, on a Hazard havoc day and on your own courts with hazards on. Online games stay as they are. Play a few matches to see the difference.', go: [['rarehaz', 'Try a match']] },
    { id: 'loads', own: 'loads', live: false, n: 'Loading screens', d: 'Whenever the game is waiting for something, a screen with a bouncing ball says what is happening: starting a game, high scores, players online, signing in and more. My section and Admin always have it.', go: [['match', 'Start a match'], ['loads', 'See the screen']] },
  ];
  G.update = id => { const u = G.UPDATES.find(u => u.id === id); return !!(u && (u.live || u.stage === 'live' || (!u.own || u.may) && !!(G.net?.admin && G.S.set.tests?.[id]))); };
})();

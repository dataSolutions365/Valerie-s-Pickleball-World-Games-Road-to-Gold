// Updates that are being tried out. While `live` is false, players don't get an update: only an admin does, on the devices and account where they
// switch it on under Admin, Testing. One with `own` comes from a locked file (js/locked.js) and is for the owner alone until they show it; `page` means it is only something to read. To give one to everyone, set its `live` to true. Ask with G.update('id').
(() => {
  G.UPDATES = [
    { id: 'power', live: false, n: 'Power hits', d: 'Hold Swing (space bar, click or the button) to fill a bar and hit harder. More Strength makes it harder still. The red part may fly out.', go: [['match', 'Try a match'], ['target', 'Try target practice']] },
    { id: 'mouse', live: false, n: 'Mouse play', d: 'On a computer, your player follows the mouse everywhere, and clicks and the wheel do the moves.', go: [['match', 'Try a match'], ['course', 'Try a race'], ['explore', 'Try Adventure']] },
  ];
  G.update = id => { const u = G.UPDATES.find(u => u.id === id); return !!u && (!u.own || u.may) && (u.live || !!(G.net?.admin && G.S.set.tests?.[id])); };
})();

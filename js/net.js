// Online features through Firebase: leaderboards, accounts with cloud saves, and
// head-to-head matches. Matches are peer to peer (WebRTC); Firestore only passes
// the two connection notes. With no connection the rest of the game still works.
(() => {
  const CFG = { apiKey: 'AIzaSyCVGHP-eaV_U3pPzNlPloJi0VQfI5UFM8I', authDomain: 'valerie-pickleball-world-games.firebaseapp.com', projectId: 'valerie-pickleball-world-games', storageBucket: 'valerie-pickleball-world-games.firebasestorage.app', messagingSenderId: '949841705582', appId: '1:949841705582:web:e8ddb67ddc6c28442d447f' };
  const S = G.S, net = G.net = { ready: false, user: null }; let boot = null, db, auth;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('offline')); document.head.append(s); });
  const slow = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  const load = async () => {
    if (!window.firebase?.firestore) for (const f of ['app', 'auth', 'firestore']) await script('lib/firebase-' + f + '-compat.js');
    if (!firebase.apps.length) { firebase.initializeApp(CFG); auth = firebase.auth(); db = net.db = firebase.firestore(); }
    return slow(new Promise(r => { const off = auth.onAuthStateChanged(u => { r(u); setTimeout(() => off()); }); }));
  };
  // Nothing connects until the age question is answered, and never for players under 13.
  net.start = () => G.kid() || !G.ageKnown() ? Promise.reject(Object.assign(new Error('age'), { code: G.kid() ? 'age/under' : 'age/ask' })) : boot = boot || (async () => {
    net.user = await load();
    if (!net.user) net.user = (await slow(auth.signInAnonymously())).user; net.ready = true; S.online = true;
    if (net.user.isAnonymous && owner()) { own(''); switchTo(G.guestSlot(), true); G.guestSlot(null); } // the sign-in ran out: back to the guest's save
    return net;
  })().catch(e => { boot = null; throw e; });
  // Phones cut a connection when the player switches apps, and Firebase can take minutes to notice: until then every read just
  // waits. revive hangs up and dials again. Live listeners carry on by themselves and waiting notes are still sent,
  // but reads under way are turned away, so it never happens twice within a few seconds.
  let dial = null, dialed = 0; net.revive = async () => dial || (Date.now() - dialed < 4000 ? null : dial = (async () => { try { await slow(db.disableNetwork(), 3000); } catch (e) { } try { await slow(db.enableNetwork(), 3000); } catch (e) { } dial = null; dialed = Date.now(); })());
  // Reads a document or a list from the server. No answer in time: dial again and ask again. again() is called before each new try.
  net.read = async (ref, again) => { for (const ms of [5000, 8000, 0]) try { return await slow(ref.get({ source: 'server' }), ms || 8000); } catch (e) { if (!ms || e.message !== 'timeout' && e.code !== 'unavailable') throw e; again?.(); await net.revive(); await new Promise(r => setTimeout(r, 300)); } };
  let left = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (net.ready && left && Date.now() - left > 5000) net.revive(); });
  net.why = e => ({ 'auth/email-already-in-use': 'That email already has an account. Choose Sign in instead' + (net.GOOGLE ? ', or Continue with Google if you used it before.' : '.'), 'auth/invalid-email': 'That email address does not look right.', 'auth/weak-password': 'Use at least 6 characters for the password.', 'auth/wrong-password': 'Email or password is not right.', 'auth/user-not-found': 'Email or password is not right.', 'auth/invalid-credential': 'Email or password is not right.', 'auth/invalid-login-credentials': 'Email or password is not right.', 'auth/too-many-requests': 'Too many tries. Wait a few minutes.', 'auth/requires-recent-login': 'Sign in again first, then delete.', 'auth/user-mismatch': 'That is a different Google account. Choose the one this account uses.', 'age/ask': 'Answer the age question first.', 'age/under': 'Online play is for players 13 and over.', 'google/cancelled': 'Google sign-in was cancelled.', 'google/lost': 'That sign-in took too long or came back to a different window. Try again.', 'google/failed': 'Google could not sign you in. Try again.', 'auth/user-disabled': 'This account is switched off.', 'permission-denied': 'The game server refused that. Try again later.' })[e?.code] || 'Could not reach the game server. Check your connection and try again.';

  // ---------- accounts and cloud saves ----------
  net.account = () => net.user && !net.user.isAnonymous ? net.user.email : '';
  // Which account the save on this device belongs to. Known before Firebase has loaded.
  const OWN = 'valerie-pickleball-account', owner = () => { try { return localStorage.getItem(OWN) || ''; } catch (e) { return ''; } }, own = id => { try { id ? localStorage.setItem(OWN, id) : localStorage.removeItem(OWN); } catch (e) { } };
  net.signedIn = () => !G.kid() && (net.ready ? !!net.account() : !!owner());
  const pack = () => ({ data: JSON.stringify(S), at: S.at || Date.now() }), slot = () => db.doc('saves/' + net.user.uid);
  const newer = (a, b) => (a.xp || 0) !== (b.xp || 0) ? (a.xp || 0) > (b.xp || 0) : (a.at || 0) > (b.at || 0);
  // Guest progress belongs to the device, signed-in progress to the account. While someone is signed in the guest's
  // save waits in its own slot. A new account takes the guest's progress with it, and the next guest starts fresh.
  // keep: the same person carries on, so an answer to the age question that the new save lacks comes along.
  const switchTo = (o, keep) => { const age = S.age; G.adopt(o || {}); if (keep && !G.ageKnown()) S.age = age; S.online = true; net.forgetSent(); G.saveNow(); };
  net.signUp = async (email, pw) => { await net.start(); const c = firebase.auth.EmailAuthProvider.credential(email, pw); net.user = (await (net.user?.isAnonymous ? net.user.linkWithCredential(c) : auth.createUserWithEmailAndPassword(email, pw))).user; own(net.user.uid); G.guestSlot(null); await slow(slot().set(pack())).catch(() => G.cloudSave()); };
  net.signIn = async (email, pw) => {
    await net.start(); net.hold = true;
    try {
      // A guest's leaderboard row can only be removed by that guest, and is posted again when they return.
      await net.away?.(); if (net.user.isAnonymous) await net.unpost().catch(() => { });
      net.user = (await auth.signInWithEmailAndPassword(email, pw)).user; await net.pull();
    } catch (e) { if (net.account()) await guest(); net.hold = false; G.cloudSave(); throw e; }
  };
  // ---------- Sign in with Google ----------
  // The page goes to Google and comes back with a signed note saying who it is. No pop-up window is used, because
  // those get lost when the game is opened from an iPhone's Home Screen. Only the email address is asked for.
  // GOOGLE is the web client id from the Firebase console (Authentication, Sign-in method, Google). Empty hides the buttons.
  // The game's address must be on that client's list of redirect addresses. Sign in with Apple can sit beside it later.
  net.GOOGLE = '949841705582-gv9o9lc47jn400p77ivh6ss616s047sh.apps.googleusercontent.com';
  const HOP = 'valerie-pickleball-google', hex = a => [...a].map(b => b.toString(16).padStart(2, '0')).join(''), rnd = () => hex(crypto.getRandomValues(new Uint8Array(24)));
  // erase: the trip is to prove who it is before the account is deleted, or 'fix' before an admin corrects a birth date.
  net.google = async erase => {
    const hop = { erase: erase || false, state: rnd(), nonce: rnd(), at: Date.now(), q: location.search }, hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(hop.nonce));
    localStorage.setItem(HOP, JSON.stringify(hop)); G.saveNow();
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: net.GOOGLE, redirect_uri: location.origin + '/', response_type: 'id_token', scope: 'openid email', state: hop.state, nonce: hex(new Uint8Array(hash)), prompt: 'select_account' }));
  };
  // What Google sent back, read once and taken out of the address straight away.
  net.back = (() => {
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('state') || !(h.has('id_token') || h.has('error'))) return null;
    let hop = null; try { hop = JSON.parse(localStorage.getItem(HOP)); localStorage.removeItem(HOP); } catch (e) { }
    history.replaceState(null, '', location.pathname + (hop?.q || ''));
    if (!hop || hop.state !== h.get('state') || Date.now() - hop.at > 9e5) return { code: 'google/lost', erase: hop?.erase };
    return h.has('error') ? { erase: hop.erase, code: h.get('error') === 'access_denied' ? 'google/cancelled' : 'google/failed' } : { erase: hop.erase, token: h.get('id_token'), nonce: hop.nonce };
  })();
  const proof = b => new firebase.auth.OAuthProvider('google.com').credential({ idToken: b.token, rawNonce: b.nonce });
  // Returns true for a new account, which keeps the guest's progress, and false for one that already existed.
  net.finish = async () => {
    const b = net.back; net.back = null; if (b.code) throw b; await net.start(); net.hold = true;
    try {
      let c = proof(b);
      if (net.user.isAnonymous) {
        try { net.user = (await net.user.linkWithCredential(c)).user; own(net.user.uid); G.guestSlot(null); net.hold = false; await slow(slot().set(pack())).catch(() => G.cloudSave()); return true; }
        catch (e) { if (!['auth/credential-already-in-use', 'auth/email-already-in-use'].includes(e.code)) throw e; c = e.credential || c; }
        await net.unpost().catch(() => { });
      }
      await net.away?.(); net.user = (await auth.signInWithCredential(c)).user; await net.pull(); return false;
    } catch (e) { if (net.account()) await guest(); net.hold = false; G.cloudSave(); throw e; }
  };
  // Loads the account's save. Returns true if what is on screen changed.
  net.pull = async () => {
    const mine = owner() === net.user.uid; net.hold = true; const d = await slow(slot().get({ source: 'server' })).catch(e => { net.hold = !mine; throw e; }); let o = null; if (d.exists) try { o = JSON.parse(d.data().data); } catch (e) { }
    const swap = !mine || (o && newer(o, S)); if (!mine && !owner()) G.guestSlot(S);
    const had = mine && { ...S }; let dressed = false; if (swap) { switchTo(o, true); if (had) G.takeLook(had); } else dressed = G.takeLook(o); // the newest character wins, whichever save has more progress
    own(net.user.uid); net.hold = false; leftAt(net.user.uid).delete().catch(() => { }); if (!o || !swap || S.lookAt !== (o.lookAt || 0)) { G.saveNow(); await slow(slot().set(pack())).catch(() => G.cloudSave()); } return !!swap || dressed;
  };
  const down = async () => { net.user = null; net.ready = false; boot = null; try { await firebase.app().delete(); } catch (e) { } };
  const guest = async () => { try { await auth.signOut(); if (!G.ageKnown()) { await down(); net.hold = false; return; } net.user = (await slow(auth.signInAnonymously())).user; } catch (e) { net.user = null; net.ready = false; boot = null; } net.hold = false; };
  net.MAIL = 'noreply@' + CFG.authDomain; // who the reset email comes from
  net.reset = async email => { await net.start(); await auth.sendPasswordResetEmail(email); };
  net.signOut = async () => { await net.start(); await net.away?.(); if (net.account()) await slow(push()); clearTimeout(ct); ct = 0; net.hold = true; own(''); switchTo(G.guestSlot()); G.guestSlot(null); await guest(); };
  // ---------- deleting everything saved online ----------
  // The server only deletes an account soon after its owner signed in, so they prove it is them first: with their password,
  // or with another trip to Google. That comes before anything is removed, so a wrong password leaves the account whole.
  net.ways = () => (net.user?.providerData || []).map(p => p.providerId);
  net.eraseWith = async pw => { await net.start(); await net.user.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(net.user.email, pw)); await net.erase(); };
  net.finishErase = async () => { const b = net.back; net.back = null; if (b.code) throw b; await net.start(); if (!net.account()) throw { code: 'google/lost' }; await net.user.reauthenticateWithCredential(proof(b)); await net.erase(); };
  // Every note this player can have on the server. Score rows are worked out from the day the account was made,
  // because a save from another device may not know about all of them.
  const traces = async u => {
    const id = u.uid, day = t => Math.floor((t - 216e5) / 864e5), ids = new Set([S.per.d?.id, S.per.w?.id, ...S.per.old].filter(Boolean)), first = day(Date.parse(u.metadata.creationTime) || Date.now()) - 1;
    for (let d = first; d <= day(Date.now()) + 1; d++) ids.add('d' + d).add('w' + Math.floor((d - 4) / 7));
    const found = await Promise.all([['rooms', 'host'], ['rooms', 'guest'], ['invites', 'from'], ['invites', 'to'], ['plannotes', 'uid']].map(([c, f]) => slow(db.collection(c).where(f, '==', id).get({ source: 'server' }))));
    return [...new Set([...['saves', 'testers', 'boards', 'activity', 'online', 'planread'].map(c => c + '/' + id), ...Array.from({ length: 20 }, (_, n) => 'errors/' + id + '_' + n), ...[...ids].map(p => 'periods/' + p + '/rows/' + id), ...found.flatMap(q => q.docs.map(d => d.ref.path))])];
  };
  const clearTraces = async u => { const all = await traces(u); for (let i = 0; i < all.length; i += 400) { const b = db.batch(); for (const p of all.slice(i, i + 400)) b.delete(db.doc(p)); await slow(b.commit()); } };
  // For a player who answers under 13: takes away whatever this device had put online before. The progress on the device stays.
  // This is the only thing that connects for them. It never signs anyone in, and net.ready stays false, so nothing is sent.
  // If it fails, say without a connection, toWipe stays true and the next visit tries again.
  // Is this an admin? Without proof it looks at who is signed in on this device. With proof (a credential) it checks in a
  // separate, short-lived connection, so the sign-in and save on this device are left alone. Used to correct a birth date.
  net.isAdmin = async proof => {
    const u = await load(), staff = async (d, id) => (await slow(d.doc('staff/' + id).get({ source: 'server' }))).exists; if (!proof) return !!u && !u.isAnonymous && staff(db, u.uid);
    const app = firebase.initializeApp(CFG, 'check'), a2 = app.auth(), d2 = app.firestore();
    try { await a2.setPersistence('none'); const c = await slow(a2.signInWithCredential(proof)); if (c.additionalUserInfo?.isNewUser) { await c.user.delete(); return false; } return await staff(d2, c.user.uid); } finally { app.delete().catch(() => { }); }
  };
  net.isAdminPw = (email, pw) => load().then(() => net.isAdmin(firebase.auth.EmailAuthProvider.credential(email, pw)));
  net.isAdminBack = async () => { const b = net.back; net.back = null; if (b.code) throw b; await load(); return net.isAdmin(proof(b)); };
  net.toWipe = () => G.kid() && !G.ageWait() && !!(owner() || S.online);
  net.grown = !net.toWipe() && G.grow(); // turned 13 since the last visit
  net.wiped = () => { own(''); S.online = false; G.saveNow(); };
  // Returns { email, ways } when all that is left is the login itself, which the server only deletes after a fresh sign-in.
  // That login then goes on the admin's Logins list: an error note with a fixed text, so only admins can read it. It holds
  // no name, email or age, only the user id it is filed under. Number 19 is kept free for it. Finishing the deletion or using the login again removes it.
  const LEFT = 'Login to delete', leftAt = id => db.doc('errors/' + id + '_19');
  const flagLeft = id => slow(leftAt(id).set({ msg: LEFT, where: '', scr: LEFT, device: 'computer', app: 'Other', name: 'Player', at: firebase.firestore.FieldValue.serverTimestamp() }));
  net.leftovers = async () => (await net.read(db.collection('errors').where('scr', '==', LEFT).limit(200))).docs.map(d => ({ id: d.id, uid: d.id.split('_')[0], t: d.data().at?.toMillis?.() || 0 })).sort((a, b) => b.t - a.t);
  net.isLeft = e => e.scr === LEFT;
  net.wipe = async prove => {
    const u = await load(); if (!u) return net.wiped();
    if (!u.isAnonymous && (await slow(db.doc('staff/' + u.uid).get({ source: 'server' }))).exists) return; // the people who run the game: someone was trying the question out
    if (prove) await u.reauthenticateWithCredential(prove(u)); await clearTraces(u);
    try { await u.delete(); } catch (e) { if (e.code !== 'auth/requires-recent-login') throw e; if (!u.isAnonymous) { await flagLeft(u.uid); return { email: u.email, ways: u.providerData.map(p => p.providerId) }; } await auth.signOut(); }
    net.wiped();
  };
  net.wipeWith = pw => net.wipe(u => firebase.auth.EmailAuthProvider.credential(u.email, pw));
  net.wipeBack = async () => { const b = net.back; net.back = null; if (b.code) throw b; return net.wipe(() => proof(b)); };
  net.wipeStop = async () => { await auth.signOut(); net.wiped(); };
  net.erase = async () => {
    await net.start(); await net.away?.(); const u = net.user, had = !!net.account(); clearTimeout(ct); clearTimeout(bt); ct = bt = 0; net.hold = true; // hold: nothing new is sent meanwhile
    try {
      await clearTraces(u); await u.delete().catch(e => { if (had || e.code !== 'auth/requires-recent-login') throw e; return auth.signOut(); }); // an old guest id holds nothing by now
    } catch (e) { net.hold = false; throw e; }
    own(''); if (had) { switchTo(G.guestSlot()); G.guestSlot(null); } S.train.on = S.online = S.set.share = S.set.online = false; net.forgetSent(); await down(); net.hold = false; G.saveNow();
  };
  let ct = 0, bt = 0;
  // Sends the save, after checking whether another device changed the character since. A device left open with an old
  // character would otherwise put it back for the whole account.
  const push = () => { const ref = slot(); return db.runTransaction(async t => { const d = await t.get(ref); let o = null; try { o = d.exists && JSON.parse(d.data().data); } catch (e) { }
    if (net.hold || ref.id !== net.user?.uid) return; if (o && G.takeLook(o)) { G.saveNow(); if (G.ui.at === 'menu' && !document.querySelector('.modal')) { G.ui.show('menu'); G.stage.cur.setLook(S.look); } } t.set(ref, pack()); }); };
  G.cloudFlush = async () => { clearTimeout(ct); ct = 0; if (net.ready && !net.hold && net.account()) await push().catch(e => { if (e.code !== 'permission-denied' && !ct) ct = setTimeout(G.cloudFlush, 6e4); }); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && ct) G.cloudFlush(); }); // switching apps soon after a change
  G.cloudSave = () => { if (!net.ready) return; if (net.account() && !ct) ct = setTimeout(G.cloudFlush, 12000); if (!bt) bt = setTimeout(() => { bt = 0; net.post().catch(() => { }); }, 3000); };

  // ---------- leaderboards ----------
  const BAD = /(fuck|shit|bitch|cunt|dick|cock|pussy|nigg|fag|slut|whore|rape|nazi|porn|sex|penis|vagina|asshole)/i;
  G.cleanName = (n, d = 'Player') => { n = String(n || '').replace(/[^\p{L}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14); return !n || BAD.test(n.replace(/[^a-z]/gi, '')) ? d : n; };

  // ---------- online matches ----------
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] }, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 3500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
  // Never trust the other side: keep only known item ids, hex colours and small numbers.
  const HEX = /^#[0-9a-f]{6}$/i; const cleanLook = l => { const o = G.defaultLook(); l = l && typeof l === 'object' ? l : {}; for (const k in o) { const v = l[k]; if (k === 'size') continue; if (HEX.test(o[k])) { if (HEX.test(v)) o[k] = v; } else if (k === 'padArt') { if (G.padArt(v)) o[k] = v; } else if (k === 'rank') { if (/^\d\d?$/.test(v) && G.RANKS[+v]) o[k] = v; } else if (k === 'group') { if (/^\d$/.test(v) && G.GROUPS[+v]) o[k] = v; } else if (k === 'vet') { if (Object.prototype.hasOwnProperty.call(G.VETS, v)) o[k] = v; } else if (k === 'paddle') { if (G.PADDLES.some(p => p.id === v)) o[k] = v; } else if (G.ITEMS[k]?.some(i => i.id === v)) o[k] = v; } return G.suitUp(o); };
  const cleanSkills = s => { const o = {}; for (const [k] of G.SKILLS) o[k] = G.clamp(Math.floor(+s?.[k]) || 0, 0, 10); return o; };
  const hello = () => ({ t: 'hi', name: G.cleanName(S.name), look: S.look, skills: S.skills, serves: G.myServes(), serve: S.serve, assist: !!S.set.assist });
  class Link {
    constructor(pc) { this.pc = pc; this.q = []; this.open = false; pc.addEventListener('connectionstatechange', () => { if (['failed', 'closed'].includes(pc.connectionState)) this.drop(); if (pc.connectionState === 'disconnected') setTimeout(() => pc.connectionState === 'disconnected' && this.drop(), 5000); }); addEventListener('pagehide', () => this.send({ t: 'bye' })); }
    bind(ch) { const fast = ch.label === 'fast'; this[fast ? 'fast' : 'sure'] = ch; ch.onopen = () => { if (this.fast?.readyState === 'open' && this.sure?.readyState === 'open' && !this.open) { this.open = true; this.sure.send(JSON.stringify(hello())); } }; ch.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 16000) return; let d; try { d = JSON.parse(e.data); } catch (x) { return; } if (d?.t === 'hi') { this.peer = { name: G.cleanName(d.name), look: cleanLook(d.look), skills: cleanSkills(d.skills), serves: G.SERVES.map(s => s.id).filter(id => Array.isArray(d.serves) && d.serves.includes(id)), serve: String(d.serve), assist: !!d.assist }; this.onReady?.(this); return; } if (d?.t === 'bye') return this.drop(); this.onMsg?.(d); }; ch.onclose = () => this.drop(); }
    send(d, fast) { const c = fast ? this.fast : this.sure; if (c?.readyState === 'open') try { c.send(JSON.stringify(d)); } catch (e) { } }
    drop() { if (this.dead) return; this.dead = true; try { this.pc.close(); } catch (e) { } this.onDrop?.(); }
    close() { this.onDrop = null; this.send({ t: 'bye' }); setTimeout(() => this.drop(), 150); }
  }
  net.host = async (onCode, o = {}) => {
    await net.start(); const pc = new RTCPeerConnection(ICE), L = new Link(pc); L.bind(pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 })); L.bind(pc.createDataChannel('sure')); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
    const code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % 32]).join(''), ref = db.doc('rooms/' + code); await slow(ref.set({ host: net.user.uid, guest: null, offer: pc.localDescription.sdp, answer: null, ...o, at: firebase.firestore.FieldValue.serverTimestamp() })); onCode(code);
    const off = ref.onSnapshot(s => { const d = s.data(); if (d?.answer && !pc.currentRemoteDescription && !L.got) { L.got = true; L.uid = d.guest; pc.setRemoteDescription({ type: 'answer', sdp: d.answer }).catch(() => L.drop()); } }, () => L.drop()); L.cancel = () => { off(); ref.delete().catch(() => { }); }; L.host = true; return L;
  };
  // ask: gets what the host chose, and answers whether this player still wants in.
  net.join = async (code, ask) => {
    await net.start(); code = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 5) throw Object.assign(new Error(), { say: 'Codes have 5 letters or numbers.' }); const ref = db.doc('rooms/' + code), s = await slow(ref.get()); const d = s.data(); if (!s.exists || d.guest || d.at && Date.now() - d.at.toMillis() > 18e5) throw Object.assign(new Error(), { say: 'No open game with that code. Ask your friend for a new one.' });
    if (ask && !await ask({ powers: d.pw === true, official: d.of === true })) return null;
    const pc = new RTCPeerConnection(ICE), L = new Link(pc); L.uid = d.host; pc.ondatachannel = e => L.bind(e.channel); await pc.setRemoteDescription({ type: 'offer', sdp: d.offer }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); await slow(ref.update({ guest: net.user.uid, answer: pc.localDescription.sdp })); L.cancel = () => { }; return L;
  };

  // Two to four players: everyone connects to the host, who passes messages along. Player 0 is the host.
  net.Party = class {
    constructor(links, host) {
      Object.assign(this, { links, host, n: links.length + 1, gone: new Set(), rdy: new Set() });
      links.forEach((L, k) => {
        const i = k + 1; L.onReady = null;
        L.onMsg = d => {
          if (!d || typeof d !== 'object') return; let from = host ? i : 0;
          if (host) { if (d.all) links.forEach(o => { if (o !== L) o.send({ ...d, f: i }, !!d.fast); }); } else if (Number.isInteger(d.f)) from = d.f;
          if (d.rdy && host) { this.rdy.add(i); return this.check(); } if (d.go && !host) return this.start(); if (d.left && !host) return this.left(+d.left);
          this.onMsg?.(d, from);
        };
        L.onDrop = () => { if (this.closed) return; if (host) links.forEach(o => o.send({ left: i })); this.left(host ? i : 0); };
      });
    }
    send(d, fast) { if (fast && d.all) d.fast = 1; for (const L of this.links) L.send(d, fast); }
    left(i) { if (this.gone.has(i)) return; this.gone.add(i); this.onLeft?.(i); this.check(); }
    // Holds the start until every player's device has built the world.
    ready(go) { this.onGo = go; if (this.host) { this.rdy.add(0); this.check(); } else this.send({ rdy: 1 }); this.rt = setTimeout(() => this.host ? this.check(true) : this.start(), this.host ? 15000 : 20000); }
    check(force) { if (!this.host || !this.onGo) return; for (let i = 0; i < this.n; i++) if (!force && !this.rdy.has(i) && !this.gone.has(i)) return; this.send({ go: 1 }); this.start(); }
    start() { const f = this.onGo; this.onGo = null; this.rdy.clear(); clearTimeout(this.rt); f?.(); }
    close() { this.closed = true; clearTimeout(this.rt); for (const L of this.links) { L.cancel?.(); L.close(); } }
  };
  // What the host sends to begin. Checked here too, since it comes from another player's device.
  net.cleanStart = d => {
    const w = G.world(d?.w); if (!w || !['match', 'course', 'target', 'cup'].includes(d.kind) || !Array.isArray(d.players) || d.players.length < 2 || d.players.length > 4 || d.kind === 'cup' && d.players.length < 4) return null; const num = (v, a) => G.clamp(+v || 0, -a, a);
    return { kind: d.kind, w: w.id, wx: G.clamp(Math.floor(+d.wx) || 0, 0, w.wx.length - 1), you: G.clamp(Math.floor(+d.you) || 0, 0, d.players.length - 1), friends: !!d.friends, rules: d.kind === 'match' && d.rules === 'official' ? 'official' : 'quick', powers: d.kind !== 'course' && d.powers === true, r: G.clamp(Math.floor(+d.r) || 0, 0, 2),
      players: d.players.map(p => ({ uid: String(p?.uid || '').slice(0, 40), name: G.cleanName(p?.name), look: cleanLook(p?.look), skills: cleanSkills(p?.skills), serves: G.SERVES.map(s => s.id).filter(id => Array.isArray(p?.serves) && p.serves.includes(id)), serve: String(p?.serve), assist: !!p?.assist, team: p?.team ? 1 : 0, ai: !!p?.ai, skill: G.clamp(+p?.skill || 0, 0, 1) })),
      haz: (Array.isArray(d.haz) ? d.haz : []).slice(0, 16).filter(h => ['roam', 'air', 'vent', 'slick', 'pad'].includes(h?.t) && (h.model === undefined || HAZ.includes(h.model))).map(h => ({ t: h.t, model: h.model, x: num(h.x, 9), z: num(h.z, 9), y: num(h.y, 9), y0: num(h.y0, 9), vx: num(h.vx, 9), vz: num(h.vz, 9), r: num(h.r, 3), every: num(h.every, 30), ph: num(h.ph, 60), state: num(h.state, 9), cd: 0 })) };
  };
  const HAZ = ['sheep', 'acorn', 'stone', 'scarab', 'crab', 'coconut', 'penguin', 'tumble', 'lava', 'drone', 'asteroid', 'gummy', 'jelly'];
  net.hello = hello;

  // Host side: read the friends' input, send snapshots 20 times a second.
  const r2 = v => Math.round(v * 100) / 100;
  net.HostSync = class {
    constructor(link, m) { this.link = link; this.m = m; this.host = true; this.acc = 0; link.onMsg = (d, from) => { const p = m.players[from]; if (p?.ctl !== 'net') return; if (Array.isArray(d.i)) { p.in.x = G.clamp(+d.i[0] || 0, -1, 1); p.in.z = G.clamp(+d.i[1] || 0, -1, 1); p.in.a = typeof d.i[2] === 'number' ? Math.sign(d.i[2]) * .8 : null; p.in.to = Number.isFinite(d.i[3]) && Number.isFinite(d.i[4]) ? { x: G.clamp(d.i[3], -5, 5), z: G.clamp(d.i[4], -10, 10) } : null; } if (['drive', 'dink', 'lob', 'move'].includes(d.k)) m.press(p, d.k); if (d.r) m.release(p); if (d.use) m.use(p); }; }
    send(d) { if (d.use) this.m.use(this.m.players.find(p => p.ctl === 'me')); }
    push(dt) {
      const m = this.m; if (m.events.length) this.link.send({ ev: m.events.map(e => { const o = {}; for (const k in e) o[k] = k === 'p' ? e.p.i : typeof e[k] === 'number' ? r2(e[k]) : e[k]; return o; }) });
      this.acc += dt; if (this.acc < .05) return; this.acc = 0; const b = m.ball; this.link.send({ n: this.n = (this.n || 0) + 1, t: r2(m.t), b: [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.ax].map(r2).concat(b.live ? 1 : 0, b.last, b.bounces, b.fire, b.sp || 0, r2(this.m.rate)), X: m.patches.map(h => [h.id, h.kind, r2(h.x), r2(h.z), h.r, r2(h.life)]), P: m.players.map(p => [r2(p.x), r2(p.z), r2(p.vx), r2(p.vz), p.item, p.fx.big ? 1 : 0, p.fx.shoes ? 1 : 0, p.slow ? 1 : 0, p.fx.fire ? 1 : 0, p.side, p.fx.next || (p.fx.gold ? 'gold' : p.fx.crowd ? 'crowd' : 0), r2(p.y), p.mv?.k || 0, r2(p.down), p.ctl === 'net' ? m.moveFor(p).k : '']), s: m.score, sv: m.serving, si: m.server.i, sn: m.serverNo, st: m.state, mt: m.meter ? r2(m.meter.v) : null, sy: m.server.style, H: m.haz.map(h => [r2(h.x), r2(h.z), r2(h.y || 0), r2(h.ph || 0), h.state || 0, r2(h.vx || 0), r2(h.vz || 0)]), O: m.orbs.map(o => [o.id, o.kind, r2(o.x), r2(o.z), r2(o.life)]), L: m.landing ? [r2(m.landing.x), r2(m.landing.z)] : null, ov: m.over ? m.winner : null }, true);
    }
  };
  const MOVES = ['jump', 'slam', 'dive', 'trick'];
  // Guest side: same shape as a Match, filled from snapshots.
  net.RemoteMatch = class {
    constructor(cfg, link) { const m = new G.Match(cfg); Object.assign(this, m); this.events = []; this.link = link; this.haz = cfg.haz; link.onMsg = d => { if (Array.isArray(d.ev)) for (const e of d.ev.slice(0, 40)) { if (!e || typeof e.e !== 'string') continue; if (e.p !== undefined) { e.p = this.players[e.p]; if (!e.p) continue; } if (e.kind && ['grab', 'power'].includes(e.e) && !G.POWERS[e.kind]) continue; this.events.push(e); } else if (d.n > (this.last || 0)) { this.last = d.n; this.apply(d); } }; }
    apply(d) { try { const b = this.ball, B = d.b; [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.ax, b.live, b.last, b.bounces, b.fire] = B; b.sp = G.POWERS[B[11]] ? B[11] : 0; b.dull = b.bounces > 0; this.rate = G.clamp(+B[12] || 1, .1, 1); this.patches = (Array.isArray(d.X) ? d.X : []).slice(0, 6).filter(h => ['frost', 'lava', 'vines', 'whirl'].includes(h[1])).map(([id, kind, x, z, r, life]) => ({ id, kind, x, z, r: G.clamp(+r || 0, .1, 3), life })); b.served = true; d.P.forEach((q, i) => { const p = this.players[i]; p.tx = q[0]; p.tz = q[1]; p.vx = q[2]; p.vz = q[3]; p.item = G.POWERS[q[4]] ? q[4] : null; p.fx = { big: q[5], shoes: q[6], fire: q[8], next: G.POWERS[q[10]] ? q[10] : 0 }; p.slow = q[7]; p.side = q[9]; p.y = G.clamp(+q[11] || 0, 0, 3); p.mv = MOVES.includes(q[12]) ? { k: q[12] } : null; p.down = +q[13] || 0; p.can = MOVES.includes(q[14]) ? q[14] : ''; }); this.t = d.t; this.score = [+d.s[0], +d.s[1]]; this.serving = d.sv ? 1 : 0; this.serverNo = d.sn === 1 ? 1 : 2; this.server = this.players[d.si] || this.players[0]; this.state = d.st; this.server.style = G.serveStyle(d.sy).id; this.meter = d.mt === null ? null : { v: d.mt }; d.H.forEach((h, i) => { const o = this.haz[i]; if (o) [o.x, o.z, o.y, o.ph, o.state, o.vx, o.vz] = h; }); this.orbs = d.O.filter(o => G.POWERS[o[1]]).slice(0, 6).map(([id, kind, x, z, life]) => ({ id, kind, x, z, life })); this.landing = d.L ? { x: d.L[0], z: d.L[1] } : null; if (d.ov !== null && !this.over) { this.over = true; this.winner = d.ov; } } catch (e) { } }
    update(dt) { this.t += dt; const b = this.ball, M = G.Match.prototype; if (this.state === 'rally') { M.move.call(this, b, dt * (this.rate || 1), this.windNow(), this.env); if (b.y < G.COURT.R && b.vy < 0) M.rebound.call(this, b, this.env); } for (const p of this.players) { if (p.tx === undefined) continue; p.tx += p.vx * dt; p.tz += p.vz * dt; const k = 1 - Math.exp(-dt * 14); p.x += (p.tx - p.x) * k; p.z += (p.tz - p.z) * k; } }
    moveFor(p) { return { k: p.can || '' }; } windNow() { return G.Match.prototype.windNow.call(this); } callScore() { return G.Match.prototype.callScore.call(this); } inCourt(x, z) { return G.Match.prototype.inCourt.call(this, x, z); }
  };
  net.GuestSync = class { constructor(link) { this.link = link; this.guest = true; this.acc = 0; } send(d) { this.link.send(d); } frame(dt, pad, vs) { this.acc += dt; if (this.acc < .05) return; this.acc = 0; this.link.send({ i: [r2(pad.x * vs), r2(pad.z * vs), pad.a].concat(pad.to ? [r2(pad.to.x), r2(pad.to.z)] : []) }, true); } };
  net.cleanLook = cleanLook;
})();

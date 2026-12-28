// Everything the commentator says. js/caster.js decides when. The recordings are voice/her.mp3 and voice/him.mp3, one long file each.
//
// To change the words: edit them here, then run voice/record.py, which records every line again and rewrites js/cuts.js (where each line sits in the files).
// Keep lines short, since play goes on underneath. Players of all ages hear them, some play in a wheelchair, and two people can share one screen, so: no names,
// no he or she, nothing about feet or legs, and nothing unkind. Lines that say "you" are only used when it is clear who "you" is.
//
// To add a voice: record every line in one MP3 (voice/record.py makes the computer voices), put it in voice/ under a short id, add where each line sits to
// js/cuts.js under the same id, and name it here. Every place that offers a choice of voice reads this list. A line the voice doesn't have is skipped.
G.VOICES = [['her', 'Woman'], ['him', 'Man']];
(() => {
  const L = G.LINES = {
    // The start of a match. Then one for each world, one for the biggest final, and one for practice.
    hello: ['Here we go!', 'Let’s play some pickleball!', 'Players ready? Let’s have a great one!'],
    final: ['This is it! The final of the Pickleball World Games!', 'One match left, and gold is on the line!'],
    drill: ['Practice time! Let’s see what you can do.', 'Warm up time! Take your best shot.'],
    // How a rally ended.
    ace: ['Ace! Nobody touched it!', 'What a serve! That’s an ace!', 'Untouchable! Ace!'],
    winner: ['Winner! What a shot!', 'Nobody’s getting to that one!', 'Past everyone! Beautiful!', 'That one’s a winner!'],
    net: ['Into the net!', 'The net wins that one.', 'Oh, caught by the net!', 'Just too low.'],
    short: ['That one never made it over.', 'Not enough on it!'],
    out: ['Out! Just too long.', 'That one floats long!', 'It’s out!', 'Oh, so close, but out!'],
    serveout: ['The serve is out.', 'Too much on that serve!'],
    servekitchen: ['The serve lands in the kitchen!', 'Short serve! It has to clear the kitchen.'],
    kitchen: ['In the kitchen! You can’t volley from there!', 'Kitchen violation!'],
    bounce: ['Too early! It has to bounce first.', 'Oh, the two bounce rule!'],
    long: ['What a rally!', 'Listen to this crowd! Wow!', 'That rally had everything!', 'Incredible! Neither side would give up!'],
    replay: ['We’ll play that one again.', 'No harm done. Replay the point!'],
    second: ['Second server.'], sideout: ['Side out!', 'Side out. The serve changes hands.'],
    double: ['Golden touch! That point counts double!'],
    // The shape of the game.
    runyou: ['You are on fire!', 'You’re on a roll!', 'They can’t stop you right now!'],
    runthem: ['Your opponents are heating up!', 'Time to turn this around!'],
    back: ['All the way back! What a comeback!', 'We are all tied up! What a fight!'],
    gamepoint: ['Game point!', 'Here comes game point!'],
    win: ['You win! What a performance!', 'That’s the game! Victory is yours!', 'You did it! Great win!'],
    winbig: ['Total domination! What a win!', 'That was a masterclass! You win!'],
    winclose: ['What a finish! You win it by a whisker!', 'You held your nerve! What a win!'],
    lose: ['That’s the game. Great effort out there!', 'Not this time, but what a battle!', 'Good game! You’ll get the next one.'],
    over: ['That’s the game! What a match!', 'And that’s it! Well played, everyone!'],
    champion: ['Here is your gold medal champion!', 'Gold! What a champion!'], podium: ['Let’s hear it for our medal winners!'],
    // During a rally.
    smash: ['Smash!', 'Boom! What a hit!', 'Big smash!'], slam: ['Fire slam!', 'Oh, that’s hot! Fire slam!'],
    trick: ['Trick shot! Are you kidding me?', 'Did you see that? What a trick shot!'], dive: ['What a save!', 'Amazing dive!', 'How did that come back?'],
    lob: ['Up it goes!', 'High in the sky!'], perfect: ['Perfect shot!', 'Right in the sweet spot!', 'Beautiful!'], dink: ['Soft hands!', 'Lovely little dink.'],
    rally: ['This rally is heating up!', 'They’re still going!', 'Back and forth they go!'], rally2: ['This is unbelievable! Still going!', 'Somebody has to miss sometime!'],
    whiff: ['Oh, swing and a miss!'], trip: ['Oh no, watch out!', 'Careful out there!', 'Ouch! That got in the way!'], slip: ['Whoa! It’s slippery out there!'], hot: ['Hot, hot, hot!'], hit: ['Where did that bounce go?', 'Off the obstacle! It’s still in play!'],
    // Practice drills.
    bull: ['Bullseye!', 'Right in the middle!'], ten: ['Ten seconds left!'], time: ['Time’s up! Nice work!', 'And that’s time! Well done!'],
    // Obstacle courses.
    marks: ['Racers, get ready!', 'On your marks!'], lead: ['You take the lead!', 'You’re out in front!'], passed: ['You’ve been passed! Go get that lead back!', 'Someone’s in front of you now!'],
    crash: ['Ooh, that one hurt!', 'Shake it off! Keep going!', 'Right into it!'], boost: ['Turbo time!', 'Look at that speed!'], half: ['Halfway there!'], stretch: ['Final stretch! Give it everything!', 'The finish line is right there!'],
    gold: ['Gold! What a run!', 'That’s a gold medal run!'], silver: ['Silver! Fantastic run!'], bronze: ['Bronze! Nice run!'], finish: ['Across the line! Good effort!'],
  };
  // A welcome for each world (w_ and its id) and a call for each power-up (p_ and its id).
  const worlds = { beach: 'Welcome to Sunny Shores! Sun, sand and pickleball!', meadow: 'Welcome to Windmill Meadows! Watch that breeze!', jungle: 'Welcome to the Emerald Jungle! It’s wild out here!', forest: 'Welcome to Maple Hollow! What a beautiful autumn day!', snow: 'Welcome to Frostpeak! It is freezing up here!', desert: 'Welcome to Mirage Dunes! Can you believe your eyes?', ruins: 'Welcome to the Lost Temple! Who knows what’s hiding here!', volcano: 'Welcome to Ember Isle! It’s hot, and getting hotter!', city: 'Welcome to Neo Metro! The city lights are on!', space: 'Welcome to Lunar Orbit! Pickleball, on the moon!', arena: 'Welcome to the Grand Arena! What a crowd!', candy: 'Welcome to Candy Cloud Kingdom! How sweet is this?', atlantis: 'Welcome to Sunken Atlantis! We are deep under the sea!', golden: 'Welcome to the Golden Summit! This is where legends play!' };
  const powers = { fire: 'Fireball!', big: 'Giant paddle!', shoes: 'Turbo speed!', ice: 'Deep freeze!', curve: 'Banana spin!', shield: 'A second chance!', slow: 'Time bubble!', wave: 'Here comes a big wave!', twirl: 'Windmill spin!', vines: 'Creeping vines!', leaf: 'Leaf storm!', frost: 'Frozen ball!', mirage: 'It’s a mirage!', stone: 'Stone ball!', lava: 'Lava ball!', warp: 'Warp ball!', hang: 'Gravity flip!', crowd: 'Listen to that crowd roar!', gum: 'Bubblegum ball!', whirl: 'Whirlpool!', gold: 'The golden touch!' };
  for (const k in worlds) L['w_' + k] = [worlds[k]]; for (const k in powers) L['p_' + k] = [powers[k]];
  // The score, made of one number after another: a_ is said with more to come, b_ comes last, and t_ is for a tie. Past 21 the score isn't called.
  const N = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one'.split(' ');
  N.forEach((n, i) => { L['a_' + i] = [n + ',']; L['b_' + i] = [n + '.']; L['t_' + i] = [n + ' all.']; });
})();

# BG Paddleventure: Road to Gold Adventure

A 3D pickleball game that runs in the browser on phones and computers. It mixes traditional pickleball with Olympic-style medals, obstacle courses and a world to explore.

## What is in the game

| Mode | What you do |
| --- | --- |
| Career | Five matches in each world, up to three stars each. Win the fifth to beat the world champion. |
| Adventure | Walk around each world, find coins, chests and golden paddles, and take on quests and rivals. |
| Obstacle courses | Race through one course per world for bronze, silver or gold times. |
| Tournaments | Knockout cups in singles or doubles, ending in a medal ceremony. |
| Multiplayer | Two players on one keyboard, pass and play on one phone, or online with a 5-character code. |
| Practice | Target, serve, dink and rally drills, plus free matches. |
| Daily challenges | One match and three goals that change every day. |

There are eleven main worlds (beach, meadow, jungle, autumn forest, snowy mountains, desert, temple ruins, volcano, future city, outer space and the championship arena) and three secret worlds to unlock. Each has its own weather, hazards, opponents and course.

Players earn coins, medals, trophies and achievements. They can pick a gender (girl, boy or neither), body size, muscles and height, and change their character, outfit (32 full ones to suit the worlds), accessories and paddle, raise speed, strength, control and reach, unlock seven serve styles, pick a victory dance (19, four of them free), build a team, and design their own courts.

In a rally, the Jump button turns into Fire slam, Dive or Trick shot when that move is possible. Playing and winning earns ranks from Private to General. Trophies (world champions beaten, course gold medals and tournament wins) put players in a group: Rookie, Bronze, Silver, Gold, Diamond or Champion. Groups show by names online, and the high scores can be viewed by group. Players can design a paddle with patterns and insignia, wear veteran outfits and show a veteran badge. All insignia are original drawings, not real service emblems.

Girls and boys each have their own hair and clothes, plus the ones both share, and "Neither" can wear everything. In `js/data.js`, `g` on an item says who it is for and `G.MATCH` says what it turns into on the other side. Body choices only change how a player looks. Clothes are bent to fit every body in `bodyFit` in `js/art.js`, so new outfits need no extra work.

Matches use one of two sets of rules, picked on the career, tournament, multiplayer and challenge screens or in Settings. Quick games are short, with power-ups and hazards. Official games go to 11, win by two, only the serving side scores, and power-ups and hazards are off. Daily matches, quests, custom courts and the online tournament keep their own rules.

## Controls

| Action | Keyboard | Mouse | Phone |
| --- | --- | --- | --- |
| Move | W A S D or arrow keys | The player follows the pointer | Drag on the left side |
| Aim | Hold left or right | Move the mouse left or right as you hit | Hold the stick left or right |
| Swing, serve, or jump | J or Space | Left click | Main button |
| Dink, or talk | K | Right click | Second button |
| Lob | L | Roll the wheel up | Third button |
| Jump, dive, trick shot or fire slam | I or Q | Roll the wheel down | Jump button |
| Use power-up | E | Click the wheel | Power-up button |
| Pause | Esc or P | Pause button | Pause button |

**Mouse play and power hits are being tested.** Only admins have them, after switching them on under Admin, Testing. The list is in `js/updates.js`, where `live: true` gives an update to everyone; add the mouse and hold rows to `guide.html` at the same time.

Holding Swing in a rally fills a power bar, and letting go hits the ball harder. If the ball arrives first it is hit anyway, a little less cleanly. In the red part of the bar the ball is easier to hit out. The numbers are in `G.HOLD` in `js/sim.js`. It is on where a match has `hold`: everything except online games.

On a computer the player follows the pointer everywhere: matches, obstacle courses and Adventure (`mouseStep` in each view). In matches Run assist only helps with the last step to the ball, and a blue ring shows where to stand. Whoever is serving stays put, and the pointer aims the serve. In courses, left click jumps, right click slides and the wheel smashes crates. In Adventure, left click jumps and right click talks. The phone's buttons show on the screen with the mouse action for each. Mouse play can be turned off in Settings, and is off with two players on one keyboard.

Before you serve, press Lob to switch between the serve styles you have unlocked. To serve, hold the swing button and let go while the marker is in the green. With two players on one keyboard, player one uses W A S D with F, G, H and T, and player two uses the arrow keys with comma, period, slash and M. Gamepads are supported too, but have not been tested yet.

Players hit backhands by themselves when the ball comes to their left side. Holding left or right as they hit sends the ball to that side, nothing sends it to the middle, and a ring on the far court shows which. With Run assist on, the last moment before a hit is for aiming only; with it off, the feet keep going the way they were when the button was pressed.

## Training, testers and admin

Training, under More, opens a checklist that takes a player around the whole game. Tasks tick off when the game sees them happen, and testers can report a problem on any of them. The task list is in `js/training.js`, and `guide.html` shows the same tasks with instructions for the menus and online play. Add `?training` to the game's address to go straight there. If a task or problem type is added, add it to `firestore.rules` too.

Results go to `testers` and short error notes to `errors`. Only admins can read them, on the Admin screen, which also has a testing mode that opens every world and item without touching the high scores. An admin is an account whose user id has a document in the `staff` collection. Add or remove those in the Firebase console; the game cannot.

The Admin screen opens on Plan (`js/plan.js`): the app plan, then the questions to settle, where admins write notes and answers, and add questions of their own, that the others see right away. The plan's text is not in this repository, because the repository is public. It is in the database at `plan/current`, in the simple format described at the top of `js/plan.js`, and is changed from the Firebase console. `plan/sounds` can add more questions with sounds to play; the sounds are in `sounds/`, locked, and only that document has the key. Notes are in `plannotes`. What each admin has read is part of their own save, as `S.seen.plan`. Only admins can read either.

The Coins tab shows designs that are still being decided. They are in a locked file, `locked/three.bin` (see below), so what it shows is not in this repository.

**My section and the check-off steps.** The owner is the admin whose `staff` document has `owner: true`. New pieces land in their My section, under More, and go through three checks: the owner checks a piece off, the other admin tests it (Admin, Testing) and signs it off or sends it back with a note, and the owner's last check puts it live. A piece is an entry in `js/updates.js` with `own`, its id; its code asks `G.update('id')`. Where it stands is in the database at `own/<id>`: `stage`, `show` and `hold`. On hold it can be tested but not go live. Players read the live ones once they are connected; for players under 13, who never connect, set `live: true` in `js/updates.js` afterwards.

**Loading screens.** `js/loading.js` has everything that shows while the player waits: the full screen with the bouncing ball (`open`, `during`), the same ball inside a page (`line`) or a dialog (`dialog`), and a small one beside text (`mini`). Use them for anything that takes time. My section and Admin always show them; for players they are the update `loads`. Games get the screen by themselves, from `js/stage.js`.

A piece can also be private: one locked file, `locked/<id>.bin`, opened by `js/locked.js`, with its own `key` in that document. What is inside a locked file, and any key, does not belong in this repository.

## Run it on your computer

There is no build step. Serve the folder with any static web server and open the address it prints:

```sh
npx http-server -p 8080
```

Opening `index.html` straight from the disk is not supported.

## Test it

```sh
node --test tests/rules.test.js
```

This plays computer-only games through the real rules engine in every world and checks scoring, faults and stage data.

## How the code is laid out

| Path | Purpose |
| --- | --- |
| `js/data.js` | Worlds, opponents, items, paddles, power-ups, cups, achievements |
| `js/brand.js` | The BG Paddleventure look, all in one place: the logo is drawn in `drawLogo`, and used on court aprons, flags, the championship cup, clothes and the BG paddle. Set `on: false` to take it out everywhere and bring back the earlier title picture. Title pictures: `art/title-bg.webp` and, for upright phones, `art/title-bg-tall.webp` |
| `js/chair.js` | The sports wheelchair: model, pushing, turning, moves and seated dances. Players in it have the same speed and reach as everyone. In Official games they may take the ball after two bounces (`maxB` in `js/sim.js`), as in the USA Pickleball rules. `G.FOE_CHAIR` in `js/data.js` lists the computer players who use one |
| `js/sim.js` | Pickleball rules, ball physics, computer players, hazards. `G.SOLID` says how solid each hazard is: the ball bounces off it, and players trip on it or are blocked. No drawing code |
| `js/dances.js` | Victory dances: the list and how each one moves |
| `js/songs.js`, `js/audio.js` | The list of songs and where each one plays, then the music player and sound effects |
| `js/caster.js`, `js/lines.js`, `voice/` | The commentator: when each line is said, the words, and the recordings (five choices: a stadium man, a stadium woman, those two together, and a calmer woman and man; about 1.5 to 2.4 MB a voice, only the chosen ones download). With both together there is an opening show at a desk (`G.DeskView` in `js/scenes.js`) that uses the player's own results. `voice/crowd.mp3` is the crowd, made by `voice/crowd.py`. To change a line, edit `js/lines.js` and run `voice/record.py`, which also rewrites `js/cuts.js`. It is off for players until `live` in `js/caster.js` is true. Admins hear it on the Admin screen's Commentating tab and in the test games there (`play.trial` in `js/play.js`) |
| `js/trophies.js` | Trophy groups and the badges for special wins |
| `js/ranks.js` | Ranks, veteran badge and the paddle designer's patterns and insignia |
| `js/match.js`, `js/course.js`, `js/explore.js`, `js/scenes.js` | The 3D match, obstacle course, adventure, menu and ceremony views |
| `js/art.js` | Characters, courts and worlds, all built in code |
| `js/stage.js` | Drawing loop and keyboard, touch and gamepad input |
| `js/save.js`, `js/net.js`, `js/training.js` | Saved progress, everything that uses Firebase, and training, error notes and admin |
| `js/play.js`, `js/ui.js` | Game flow, rewards and screens |
| `js/home.js` | The Home Screen with a bar of five pages |
| `models/` | 3D models from Hyper3D, cut down to 8,000 triangles and one 1024 px picture each: trophy (ceremonies), statue (Ember Isle), rover (Lunar Orbit). Loaded only where they appear |
| `music/` | Songs, each downloaded only when it is needed. To swap one, add the MP3 here and change its line in `js/songs.js`. The Music page, under More, plays them all |
| `js/mysongs.js` | Players' own songs, picked on the Music page for the menus or a world. They are kept in the browser on that device and are never uploaded or played to opponents |
| `art/` | Title picture, the picture shown when the link is shared, and one picture per world in `art/worlds/` |
| `lib/`, `fonts/` | three.js, Firebase and fonts, stored here so nothing loads from other sites |

## Age question and deleting an account

The title screen asks everyone's birth month and year once, before anything connects. The answer is never sent anywhere.

- **13 and over:** the age group (13-15, 16-17 or 18+) and the date they answered are part of their save, as `S.age`.
- **Under 13:** the words "under 13" and the birth month are kept, in their own browser storage key on that device and apart from the save. `net.start` in `js/net.js` refuses to connect, so there are no accounts, online play, high scores, error notes or training results. Names come from a list. If they had been online before, `net.wipe` removes everything it left there, account included, and keeps the progress on the device. It tries again on the next visit if it fails. An account's login can only be deleted after a fresh sign-in, so the game asks for the password or Google once; if they can't, an empty login stays in Firebase. It is listed by user id on the Admin screen under Logins, to be deleted by hand in the console. The list is kept as error notes with a fixed text (`LEFT` in `js/net.js`), and a login drops off it when the player finishes or uses it again. Admin accounts are skipped. The answer can't be changed by players.
- **Correcting a wrong birth date:** in Settings, tap the word Settings seven times. An admin who is signed in on that device, or who signs in there, can have the question asked again (`net.isAdmin`, `G.forgetAge`). Progress on the device is kept.
- **Turning 13:** the day isn't asked, so a birthday counts once its month is over. On the first visit after that, `G.grow` in `js/save.js` opens the full game, keeps the progress and throws the birth month away. It goes by the device's own clock. Someone who answers during the very month they turn 13 is under 13 until it ends, but what they have online is left alone, not deleted.
- **Answers from before birth months were asked:** those players are asked once. A birth month under 13 sets when the game opens up; any other answer changes nothing.

Any new feature that talks to a server must go through `net.start`, and be hidden when `G.kid()` is true.

Deleting an account (Settings) asks for the password or a new Google sign-in first. Then `net.erase` removes the save, high scores, activity, online note, training results, error notes, plan notes, challenges and match rooms, and last the account. If the game stores anything new online, add it to `traces` in `js/net.js`.

## Firebase

The game uses the Firebase project `valerie-pickleball-world-games` for leaderboards, optional accounts with cloud saves (offered on the title screen and from the user icon on the Home Screen; guest progress stays on the device, signed-in progress stays with the account, and a new account takes the guest's progress with it), and connecting online matches. Everything else works offline. When one account is used on two devices, the save with more progress wins, but the character (name, look and clothes) is always the one changed last (`G.takeLook` in `js/save.js`).

- **Sign-in methods needed:** Anonymous, Email/Password and Google. Google uses the web client id in `net.GOOGLE` (`js/net.js`); leaving it empty hides the Google buttons. The game's address, with its final slash, must be on that client's list of redirect addresses.
- **Database:** Cloud Firestore, protected by `firestore.rules`. Players can only write their own save, their own leaderboard rows (`boards` for all time, `periods` for today and this week) and their own latest-activity note. After each match `js/road.js` shows the player's move on the Road to Gold; the points for beating stronger players online are at the top of `js/week.js`. The weekly competition (`js/week.js`) reads its places from the weekly rows, which stay for about six weeks after a week ends. Each player's own game works out their place and adds their prize, so nothing runs on a server. `online` holds one short note per player with the game open, refreshed every two minutes. `invites` holds challenges, which only the two players involved can read.
- **Publish the rules after changing them:** `npx firebase-tools deploy --only firestore:rules`

The web config in `js/net.js` is meant to be public. The rules are what protect the data. Leaderboard scores are sent by the player's own browser, so a determined cheat could post a false score within the limits set in the rules.

Online games connect the players directly, up to four at once, through the device of whoever sent the challenge. Some strict networks, such as offices or schools, block that kind of connection.

## Publishing

The game is live at https://valerie-pickleball.datasolutions365.com. GitHub Pages serves the `main` branch from the top folder, and every push to `main` updates the site in about a minute. The `CNAME` file sets the address, so keep it. All paths are relative except the `og:image` address in `index.html`, which must be changed if the game moves.

For an app store, the same files can be wrapped with a tool such as [Capacitor](https://capacitorjs.com). That has not been set up yet.

## Credits

Built with [three.js](https://threejs.org) (MIT) and the [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk) (Apache 2.0). Fonts are Lilita One and Figtree (SIL Open Font License).

Commentator: recorded for this game with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), a computer voice (model under Apache 2.0). The crowd's cheers and groans are the same computer voices, layered by the hundred; its clapping and murmur are recordings from [game-sound-effects](https://www.npmjs.com/package/game-sound-effects) (CC0, from OpenGameArt).

Music: the songs marked `made: 1` in `js/songs.js` were made by the game's owner with Gemini. All other songs come from [FreePD](https://github.com/0lhi/FreePD), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), so they are free to use in a sold game without credit. They were cut into loops for this game: And Just Like That, Aquatic City Vanished, Be Chillin, Be Jammin, Breaking Bollywood, Celebration, Chronos, Cumbish, Desert Conflict, Downtown Boogie, Electronic L Discoed, Electronic Q 80s Incarnate, Fanfare X, Funkeriffic, Funshine, Going Bananas, Gotta Keep On Movin, Groovin, Happy Whistling Ukulele, Hippety Hop, Hit n Smash, House D Reasonably Cool, House H The Builder, Inspiration, Jungle Mission, Land of Pirates, Latinish, Limit 70, Lukewarm Banjo, Metaltania, Pickled Pink, Rap Light and Heavy, Hip Hop Corp, Hip Hop Driver, Hip Hop Thick Beat, Rap Deep Groove, Rap Funk, Rap Low Down, Shenzhen Nightlife, Silly Boy, Soundtrack From the Starcourt Mall, Still Pickin, Sunny Rasta, Take the Ride, The Desert, Video Game Blockbuster, Vintage Party, Wakka Wakka, dembow, fiesta.

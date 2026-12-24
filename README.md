# My-3D-Game — Karachi City (Phase 1)

My 3D Game Project: a realistic third-person open-world Android game prototype inspired by GTA 5, built with **Three.js**, bundled with **Vite**, and wrapped for Android with **Capacitor**. Phase 1 is now set in **Karachi**: streets, landmarks, Sea View beach and local people who talk to each other in Urdu with voice. The player can drive cars, rickshaws and bikes, walk into traffic, enter the family home and the Jamia Masjid prayer hall, and play through day, night, weather and the five prayer times with Azan.

![Burns Road, Karachi](screenshots/karachi-burns-road.png)

## What Phase 1 includes

- **Karachi map**
  - **Shahrah-e-Faisal** runs north–south on the east side as the main road; the old colony grid becomes Karachi streets: Burns Road, M.A. Jinnah Road, I.I. Chundrigar Road, Zaibunnisa Street, Jinnah Avenue, Clifton Road, Saddar Road, Sea View Road, Beach Avenue, Korangi Road, Korangi Industrial Road, Lyari Link Road, Bath Island Road and the Clifton Bridge Link.
  - **Empress Market, Saddar:** red sandstone hall with arched bays, corner turrets and a 24 m clock tower with clock faces on four sides.
  - **Mazar-e-Quaid:** white marble platform with steps, domed hall, four minarets, pointed-arch openings, paved plaza, name board and a green flag.
  - **Teen Talwar, Clifton:** roundabout island with three steel swords, name board and a palm park.
  - **Habib Bank Plaza:** 57 m glass-and-concrete tower with sign boards and mast on Shahrah-e-Faisal.
  - **Sea View, Clifton:** sand beach, sea plane reflecting the baked sky, foam lines, palms, umbrellas, a Sea View board and a gola ganda cart; the player can walk on the sand up to the water.
  - Walled houses, bazaar shops with Karachi signboards (Burns Road Tandoor, Karachi Nihari House, Saddar General Store, Karachi Pharmacy…), the Korangi ceramics factory, Jamia Masjid, orchards, fields, an unfinished house, 15 parked CC0 vehicles, wooden power poles and wires stay from the earlier build.
  - The player starts on I.I. Chundrigar Road beside the Burns Road bazaar, next to a chai stall.
- **Karachi street life (NPCs):**
  - **74 local people** are placed around the city and indoors; only the ones near the player are drawn and animated (2 on Low, 3 on Medium, 6 on High outside; 5 / 7 / 10 indoors so the jamaat and family can gather). Inside a building the activation radius shrinks to that room, so nobody from the street or the other building is drawn.
  - **NPC bodies use the player's own character model** (the same rigged man, with the same walk animation and standing pose), but every person looks different: 14 recoloured versions of the character texture give different kameez / shirt colours, trousers, skin tones, hair colours and clean-shaven or bearded faces (`public/models/npc_look_0…13.jpg`, built by `scripts/make_npc_textures.py`). Children are small with bigger heads (about 60–67 % height), women are slimmer and shorter with pink/purple dupatta colours, elders are shorter with grey hair and white kameez; every adult has a small height and build variance. Each has a contact blob and no shadow cast.
  - **They talk to each other in Urdu with voice:** pairs at the chai stall, the sabzi rehri, Empress Market, Mazar-e-Quaid, Teen Talwar, Sea View, Habib Bank Plaza and the home take turns with speech bubbles that show the line in **Urdu script** (Noto Nastaliq Urdu, bundled with the game so every phone can read it) plus **Roman Urdu** underneath. Nearby lines are also played aloud from a bundled natural Urdu voice clip (male or female voice, see Sound below) and always appear in a **subtitle bar** at the bottom of the screen with the speaker's name (e.g. “Imam Qari Abdul Basit · Allahu Akbar! Namaz ke liye aa jayen.”).
  - **They react to vehicles:** walkers stop and wait when a car or bike comes near, and standing people step to the side out of its way. Traffic and the player's vehicle slow down for people on the road.
  - **They do Karachi things on their own:** chai wala pours and sips, customers chat over paratha, a sabzi vendor calls customers and haggles, a rickshaw driver calls “Saddar! Clifton!”, a shopkeeper calls out, kids play gully cricket (bat swing and bowling run-up), traffic police raise and lower the paddle, a kite flyer tugs the patang string with a kite floating above, people eat biryani, take selfies, sweep the street, pray (qiyam, ruku, sajda with folded knees) and walk the footpaths. Walkers pass by with solo lines.
  - **Named people with name tags:** the masjid jamaat and imam (courtyard and prayer hall) and the family at home have always-visible golden name tags — e.g. “Imam Maulana Abdul Rahman”, “Bilal Ahmed”, “Usman Ghani”, “Hamza Sheikh”… and “Ammi”, “Abbu”, “Bhai”, “Behna”.
- **Realistic third-person character:** rigged CC0 man (1.78 m) with blended walk/run, a straight calm stand and a 48 s AFK idle loop (look around, head scratch, shirt pull, look back). Follow camera pulls in near walls, and swings behind a driven vehicle.
- **Traffic, driving and bikes:**
  - **Moving traffic:** 2–5 cars, rickshaws, motorcycles and mopeds drive on the real road graph (Shahrah-e-Faisal, Burns Road, I.I. Chundrigar Road and the rest), keep to the left as in Pakistan, turn at junctions, slow down behind other cars and brake for the player or a person on the road. Traffic only spawns near the player and despawns far away, and is hidden indoors.
  - **Drivable vehicles (PUBG-style touch control):** walk up to any parked car, SUV, pickup, rickshaw, motorcycle or moped; the context button shows **DRIVE** (or **RIDE BIKE**). On touch screens the left **joystick** drives: push it up to go, left/right to steer, pull it down to brake and then reverse; the right side has **GAS**, **BRAKE** (stops hard; reverses when the car is almost stopped) and **HORN**, and **EXIT VEHICLE** sits at the bottom centre. Desktop uses `W A S D` / arrows, `Shift` to boost, `Space` for the horn, `F` to drive / enter / exit. Steering is quick and forgiving at low speed and calmer at high speed, and RIGHT turns right on screen. A car can still turn its wheels when it is stopped, slides along a wall or kerb instead of stopping dead, ignores colliders it was already parked against, and never gets stuck. The driver is visible: the player character sits on the bike and in the right-hand car seat, its seat height follows each car body so the head shows in the side window of sedans, pickups and SUVs (the glass is light and see-through), and traffic cars, rickshaws and bikes have a visible NPC driver. The vehicle body leans on a bike. **EXIT** places the player safely beside the vehicle and restores its collider at the new position.
  - Bikes are faster and turn sharper; cars and SUVs are heavier. Headlights (one spotlight) switch on automatically when driving at night.
- **Day / night, weather and prayer times:**
  - The game clock starts at 15:40; 1 real second = 1 game minute, so a full day lasts 24 minutes (`?t=20` starts at 20:00, `?fast=1` runs 10× faster for testing).
  - Sun and moon path, sky colours, sun and sky-light strength, fog colour/distance, exposure, stars at night and street-lamp glow all follow the clock. At night a soft warm “street lamp” light follows the player so the city stays readable.
  - Weather changes every few game hours between **Clear, Hazy, Cloudy, Breezy and Light Rain**; it changes the sky tint, sun strength, fog and the wind/rain sound bed. Temperature follows a Karachi curve (about 22 °C before dawn, 33 °C mid-afternoon).
  - **Five prayer times** — Fajr, Zuhr, Asr, Maghrib, Isha — are calculated from Karachi's latitude/longitude for today's date and shown in the HUD as “Next: Maghrib 17:48” next to the clock, weather and temperature.
  - **Azan:** when the game clock reaches a prayer time, the **real recorded human Azan** plays (`public/audio/azan.mp3`, 2 min 34 s), a toast shows “Azan-e-Maghrib المغرب” and the subtitle bar shows the call in Roman Urdu and Urdu script for about 12 seconds. The Jamia Masjid jamaat is already in prayer rows with their names visible.
- **Enterable interiors:**
  - **Home, Burns Road:** the house gate is open; walk through it to the blue Home pin where the context button shows **ENTER HOME**. Inside is the family room: tiled floor, rug, charpai with pillows, sofa, TV, dining table with a fruit plate, kitchen counter with stove and pot, window, wall clock, ceiling fan and lights, plus Ammi, Abbu, Bhai and Behna (named, talking in Urdu). **EXIT HOME** appears by the door and returns to the street. The doorway has an invisible stop, so the only way out is the EXIT button.
  - **Jamia Masjid:** the courtyard gate is open — walk into the courtyard past the jamaat to the hall door; there the button shows **ENTER MASJID**. Inside is a green carpet with prayer rows, mihrab niche, mimbar, columns, hanging lamps and the imam plus nine named jamaat members praying in rows. **EXIT MASJID** appears at the door and returns to the courtyard; the street is through the open gate.
  - Interiors are built far from the city and use the same streamer, so city chunks are released while indoors and reload on exit.
- **Sound (synthesised city sounds + bundled voice clips):**
  - **City ambience:** traffic rumble bed, wind that follows weather and speed, light rain hiss in wet weather, and occasional car horns from nearby traffic.
  - **Player:** footsteps on every step (heavier when running), engine sound for the driven car or bike that follows speed and throttle, horn, and a door thunk when entering a building or vehicle.
  - **NPC voices:** every one of the 97 Urdu lines has a bundled male and female voice clip (`public/audio/voice/*.mp3`, 194 clips, about 2.4 MB, natural neural Urdu voices, built by `scripts/make_voice_audio.py`), played with WebAudio. **A voice only plays when the player is within 15 m of the speaker** (the subtitle and the speech bubble use the same 15 m limit), so far-away people never call out from across the street. Ladies and children use the female clip (children a little faster and higher), men the male clip with small per-speaker pitch differences. At most one line about every 1.7 seconds, and quieter while Azan is playing. Every spoken line shows in the **subtitle bar** with the speaker's name, the Roman Urdu line and the Urdu script line underneath (and the text appears together with the voice, or when sound is muted). Talking pairs stay on stage together so their conversation starts even on Low. If a clip cannot be loaded the game falls back to the phone's native TextToSpeech engine, then browser speech, then a soft synthesised mumble.
  - **Azan:** the real recorded human Azan file described above, with the speech-engine/melody fallback only if the recording cannot load. The speaker button beside the gear (or `M`) mutes and unmutes everything; audio starts on the first tap or key press because mobile browsers need a gesture.
- **Controls**
  - Desktop: `W A S D` / arrows to move or drive, hold `Shift` to run or boost, `Space` to jump (horn while driving), `F` to drive / enter / exit, `H` horn, `M` mute, drag with the mouse to look.
  - Mobile: on-screen joystick (move), hold `RUN`, tap `JUMP`, tap the golden context button (**DRIVE / RIDE BIKE / ENTER HOME / ENTER MASJID / EXIT**), drag anywhere on the 3D view to look. While driving the same joystick steers and drives (PUBG style: up = go, left/right = steer, down = brake/reverse); **GAS**, **BRAKE**, **HORN** and **EXIT VEHICLE** appear on the right and bottom.
- **HUD:** location card (area names like Burns Road, Home — Burns Road, Jamia Masjid — Prayer Hall), live clock, weather, temperature and next prayer, circular minimap with landmarks, the sea and beach, Home pin and orange dots for nearby people, discovery toasts, first-visit objective, the context action button, the subtitle bar (speaker + line), the sound button and the graphics gear button.
- **Graphics quality (Low / Medium / High) + automatic drop**
  - Tap the gear button next to the minimap to open the panel. The choice applies at once without a reload and is saved on the device. `?quality=low|medium|high` (or `?hq=1` / `?hq=0`) forces a tier for one run without saving it.
  - **Low:** no shadows, 70 m view, pixel ratio up to 0.9 (floor 0.6), no normal/roughness maps, 2x filtering, 2 nearby people, 1 traffic vehicle.
  - **Medium (default on phones):** 96 m view on phones (220 m on computer), 1024 px shadows refreshed every fourth frame, pixel ratio up to 1.2 on phones (1.5 on computer, floor 0.7), 2x filtering, normal/roughness maps off on phones (on for computers), 3 nearby people outside / 5 indoors, 2 traffic vehicles.
  - **High:** 130 m view on phones (760 m on computer), 2048 px shadows refreshed every third frame on phones, pixel ratio up to 1.75 on phones (2 on computer, floor 1.0), 8x filtering, 5 nearby people outside / 8 indoors, 4 traffic vehicles.
  - Phones render without MSAA antialiasing (large fill-rate saving at that pixel ratio); computers keep antialiasing.
- **Smooth on weak phones**
  - **Automatic quality drop:** if the player has not picked a tier by hand, and the frame rate stays under 24 fps for three checks (after the first 5 seconds), the game moves itself down one tier (High → Medium → Low) and shows “Auto graphics: Low for smooth play”. A manual pick from the panel, or a URL tier, is locked and never overridden. Auto drops are not saved.
  - **Adaptive resolution:** under 26 fps the pixel ratio drops in 0.2 steps to the tier floor; above 50 fps it climbs back in 0.1 steps. Phones use the cheaper PCF shadow filter instead of soft shadows.
  - **GTA-style streaming:** the world is split into 48 m grid cells; only cells within the tier draw distance are built and drawn, and far cells release their GPU buffers. Trees, vehicles, power poles, NPC bubbles and kites are streamed or pooled the same way.
  - Only near people are drawn (see above); contact blobs are one instanced draw call; speech bubbles are 4 reused sprites whose canvas is redrawn only on a new line.
  - Shadow maps are refreshed every fourth frame on Medium and every third frame on High phones; the sky sphere is scaled to sit just inside each tier's far plane.
  - PBR textures are 512 px JPGs; models were simplified offline (player 300k → 66k triangles, vehicles about 18k → 7.5k).
- **Android project:** Capacitor Android project in `android/`, landscape sensor orientation, hardware acceleration, immersive full screen, screen kept awake, hidden status bar, app name “Karachi City”, and a GitHub Actions workflow for a debug APK.

## Phase 1 does not include

Combat, weapons, missions, saving progress and multiplayer. NPCs are ambient: they walk fixed footpaths and role spots, pray, talk, react with voice and step aside for vehicles, but they do not hold conversations with the player or get in cars. Only the family home and the Jamia Masjid prayer hall are enterable; other houses stay closed. NPC voices and the Azan are bundled audio files, so they do not need any text-to-speech voice on the phone; the phone speech engine is only a fallback if a clip cannot be loaded.

## 3D assets, textures, fonts and credits

All 3D assets and textures are CC0; the font is OFL and the Azan recording is CC0. Credit is given here anyway.

| Asset | Source | Notes |
| --- | --- | --- |
| Player character (`public/models/player.glb`) | [Grab3D](https://grab3d.com/) — “Man in T-Shirt Rigged” | 3.6 MB, about 66k triangles, `walk` and `run` clips; the idle clip is baked in `src/Player.js`. |
| Sedan, hatchback, SUV, pickup, tuk-tuk, motorcycle, moped GLBs | [Grab3D](https://grab3d.com/) | Simplified to about 6k–10k triangles each; body textures tinted in code. |
| Power pole (`public/models/power-pole.glb`) | [Grab3D](https://grab3d.com/) | 9 m wooden pole, about 2.1k triangles. |
| PBR texture sets (`public/textures/*.jpg`) | [Poly Haven](https://polyhaven.com/) (CC0) | 512 px colour, normal and ARM maps: asphalt, beige plaster, white stucco, brick, pavers, concrete wall, roof, dirt, field, wood, shutter, corrugated iron, facade tiles. |
| Noto Nastaliq Urdu Regular (`public/fonts/NotoNastaliqUrdu-Regular.woff2`) | [Google Fonts](https://fonts.google.com/noto/specimen/Noto+Nastaliq+Urdu) (SIL Open Font License 1.1) | 239 KB Arabic-subset WOFF2 used for the Urdu speech bubbles. |
| Azan recording (`public/audio/azan.mp3`) | “Beautiful adhan” by Adam-synagda, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg) (CC0 1.0 public domain) | Real human muezzin, 2 min 34 s; silence trimmed, loudness levelled, mono 40 kbps MP3 (769 KB). |
| NPC voice clips (`public/audio/voice/*.mp3`) | Generated with Microsoft Edge neural Urdu voices `ur-PK-AsadNeural` (male) and `ur-PK-UzmaNeural` (female) via `scripts/make_voice_audio.py` | One male + one female clip for each of the 97 Urdu lines, mono 32 kbps MP3, 2.4 MB total. |

Karachi landmark geometry (Empress Market, Mazar-e-Quaid, Teen Talwar, Habib Bank Plaza, Sea View, the sea, palms, stalls), NPC bodies and props, signboards, the Home pin, contact blobs and leaf textures are generated at runtime with Three.js primitives and canvas in `src/textures.js`, `src/layout.js`, `src/Npcs.js` and `src/Trees.js`.

## Run on a computer

Requirements: Node.js 24 (Vite 8 needs a current Node release).

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:3000`). Use `?touch=1` to test touch controls on a desktop browser, `?touch=0` to force desktop controls.

Production build:

```bash
npm run build
npm run preview
```

## Build an Android APK

Needs **Java 21**, **Android SDK with API 37** and Node.js 24.

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

On Windows use `gradlew.bat assembleDebug`. The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

A debug APK built from this revision is saved at [`artifacts/hub-dam-colony-debug.apk`](artifacts/hub-dam-colony-debug.apk) (about 19.9 MB; the 3D models add about 11 MB inside the app). It is signed with the Android debug key and is for testing only, not for Play Store release.

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Or open the native project with `npx cap open android`. After changing web code, run `npm run build && npx cap sync android` again before rebuilding.

### GitHub Actions and direct download

`.github/workflows/android-debug.yml` runs on every push to `main` that touches `src/`, `public/`, the HTML/CSS, dependencies, the Android project or the workflow, and can be started by hand (**Actions** → **Build Android debug APK** → **Run workflow**). It uploads the APK as the workflow artifact `hub-dam-colony-debug-apk` and, on `main`, attaches it to the [v0.1.0-phase1 test release](https://github.com/Harisharoon299/My-3D-Game/releases/tag/v0.1.0-phase1).

On a phone, open the [Releases page](https://github.com/Harisharoon299/My-3D-Game/releases) and download `hub-dam-colony-debug.apk`, or use the repository file [`artifacts/hub-dam-colony-debug.apk`](https://github.com/Harisharoon299/My-3D-Game/raw/main/artifacts/hub-dam-colony-debug.apk). After the download, allow “Install unknown apps” for the browser if Android asks.

## Project structure

```
index.html                  HUD, subtitle bar, loading screen, touch and driving controls, Urdu font face
src/main.js                 Renderer, sky, lighting, input, physics, camera, game loop, quality tiers + auto drop
src/layout.js               Karachi streets, landmarks, Sea View, stalls, houses, props, chunks, colliders, minimap data
src/Npcs.js                 74 Karachi NPCs built from the player character with 14 looks, kids/ladies/elders, role actions, name tags, talk scripts, Urdu bubbles, vehicle avoidance, speech callback
src/Audio.js                Synthesised ambience, footsteps, engines, horns, doors + bundled NPC voice clips and recorded Azan (WebAudio), with native TextToSpeech / browser speech / mumble / melody fallbacks
src/DayNight.js             Game clock, sun/moon and sky colours, weather, temperature, Karachi prayer times and Azan events
src/Vehicles.js             Road graph, moving traffic and drivable parked cars / rickshaws / bikes
src/Interiors.js            Enterable home and Jamia Masjid prayer hall, door triggers and wall colliders
src/Builder.js              Chunked geometry batching per grid cell and material + PBR materials
src/Streamer.js             Grid-cell streaming: load cells near the player, release far ones
src/textures.js             PBR texture loading, procedural Karachi signs and Home pin
src/Trees.js                Procedural shade trees with streamed leaf cards and wind sway
src/models.js               GLB vehicle/power-pole loading, merging, tinting, streamed placement
src/Player.js               Rigged GLB character, baked GTA-style idle clip, walk/run blending
src/Minimap.js              Pre-rendered scrolling minimap (sea, beach, landmarks, NPC dots)
src/style.css               HUD, quality panel and touch control styling
public/models/              CC0 GLB character, vehicles and power pole + npc_look_0…13.jpg recoloured NPC looks
public/textures/            CC0 Poly Haven PBR texture sets
public/fonts/               Noto Nastaliq Urdu WOFF2 for speech bubbles
scripts/make_npc_textures.py  Rebuilds public/models/npc_look_*.jpg from the player GLB texture atlas (needs Python + Pillow)
scripts/make_voice_audio.py   Builds public/audio/voice/*.mp3 + index.json for every Urdu line in src/Npcs.js (needs Python + edge-tts + ffmpeg)
public/audio/               Bundled audio: voice/m_*.mp3 + f_*.mp3 + index.json (NPC lines) and azan.mp3 (recorded Azan)
android/                    Generated Capacitor Android project
artifacts/                  Built debug APK for testing
.github/workflows/          Debug APK build workflow
```

## Karachi layout guide

| Place | Where in the game world |
| --- | --- |
| Burns Road bazaar, chai stall, sabzi rehri | I.I. Chundrigar Road west footpath, `x ≈ 20–27`, `z ≈ -40…-82`; player start at `(29.7, -44.5)` |
| Gully cricket kids | I.I. Chundrigar Road, `z ≈ -33…-38` |
| Traffic police | Jinnah Avenue crossing at `(27.1, -13.4)` |
| Home (blue marker) | Burns Road at `(-63.4, -35)`; open gate, ENTER HOME trigger `(-63.4, -35)`; interior at `(500, 600)` |
| Korangi Industrial Area (factory) | `x 36…82`, `z -112…-52`, gate at `x ≈ 47`, `z ≈ -111` |
| Empress Market | hall at `(60, 14)`, plaza `z 26…42` |
| Mazar-e-Quaid | hall at `(60, 96)`, plaza `z 62…82`, name board at `(60, 60.6)` |
| Teen Talwar, Clifton | roundabout at `(60, 151)` |
| Habib Bank Plaza | `(119, -50)` on Shahrah-e-Faisal |
| Jamia Masjid | `(-85.5, 26)`, open courtyard gate at `z ≈ 43.8`, courtyard jamaat at `z ≈ 32…41`; ENTER MASJID trigger at the hall door `(-85.5, 24.6)`; prayer hall interior at `(560, 600)` |
| Sea View beach | sand `x 150…176`, sea from `x 176`, world edge `x 182` |

## Checks performed

- `npm run build` passes with Vite 8.4.5: `dist/assets/index-8g4-jid0.js` 863.54 kB (239.73 kB gzip), `dist/assets/index-Bj5shAVG.css` 13.84 kB, plus the font, the 14 `npc_look_*.jpg` files, `public/audio/azan.mp3` (769 KB) and 194 voice clips + `index.json` (2.4 MB).
- **Round 4 (reverse bug fixed; cloud Chromium, 760–880 × 400 touch layout, no console errors):**
  - **Brake/reverse bug found and fixed:** holding BRAKE or pulling the joystick down to reverse only moved a car about 0.4 m/s (the brake branch kept braking the reverse back toward zero once it passed −0.5 m/s; a rickshaw could not start reversing at all). Now BRAKE stops a forward-moving car hard and then reverses up to its reverse top speed. Checked with `driveInput`: pickup reversed 3.9 m out of its parking spot on Hub Dam Road, then drove forward 18.9 m away (12.7 m/s); rickshaw reversed 2.1 m, motorcycle 2.3 m; sedan braking from 10.8 m/s dropped to 1.2 m/s in 0.4 s and stopped in 2.3 m before reversing. Keyboard path: holding `S` reversed the pickup 3.1 m, then `W` drove it 19.7 m at 12.7 m/s.
  - **Pickup out of its parking spot:** entered with the context button from beside the pickup, reversed out, steered away and exited; re-entry worked. Earlier “stuck” reads were the test steering straight into the roadside wall at `z ≈ -112`; the car could always reverse away.
  - **Cars:** sedan on I.I. Chundrigar Road drove forward 13.7 m until the parked hatchback in front, steering turned the wheels while blocked, brake reversed, EXIT put the player out beside the car and re-entry worked. Traffic: 2 visible vehicles moved 66 m along Shahrah-e-Faisal in a 5 s simulation (13.2 m/s), both with visible drivers; a second car stopped behind the player.
  - **NPCs:** the chai-stall pair talked in 6 s of simulated time (`talking: 1`, 2 speech bubbles, voice engine `voice`, subtitle showed “Yaar, do chai aur ek paratha laga do!” with the Urdu script line). A forced line from far away returned false (no bubble, no voice). Home: Ammi, Abbu, Bhai, Behna active and chatting. Masjid prayer hall: 5 named jamaat active with name tags and a talking pair. 97 voice clips in the index.
  - **Home / Masjid:** enter Home → walk inside → EXIT → back at (−61.7, −35); enter Masjid → EXIT → back at (−81.8, 29.6). No errors.
  - **Quality switch:** Low → Medium → High → Medium live from the panel: pixel ratio 0.6 / 0.8 / 1.0, draw distance 70 / 96 / 130 m, fog far 90 / 108 / 150 m, shadows off on Low and on for Medium/High, active people 3 → 5, cells 52 → 59; adaptive resolution later lowered the pixel ratio to 0.7 under the cloud renderer's low fps. Resize 400 × 800 ↔ 880 × 400 updated canvas size, camera aspect (0.5 ↔ 2.2) and FOV (64° ↔ 50°).
  - **Not re-checked this round:** steering with real pointer/joystick events was checked in the previous round and its code did not change.
- **Earlier round (cloud Chromium, 880 × 400 touch layout, Medium, no console errors):**
  - **Car driving fixed / PUBG-style:** with real pointer events, holding the left joystick up-right moved the pickup and turned it right (heading −0.13 rad); the **GAS** button accelerated it (speed 2.5 m/s and climbing) and released cleanly. `driveInput`: pickup GAS 1.5 s → 9.5 m/s, steer right → heading change, brake → 0 then reverse −0.3 m/s. At standstill with a tiny throttle, full steer turned the wheels 0.45 rad. A pickup driven into a house wall (4 m away) still had 2.5 m/s and, with right steer + gas, recovered to 9.7 m/s and drove off. The old LEFT/RIGHT buttons are hidden while driving; the joystick drives.
  - **Driver visible in cars:** seat height now follows the car body (pickup 1.9 m → head centre 1.35 m, sedan 1.5 m → 1.01 m, both inside the window band), and glass opacity went 0.24 → 0.14. Screenshots: [pickup side view](screenshots/fix3-pickup-side.png) shows the player driving the pickup in the right-hand seat; [sedan side view](screenshots/fix3-sedan-side.png) shows the driver through the side window; [driving view](screenshots/fix3-pickup.png) shows the new joystick + GAS/BRAKE/HORN. Traffic drivers now sit at the window band too (`trafficDrivers: 1` in the check; SUV driver head about 1.41 m in a 1.91 m car).
  - **Voice only near the player:** one NPC line was forced while the player was at distance (0 m) and again while the player was far from the speaker; the far call returned false and no subtitle or audio was produced. Live loop: standing next to the chai pair, the line “Yaar, do chai aur ek paratha laga do!” played as a voice clip (`engine: "voice"`) and the subtitle bar showed speaker “Local”, the Roman line and the Urdu script line. The 3D speech bubble was too big at close range (2.5 m wide) and is now 1.45 m (1.1 m for kids).
  - **Greener city:** tree leaf texture and leaf tints moved from olive to lush greens, a 2.5 m grass verge with small street trees now lines every road outside the sidewalk, and fields are green (392 trees, was 277). Screenshots: [sedan rear view](screenshots/fix3-sedan-rear.png), [Empress Market lawn](screenshots/fix3-street.png).
- **Running game checked in the cloud Chromium browser** (software WebGL, about 1 fps), no console errors: the voice index loaded (97 lines), a fresh load started on Medium, and an NPC line played as a **bundled voice clip** (`engine: "voice"`, decoded audio buffer playing through WebAudio at distance-scaled volume 0.75), with the subtitle bar showing speaker “Local” and “Aaj garmi bohat hai!”. Ladies/children pick the female clip (2.16 s clip decoded and played), men the male clip. This was a headless Chromium check; the sound itself was not listened to by a person.
- **Subtitle bar:** the bar was visible with the speaker name and line in every checked case (on foot, while driving, and for the Azan event text); its computed box on the phone layout was 451 × 44 px, bottom 617 px, above the controls, at z-index 40, with a larger bold font and stronger border than before. Screenshots: [tuktuk traffic](screenshots/fix2-traffic.png), [car side view](screenshots/fix2-car-side.png), [bike riding](screenshots/fix2-bike.png).
- **Azan recording:** `audio.azan('Zuhr')` decoded `audio/azan.mp3` (154 s buffer) and played it through the master gain at 0.95 (`engineAzan: "clip"`); muting stopped the source immediately. The fallback speech/melody path was not needed.
- **Driving controls (fixed steering and brake):** steering was inverted before — pressing RIGHT turned the vehicle left — and is now corrected: with real pointer events on the on-screen buttons, **GAS** moved a parked hatchback 4.2 m in 1 s (speed 7.5 m/s), **RIGHT** turned it right on screen (heading 0 → −0.79 rad, +0.71 along the camera-right vector), **LEFT** turned left (+0.7 rad, −0.64), **BRAKE** cut speed from 5.5 to 0 in about 0.25 s and then started reversing (−0.31 m/s), **HORN** fired, and all buttons released cleanly. `driveInput` on a sedan: GAS 1.2 s → 8.4 m/s, brake 11.1 → 2.7 m/s in 0.35 s, then reverse. All touch buttons were released (`input.*` cleared) on exit.
- **Player and NPCs visible in vehicles:** while driving, the player character is no longer hidden — `playerVisible: true`, sitting at the vehicle position (`playerPos` matched the bike/car). [Bike screenshot](screenshots/fix2-bike.png) shows the player sitting on the motorcycle with hands forward; [car screenshot](screenshots/fix2-car-side.png) shows the player at the right-hand seat visible through the now see-through car windows (glass opacity 0.78 → 0.24). Traffic vehicles get a light low-poly driver/rider (about 500 triangles, one mesh): 2 visible traffic vehicles had drivers (`trafficDrivers: 2`), and the [tuktuk screenshot](screenshots/fix2-traffic.png) shows the driver at the handlebar. After EXIT the player is back on foot, the ride pose resets and the contact blob returns.
- **Earlier interior checks still hold (unchanged code):** home enter/walk/EXIT, masjid courtyard/hall/EXIT, and the world-bounds clamp fix are as tested in the previous round.
- **Lag work in this round (measured only as scene numbers, not phone FPS):** Medium phones now render at pixel ratio ≤ 1.2 (floor 0.7), 96 m draw distance, 3 NPCs outside / 5 indoors (was 3 / 7 on the old Medium), 2 traffic vehicles (was 3), 1024 px shadows refreshed every 4th frame, normal/roughness maps off, cheaper PCF shadow filter, sky noise octaves 2, fewer minimap redraws; High phones 1.75 DPR cap, 5 NPCs, 4 traffic vehicles; Low 2 NPCs, 1 traffic vehicle. The fresh cloud-browser session loaded on Medium (`quality: "medium"`); the software renderer in the cloud VM later auto-dropped it to Low, so those frame times say nothing about a phone.
- **Android:** `npx cap sync android` completed; `./gradlew assembleDebug --no-daemon` passed (**BUILD SUCCESSFUL**, 118 tasks). APK: **19,942,584 bytes**, `apksigner verify` reports **Verifies**. The APK zip lists `assets/public/assets/index-CscuIPsB.js`, `assets/public/assets/index-Bj5shAVG.css`, `assets/public/audio/azan.mp3`, `assets/public/audio/voice/index.json` and all 194 `assets/public/audio/voice/*.mp3` clips.

## Not verified here

- **The APK was not installed or run on a phone or Android emulator.** No Android device or emulator is attached to this workspace (no KVM, 4 GB RAM): install, touch feel, WebView behaviour, thermals and real frame rate still need a device test.
- **Nobody listened to the voice clips or the Azan here.** The audio was checked only as data: the MP3 files exist, decode without error, play through WebAudio at the right volume, and the clips were built from the Urdu text of each line. The naturalness/pronunciation of the neural Urdu voices and the loudness of `azan.mp3` on a phone speaker are unverified by ear.
- **“Lag free” cannot be measured here.** The cloud browser uses software WebGL (about 1 fps), which says nothing about phone GPU speed. The scene is lighter than the last build (lower pixel ratio, fewer NPCs/traffic, no normal maps on phones, cheaper shadows, see-through glass), but real frame rates on Low/Medium/High must be checked on the phone. If it still lags, choose **Low** in the gear menu.
- **Player/NPC visibility inside cars** was checked from screenshots (side view and tuktuk), not in live driving on a phone; the sitting pose was tuned from the bike side screenshot (feet/hand positions may look slightly off in other vehicles).
- **Long traffic runs, crash feel and driving through traffic** were only exercised with short simulations, not by hand on a phone.
- **Only a debug-signed APK exists.** A Play Store release needs your own keystore, signing configuration and an app bundle.

## Troubleshooting

- If a phone still feels slow, tap the gear button next to the minimap and pick **Low**. Low is also applied automatically when the default/selected tier cannot keep up and no manual tier was chosen. Check `window.__game.getState()` for `quality`, `autoQuality`, `npcs`, `drawCalls`, `triangles`, `loadedCells` and `pixelRatio`.
- If the touch controls do not appear on a phone, confirm `document.body.classList.contains('touch')` and add `?touch=1` to force it.
- If Urdu lines show empty boxes, confirm `fonts/NotoNastaliqUrdu-Regular.woff2` was copied next to `index.html` (it is bundled in `dist/fonts` and in the APK); the Roman Urdu line under each Urdu line is always readable.
- If Gradle reports a missing SDK, install Android SDK Platform 37 and Build-Tools in Android Studio's SDK Manager, or set `ANDROID_HOME`. If it uses Java 17 or older, install JDK 21 and set `JAVA_HOME`.
- Tier limits (draw distance, shadows, pixel ratio, NPC count, traffic count) and the auto-drop threshold are in `qualityTier()` and the frame loop in `src/main.js`; NPC spots, routes, names and talk scripts are in `src/Npcs.js`; audio is in `src/Audio.js`; clock, weather and prayer times in `src/DayNight.js`; traffic and driving in `src/Vehicles.js`; interiors and door triggers in `src/Interiors.js`.
- Debug helpers for testing are on `window.__game`: `getState()` (clock, weather, prayerTimes, nextPrayer, driving, trafficVisible, interior, action, audio state), `teleport(x, z, yaw)`, `setTime(hour)`, `triggerAzan(name)`, `action()`, `enterVehicle()`, `driveInput(throttle, steer, seconds, boost, brake)` and `dayNight.update(seconds)`.

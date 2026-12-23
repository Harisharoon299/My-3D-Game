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
  - **They talk to each other in Urdu with voice:** pairs at the chai stall, the sabzi rehri, Empress Market, Mazar-e-Quaid, Teen Talwar, Sea View, Habib Bank Plaza and the home take turns with speech bubbles that show the line in **Urdu script** (Noto Nastaliq Urdu, bundled with the game so every phone can read it) plus **Roman Urdu** underneath. Nearby lines are also read aloud with the device speech engine (see Sound below) and always appear in a **subtitle bar** at the bottom of the screen with the speaker's name (e.g. “Imam Qari Abdul Basit · Allahu Akbar! Namaz ke liye aa jayen.”).
  - **They react to vehicles:** walkers stop and wait when a car or bike comes near, and standing people step to the side out of its way. Traffic and the player's vehicle slow down for people on the road.
  - **They do Karachi things on their own:** chai wala pours and sips, customers chat over paratha, a sabzi vendor calls customers and haggles, a rickshaw driver calls “Saddar! Clifton!”, a shopkeeper calls out, kids play gully cricket (bat swing and bowling run-up), traffic police raise and lower the paddle, a kite flyer tugs the patang string with a kite floating above, people eat biryani, take selfies, sweep the street, pray (qiyam, ruku, sajda with folded knees) and walk the footpaths. Walkers pass by with solo lines.
  - **Named people with name tags:** the masjid jamaat and imam (courtyard and prayer hall) and the family at home have always-visible golden name tags — e.g. “Imam Maulana Abdul Rahman”, “Bilal Ahmed”, “Usman Ghani”, “Hamza Sheikh”… and “Ammi”, “Abbu”, “Bhai”, “Behna”.
- **Realistic third-person character:** rigged CC0 man (1.78 m) with blended walk/run, a straight calm stand and a 48 s AFK idle loop (look around, head scratch, shirt pull, look back). Follow camera pulls in near walls, and swings behind a driven vehicle.
- **Traffic, driving and bikes:**
  - **Moving traffic:** 2–5 cars, rickshaws, motorcycles and mopeds drive on the real road graph (Shahrah-e-Faisal, Burns Road, I.I. Chundrigar Road and the rest), keep to the left as in Pakistan, turn at junctions, slow down behind other cars and brake for the player or a person on the road. Traffic only spawns near the player and despawns far away, and is hidden indoors.
  - **Drivable vehicles:** walk up to any parked car, SUV, pickup, rickshaw, motorcycle or moped; the context button shows **DRIVE** (or **RIDE BIKE**). Steer with `W A S D` / arrows or the joystick, hold `Shift` / `RUN` to boost, `Space` or `JUMP` sounds the horn. On touch screens driving shows its own controls: **LEFT / RIGHT** steering buttons, **GAS**, **BRAKE** (reverse when stopped), **HORN** and a centred **EXIT VEHICLE** button. Vehicles collide with buildings, walls, other parked vehicles and moving traffic; a vehicle that was parked overlapping another collider (two bikes side by side) can still drive off. The vehicle body leans on a bike. **EXIT** (or `F`) places the player safely beside the vehicle and restores its collider at the new position.
  - Bikes are faster and turn sharper; cars and SUVs are heavier. Headlights (one spotlight) switch on automatically when driving at night.
- **Day / night, weather and prayer times:**
  - The game clock starts at 15:40; 1 real second = 1 game minute, so a full day lasts 24 minutes (`?t=20` starts at 20:00, `?fast=1` runs 10× faster for testing).
  - Sun and moon path, sky colours, sun and sky-light strength, fog colour/distance, exposure, stars at night and street-lamp glow all follow the clock. At night a soft warm “street lamp” light follows the player so the city stays readable.
  - Weather changes every few game hours between **Clear, Hazy, Cloudy, Breezy and Light Rain**; it changes the sky tint, sun strength, fog and the wind/rain sound bed. Temperature follows a Karachi curve (about 22 °C before dawn, 33 °C mid-afternoon).
  - **Five prayer times** — Fajr, Zuhr, Asr, Maghrib, Isha — are calculated from Karachi's latitude/longitude for today's date and shown in the HUD as “Next: Maghrib 17:48” next to the clock, weather and temperature.
  - **Azan:** when the game clock reaches a prayer time, Azan plays (Arabic call through the device speech engine, or a soft muezzin-style melody when no voice is available), a toast shows “Azan-e-Maghrib المغرب” and the subtitle bar shows the call. The Jamia Masjid jamaat is already in prayer rows with their names visible.
- **Enterable interiors:**
  - **Home, Burns Road:** the house gate is open; walk through it to the blue Home pin where the context button shows **ENTER HOME**. Inside is the family room: tiled floor, rug, charpai with pillows, sofa, TV, dining table with a fruit plate, kitchen counter with stove and pot, window, wall clock, ceiling fan and lights, plus Ammi, Abbu, Bhai and Behna (named, talking in Urdu). **EXIT HOME** appears by the door and returns to the street. The doorway has an invisible stop, so the only way out is the EXIT button.
  - **Jamia Masjid:** the courtyard gate is open — walk into the courtyard past the jamaat to the hall door; there the button shows **ENTER MASJID**. Inside is a green carpet with prayer rows, mihrab niche, mimbar, columns, hanging lamps and the imam plus nine named jamaat members praying in rows. **EXIT MASJID** appears at the door and returns to the courtyard; the street is through the open gate.
  - Interiors are built far from the city and use the same streamer, so city chunks are released while indoors and reload on exit.
- **Sound (all synthesised, no audio downloads):**
  - **City ambience:** traffic rumble bed, wind that follows weather and speed, light rain hiss in wet weather, and occasional car horns from nearby traffic.
  - **Player:** footsteps on every step (heavier when running), engine sound for the driven car or bike that follows speed and throttle, horn, and a door thunk when entering a building or vehicle.
  - **NPC voices:** nearby speech-bubble lines are spoken through the device speech engine. In the Android app this is the phone's **native TextToSpeech** engine via `@capacitor-community/text-to-speech` (the WebView speech engine is often silent on phones); in a computer browser it is the browser speech engine. Urdu script is used when an Urdu voice is installed, otherwise Roman Urdu is read with an Indian-English/Hindi voice. At most one line about every 2 seconds, quieter with distance, and muted while Azan is playing. If no speech engine can talk at all, a soft synthesised voice-like mumble plays instead, so NPCs always make a sound. Every line also shows as text in the subtitle bar.
  - **Azan** as described above. The speaker button beside the gear (or `M`) mutes and unmutes everything; audio starts on the first tap or key press because mobile browsers need a gesture.
- **Controls**
  - Desktop: `W A S D` / arrows to move or drive, hold `Shift` to run or boost, `Space` to jump (horn while driving), `F` to drive / enter / exit, `H` horn, `M` mute, drag with the mouse to look.
  - Mobile: on-screen joystick (move), hold `RUN`, tap `JUMP`, tap the golden context button (**DRIVE / RIDE BIKE / ENTER HOME / ENTER MASJID / EXIT**), drag anywhere on the 3D view to look. While driving the joystick is replaced by **LEFT / RIGHT**, **GAS**, **BRAKE**, **HORN** and **EXIT VEHICLE** buttons.
- **HUD:** location card (area names like Burns Road, Home — Burns Road, Jamia Masjid — Prayer Hall), live clock, weather, temperature and next prayer, circular minimap with landmarks, the sea and beach, Home pin and orange dots for nearby people, discovery toasts, first-visit objective, the context action button, the subtitle bar (speaker + line), the sound button and the graphics gear button.
- **Graphics quality (Low / Medium / High) + automatic drop**
  - Tap the gear button next to the minimap to open the panel. The choice applies at once without a reload and is saved on the device. `?quality=low|medium|high` (or `?hq=1` / `?hq=0`) forces a tier for one run without saving it.
  - **Low:** no shadows, 78 m view, pixel ratio up to 0.95 (floor 0.65), no normal/roughness maps, 2x filtering, 2 nearby people, 2 traffic vehicles.
  - **Medium (default on phones):** 112 m view (220 m on computer), 1024 px soft shadows refreshed every third frame, pixel ratio up to 1.4 on phones (1.5 on computer), 4x filtering, 3 nearby people, 3 traffic vehicles.
  - **High:** 140 m view on phones (760 m on computer), 2048 px shadows, pixel ratio up to 2.0 on phones (2 on computer), 8x filtering, 6 nearby people, 5 traffic vehicles.
  - Phones render without MSAA antialiasing (large fill-rate saving at that pixel ratio); computers keep antialiasing.
- **Smooth on weak phones**
  - **Automatic quality drop:** if the player has not picked a tier by hand, and the frame rate stays under 24 fps for three checks (after the first 5 seconds), the game moves itself down one tier (High → Medium → Low) and shows “Auto graphics: Low for smooth play”. A manual pick from the panel, or a URL tier, is locked and never overridden. Auto drops are not saved.
  - **Adaptive resolution:** under 26 fps the pixel ratio drops in 0.2 steps to the tier floor; above 50 fps it climbs back in 0.1 steps.
  - **GTA-style streaming:** the world is split into 48 m grid cells; only cells within the tier draw distance are built and drawn, and far cells release their GPU buffers. Trees, vehicles, power poles, NPC bubbles and kites are streamed or pooled the same way.
  - Only near people are drawn (see above); contact blobs are one instanced draw call; speech bubbles are 4 reused sprites whose canvas is redrawn only on a new line.
  - Shadow maps are refreshed every third frame on Medium phones and every second frame on High, and the sky sphere is scaled to sit just inside each tier's far plane.
  - PBR textures are 512 px JPGs; models were simplified offline (player 300k → 66k triangles, vehicles about 18k → 7.5k).
- **Android project:** Capacitor Android project in `android/`, landscape sensor orientation, hardware acceleration, immersive full screen, screen kept awake, hidden status bar, app name “Karachi City”, and a GitHub Actions workflow for a debug APK.

## Phase 1 does not include

Combat, weapons, missions, saving progress and multiplayer. NPCs are ambient: they walk fixed footpaths and role spots, pray, talk, react with voice and step aside for vehicles, but they do not hold conversations with the player or get in cars. Only the family home and the Jamia Masjid prayer hall are enterable; other houses stay closed. Voices and the Azan call depend on the phone's installed text-to-speech voices; without an Urdu/Arabic voice the game speaks Roman Urdu, plays a synthesised mumble for NPCs or a melody for Azan.

## 3D assets, textures, fonts and credits

All 3D assets and textures are CC0; the font is OFL. Credit is given here anyway.

| Asset | Source | Notes |
| --- | --- | --- |
| Player character (`public/models/player.glb`) | [Grab3D](https://grab3d.com/) — “Man in T-Shirt Rigged” | 3.6 MB, about 66k triangles, `walk` and `run` clips; the idle clip is baked in `src/Player.js`. |
| Sedan, hatchback, SUV, pickup, tuk-tuk, motorcycle, moped GLBs | [Grab3D](https://grab3d.com/) | Simplified to about 6k–10k triangles each; body textures tinted in code. |
| Power pole (`public/models/power-pole.glb`) | [Grab3D](https://grab3d.com/) | 9 m wooden pole, about 2.1k triangles. |
| PBR texture sets (`public/textures/*.jpg`) | [Poly Haven](https://polyhaven.com/) (CC0) | 512 px colour, normal and ARM maps: asphalt, beige plaster, white stucco, brick, pavers, concrete wall, roof, dirt, field, wood, shutter, corrugated iron, facade tiles. |
| Noto Nastaliq Urdu Regular (`public/fonts/NotoNastaliqUrdu-Regular.woff2`) | [Google Fonts](https://fonts.google.com/noto/specimen/Noto+Nastaliq+Urdu) (SIL Open Font License 1.1) | 239 KB Arabic-subset WOFF2 used for the Urdu speech bubbles. |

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

A debug APK built from this revision is saved at [`artifacts/hub-dam-colony-debug.apk`](artifacts/hub-dam-colony-debug.apk) (13.9 MiB; the 3D models add about 11 MB inside the app). It is signed with the Android debug key and is for testing only, not for Play Store release.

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
src/Audio.js                Synthesised ambience, footsteps, engines, horns, doors, NPC voices and Azan (WebAudio + native TextToSpeech on Android, browser speech on web, mumble/melody fallback)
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

- `npm run build` passes with Vite 8.4.5: `dist/assets/index-CpQtfsxo.js` 853.81 kB (236.70 kB gzip), `dist/assets/index-B_oxYI5l.css` 13.36 kB (3.52 kB gzip), `index.html` 6.54 kB, plus the font and the 14 `npc_look_*.jpg` files. The native TextToSpeech plugin is split into two small lazy chunks (`esm-*.js`, `web-*.js`).
- **Running game checked in the cloud Chromium browser** (software WebGL, about 1 fps, `?quality=medium&touch=1`), no console errors or warnings: fresh load started on Medium with 4 active NPCs, 243 draw calls, 655,361 triangles and pixel ratio 1. Screenshot [start](screenshots/fix-start.png) shows the Burns Road chai stall with people in different clothes and the subtitle bar.
- **NPC variety:** all 74 NPCs get a look from the 14 recoloured atlases (14 different materials on the clones), heights range from 0.66 (children) to 1.04, 7 NPCs are children and ladies use the slimmer 0.86 / 0.94 build. Screenshots: [Burns Road](screenshots/fix-start.png), [masjid courtyard](screenshots/fix-masjid.png) (teal, green, yellow and white clothes, name tags visible).
- **NPC text and voice:** the subtitle bar showed “Imam Qari Abdul Basit · Allahu Akbar! Namaz ke liye aa jayen.” together with the name tag on the imam; other active NPCs also updated the bar with their role label (“Local”, “Sabzi wala”, “Lady”, “Cricket bacha”). The cloud browser exposed a web speech engine but no usable voices, so `speakNpc()` correctly used its synthesised mumble fallback (WebAudio `_mumble` ran without errors). The **native Android TextToSpeech path (the one the APK uses) could not be run here** because there is no Android device or emulator in this workspace.
- **Home:** at the open gate `(-63.4, -35)` the button showed **ENTER HOME**; pressing it moved the player to “Home — Burns Road” at `(500, 598.6)`. Walking north stopped at the sofa side `z = 603.36`; walking south stopped at the invisible doorway stop `z = 595.52` instead of leaving the room; at the door the button read **EXIT HOME** and returned the player to Burns Road `(-61.7, -35)`. The cause of the old “house bug” was found: the city world-bounds clamp (max x 182, max z 238) also ran indoors, so the first step inside the home or masjid teleported the player to the map corner (Sea View). `moveWithCollisions()` now applies the city clamp only outdoors (`x < 300`).
- **Jamia Masjid:** the courtyard gate is open — walked from the street `z = 46.5` into the courtyard `z = 40.27` without pressing anything; the centre porch column that stood in front of the door was removed. At the hall door `(-85.5, 25.6)` the button showed **ENTER MASJID**; pressing it moved the player to “Jamia Masjid — Prayer Hall” `(560, 595.8)` with the imam and jamaat active. Walking inside worked (stopped at the doorway stop `z = 595.57`); **EXIT MASJID** returned the player to the courtyard `(-81.8, 29.6)`. Screenshot: [masjid courtyard](screenshots/fix-masjid.png).
- **Driving (all 15 parked vehicles):** every parked vehicle could be entered with the context button. Before the fix, the motorcycle at `(31.7, -63.5)` moved 0 m because its start position already overlapped the neighbouring hatchback's collider; after ignoring colliders the vehicle already overlaps, it drove 3.35 m east and only stopped at the shop wall. With real pointer events on the new touch buttons: **GAS** accelerated a parked hatchback from 0 to 6.7 m/s and a sedan 8.14 m in 1.6 s (8.55 → 10.04 m/s), **LEFT** changed the heading by 0.84 rad, **BRAKE** slowed / reversed, **HORN** queued the horn sound, and clicking **EXIT VEHICLE** left the car at a free spot. While driving, `body.driving` shows the drive pad (LEFT/RIGHT, BRAKE, HORN, GAS, centred EXIT VEHICLE) and hides the joystick and RUN/JUMP buttons. Screenshot: [driving with touch controls](screenshots/fix-drive.png).
- **Traffic and people:** 150 simulation steps spawned 3 traffic vehicles on Jinnah Avenue, I.I. Chundrigar Road and M.A. Jinnah Road; a pickup braked from 10.12 to 9.75 m/s in one step when a person was placed 4 m ahead in its lane. Player-car ↔ traffic-car collision and the NPC brake for the driven car are in `Vehicles.drive()`; they were not watched in a long live run. A walker paused and stepped 1.25 m sideways for a test threat and resumed when it passed; a standing NPC stepped 1.25 m aside the same way.
- **Android:** `npx cap sync android` lists `@capacitor-community/text-to-speech@9.0.0` and `@capacitor/status-bar@9.0.3`; `./gradlew assembleDebug --no-daemon` passed (**BUILD SUCCESSFUL**, 118 tasks; the new plugin dependency built). APK: **16,773,812 bytes**, `apksigner verify` reports **Verifies**. The APK zip lists `assets/public/assets/index-CpQtfsxo.js`, `assets/public/index.html` and all 14 `assets/public/models/npc_look_*.jpg`.

## Not verified here

- **The APK was not installed or run on a phone or Android emulator.** No Android device is attached to this workspace: install, native TextToSpeech voices (Urdu/Hindi/Arabic availability, volume, latency), microphone-free touch feel, WebView behaviour, thermals and real frame rate still need a device test.
- **NPC voices on the phone are the biggest unknown.** The code now uses the phone's native Android TextToSpeech engine (the WebView speech engine is often silent on phones) and falls back to a synthesised mumble when no engine works, but that native path has not been heard on a device. Speech voices depend on which TTS voices are installed on the phone.
- **“Lag free” cannot be claimed or measured here.** The cloud browser uses software WebGL (about 1 fps), which says nothing about phone GPU speed. Perf work in this change: Medium now shows 3 NPCs outside / 7 indoors (was 4 / 8), High 6 / 10 (was 7 / 12), Low 2 / 5; traffic 2 / 3 / 5; phones render without MSAA and Medium renders at pixel ratio up to 1.4 (floor 0.8) with the shadow map refreshed every third frame. NPC bodies are still the 66k-triangle player character, so a weak phone may still need Low. Real frame rates per tier must be measured on devices.
- **Long traffic runs, crash feel, driving through traffic and NPC avoidance in live play were only exercised by short simulations and pointer-event tests**, not judged by hand on a phone.
- **Only a debug-signed APK exists.** A Play Store release needs your own keystore, signing configuration and an app bundle.

## Troubleshooting

- If a phone still feels slow, tap the gear button next to the minimap and pick **Low**. Low is also applied automatically when the default/selected tier cannot keep up and no manual tier was chosen. Check `window.__game.getState()` for `quality`, `autoQuality`, `npcs`, `drawCalls`, `triangles`, `loadedCells` and `pixelRatio`.
- If the touch controls do not appear on a phone, confirm `document.body.classList.contains('touch')` and add `?touch=1` to force it.
- If Urdu lines show empty boxes, confirm `fonts/NotoNastaliqUrdu-Regular.woff2` was copied next to `index.html` (it is bundled in `dist/fonts` and in the APK); the Roman Urdu line under each Urdu line is always readable.
- If Gradle reports a missing SDK, install Android SDK Platform 37 and Build-Tools in Android Studio's SDK Manager, or set `ANDROID_HOME`. If it uses Java 17 or older, install JDK 21 and set `JAVA_HOME`.
- Tier limits (draw distance, shadows, pixel ratio, NPC count, traffic count) and the auto-drop threshold are in `qualityTier()` and the frame loop in `src/main.js`; NPC spots, routes, names and talk scripts are in `src/Npcs.js`; audio is in `src/Audio.js`; clock, weather and prayer times in `src/DayNight.js`; traffic and driving in `src/Vehicles.js`; interiors and door triggers in `src/Interiors.js`.
- Debug helpers for testing are on `window.__game`: `getState()` (clock, weather, prayerTimes, nextPrayer, driving, trafficVisible, interior, action, audio state), `teleport(x, z, yaw)`, `setTime(hour)`, `triggerAzan(name)`, `action()`, `enterVehicle()`, `driveInput(throttle, steer, seconds)` and `dayNight.update(seconds)`.

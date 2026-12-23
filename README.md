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
  - **74 local people** are placed around the city and indoors; only the ones near the player are drawn and animated (2 on Low, 4 on Medium, 7 on High outside; 5 / 8 / 12 indoors so the jamaat and family can gather). Inside a building the activation radius shrinks to that room, so nobody from the street or the other building is drawn.
  - **NPC bodies use the player's own character model** (the same rigged man, with the same walk animation and standing pose), each with a different soft clothes tint, a contact blob and no shadow cast (keeps the triangle budget down).
  - **They talk to each other in Urdu with voice:** pairs at the chai stall, the sabzi rehri, Empress Market, Mazar-e-Quaid, Teen Talwar, Sea View, Habib Bank Plaza and the home take turns with speech bubbles that show the line in **Urdu script** (Noto Nastaliq Urdu, bundled with the game so every phone can read it) plus **Roman Urdu** underneath. Nearby lines are also read aloud with the device speech engine (see Sound below).
  - **They do Karachi things on their own:** chai wala pours and sips, customers chat over paratha, a sabzi vendor calls customers and haggles, a rickshaw driver calls “Saddar! Clifton!”, a shopkeeper calls out, kids play gully cricket (bat swing and bowling run-up), traffic police raise and lower the paddle, a kite flyer tugs the patang string with a kite floating above, people eat biryani, take selfies, sweep the street, pray (qiyam, ruku, sajda with folded knees) and walk the footpaths. Walkers pass by with solo lines.
  - **Named people with name tags:** the masjid jamaat and imam (courtyard and prayer hall) and the family at home have always-visible golden name tags — e.g. “Imam Maulana Abdul Rahman”, “Bilal Ahmed”, “Usman Ghani”, “Hamza Sheikh”… and “Ammi”, “Abbu”, “Bhai”, “Behna”.
- **Realistic third-person character:** rigged CC0 man (1.78 m) with blended walk/run, a straight calm stand and a 48 s AFK idle loop (look around, head scratch, shirt pull, look back). Follow camera pulls in near walls, and swings behind a driven vehicle.
- **Traffic, driving and bikes:**
  - **Moving traffic:** 3–6 cars, rickshaws, motorcycles and mopeds drive on the real road graph (Shahrah-e-Faisal, Burns Road, I.I. Chundrigar Road and the rest), keep to the left as in Pakistan, turn at junctions, slow down behind other cars and brake for the player. Traffic only spawns near the player and despawns far away, and is hidden indoors.
  - **Drivable vehicles:** walk up to any parked car, SUV, pickup, rickshaw, motorcycle or moped; the context button shows **DRIVE** (or **RIDE BIKE**). Steer with `W A S D` / arrows or the joystick, hold `Shift` / `RUN` to boost, `Space` or `JUMP` sounds the horn. Vehicles collide with buildings, walls and other parked vehicles, and the vehicle body leans on a bike. **EXIT** (or `F`) places the player safely beside the vehicle and restores its collider at the new position.
  - Bikes are faster and turn sharper; cars and SUVs are heavier. Headlights (one spotlight) switch on automatically when driving at night.
- **Day / night, weather and prayer times:**
  - The game clock starts at 15:40; 1 real second = 1 game minute, so a full day lasts 24 minutes (`?t=20` starts at 20:00, `?fast=1` runs 10× faster for testing).
  - Sun and moon path, sky colours, sun and sky-light strength, fog colour/distance, exposure, stars at night and street-lamp glow all follow the clock. At night a soft warm “street lamp” light follows the player so the city stays readable.
  - Weather changes every few game hours between **Clear, Hazy, Cloudy, Breezy and Light Rain**; it changes the sky tint, sun strength, fog and the wind/rain sound bed. Temperature follows a Karachi curve (about 22 °C before dawn, 33 °C mid-afternoon).
  - **Five prayer times** — Fajr, Zuhr, Asr, Maghrib, Isha — are calculated from Karachi's latitude/longitude for today's date and shown in the HUD as “Next: Maghrib 17:48” next to the clock, weather and temperature.
  - **Azan:** when the game clock reaches a prayer time, Azan plays (Arabic call through the device speech engine, or a soft muezzin-style melody when no voice is available) and a toast shows “Azan-e-Maghrib المغرب”. The Jamia Masjid jamaat is already in prayer rows with their names visible.
- **Enterable interiors:**
  - **Home, Burns Road:** walk to the blue Home pin on the gate; the context button shows **ENTER HOME**. Inside is the family room: tiled floor, rug, charpai with pillows, sofa, TV, dining table with a fruit plate, kitchen counter with stove and pot, window, wall clock, ceiling fan and lights, plus Ammi, Abbu, Bhai and Behna (named, talking in Urdu). **EXIT HOME** by the door returns to the street.
  - **Jamia Masjid prayer hall:** at the masjid gate the button shows **ENTER MASJID**. Inside is a green carpet with prayer rows, mihrab niche, mimbar, columns, hanging lamps and the imam plus nine named jamaat members praying in rows. **EXIT MASJID** returns to the courtyard.
  - Interiors are built far from the city and use the same streamer, so city chunks are released while indoors and reload on exit.
- **Sound (all synthesised, no audio downloads):**
  - **City ambience:** traffic rumble bed, wind that follows weather and speed, light rain hiss in wet weather, and occasional car horns from nearby traffic.
  - **Player:** footsteps on every step (heavier when running), engine sound for the driven car or bike that follows speed and throttle, horn, and a door thunk when entering a building or vehicle.
  - **NPC voices:** nearby speech-bubble lines are spoken with the device speech engine (Urdu voice if the phone has one, otherwise Roman Urdu with a Hindi/Indian-English voice), at most one line about every 2 seconds, quieter with distance, and muted while Azan is playing.
  - **Azan** as described above. The speaker button beside the gear (or `M`) mutes and unmutes everything; audio starts on the first tap or key press because mobile browsers need a gesture.
- **Controls**
  - Desktop: `W A S D` / arrows to move or drive, hold `Shift` to run or boost, `Space` to jump (horn while driving), `F` to drive / enter / exit, `H` horn, `M` mute, drag with the mouse to look.
  - Mobile: on-screen joystick (move / throttle + steer), hold `RUN`, tap `JUMP` (horn while driving), tap the golden context button (**DRIVE / RIDE BIKE / ENTER HOME / ENTER MASJID / EXIT**), drag anywhere on the 3D view to look.
- **HUD:** location card (area names like Burns Road, Home — Burns Road, Jamia Masjid — Prayer Hall), live clock, weather, temperature and next prayer, circular minimap with landmarks, the sea and beach, Home pin and orange dots for nearby people, discovery toasts, first-visit objective, the context action button, the sound button and the graphics gear button.
- **Graphics quality (Low / Medium / High) + automatic drop**
  - Tap the gear button next to the minimap to open the panel. The choice applies at once without a reload and is saved on the device. `?quality=low|medium|high` (or `?hq=1` / `?hq=0`) forces a tier for one run without saving it.
  - **Low:** no shadows, 85 m view, pixel ratio up to 1.0 (floor 0.75), no normal/roughness maps, 2x filtering, 2 nearby people, 3 traffic vehicles.
  - **Medium (default on phones):** 128 m view (220 m on computer), 1024 px soft shadows refreshed every second frame, pixel ratio up to 1.75 on phones (1.5 on computer), 4x filtering, 4 nearby people, 4 traffic vehicles.
  - **High:** 160 m view on phones (760 m on computer), 2048 px shadows, pixel ratio up to 2.5 on phones (2 on computer), 8x filtering, 7 nearby people, 6 traffic vehicles.
- **Smooth on weak phones**
  - **Automatic quality drop:** if the player has not picked a tier by hand, and the frame rate stays under 24 fps for three checks (after the first 5 seconds), the game moves itself down one tier (High → Medium → Low) and shows “Auto graphics: Low for smooth play”. A manual pick from the panel, or a URL tier, is locked and never overridden. Auto drops are not saved.
  - **Adaptive resolution:** under 26 fps the pixel ratio drops in 0.2 steps to the tier floor; above 50 fps it climbs back in 0.1 steps.
  - **GTA-style streaming:** the world is split into 48 m grid cells; only cells within the tier draw distance are built and drawn, and far cells release their GPU buffers. Trees, vehicles, power poles, NPC bubbles and kites are streamed or pooled the same way.
  - Only near people are drawn (see above); contact blobs are one instanced draw call; speech bubbles are 4 reused sprites whose canvas is redrawn only on a new line.
  - Shadow maps are refreshed every second frame on Medium/High phones, and the sky sphere is scaled to sit just inside each tier's far plane.
  - PBR textures are 512 px JPGs; models were simplified offline (player 300k → 66k triangles, vehicles about 18k → 7.5k).
- **Android project:** Capacitor Android project in `android/`, landscape sensor orientation, hardware acceleration, immersive full screen, screen kept awake, hidden status bar, app name “Karachi City”, and a GitHub Actions workflow for a debug APK.

## Phase 1 does not include

Combat, weapons, missions, saving progress and multiplayer. NPCs are ambient: they walk fixed footpaths and role spots, pray, talk and react with voice, but they do not hold conversations with the player or get hit by cars. Only the family home and the Jamia Masjid prayer hall are enterable; other houses stay closed. Speech voices and the Azan voice depend on the phone's built-in text-to-speech voices; a phone without an Urdu/Arabic voice falls back to Roman Urdu or a synthesised melody.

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
index.html                  HUD, loading screen, touch controls, Urdu font face
src/main.js                 Renderer, sky, lighting, input, physics, camera, game loop, quality tiers + auto drop
src/layout.js               Karachi streets, landmarks, Sea View, stalls, houses, props, chunks, colliders, minimap data
src/Npcs.js                 74 Karachi NPCs built from the player character, role actions, name tags, talk scripts, Urdu bubbles, speech callback
src/Audio.js                Synthesised ambience, footsteps, engines, horns, doors, NPC voices and Azan (WebAudio + speech engine)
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
public/models/              CC0 GLB character, vehicles and power pole
public/textures/            CC0 Poly Haven PBR texture sets
public/fonts/               Noto Nastaliq Urdu WOFF2 for speech bubbles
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
| Home (blue marker) | Burns Road at `(-63.4, -35)`; gate trigger `(-62.9, -35)`; interior at `(500, 600)` |
| Korangi Industrial Area (factory) | `x 36…82`, `z -112…-52`, gate at `x ≈ 47`, `z ≈ -111` |
| Empress Market | hall at `(60, 14)`, plaza `z 26…42` |
| Mazar-e-Quaid | hall at `(60, 96)`, plaza `z 62…82`, name board at `(60, 60.6)` |
| Teen Talwar, Clifton | roundabout at `(60, 151)` |
| Habib Bank Plaza | `(119, -50)` on Shahrah-e-Faisal |
| Jamia Masjid | `(-85.5, 26)`, courtyard jamaat at `z ≈ 32…41`; gate trigger `(-85.5, 44.8)`; prayer hall interior at `(560, 600)` |
| Sea View beach | sand `x 150…176`, sea from `x 176`, world edge `x 182` |

## Checks performed

- `npm run build` passes with Vite 8.4.5: `dist/assets/index-ElRmaeWE.js` 843.92 kB (233.24 kB gzip), `index-W53onUIV.css` 10.32 kB (2.99 kB gzip), `index.html` 4.96 kB; `dist/fonts/NotoNastaliqUrdu-Regular.woff2` is copied.
- **Fresh Medium load** in the cloud Chromium browser (software WebGL, about 1–5 fps): the game started on Medium with the new HUD. While streaming was still filling in it showed 134–256 draw calls and about 0.45–0.93 M triangles with 4 active NPCs and 1–2 moving traffic vehicles; after NPCs were switched to no shadow cast it dropped to about 0.45 M triangles at 4 s. This is heavier than the procedural-NPC build because each NPC is now the 66k-triangle player character; see *Not verified here*.
- **Karachi visuals checked by screenshot** (cloud browser, High and Medium): [Burns Road start](screenshots/karachi-burns-road.png) (chai stall, shops, NPCs, parked vehicles, wires, minimap), [Empress Market](screenshots/karachi-empress-market.png), [Mazar-e-Quaid](screenshots/karachi-mazar.png), [Teen Talwar](screenshots/karachi-teen-talwar.png), [Habib Bank Plaza](screenshots/karachi-habib-plaza.png), [Sea View](screenshots/karachi-seaview.png), [gully cricket on I.I. Chundrigar Road](screenshots/karachi-cricket.png), [auto-Low on a fresh profile](screenshots/karachi-auto-low.png). The Mazar, Empress Market, Teen Talwar and Habib Bank Plaza shots were taken with a free camera (`renderer.setAnimationLoop(null)` + one manual render) because the normal third-person camera always looks slightly down and cannot frame a 25–60 m landmark from the street.
- **NPC check (new build):** 74 NPCs are created (all from the player character model), with the nearby limit enforced: 2 / 4 / 7 outside and 5 / 8 / 12 indoors on Low / Medium / High. Screenshot [Burns Road start](screenshots/new-start.png) shows NPCs using the player's body model walking, chatting in Urdu/Roman bubbles, the live clock/weather/temperature/next-prayer line and the new sound and context buttons. Screenshot [masjid courtyard](screenshots/new-masjid-court.png) shows the named jamaat with golden name tags; [prayer hall](screenshots/new-masjid2.png) shows the imam and nine named jamaat in prayer rows on the green carpet.
- **Interiors:** from the Home gate the context button read **ENTER HOME**; pressing it moved the player to “Home — Burns Road” with the four named family members, furniture and lights visible in [home screenshot](screenshots/new-home.png), and **EXIT HOME** appeared by the door. From the masjid gate **ENTER MASJID** moved the player to “Jamia Masjid — Prayer Hall” with 10 active named NPCs and 10 visible name tags. Wall colliders and door gaps are in `src/Interiors.js`; walking through the door gap and exiting back to the street were exercised with the action button.
- **Traffic and driving:** 20 s of traffic simulation produced 5 visible vehicles on named roads (tuktuk, pickup, SUV) moving along their edges, and a tuktuk slowed to 0 km/h because the player stood in its lane. Entering the parked sedan showed **DRIVE** / **EXIT VEHICLE**, the car accelerated from 0 to 10.9 m/s along Shahrah-e-Faisal and covered about 24 m; steering changed its heading; hitting a parked hatchback stopped it. A motorcycle (bike) drove, leaned and stopped at the shop wall. After exiting, the player was placed on free ground beside the car and its collider moved with it. Screenshot: [driving on Shahrah-e-Faisal](screenshots/new-driving.png).
- **Day/night, weather and Azan:** `setTime(20.0)` gave `night: 1`, a starry sky, a moonlit street with lamp glow and 29 °C (see [night screenshot](screenshots/new-night2.png)). Prayer times for 23 Dec 2026, Karachi: Fajr 05:51, Zuhr 12:31, Asr 14:26, Maghrib 17:48, Isha 19:10; the HUD updated “Next: Maghrib 17:48”, then “Next: Fajr 05:51” after Isha. Crossing Maghrib 17:48 in the game clock fired the Azan event, showed the toast “Azan-e-Maghrib المغرب” and started the speech engine (`speechSynthesis.speaking === true` in the cloud browser).
- **Sound:** after the first click the WebAudio context was running; NPC voice was triggered for an active NPC and the speech engine reported speaking; sound and gear buttons render beside the minimap and the sound button toggles muted state.
- **Quality + auto drop test** (same browser, fresh profile with saved quality cleared, URL without `?quality`):
  - Started on Medium (`manualQuality: false`). At 1 fps it moved to Low by itself after about 5 s with the toast “Auto graphics: Low for smooth play” (`autoQuality: "low"`), and `localStorage` stayed empty (auto drops are not saved). State at Low: pixel ratio at the 1.0 cap (then lowered by adaptive resolution), 189 draw calls, 220,920 triangles, 9 active NPCs.
  - Tapping **High** in the panel saved `high`, set `manualQuality: true`, and High stayed active after 10 s at 1 fps (no auto drop).
  - Panel notes and the longer Medium note render inside the panel on a phone-sized screen (844 × 390, DPR 2, touch emulation).
- **Phone emulation** (`844 × 390`, device pixel ratio 2, touch emulation on, phone user agent metrics): fresh profile started Medium, touch UI appeared, the gear opened the panel, Medium was saved as a manual choice; auto drop reached Low on the software renderer as designed. Screenshots: [phone view](screenshots/karachi-phone.png) and [phone panel](screenshots/karachi-phone-panel.png). No JavaScript errors.
- **Streaming and interiors:** when teleported inside the house or the prayer hall the city chunks unloaded and only 2 interior streamer cells and the interior lights/NPCs were present (64–66 draw calls); exiting to the street reloaded the city cells. The software renderer runs at 1–5 fps, so low-fps behaviour and auto drop are exercised, but it says nothing about real phone speed.
- **Android:** `npx cap sync android` copied the new bundle, `public/fonts/` and `public/models/` into `android/app/src/main/assets/public/`. `./gradlew assembleDebug --no-daemon` passed: **BUILD SUCCESSFUL**, 90 tasks. Toolchain: Temurin JDK 21.0.13.1, Android SDK Platform 37.0, Build-Tools 36.0.0/37.0.0, Gradle 9.8.2. APK: 14,552,002 bytes. `apksigner verify` reports **Verifies** with the debug key. The APK zip lists `assets/public/assets/index-ElRmaeWE.js`, `assets/public/fonts/NotoNastaliqUrdu-Regular.woff2` and `assets/public/index.html`. App label is “Karachi City” (package id stays `com.hubdam.colony` so existing installs update in place).

## Not verified here

- **The APK was not installed or run on a phone or Android emulator.** No Android device is attached to this workspace: install, touch feel, WebView behaviour, thermals and real frame rate still need a device test.
- **“100% lag free on all devices” cannot be guaranteed or measured here.** The cloud browser uses software WebGL (1–5 fps), which says nothing about phone GPU speed. NPC bodies are now the 66k-triangle player character (66k each, one shared geometry) with no shadow cast, so Medium shows about 4 characters outside and 8 indoors. This is heavier than the old procedural bodies (about 3–5k triangles each). If a phone struggles, the automatic drop moves Medium → Low (2 characters outside, 5 indoors); real frame rates per tier on low-end, mid-range and high-end phones are still unknown and must be measured on a device.
- **Voices and Azan were only checked in the cloud Chromium browser**, where an Indian-English voice existed but no Urdu or Arabic voice. The phone's Android WebView text-to-speech voices, loudness and whether Urdu/Arabic voices exist on a given phone were not checked. NPC voices are best-effort: the Urdu script is used only when an Urdu voice exists, otherwise the Roman Urdu line is spoken; Azan falls back to a melody when no voice can speak Arabic.
- **Speech-bubble lines while muted, sound loudness, engine tone and horn mix on a real phone speaker were not judged.** The audio graph ran in the cloud browser without console errors; real-device audio latency and volume are unverified.
- **Traffic turning, long traffic runs, crash feel and building collisions were only exercised by short simulations** (20 s of traffic, about 25 m of driving). Traffic vehicles do not collide with each other or with the player's vehicle physically (they only slow down); NPCs do not react to cars. Driving balance (speed, steering, camera) was not judged on a real phone with touch controls.
- **NPC run-time behaviour was seen over short windows in the software renderer.** Long-run stability (hours of play), walking routes on every street, and how the stylised people, name tags and Urdu bubbles look and read on a real phone screen were not checked on hardware.
- **Only a debug-signed APK exists.** A Play Store release needs your own keystore, signing configuration and an app bundle.

## Troubleshooting

- If a phone still feels slow, tap the gear button next to the minimap and pick **Low**. Low is also applied automatically when the default/selected tier cannot keep up and no manual tier was chosen. Check `window.__game.getState()` for `quality`, `autoQuality`, `npcs`, `drawCalls`, `triangles`, `loadedCells` and `pixelRatio`.
- If the touch controls do not appear on a phone, confirm `document.body.classList.contains('touch')` and add `?touch=1` to force it.
- If Urdu lines show empty boxes, confirm `fonts/NotoNastaliqUrdu-Regular.woff2` was copied next to `index.html` (it is bundled in `dist/fonts` and in the APK); the Roman Urdu line under each Urdu line is always readable.
- If Gradle reports a missing SDK, install Android SDK Platform 37 and Build-Tools in Android Studio's SDK Manager, or set `ANDROID_HOME`. If it uses Java 17 or older, install JDK 21 and set `JAVA_HOME`.
- Tier limits (draw distance, shadows, pixel ratio, NPC count, traffic count) and the auto-drop threshold are in `qualityTier()` and the frame loop in `src/main.js`; NPC spots, routes, names and talk scripts are in `src/Npcs.js`; audio is in `src/Audio.js`; clock, weather and prayer times in `src/DayNight.js`; traffic and driving in `src/Vehicles.js`; interiors and door triggers in `src/Interiors.js`.
- Debug helpers for testing are on `window.__game`: `getState()` (clock, weather, prayerTimes, nextPrayer, driving, trafficVisible, interior, action, audio state), `teleport(x, z, yaw)`, `setTime(hour)`, `triggerAzan(name)`, `action()`, `enterVehicle()`, `driveInput(throttle, steer, seconds)` and `dayNight.update(seconds)`.

# My-3D-Game — Karachi City (Phase 1)

My 3D Game Project: a realistic third-person open-world Android game prototype inspired by GTA 5, built with **Three.js**, bundled with **Vite**, and wrapped for Android with **Capacitor**. Phase 1 is now set in **Karachi**: streets, landmarks, Sea View beach and local people who talk to each other in Urdu.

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
  - **52 local people** are placed around the city and only the ones near the player are drawn and animated (7 on Low, 12 on Medium, 18 on High).
  - **They talk to each other in Urdu:** pairs at the chai stall, the sabzi rehri, Empress Market, Mazar-e-Quaid, Teen Talwar, Sea View and Habib Bank Plaza take turns with speech bubbles that show the line in **Urdu script** (Noto Nastaliq Urdu, bundled with the game so every phone can read it) plus **Roman Urdu** underneath.
  - **They do Karachi things on their own:** chai wala pours and sips, customers chat over paratha, a sabzi vendor calls customers and haggles, a rickshaw driver calls “Saddar! Clifton!”, a shopkeeper calls out, kids play gully cricket (bat swing and bowling run-up), traffic police raise and lower the paddle, a kite flyer tugs the patang string with a kite floating above, people eat biryani, take selfies, sweep the street, pray (qiyam, ruku, sajda) at Jamia Masjid and walk the footpaths. Walkers pass by with solo lines.
  - People are built in code from capsule and sphere parts with shalwar kameez, trousers, dupatta, chador, topis, police and worker uniforms, and a soft contact blob; each uses 3–5 draw calls, casts no shadow and is animated only while active.
- **Realistic third-person character:** rigged CC0 man (1.78 m) with blended walk/run, a straight calm stand and a 48 s AFK idle loop (look around, head scratch, shirt pull, look back). Follow camera pulls in near walls.
- **Controls**
  - Desktop: `W A S D` / arrows to move, hold `Shift` to run, `Space` to jump, drag with the mouse to look.
  - Mobile: on-screen joystick, hold `RUN`, tap `JUMP`, drag anywhere on the 3D view to look.
- **HUD:** location card (area names like Burns Road, Empress Market, Mazar-e-Quaid, Sea View), circular minimap with landmarks, the sea and beach, Home pin and orange dots for nearby people, discovery toasts, first-visit objective and the gear button.
- **Graphics quality (Low / Medium / High) + automatic drop**
  - Tap the gear button next to the minimap to open the panel. The choice applies at once without a reload and is saved on the device. `?quality=low|medium|high` (or `?hq=1` / `?hq=0`) forces a tier for one run without saving it.
  - **Low:** no shadows, 85 m view, pixel ratio up to 1.0 (floor 0.75), no normal/roughness maps, 2x filtering, fewest people.
  - **Medium (default on phones):** 128 m view (220 m on computer), 1024 px soft shadows refreshed every second frame, pixel ratio up to 1.75 on phones (1.5 on computer), 4x filtering, 12 nearby people.
  - **High:** 160 m view on phones (760 m on computer), 2048 px shadows, pixel ratio up to 2.5 on phones (2 on computer), 8x filtering, 18 nearby people.
- **Smooth on weak phones**
  - **Automatic quality drop:** if the player has not picked a tier by hand, and the frame rate stays under 24 fps for three checks (after the first 5 seconds), the game moves itself down one tier (High → Medium → Low) and shows “Auto graphics: Low for smooth play”. A manual pick from the panel, or a URL tier, is locked and never overridden. Auto drops are not saved.
  - **Adaptive resolution:** under 26 fps the pixel ratio drops in 0.2 steps to the tier floor; above 50 fps it climbs back in 0.1 steps.
  - **GTA-style streaming:** the world is split into 48 m grid cells; only cells within the tier draw distance are built and drawn, and far cells release their GPU buffers. Trees, vehicles, power poles, NPC bubbles and kites are streamed or pooled the same way.
  - Only near people are drawn (see above); contact blobs are one instanced draw call; speech bubbles are 4 reused sprites whose canvas is redrawn only on a new line.
  - Shadow maps are refreshed every second frame on Medium/High phones, and the sky sphere is scaled to sit just inside each tier's far plane.
  - PBR textures are 512 px JPGs; models were simplified offline (player 300k → 66k triangles, vehicles about 18k → 7.5k).
- **Android project:** Capacitor Android project in `android/`, landscape sensor orientation, hardware acceleration, immersive full screen, screen kept awake, hidden status bar, app name “Karachi City”, and a GitHub Actions workflow for a debug APK.

## Phase 1 does not include

Driving vehicles, moving traffic, combat, weapons, missions, saving progress, multiplayer, sound, day/night cycles or building interiors. Those are for later phases. NPCs are ambient: they walk fixed footpaths and role spots and do not react to the player yet.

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
src/Npcs.js                 52 Karachi NPCs, role actions, talk scripts, Urdu speech bubbles, contact blobs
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
| Home (blue marker) | Burns Road at `(-63.4, -35)` |
| Korangi Industrial Area (factory) | `x 36…82`, `z -112…-52`, gate at `x ≈ 47`, `z ≈ -111` |
| Empress Market | hall at `(60, 14)`, plaza `z 26…42` |
| Mazar-e-Quaid | hall at `(60, 96)`, plaza `z 62…82`, name board at `(60, 60.6)` |
| Teen Talwar, Clifton | roundabout at `(60, 151)` |
| Habib Bank Plaza | `(119, -50)` on Shahrah-e-Faisal |
| Jamia Masjid | `(-85.5, 26)`, courtyard NPCs at `z ≈ 35` |
| Sea View beach | sand `x 150…176`, sea from `x 176`, world edge `x 182` |

## Checks performed

- `npm run build` passes with Vite 8.4.5: `dist/assets/index-DV7VntX2.js` 794.99 kB (216.19 kB gzip), `index-Dh-2LEa1.css` 9.20 kB (2.76 kB gzip), `index.html` 4.24 kB; `dist/fonts/NotoNastaliqUrdu-Regular.woff2` is copied.
- **Fresh Medium load** in the cloud Chromium browser (1024 × 681, software WebGL, about 1–5 fps): after the start the game was on Medium, the shadow map existed and the scene drew correctly with shadows; once streaming settled it showed 283 draw calls, 412,381 triangles, 12 active NPCs and 2 talking pairs. Console was empty (no errors or warnings) on this fresh load. This also confirms the shadow fix: before the fix, a fresh Medium/High load showed a broken scene until a tier was toggled by hand, and the sky sphere was clipped by the far plane on Medium and Low.
- **Karachi visuals checked by screenshot** (cloud browser, High and Medium): [Burns Road start](screenshots/karachi-burns-road.png) (chai stall, shops, NPCs, parked vehicles, wires, minimap), [Empress Market](screenshots/karachi-empress-market.png), [Mazar-e-Quaid](screenshots/karachi-mazar.png), [Teen Talwar](screenshots/karachi-teen-talwar.png), [Habib Bank Plaza](screenshots/karachi-habib-plaza.png), [Sea View](screenshots/karachi-seaview.png), [gully cricket on I.I. Chundrigar Road](screenshots/karachi-cricket.png), [auto-Low on a fresh profile](screenshots/karachi-auto-low.png). The Mazar, Empress Market, Teen Talwar and Habib Bank Plaza shots were taken with a free camera (`renderer.setAnimationLoop(null)` + one manual render) because the normal third-person camera always looks slightly down and cannot frame a 25–60 m landmark from the street.
- **NPC check:** 52 NPCs are created (34 role NPCs, including 8 talking pairs, and 18 walkers), and the nearby limit is enforced: 7 active on Low, 12 on Medium, 18 on High. Urdu script + Roman Urdu bubbles were seen on screen at Burns Road (chai customers, walker), Mazar-e-Quaid (pair + cleaner + kite kid + selfie), Teen Talwar (pair), Empress Market and Sea View; the bundled Noto Nastaliq font loaded (HTTP 200) and shaped the Urdu lines. The phone panel screenshot shows three bubbles at once: [phone panel](screenshots/karachi-phone-panel.png). Walking, chai sipping, cricket, kite, selfie, broom, namaz and gesture poses were exercised by the running animation loop without console errors; they were not judged on real hardware.
- **Quality + auto drop test** (same browser, fresh profile with saved quality cleared, URL without `?quality`):
  - Started on Medium (`manualQuality: false`). At 1 fps it moved to Low by itself after about 5 s with the toast “Auto graphics: Low for smooth play” (`autoQuality: "low"`), and `localStorage` stayed empty (auto drops are not saved). State at Low: pixel ratio at the 1.0 cap (then lowered by adaptive resolution), 189 draw calls, 220,920 triangles, 9 active NPCs.
  - Tapping **High** in the panel saved `high`, set `manualQuality: true`, and High stayed active after 10 s at 1 fps (no auto drop).
  - Panel notes and the longer Medium note render inside the panel on a phone-sized screen (844 × 390, DPR 2, touch emulation).
- **Phone emulation** (`844 × 390`, device pixel ratio 2, touch emulation on, phone user agent metrics): fresh profile started Medium, touch UI appeared, the gear opened the panel, Medium was saved as a manual choice; auto drop reached Low on the software renderer as designed. Screenshots: [phone view](screenshots/karachi-phone.png) and [phone panel](screenshots/karachi-phone-panel.png). No JavaScript errors.
- **Streaming and counters in the cloud browser:** at Burns Road, Medium has 52 of 165 streamer items loaded; teleporting to Sea View, Mazar-e-Quaid, Teen Talwar, Habib Bank Plaza and Empress Market changed the location name, loaded their cells and showed their landmarks and NPCs. High at the cricket spot: 524 draw calls, 541,544 triangles, 18 active NPCs (High is opt-in and the most expensive tier). The software renderer runs at 1–5 fps, so low-fps behaviour and auto drop are exercised, but it says nothing about real phone speed.
- **Android:** `npx cap sync android` copied the new bundle, `public/fonts/` and `public/models/` into `android/app/src/main/assets/public/`. `./gradlew assembleDebug --no-daemon` passed: **BUILD SUCCESSFUL**, 90 tasks. Toolchain: Temurin JDK 21.0.13.1, Android SDK Platform 37.0, Build-Tools 36.0.0/37.0.0, Gradle 9.8.2. APK: 14,565,186 bytes (13.9 MiB). `apksigner verify` reports **Verifies** with the debug key. The APK zip lists `assets/public/assets/index-DV7VntX2.js`, `assets/public/fonts/NotoNastaliqUrdu-Regular.woff2` and `assets/public/index.html`. App label is “Karachi City” (package id stays `com.hubdam.colony` so existing installs update in place).

## Not verified here

- **The APK was not installed or run on a phone or Android emulator.** No Android device is attached to this workspace: install, touch feel, WebView behaviour, thermals and real frame rate still need a device test.
- **“100% lag free on all devices” cannot be guaranteed or measured here.** The cloud browser uses software WebGL (1–5 fps), which says nothing about phone GPU speed. What was checked is the structure: phone default Medium, automatic tier drop when the frame rate stays low (unless the player picked a tier), adaptive resolution, nearby-only NPCs with simple bodies, streamed cells, pooled bubbles and no NPC shadows. The real frame rate of each tier on low-end, mid-range and high-end phones is still unknown.
- **NPC run-time behaviour was seen over short windows in the software renderer.** Long-run stability (hours of play), walking routes on every street, and how the stylised people and Urdu bubbles look and read on a real phone screen were not checked on hardware.
- **Only a debug-signed APK exists.** A Play Store release needs your own keystore, signing configuration and an app bundle.

## Troubleshooting

- If a phone still feels slow, tap the gear button next to the minimap and pick **Low**. Low is also applied automatically when the default/selected tier cannot keep up and no manual tier was chosen. Check `window.__game.getState()` for `quality`, `autoQuality`, `npcs`, `drawCalls`, `triangles`, `loadedCells` and `pixelRatio`.
- If the touch controls do not appear on a phone, confirm `document.body.classList.contains('touch')` and add `?touch=1` to force it.
- If Urdu lines show empty boxes, confirm `fonts/NotoNastaliqUrdu-Regular.woff2` was copied next to `index.html` (it is bundled in `dist/fonts` and in the APK); the Roman Urdu line under each Urdu line is always readable.
- If Gradle reports a missing SDK, install Android SDK Platform 37 and Build-Tools in Android Studio's SDK Manager, or set `ANDROID_HOME`. If it uses Java 17 or older, install JDK 21 and set `JAVA_HOME`.
- Tier limits (draw distance, shadows, pixel ratio, NPC count) and the auto-drop threshold are in `qualityTier()` and the frame loop in `src/main.js`; NPC spots, routes and talk scripts are in `src/Npcs.js`.

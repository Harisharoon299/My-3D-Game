# My-3D-Game — Hub Dam Colony

My 3D Game Project: a realistic third-person open-world Android game prototype inspired by GTA 5, built with **Three.js**, bundled with **Vite**, and wrapped for Android with **Capacitor**.

**Phase 1 is the current scope:** the basic 3D colony environment plus the third-person character and controls needed to explore it.

![Colony Bazaar on E3 Street](screenshots/bazaar.png)

## What Phase 1 includes

- **Colony layout based on the supplied Google Maps satellite screenshot**
  - Hub Dam Road runs north–south on the east side.
  - E3 Street is the main colony spine. Grid streets (E1, E2, S1, Central Road, Mid Road, Lower West, Lower East, South Colony Road, Factory Lane, and the curved south link) follow the screenshot's block pattern.
  - Blocks contain walled houses, a bazaar row, a Karam Ceramics showroom row, the Karam Ceramics Factory campus with chimney, Jamia Masjid, an orchard, farmland, empty plots with "Plot for Sale" boards, and an unfinished house.
  - The player starts on E3 Street beside the colony bazaar, three streets away from the Home marker.
- **Realistic third-person character:** a rigged, scanned-style man in a grey T-shirt and jeans (Grab3D CC0 model, 1.78 m tall) with blended walk and run animation, a soft contact shadow, and a follow camera that pulls in near walls. When he stops he settles into a straight, calm stand with arms at his sides. A 48 s AFK idle loop then plays GTA-style beats: slow weight shift and breathing, looking left and right, scratching his head, pulling his shirt hem down with both hands, and looking back over his shoulder. The arms are posed with a small two-bone IK built into the baked clip.
- **Controls**
  - Desktop: `W A S D` / arrow keys to move, hold `Shift` to run, `Space` to jump, drag with the mouse to look around.
  - Mobile: on-screen joystick, hold `RUN`, tap `JUMP`, drag anywhere on the 3D view to look around.
- **Detailed buildings and street props:** boundary walls with plinths, coping, piers and gate-post lanterns; iron gates; houses with pilasters, string courses, recessed windows with grilles and chhajjas, panelled doors, balconies with balusters, roof coping, stair penthouses, water tanks on stands, satellite dishes, AC units and downpipes; bazaar shops with painted metal shutters, tiled fascias and cloth awnings; an asphalt road with kerbs, paver sidewalks, lane paint, manholes and tar patches; benches, bins, tyres, crates and potted plants.
- **Realistic street life:** 15 parked CC0 3D vehicles (sedans, hatchbacks, SUV, pickup, yellow and green tuk-tuks, motorcycles and mopeds) with tinted paint, dark reflective glass and contact shadows, plus wooden power poles with sagging overhead wires along the main roads.
- **Realistic trees:** shade trees built from merged procedural branch skeletons with instanced alpha-cutout leaf cards and wind sway.
- **Realistic lighting and materials:** Poly Haven CC0 PBR textures (colour, normal and roughness/metal maps) on asphalt, plaster, brick, concrete, pavers, shutters, roof, tiles, dirt, fields and wood; a warm directional sun with dynamic shadows; a procedural blue sky with drifting clouds baked into an environment map so glass, paint and metal reflect the sky; ACES tone mapping.
- **Collision:** houses, boundary walls, gates, shops, factory buildings, mosque, vehicles, and signs block movement. The player stays inside the world bounds.
- **HUD:** location card, minimap with Home pin, discovery toasts, first-visit objective, and a graphics quality button.
- **Graphics quality setting (Low / Medium / High):** tap the gear button next to the minimap to open the panel.
  - **Low:** fastest. Shadows off, 85 m view, lower resolution (pixel ratio 1.0, down to 0.75), no normal/roughness maps, 2x texture filtering.
  - **Medium (default on phones):** balanced. 128 m view, 1024 px soft shadows, pixel ratio up to 1.75, 4x texture filtering.
  - **High:** best look. 160 m view on phones (760 m on computer), 2048 px soft shadows, pixel ratio up to 2.5 on phones (2 on computer), 8x texture filtering.
  - The choice applies at once without restarting the game and is saved on the device. Add `?quality=low`, `?quality=medium` or `?quality=high` to the URL to force a tier for one run.
- **Mobile-focused performance**
  - **GTA-style streaming:** the world is split into 48 m grid cells. A cell is built and drawn only when the player comes near it; cells left far behind are removed and their GPU buffers released. The same applies to tree clusters, parked vehicles and power poles.
  - On phones the draw distance is 150 m with matching fog (55-160 m), so only nearby streets are loaded.
  - Phone draw calls and triangles: about 140-180 draw calls and 180k-380k triangles at the bazaar (down from about 170 draw calls and 1.49 million triangles), including the shadow pass.
  - Model files were simplified offline with glTF-Transform (meshoptimizer): character 300k to 66k triangles (13.3 MB to 3.6 MB), power pole 14.7k to 2.1k triangles, vehicles about 18k to 7.5k triangles.
  - Renderer: anti-aliasing (MSAA) on every device. The quality tier sets the pixel ratio cap, draw distance, shadow map size, cloud detail, texture filtering and whether normal/roughness maps are used.
  - Adaptive resolution: when the frame rate stays under 26 fps for two checks, the pixel ratio drops in 0.2 steps down to the tier floor (0.75 on Low, 0.95 on Medium phones, 1.25 on High phones), and climbs back in 0.1 steps when there is headroom. Medium and High desktop use a fixed pixel ratio.
  - PBR texture sets are 512 px JPGs (1.6 MB total) to keep memory and APK size down.
  - The minimap is pre-rendered once and redrawn every second, fourth or sixth frame (High, Medium, Low).
  - `?hq=1` in the URL is kept as a shortcut for `?quality=high`.
- **Android project:** Capacitor Android project in `android/`, landscape sensor orientation, hardware acceleration, immersive full-screen mode, screen kept awake, hidden status bar, and a GitHub Actions workflow for a debug APK.

## Phase 1 does not include

Driving vehicles, traffic or pedestrian AI, combat, weapons, missions, saving, multiplayer, sound, or day/night cycles. Those are for later phases.

## 3D assets, textures and credits

All downloaded assets are CC0 (public domain); credit is given here anyway.

| Asset | Source | Notes |
| --- | --- | --- |
| Player character (`public/models/player.glb`) | [Grab3D](https://grab3d.com/) — "Man in T-Shirt Rigged" | 3.6 MB, about 66k triangles (simplified from 300k), `walk` and `run` clips. The standing idle clip is baked in `src/Player.js` on the same skeleton. |
| Sedan, hatchback, SUV, pickup, tuk-tuk, motorcycle, moped GLBs | [Grab3D](https://grab3d.com/) | Simplified to about 6k-10k triangles each. Pastel body textures are desaturated and tinted in code. |
| Power pole (`public/models/power-pole.glb`) | [Grab3D](https://grab3d.com/) | 9 m wooden pole, simplified to about 2.1k triangles. |
| PBR texture sets (`public/textures/*.jpg`) | [Poly Haven](https://polyhaven.com/) (CC0) | Downloaded at 1k, resized to 512 px JPG colour/normal/ARM maps. Sets: `asphalt_06`, `beige_wall_001`, `white_stucco_02`, `brick_wall_04`, `concrete_pavers_02`, `concrete_wall_003`, `dirt_aerial_02`, `concrete_floor_worn_02`, `painted_metal_shutter`, `corrugated_iron_02`, `rectangular_facade_tiles`, `aerial_grass_rock`, `brown_planks_05`. |

Signboards, the Home pin, the contact shadow blob and the leaf/bark textures are generated at runtime with canvas in `src/textures.js` and `src/Trees.js`.

## Run on a computer

Requirements: Node.js 24 (Vite 8 needs a current Node release).

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:3000`). To test the touch controls on a desktop browser, open `http://localhost:3000/?touch=1`. Use `?touch=0` to force desktop controls.

Production build:

```bash
npm run build
npm run preview
```

## Build an Android APK

The APK build needs **Java 21** and an **Android SDK with API 37** (the versions used by Capacitor 9's generated project). Android Studio installs both. Node.js 24 is also needed.

### On your computer

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

On Windows use `gradlew.bat assembleDebug`.

The debug APK is written to:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

A debug APK built from this revision is also saved at [`artifacts/hub-dam-colony-debug.apk`](artifacts/hub-dam-colony-debug.apk) (13.6 MiB; the 3D models add about 22 MB inside the app). It is signed with the Android debug key and is for testing only, not for Play Store release.

Install it on a phone with USB debugging enabled:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Or open the native project in Android Studio:

```bash
npx cap open android
```

After changing web code, run `npm run build && npx cap sync android` again before rebuilding the APK.

### With GitHub Actions

A workflow is at `.github/workflows/android-debug.yml`. It runs on every push to `main` that touches `src/`, `public/`, the HTML/CSS, dependencies, Android project or the workflow itself, and can be started by hand from the repository's **Actions** tab (**Build Android debug APK** -> **Run workflow**). It builds the web game, syncs Capacitor, runs Gradle, uploads the APK as a workflow artifact named `hub-dam-colony-debug-apk`, and on `main` builds also attaches the APK to the [v0.1.0-phase1 test release](https://github.com/Harisharoon299/My-3D-Game/releases/tag/v0.1.0-phase1).

### Direct download

On a phone, open the [Releases page](https://github.com/Harisharoon299/My-3D-Game/releases) and download `hub-dam-colony-debug.apk` from the **Hub Dam Colony - Phase 1 (Test APK)** release. You can also download it from the repository file: [`artifacts/hub-dam-colony-debug.apk`](https://github.com/Harisharoon299/My-3D-Game/raw/main/artifacts/hub-dam-colony-debug.apk).

After the download, open the APK on the phone and allow "Install unknown apps" for the browser if Android asks.

For a Play Store release you will also need a release keystore and an app bundle; that signing setup is not part of Phase 1.

## Project structure

```
index.html                  HUD, loading screen, touch controls markup
src/main.js                 Renderer, sky/environment, lighting, input, physics, camera, game loop
src/layout.js               Colony layout, buildings, roads, props, vehicles, colliders, minimap data
src/Builder.js              Chunked geometry batching by grid cell and material + PBR material setup
src/Streamer.js             Grid-cell streaming: loads cells near the player, unloads far ones
src/textures.js             PBR texture loading, procedural signs and Home pin
src/Trees.js                Procedural shade trees with streamed instanced leaf cards and wind sway
src/models.js               GLB vehicle/power-pole loading, merging, tinting and streamed placement
src/Player.js               Realistic rigged GLB character, baked GTA-style idle clip, walk/run blending
src/Minimap.js              Pre-rendered scrolling minimap
src/style.css               HUD and touch control styling
public/models/              CC0 GLB character, vehicles and power pole
public/textures/            CC0 Poly Haven PBR texture sets (color, normal, ARM)
android/                    Generated Capacitor Android project
artifacts/                  Built debug APK for testing
.github/workflows/          Debug APK build workflow
```

## Layout mapping

The screenshot was used as the reference for the block plan. Roughly, 1 screenshot pixel maps to 0.35 m in the game world:

| Screenshot feature | Game world |
| --- | --- |
| Hub Dam Road on the right | `x = 92`, running north–south |
| Colony spine road | E3 Street at `x = 28` |
| Northern boundary road | North Colony Road at `z = -160` |
| Upper cross street | S1 Street at `z = -88` |
| Middle cross street | Central Road at `z = -10` |
| Lower middle road | Mid Road at `z = 48` |
| Lower colony road | South Colony Road at `z = 122` |
| Home marker, west side near the spine | Home house on E1 Street at `x = -77.3`, `z = -35` |
| Karam Ceramics Factory, north-east | Fenced factory campus at `x = 59.2`, `z = -82` |
| Orchard / open land, east middle | Orchard block at `x = 59.5`, `z = 0` |
| Open land, east lower | Fields at `x = 60`, `z = 86` and `151` |

The colony is an interpretation for gameplay, not a survey-accurate copy. Building positions, shop names, and some blocks are invented to fill the Phase 1 environment.

## Checks performed

- `npm run build` passes with Vite 8.4.5 (748.09 kB JS, 198.99 kB gzip, `index-BbEwzuAD.js`; 9.20 kB CSS, 2.76 kB gzip).
- The game was loaded in a cloud Chromium browser (software WebGL, about 2-4 fps) in both phone mode (`?touch=1`) and full-quality mode (`?hq=1`) with no JavaScript errors. Screenshots checked: [bazaar start view](screenshots/bazaar.png), [touch controls overlay](screenshots/touch-controls.png) and [phone-mode streaming view](screenshots/mobile-streaming.png).
- Graphics quality test in the cloud browser: on a fresh phone profile (`?touch=1`, 844 x 390 at device pixel ratio 2) the game started on Medium (128 m draw distance, shadows on, pixel ratio 1.75 during load, then lowered to the 0.95 floor by the software renderer). Tapping the gear button opened the panel; tapping Low applied at once (85 m view, shadows off, 83 loaded cells, 233 draw calls, 247k triangles, pixel ratio 0.75). After a reload Low was still active from the saved setting. Adding `?quality=high` to the URL started that run on High (160 m view, shadow map back on, pixel ratio 1.8 after load with the 2.5 cap) without overwriting the saved Low choice. On desktop the gear panel switched Medium, Low and High live, with no JavaScript errors; screenshots checked: [desktop panel](screenshots/quality-panel.png), [Low](screenshots/quality-low.png), [Medium](screenshots/quality-medium.png), [High](screenshots/quality-high.png), [phone panel](screenshots/quality-phone-panel.png) and [phone Low](screenshots/quality-phone-low.png).
- Standing idle test: the baked 48 s idle clip plays at weight 1 while standing. Close-up screenshots checked in the cloud browser: calm straight stand at 0.2 s, head turned left at 8.3 s and right at 9.3 s, right hand at the head scratching at 15.8 s, both hands on the shirt hem tugging it down at 23.3 s, and upper body plus head turned back over the shoulder at 31.6 s. Every stop resets the idle to 0 s, so he first stands straight and the AFK actions start after about 7 s of standing still.
- Logic test using the in-page simulation helper (`window.__game.press` + `window.__game.simulate`): walk reaches 3.25 m/s with walk weight 1, holding Shift reaches 6.7 m/s with run weight 1, releasing returns to idle (idle weight 1), and Jump goes airborne (about 1.14 m) and lands.
- Touch test with touch mode forced (`?touch=1`): synthetic touch pointer events on the joystick walked at 3.25 m/s and moved the knob, holding `RUN` reached 6.7 m/s with run weight 1, releasing stopped and cleared the active state, and `JUMP` went airborne and landed.
- Streaming test: the phone profile has 161 stream items (76 world cells, 47 tree cells, 23 power poles, 15 vehicles). At the bazaar, 50 cells were loaded at once and the rest streamed in over the next seconds (103 cells after the area fills in); after teleporting to Home (about 95 m away), 11 far cells were unloaded and the home cells loaded (101 loaded, settled at 117 draw calls and 116k triangles). The adaptive resolution keeps the pixel ratio at 1.25 or above in the software renderer (about 1-4 fps here).
- `npx cap sync android` copied the new bundle (including `public/models/` and `public/textures/`) into `android/app/src/main/assets/public/`.
- `./gradlew assembleDebug --no-daemon` passed: **BUILD SUCCESSFUL**, 90 tasks. Toolchain used: Temurin JDK 21.0.13.1, Android SDK Platform 37.0, Build-Tools 37.0.0, Gradle 9.8.2. The debug APK is 14,276,932 bytes (13.6 MiB).
- `apksigner verify` reports **Verifies** with the debug key. The APK zip lists the new bundle `assets/public/assets/index-BbEwzuAD.js`.
- Phone-emulated graphics check (headless Chromium, `844 × 390` viewport, device pixel ratio 2, touch forced): the phone profile started on Medium (pixel ratio 1.75, shadows on) and the software renderer's low frame rate lowered it to the 0.95 floor as designed. Before the quality panel was added, the High path started at pixel ratio 2.0 and fell to the 1.25 floor (146-243 draw calls, 203k-407k triangles, 48-56 loaded cells). Screenshots checked: [phone-mode streaming view](screenshots/mobile-streaming.png), [phone-mode head-scratch idle](screenshots/mobile-afk-scratch.png) and [phone Low](screenshots/quality-phone-low.png).

## Not verified here

- **The APK was not installed or run on a phone or Android emulator.** No Android device was attached to this workspace, so install, touch feel, WebView behaviour, thermals and real frame rate still need a device test.
- **No real-hardware performance measurement.** The cloud browser uses software rendering (about 2-4 fps), which says nothing about phone speed. The scene counters and streaming behaviour were checked there, but the real frame rate, thermals, battery use and how the 150 m draw distance looks on a phone screen still need a device test.
- **The emulated phone screen ran in a software renderer, so the pixel ratios were only seen at the fallback floor (Low 0.75, Medium 0.95) or briefly at load (1.55-1.8).** The sharpness at 1.75-2.5 on a real phone GPU and the frame rate of each tier on a real phone are not measured here. The default Medium tier is lighter than the earlier phone profile (128 m view instead of 150 m, pixel ratio cap 1.75 instead of 2.5, 1024 px shadows refreshed every second frame), but it has not been timed on a phone.
- **Only a debug-signed APK exists.** A Play Store release needs your own keystore, signing configuration, and an app bundle.

## Troubleshooting

- If the touch controls do not appear on a phone, confirm the page is in touch mode (`document.body.classList.contains('touch')`) and add `?touch=1` to force it.
- If Gradle reports a missing SDK, install Android SDK Platform 37 and Build-Tools through Android Studio's SDK Manager, or set `ANDROID_HOME`.
- If the Android build uses Java 17 or older, install JDK 21 and set `JAVA_HOME` to it.
- If a phone is slow, close other apps and tap the gear button next to the minimap to switch the graphics quality to Low. The choice is saved on the device. You can also check `window.__game.getState()` (`quality`, `drawCalls`, `triangles`, `loadedCells`, `pixelRatio`). The adaptive resolution lowers the pixel ratio on its own when the frame rate is low; the tier limits are in `qualityTier()` in `src/main.js`.

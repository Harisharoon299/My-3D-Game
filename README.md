# My-3D-Game — Hub Dam Colony

My 3D Game Project: a realistic third-person open-world Android game prototype inspired by GTA 5, built with **Three.js**, bundled with **Vite**, and wrapped for Android with **Capacitor**.

**Phase 1 is the current scope:** the basic 3D colony environment plus the third-person character and controls needed to explore it.

## What Phase 1 includes

- **Colony layout based on the supplied Google Maps satellite screenshot**
  - Hub Dam Road runs north–south on the east side.
  - E3 Street is the main colony spine. Grid streets (E1, E2, S1, Central Road, Mid Road, Lower West, Lower East, South Colony Road, Factory Lane, and the curved south link) follow the screenshot's block pattern.
  - Blocks contain walled houses, a bazaar row, a Karam Ceramics showroom row, the Karam Ceramics Factory campus with chimney, Jamia Masjid, an orchard, farmland, empty plots with "Plot for Sale" boards, and an unfinished house.
- **Third-person character:** teal kameez, dark shalwar, animated walk/run, jump, and a follow camera that pulls in near walls.
- **Controls**
  - Desktop: `W A S D` / arrow keys to move, hold `Shift` to run, `Space` to jump, drag with the mouse to look around.
  - Mobile: on-screen joystick, hold `RUN`, tap `JUMP`, drag anywhere on the 3D view to look around.
- **Collision:** houses, boundary walls, gates, shops, factory buildings, mosque, vehicles, and signs block movement. The player stays inside the world bounds.
- **Realistic lighting and materials:** warm directional sun with dynamic shadows, sky fill light, ACES tone mapping, warm haze, textured roads, plaster, brick, concrete, dirt, fields, and wood. All textures are generated on the device with canvas (no external downloads).
- **HUD:** location card, minimap with Home pin, discovery toasts, first-visit objective.
- **Mobile-focused performance**
  - Static world geometry is merged into a small number of meshes by material, so the colony needs very few draw calls.
  - Trees use `InstancedMesh` (one trunk and two foliage blobs per tree).
  - Mobile renderer caps pixel ratio at 1.5, disables MSAA, uses a 1024 px shadow map, and lowers hill/tree detail costs.
  - The shadow camera follows the player, keeping shadow detail near the character.
  - The minimap is pre-rendered once and redrawn every second frame.
- **Android project:** Capacitor Android project in `android/`, landscape sensor orientation, hardware acceleration, immersive full-screen mode, screen kept awake, hidden status bar, and a GitHub Actions workflow for a debug APK.

## Phase 1 does not include

Driving vehicles, traffic or pedestrian AI, combat, weapons, missions, saving, multiplayer, sound, or day/night cycles. Those are for later phases.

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

A debug APK built from this revision is also saved at [`artifacts/hub-dam-colony-debug.apk`](artifacts/hub-dam-colony-debug.apk) (4.8 MB). It is signed with the Android debug key and is for testing only, not for Play Store release.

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

A workflow is at `.github/workflows/android-debug.yml`. It runs on every push to `main` and can be started by hand from the repository's **Actions** tab (**Build Android debug APK** -> **Run workflow**). It builds the web game, syncs Capacitor, runs Gradle, uploads the APK as a workflow artifact named `hub-dam-colony-debug-apk`, and on `main` builds also attaches the APK to the [v0.1.0-phase1 test release](https://github.com/Harisharoon299/My-3D-Game/releases/tag/v0.1.0-phase1).

### Direct download

On a phone, open the [Releases page](https://github.com/Harisharoon299/My-3D-Game/releases) and download `hub-dam-colony-debug.apk` from the **Hub Dam Colony - Phase 1 (Test APK)** release. You can also download it from the repository file: [`artifacts/hub-dam-colony-debug.apk`](https://github.com/Harisharoon299/My-3D-Game/raw/main/artifacts/hub-dam-colony-debug.apk).

After the download, open the APK on the phone and allow "Install unknown apps" for the browser if Android asks.

For a Play Store release you will also need a release keystore and an app bundle; that signing setup is not part of Phase 1.

## Project structure

```
index.html                  HUD, loading screen, touch controls markup
src/main.js                 Renderer, lighting, input, physics, camera, game loop
src/layout.js               Colony layout, buildings, roads, props, colliders, minimap data
src/Builder.js              Geometry batching by material + material setup
src/textures.js             Procedural canvas textures, signs and Home pin
src/Player.js               Third-person character model and animation
src/Minimap.js              Pre-rendered scrolling minimap
src/style.css               HUD and touch control styling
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

- `npm run build` passes with Vite 8.4.5 (639.76 kB JS, 167.13 kB gzip; 7.43 kB CSS).
- The game was loaded in a cloud Chromium browser with no console errors.
- Desktop keyboard test: walked forward, ran at 6.7 m/s with `Shift`, stopped after release, jumped to about 1.0 m and landed, changed camera yaw/pitch by dragging, and stopped against the Home boundary wall instead of passing through it.
- Touch-control test at a phone landscape viewport (`844 × 390`, touch mode forced): joystick walked at 3.25 m/s, holding Run reached 6.7 m/s, releasing stopped, and Jump worked.
- Screenshots were checked for the start area, bazaar, factory lane, mosque, orchard, and Hub Dam Road.
- `npx cap add android` and `npx cap sync android` completed with the web bundle copied into `android/app/src/main/assets/public/`.
- `./gradlew assembleDebug --no-daemon` passed: **BUILD SUCCESSFUL**, 90 tasks. Toolchain used: Temurin JDK 21.0.13.1, Android SDK Platform 37.0, Build-Tools 37.0.0, Gradle 9.8.2. The debug APK is 4.8 MB.
- `aapt2 dump badging` on the APK reports package `com.hubdam.colony`, label `Hub Dam Colony`, launcher `com.hubdam.colony.MainActivity`, target SDK 37, and the landscape feature. `apksigner verify` reports **Verifies** with APK Signature Scheme v2 (debug key).

## Not verified here

- **The APK was not installed or run on a phone or Android emulator.** No Android device was attached to this workspace, so touch feel, WebView behaviour, thermals, and real frame rate still need a device test.
- **No real-hardware performance measurement.** The cloud browser test ran with software rendering (about 4 fps), which says nothing about phone speed. The scene currently reports roughly 66 draw calls and 275k triangles (including the shadow pass) via `window.__game.getState()`. Profile on the target phone before adding later-phase content.
- **The GitHub Actions workflow has not been executed.** The same Gradle task passed locally.
- **Only a debug-signed APK exists.** A Play Store release needs your own keystore, signing configuration, and an app bundle.

## Troubleshooting

- If the touch controls do not appear on a phone, confirm the page is in touch mode (`document.body.classList.contains('touch')`) and add `?touch=1` to force it.
- If Gradle reports a missing SDK, install Android SDK Platform 37 and Build-Tools through Android Studio's SDK Manager, or set `ANDROID_HOME`.
- If the Android build uses Java 17 or older, install JDK 21 and set `JAVA_HOME` to it.
- If a phone is slow, close other apps and check `window.__game.getState()` draw calls/triangles; the next phase can add quality presets if needed.

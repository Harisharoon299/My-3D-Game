# Karachi Anda Wala Burger — First-Person 3D Shop Game

A first-person 3D food-business game set in a Karachi roadside **Anda Wala Burger** shop, rebuilt around the four-panel reference: the shop front with the big signboard, the open kitchen with its steel counter and tawa, red-shirt workers, and the tiled dining hall with steel tables, red round stools, a Coca-Cola fridge, ceiling fans and wall murals. Customers walk in from the street, order at the counter, sit at a free table, eat the burger you cook and pay cash.

Built with **Three.js**, bundled with **Vite** and wrapped for Android with **Capacitor**. Every model, texture, sign and sound is generated in code; only the Urdu font is bundled. The debug APK is about **5.22 MB**.

![Shop front — Karachi Anda Wala Burger](screenshots/intro.png)
![Order at the counter](screenshots/order.png)
![Toasting the bun on the tawa](screenshots/cooking.png)
![Building the burger on the prep board](screenshots/prep.png)
![Serving and eating in the dining hall](screenshots/serving.png)
![Dining hall — steel tables, red stools, fans and murals](screenshots/dining.png)

## What is in the game

### Shop environment (from the reference)

- **Shop front:** wide red **Karachi Anda Wala Burger** signboard with egg and burger artwork and the line *Fresh • Tasty • Best in Karachi*, red counter front with the *Anda Wala Burger — Karachi ka Asli Zaiqa* banner, open kitchen, tiled columns, a glass entrance with an open door and OPEN board, Karachi poster, menu and welcome strip. Outside: paver sidewalk, A-frame menu board, road with moving rickshaw and car, Karachi Chai House on the left, Saddar Cloth House on the right, opposite buildings with lit signs, utility poles and wires, string lights, palm trees and an evening sky.
- **Open kitchen (left):** long stainless line with bun trays, egg crate, big iron tawa with flame ring and steam, wooden prep board, sauce bottles and steel back shelves with jars, boxes and bun bags. A second tawa, plates and egg trays on the worker station at the far left.
- **Two workers:** shop workers in red uniform shirts stand behind the counter, one working the second tawa and one at the back prep area, both animated while the shop runs.
- **Dining hall (right):** light tiled floor, cream tiled walls, ceiling beams, **three rotating ceiling fans**, LED panel lights and a warm tube light, **six steel tables** with stainless legs and cross bars, **twelve red round stools** on steel pedestals, ketchup, mustard, tissue and salt on every table.
- **Reference wall art:** large right-wall mural with yellow **Anda Wala Burger — Karachi Style**, burger, fried egg and a white-domed mausoleum; back-wall red **Eat Good Feel Good** panel with burger and egg, a wall TV, a framed **Karachi Ka Mashoor Anda Burger** poster on the partition, plus a menu board and clock in the kitchen.
- **Coca-Cola fridge:** red double-door style fridge with a white script logo and lit shelves of cold drinks, standing in the dining hall against the partition, with a bottle crate beside it.

### Customers — full 3D human characters

- **14 customer looks** (kurta, shirt and jeans/trousers, shalwar kameez, dupatta, elderly man with prayer cap and beard, two kids) plus **2 red-shirt worker looks**. Height varies by person; kids are shorter with larger heads.
- **Complete bodies:** shaped torso and kameez hem, shoulders, neck, head, upper arms, elbows, forearms, wrists, hands with four articulated fingers and a thumb, thighs, knees, shins, feet with shoes (or chappal for the elder). Faces have skull and jaw, ears, nose, eyelids, eyes with iris, pupil and highlight, brows, moustache/beard, mouth, hair, cap or dupatta with border.
- **Animations:** walking with arm swing, knee bend and body bob; waiting with breathing and head movement; ordering with the right hand raised and mouth moving; **sitting on a red stool** with bent knees and arms resting toward the table; **eating** with a burger lifted to the mouth in slow bites, chewing mouth and head tilt; a happy cheer when served; an angry hand shake when the order runs late.
- **Customer flow:** each customer walks in from the sidewalk to the counter. When their order starts they claim a free table, walk through the glass door, turn along the aisle and **sit on a red stool**. After you serve them, a tray with the burger appears on the table and they eat for about **9.5 seconds** with the unwrapped burger in hand. Then they stand up, walk back out through the door and are removed. The next customer can order while the previous one is still eating.
- **One active order at a time**, up to two more customers waiting in line. A patience bar runs for the active order. If it runs out (even while the customer is seated), they leave angry, the streak resets and the rating drops; a replacement customer comes.

### Step-by-step burger cooking (8 steps)

1. **Bun uthao** — take bun halves from the bun tray.
2. **Bun toast karo** — hold E / USE on the tawa. The meter fills from *Kacha* to *Perfect* (green) to *Jal jayega*. Release in the good zone (72–100 %); past 112 % the bun burns and you retry. Releasing in 72–96 % is a “perfect” toast.
3. **Anda uthao** — one egg from the crate (two for Double Anda).
4. **Anda fry karo** — hold on the tawa with the same meter and perfect zone; burnt eggs reset.
5. **Toppings dalo** — on the prep board: pyaz, ketchup, chatni, masala, plus a cheese slice for Cheese Anda.
6. **Burger jodo (3 clicks)** — eggs on the stack, top bun, then wrap the parcel.
7. **Parcel uthao** — the wrapped parcel appears in your right hand.
8. **Customer ko serve karo** — walk out of the kitchen to the table, look at the seated customer and press E / USE. You cannot serve while they are still walking to the table; the prompt says they are sitting down.

### Menu, days and money

- **Day 1:** 5 customers, Anda Burger only (Rs 120).
- **Day 2:** 6 customers, Double Anda Burger unlocks (Rs 180, 2 eggs, 4 toppings).
- **Day 3+:** 7 then 8 customers, Cheese Anda Burger unlocks (Rs 220, 1 egg, 5 toppings), faster spawns and shorter patience (minimum 48 s). Level title: Naya Tapri → Chalta Dhaba → Karachi Famous (Day 4+).
- Payment = menu price + tip (based on remaining patience and perfect bakes) + Rs 20 streak bonus on every third served order. Rating 1–5 stars is shown as a running average.
- End-of-day summary shows earnings, customers, rating and best streak, and what unlocks next. Progress (day, cash, rating, unlock state) is saved in `localStorage`. Diners from the previous day are cleared when the next day starts.

### Graphics, lighting and performance

- **Static batching:** after the shop and street are built, every non-moving mesh is merged into one mesh per material and shadow setting. Food on the tawa/board, the wrapped parcel, fans, ceiling flame, door and moving traffic stay separate. Characters are merged per material inside each rigid body part.
- **Measured scene budget** (cloud Chromium, software WebGL, so these are draw-call and triangle counts, not phone frame rates):
  - High, desktop 1280×720: **701 draw calls / 174,880 triangles** on the intro; **803 draw calls / 243,130 triangles** with four customers.
  - Medium, touch layout 880×400 with three customers: **401 draw calls / 83,582 triangles**, pixel ratio 1.0.
  - 36 textures after the first full render, one shadow-casting directional light plus point lights, no post-processing, no external models.
- **Quality tiers (gear button, live):**
  - **Low:** no shadows, 0.7 phone / 0.85 desktop pixel-ratio cap, 36 m fog, street detail hidden, fewer extra lights.
  - **Medium:** 1024 px shadows refreshed every 2nd frame, 1.0 phone / 1.25 desktop cap, 48 m fog.
  - **High:** 2048 px shadows every frame, 1.5 phone / 2.0 desktop cap, 64 m fog, extra dining/worker lights, full street detail.
  - `?quality=low|medium|high` locks a tier for one run; choosing by hand saves it on the device. `?auto=0` disables automatic quality changes. In auto mode, measured frame rate under 23 fps drops one tier (High → Medium → Low), then lowers render resolution in steps to 65 %; above 50 fps it raises resolution again.

### First-person player

- **Hands:** rolled cream sleeves, bare tapered forearms, palms, four long fingers with knuckles and fingernails, and thumbs. They bob gently, dip while holding on the tawa and carry the bun, eggs and wrapped parcel. Hidden on the intro screen.
- **Movement:** smooth acceleration, mouse/joystick look, **Shift** on a keyboard or a **full joystick push** to run, footstep sounds and view bob. Collision keeps you behind the counter line, inside the shop and out of tables and the fridge; slide along obstacles. Walk out of the kitchen through the opening to the right of the prep board into the dining aisle.
- **Sound** (WebAudio synthesis, `M` or speaker button mutes): street hum, sizzle while holding on the tawa, order bell, chop, squeeze, paper, cash, happy/fail/day jingles, burn hiss and footsteps.

### Controls

- **Computer:** click the view to lock the mouse (or drag), `W A S D` / arrow keys to move, **Shift** to run, mouse to look, `E` or left click to work, hold `E` / click to cook, `M` mutes. `Esc` releases the mouse.
- **Touch:** left joystick to move (push fully to run), drag anywhere on the view to look, big **USE** button for actions; it changes to **HOLD** while you need to keep it pressed on the tawa.
- **Debug helpers on `window.__game`:** `start()`, `spawn(item, presetIndex)`, `simulate(seconds)`, `lookAt(id)` (`bun`, `egg`, `tawa`, `prep`, `customer`, `counter`, `mural`, `backwall`, `dining`, `worker`, `sign`), `teleport(x, z)`, `use()`, `hold(seconds)`, `press()`, `release()`, `nextDay()`, `setQuality(q)`, `reset()`, `getState()`.

## Not included

No multiplayer, online leaderboard, sign-in, in-app purchases or restaurant expansion. The APK is debug-signed for testing, not for the Play Store.

## Run on a computer

Requirements: Node.js 24 (Vite 8).

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:3000`). Add `?touch=1` to test the touch layout on a desktop browser, `?fresh=1` to ignore saved progress, `?quality=high&auto=0` to lock the best tier.

Production build:

```bash
npm run build
npm run preview
```

## Build an Android APK

Needs **Java 21**, **Android SDK** with the required platform and build tools, and Node.js 24.

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`; a copy is at [`artifacts/hub-dam-colony-debug.apk`](artifacts/hub-dam-colony-debug.apk). The file name is kept from the earlier release so the download link keeps working. The Android package id stays `com.hubdam.colony` and the launcher label stays **Anda Burger Shop** so the test build updates in place; the name inside the game is **Karachi Anda Wala Burger**. Version code is `4`, version name `2.2`. Debug APKs from different machines can have different debug signatures; if an update is refused, uninstall the earlier test build and install fresh.

### GitHub Actions and direct download

`.github/workflows/android-debug.yml` runs on every push to `main` that touches the game, dependencies, HTML, the Android project or the workflow, and can be started by hand (**Actions → Build Android debug APK → Run workflow**). It uploads the artifact `anda-burger-shop-debug-apk` and replaces `hub-dam-colony-debug.apk` on the [v0.1.0-phase1 test release](https://github.com/Harisharoon299/My-3D-Game/releases/tag/v0.1.0-phase1).

On a phone, download `hub-dam-colony-debug.apk` from the [Releases page](https://github.com/Harisharoon299/My-3D-Game/releases), allow “Install unknown apps” for the browser if Android asks, and install.

## Project structure

```
index.html               Start screen, HUD (stats, order ticket, prompt + meter, step guide), touch controls, day summary
src/main.js              Game loop, orders, queue, seats, eating, day flow, cooking logic, input, collision movement, camera, quality, debug API
src/world.js             Procedural shop + dining hall + Karachi street, signs, murals, textures, lights, tables, tawa/bun/egg/prep visuals, static batching, first-person hands
src/Characters.js        Customers (14 looks) and workers (2 looks): merged geometry bodies, faces, hands, clothing, sit/eat/work animations; first-person arms
src/Audio.js             WebAudio synthesiser (ambience, sizzle, UI sounds, cash)
src/style.css            HUD, intro, touch controls, customer bubbles, responsive layouts
public/fonts/            Noto Nastaliq Urdu Regular (OFL) for Urdu signs, menu, ticket and speech bubbles
android/                 Capacitor Android project (label "Anda Burger Shop", landscape, hardware accelerated)
artifacts/               Built debug APK for testing
screenshots/             Desktop and touch-layout screenshots from the checks below
.github/workflows/       Debug APK build workflow
```

## Checks performed (this round)

**Build and Android**

- `npm run build` passes with Vite 8.4.5: `dist/assets/index-CPP4QVig.js` **694.15 kB** (182.41 kB gzip) and `dist/assets/index-CdcpLXht.css` **23.85 kB** (6.25 kB gzip); the Urdu font is copied to `dist/fonts`.
- `npx cap sync android` completes; Gradle `assembleDebug --no-daemon` passes (**BUILD SUCCESSFUL**).
- `apksigner verify --print-certs` reports a valid Android Debug signature. `aapt dump badging` shows `package: com.hubdam.colony`, `versionCode='4'`, `versionName='2.2'`, `application-label:'Anda Burger Shop'`. APK size **5,221,535 bytes**. The APK zip lists `assets/public/index.html`, `assets/public/assets/index-CPP4QVig.js` and `assets/public/assets/index-CdcpLXht.css`.

**Gameplay (cloud Chromium, driven through `window.__game` with fixed-step simulation unless noted)**

- **New sit → eat → pay flow:** Aslam Bhai ordered, walked through the door and sat at seat 9 (2.77, 7.4) on the left of a steel table (`y = -0.29`). Serving while he was still walking was blocked with toast `Aslam Bhai table par baith raha hai…` and the dim prompt; after he sat, serving paid **+Rs 164**, he switched to `eating`, the tray appeared, and later left. A second customer in another run was served at seat 11 and ate with the mouth/burger animation.
- **Burn and retry:** holding on the tawa for 3.1 s burned the bun (`step` stayed `toast`, toast `Bun jal gaya! Dobara toast karo.`). Holding 1.9 s again completed it as perfect and advanced to `eggs`.
- **Seated patience expiry:** setting the active order’s patience to 0.2 s while the customer was seated made them leave (`order: null`, seat freed, cash unchanged, toast `… naraz ho gaya! Order late ho gaya.`) and a replacement customer arrived and walked to a seat.
- **Full Day 1 played through:** 5 orders (Anda Burger) served — cash **Rs 840**, rating 5.0, streak 5, day summary opened with `Day 1 Mukammal!` and “Naya menu unlock: Double Anda Burger (Rs 180)”. After `nextDay()` Day 2 had target 6; a forced Double Anda Burger was cooked with 2 eggs and 4 toppings and served for **+Rs 257**. No page or console errors in the final runs.
- **Movement and collision:** real keyboard `W` moved the player from z 1.72 to the counter limit (1.081). Holding `Shift` with `W` set `running: true`. Facing right from the kitchen opening and simulating `W` walked into the dining aisle (x 0.96 → 3.696 at z 2.6). Walking into the first table stopped at z 3.127, just outside its collision box (block starts at 3.13). `teleport` only accepts standing positions.
- **Touch layout (880×400, `?touch=1&quality=medium`):** dragging the on-screen joystick with a real mouse pointer moved the player (simulated 0.7 s: x -0.55 → 1.439, z 1.72 → 1.084). A real mouse tap on the **USE** button while aiming at the egg crate advanced `eggs` → `fry` with `eggsTaken: 1`. Press-hold on the toast via the debug hold completed at 72 % as perfect. The button label switches between USE and HOLD.
- **Quality tiers:** `setQuality` applied Low/Medium/High in earlier rounds; this round Medium touch with 3 customers measured 401 draw calls / 83,582 triangles, High desktop measured 701–803 draw calls / 175k–243k triangles.
- **Screenshots checked by eye:** `intro.png`, `order.png`, `cooking.png`, `prep.png`, `serving.png`, `dining.png` (desktop), and `mobile-intro.png`, `mobile-order.png`, `mobile-cooking.png` (touch layout 880×400). The intro title now fits at both sizes; cooking and prep views show the open entrance and mural edge; `serving.png` shows Chacha Rafiq seated at a steel table eating his burger with the tray in front of him; `dining.png` shows the fans, tables, stools, Eat Good panel, framed poster and eating customer.

## Not verified here

- **The APK was not installed or run on a phone or Android emulator.** No device or emulator is attached to this workspace. Install, real touch feel, WebView quirks and real frame rate still need a phone test.
- **Real FPS on a phone is unknown, so “lag free” is not claimed.** The cloud browser uses software WebGL and runs at about 2–4 fps, which says nothing about a phone GPU. The Medium touch measurement (401 draw calls, ~84k triangles with 3 customers) is lower than before, but High still draws about 700–800 calls and up to 243k triangles; pick **Low** or **Medium** in the gear menu if a phone struggles.
- **Automatic quality drop was not observed in the cloud browser**; the runs used `?quality=…&auto=0`.
- **Nobody listened to the sounds here.** Audio was checked only as engine state and code paths.
- **Mouse look with real pointer lock was not exercised.** Keyboard movement, touch-layout joystick/USE and a mouse tap on the touch USE button were tested; pointer-lock capture and sensitivity on a real mouse still need a manual check.
- **The full-day run used the debug API with fixed-step simulation**, not a person playing with hands. Real play will be slower; patience, tips and difficulty can be tuned in `ITEMS` and `startOrder()` in `src/main.js`.
- **Visual fidelity is procedural low-poly, not GTA 5 / photoreal quality.** The shop layout, furniture, fridge, murals, signboard, fans and customer behaviour follow the reference panels, but characters and textures are generated in code in a stylised look. Exact photographic likeness and Rockstar-level character detail are not claimed.
- Only a **debug-signed APK** exists. A Play Store release needs your own keystore and signing configuration.

## Quick tuning guide

- Menu names, prices, egg counts, cheese flag and base patience: `ITEMS` at the top of `src/main.js`.
- Daily customer count: `5 + (day - 1)`, capped at 8, in `nextDay()` / `openDaySummary()`.
- Customer walk speed, line slots, door position and meal length: `SLOTS`, `DOOR_X`, `EAT_TIME`, `spawnCustomer()`, `seatPath()` in `src/main.js`.
- Table rows, columns, stool offset and seat height: `TABLE_ROWS`, `TABLE_COLS`, `SEAT_OFFSET`, `STOOL_TOP` at the top of `src/world.js` (the seat list is exported through `world.seats`).
- Cooking bar speeds and perfect/burn thresholds: `updateHold()` and `releaseUse()` in `src/main.js`.
- Graphics tiers: `TIERS` in `src/main.js`; lights, street detail and extra dining light: `applyQuality()` in `src/world.js`.
- Station hitboxes and look-at points: `STATIONS` in `src/world.js`.

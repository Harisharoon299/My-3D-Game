# Anda Burger Point — Karachi Street Food 3D (First Person)

A first-person 3D food-business game set at a Karachi roadside **anda wala burger** shop. You stand behind the counter of your own tapri at sunset, customers walk up and order, and you cook every burger step by step with your own hands: bun, toast, egg, fry, toppings, assemble, wrap and serve.

Built with **Three.js**, bundled with **Vite**, and wrapped for Android with **Capacitor**. All models, textures, signs and sounds are generated in code, so the app is small (debug APK about **5.2 MB**).

![Anda Burger Point shop front](screenshots/intro.png)
![First order — bun tray](screenshots/order.png)
![Toasting bun on the tawa](screenshots/cooking.png)
![Assembling the burger](screenshots/prep.png)
![Serving the customer](screenshots/serving.png)

## What is in the game

- **Karachi-style shop (first person)**
  - Tiled kitchen with prep counter, service counter, bun tray, egg crate, big iron tawa with flame ring and steam, wooden prep board, sauce bottles, fridge with cold drinks, shelves of jars and boxes, wall menu, clock and hanging bulbs.
  - Outside: striped red-and-cream awning, bright signboard (**ANDA BURGER POINT / انڈا برگر پوائنٹ**), A-frame menu board, string lights, parked delivery motorcycle, plastic crates, traffic cone, street lamp, utility poles with tangled wires, palm trees, a neighbouring **Karachi Chai House** with a chai wala and customer, a closed **Saddar Cloth House**, seven buildings across the road with lit windows and shop signs, stars, moon and an evening sky.
  - Moving traffic on the road loop: an auto-rickshaw and a white hatchback, plus a parked rickshaw.
  - Mouse/keyboard first-person controls on computer, joystick + look-drag + USE button on touch screens.
- **Customers with human bodies and hands**
  - 14 customer looks (kurta, shirt, shalwar kameez, dupatta, elder with cap and beard, kids), each built as a full human figure: shaped torso and kameez hem, shoulders, upper arms, elbows, tapered forearms, wrists, palms, four fingers and a thumb with fingernails, thighs, knees, shins, feet and shoes (or chappal for the elder). Faces have a skull and jaw, ears, nose bridge and wings, eyelids, white eyes with brown iris, pupil and a small highlight, eyebrows, lips, moustache or beard, hair and a prayer cap or a dupatta with a face-framing border and shoulder drape. Kurtas and shirts get a collar, placket and buttons; sleeves are long or short per look.
  - Customers walk in with swinging arms and bending knees, shift weight and breathe while waiting, raise the right hand in front of the chest to place the order, open and close the mouth while talking, take the wrapped burger parcel in the right hand after being served, raise both arms (parcel in hand) when happy, and shake a raised hand when angry.
  - Each one walks in from the street, joins the line, comes to the counter and orders in a speech bubble (Roman Urdu + Urdu script).
  - One active order at a time; up to two more customers wait in line. When one leaves, the line moves forward and the next customer orders.
  - A patience bar runs for the active order. If it runs out, the customer leaves angry, the streak resets and the rating drops. A replacement customer comes so the day can still be finished.
  - All customers face the shop while ordering (including kids, who are shorter and need a lower aim).
- **Step-by-step burger cooking (8 steps)**
  1. **Bun uthao** — take bun halves from the bun tray.
  2. **Bun toast karo** — hold E / USE on the tawa. A doneness bar fills from *Kacha* to *Perfect* (green zone) to *Jal jayega*. Release in the good zone (72–100 %). Holding past 112 % burns the bun and you must start again. Stop inside 72–96 % for a "perfect" bun (extra tip).
  3. **Anda uthao** — take one egg (Anda / Cheese) or two eggs (Double Anda) from the egg crate. One egg is one click.
  4. **Anda fry karo** — hold E / USE on the tawa with the same doneness bar. Raw eggs turn white and the yolk turns golden; burnt eggs reset.
  5. **Toppings dalo** — on the prep board: pyaz, ketchup, chatni, masala, and for Cheese Anda a cheese slice. Each click adds the next layer, which appears on the stacked burger.
  6. **Burger jodo (3 clicks)** — put the eggs on the stack, add the upper bun, then wrap it in paper.
  7. **Parcel uthao** — pick up the wrapped parcel; it appears in your right hand.
  8. **Customer ko do** — look at the customer and press E / USE. The customer takes the burger, pays, and leaves happy.
  - On-screen guide pills show all 8 steps; done steps turn green and the current step is highlighted. Looking at the correct station shows the action prompt with the key and a doneness meter while cooking. Looking at a wrong station shows a hint instead of failing.
- **Menu, days and money**
  - **Day 1:** 5 customers, Anda Burger only (Rs 120).
  - **Day 2:** 6 customers, Double Anda Burger unlocks (Rs 180, 2 eggs, 4 toppings).
  - **Day 3+:** 7 then 8 customers, Cheese Anda Burger unlocks (Rs 220, 1 egg, 5 toppings), faster spawns and shorter patience (minimum 48 s). Level title goes Naya Tapri → Chalta Dhaba → Karachi Famous (Day 4+).
  - Payment = menu price + tip (based on remaining patience and perfect bakes) + Rs 20 streak bonus on every third served order. Rating (1–5 stars) is shown as a running average.
  - At the end of each day a summary card shows today's earnings, customers, rating and best streak, and tells you what unlocks next. Progress (day, cash, rating, unlock state) is saved in `localStorage`.
- **Graphics quality and performance**
  - Gear button (top right): **Low / Medium / High** apply live without reload.
    - **Low:** no shadows, 0.7 phone / 0.85 desktop pixel-ratio cap, 36 m fog, simple stars, decorative street props hidden.
    - **Medium:** 1024 px shadows (refreshed every 2nd frame), 1.0 phone / 1.25 desktop cap, 48 m fog.
    - **High:** 2048 px shadows (every frame), 1.5 phone / 2.0 desktop cap, 64 m fog, extra chai stall and counter lights, full stars and props.
  - `?quality=low|medium|high` forces a tier for one run and locks it; picking a tier by hand saves it on the device. `?auto=0` disables automatic quality changes.
  - In automatic mode, if the measured frame rate stays under 23 fps the game drops one tier (High → Medium → Low) and then lowers render resolution in steps to 65 %; above 50 fps it raises resolution again. A short toast explains the change.
  - Scene budget with the detailed customers: in the software renderer a Medium frame on the touch layout with 3 customers used **340 draw calls and about 80k triangles**; High on desktop used **460–640 draw calls and about 67k–160k triangles** with 3–4 customers. 21 textures, one shadow-casting directional light, no post-processing, no external 3D models, and very few transparent objects. Every character is merged by material inside each rigid body part (torso, head, each arm segment, each leg segment) so the extra detail adds little draw-call cost. All textures are small procedural canvases.
- **First-person player hands**
  - Visible while playing: rolled cream sleeves, bare tapered forearms, palms, four fingers with knuckles and fingernails, and thumbs. They bob gently, dip while holding on the tawa, and carry the parcel, eggs and bun. They are hidden on the intro screen.
  - Sound is synthesised with WebAudio (street hum, sizzle while holding on the tawa, bell, chop, squeeze, paper, cash, happy/fail jingles, burn hiss, footsteps). `M` or the speaker button mutes everything.
- **Controls**
  - **Computer:** click the view to lock the mouse (or drag), `W A S D` / arrow keys to move behind the counter, mouse to look, `E` or left click to work, hold `E` / click to cook, `M` mutes. `Esc` releases the mouse.
  - **Touch:** left joystick to move, drag anywhere on the view to look, big **USE** button does the action; it changes to **HOLD** while you need to keep it pressed on the tawa.
- **Debug helpers** on `window.__game` (used for the checks below): `start()`, `spawn(item, presetIndex)`, `simulate(seconds)`, `lookAt(id)` (`bun`, `egg`, `tawa`, `prep`, `customer`), `use()`, `hold(seconds)`, `press()`, `release()`, `nextDay()`, `setQuality(q)`, `reset()`, `getState()`.

## Not included

No restaurant expansion, no online leaderboard, no multiplayer, no sign-in, no in-app purchases. A debug-signed APK is for testing only, not for the Play Store.

## Run on a computer

Requirements: Node.js 24 (Vite 8).

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:3000`). Add `?touch=1` to test the touch layout on a desktop browser, `?fresh=1` to ignore old saved progress, `?quality=high&auto=0` to lock the best tier.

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

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. A local copy is saved at [`artifacts/hub-dam-colony-debug.apk`](artifacts/hub-dam-colony-debug.apk). The file name is kept from the previous version so the existing release download link keeps working; the installed app is now called **Anda Burger Shop**.

The Android package id stays `com.hubdam.colony` on purpose, so the new APK installs over the old Karachi City test build on the same phone. Version code is `3`, version name `2.1`. Debug APKs from different machines can have different debug signatures; if an update is refused, uninstall the earlier test build and install this APK fresh.

### GitHub Actions and direct download

`.github/workflows/android-debug.yml` runs on every push to `main` that touches the game, dependencies, the HTML, the Android project or the workflow, and can be started by hand (**Actions → Build Android debug APK → Run workflow**). It uploads the artifact `anda-burger-shop-debug-apk` and attaches the APK to the [v0.1.0-phase1 test release](https://github.com/Harisharoon299/My-3D-Game/releases/tag/v0.1.0-phase1) as `hub-dam-colony-debug.apk` (same file name as before, new game inside).

On a phone, download `hub-dam-colony-debug.apk` from the [Releases page](https://github.com/Harisharoon299/My-3D-Game/releases), allow “Install unknown apps” for the browser if Android asks, and install.

## Project structure

```
index.html               Start screen, HUD (stats, order ticket, prompt + meter, step guide), touch controls, day summary
src/main.js              Game loop, orders, customers, line, patience, day flow, cooking logic, input, camera, quality + auto drop, debug API
src/world.js             Procedural shop, Karachi street, signs, textures, lights, tawa/bun/egg/prep visuals, traffic, first-person hands
src/Characters.js        Human customers (14 looks): merged geometry body, head and face, detailed hands with fingers, dupatta/cap/beard, animations, and the first-person arms
src/Audio.js             WebAudio synthesiser (ambience, sizzle, UI sounds, cash)
src/style.css            HUD, intro, touch controls, customer bubbles, responsive layouts
public/fonts/            Noto Nastaliq Urdu Regular (OFL) for Urdu signs, menu, ticket and speech bubbles
android/                 Capacitor Android project (app name "Anda Burger Shop", landscape, hardware accelerated)
artifacts/               Built debug APK for testing
screenshots/             Desktop and touch-layout screenshots from the checks below
.github/workflows/       Debug APK build workflow
```

All shop geometry, props, street scene, characters, textures (terrazzo floor, pavers, asphalt, plaster, brick, shutter, wood, menu, signboards, buildings, parcel paper), and sounds are generated at runtime. Only the Urdu font file is bundled as an asset.

## Checks performed

**Build and Android (this round)**

- `npm run build` passes with Vite 8.4.5: `dist/assets/index-8AVpmJqs.js` **678.24 kB** (177.31 kB gzip) and `dist/assets/index-pjRNhnRo.css` **23.85 kB** (6.25 kB gzip); the Urdu font is copied to `dist/fonts`.
- `npx cap sync android` completes; Gradle `assembleDebug --no-daemon` passes (**BUILD SUCCESSFUL**).
- `apksigner verify --print-certs` reports a valid Android Debug signature. `aapt dump badging` shows `package: com.hubdam.colony`, `versionCode='3'`, `versionName='2.1'`, `application-label:'Anda Burger Shop'`. APK size **5,215,563 bytes**. The APK zip lists `assets/public/index.html`, `assets/public/assets/index-8AVpmJqs.js`, `assets/public/assets/index-pjRNhnRo.css` and `assets/public/fonts/NotoNastaliqUrdu-Regular.woff2`; none of the old city models, textures or audio files remain.

**Gameplay (cloud Chromium, desktop 1280×720 and touch layout 880×400, driven through `window.__game` with fixed-step simulation)**

- **Full Day 1 played through:** 5 customers ordered, all five Anda Burgers were cooked with perfect bun and egg and served. Cash Rs 850, rating 5.0, streak 5. Day summary opened with “Naya menu unlock: Double Anda Burger (Rs 180)”.
- **Day 2:** 6 customers, including a forced Double Anda Burger (2 eggs, 4 toppings) — served. End-of-day modal opened.
- **Day 3:** 7 customers, including a forced Cheese Anda Burger (1 egg, 5 toppings) and Double Anda orders — all served. Cash after day 3: Rs 3,933; rating 5.0; day-end modal opened.
- **Burn and retry:** holding on the tawa for 2.9 s burned the bun (progress reset, step stayed on Toast, toast “Bun jal gaya!”). Releasing and holding 1.9 s again completed the toast as perfect and moved to the egg step.
- **Patience expiry:** setting the active order to 0.3 s made the customer leave angry (“Bohat der kar di!”), reset the streak to 0, lowered the rating, and did not increase served count. A new customer arrived as replacement.
- **Bug found and fixed during checks:** serving a short kid customer (Babu, 0.7× height) failed because the crosshair ray to the chest passed through an oversized tawa hitbox. Station hitboxes were fitted to the real equipment heights; the kid Double Anda order then served correctly (+Rs 241) and the regression was re-tested.
- **Real input events:** the **Shift Shuru Karo** button starts the shift and initialises audio (AudioContext state `running`). Real keyboard `W` moved the player forward (z 1.455 → 1.08 in simulation). On the 880×400 touch layout, dragging the on-screen joystick moved the player, a mouse tap on the **USE** button advanced Bun, and press-hold-release on **HOLD** completed the toast as perfect (87 %). The UI switches the button label between USE and HOLD.
- **Quality tiers via `setQuality`:** Low → pixel ratio 0.85 (desktop DPR 1), shadows off, fog far 36 m; Medium → 1.0, shadows on, fog far 48 m; High → shadows on (2048 px map), fog far 64 m, extra lights on. Draw-call and triangle counts for the current detailed characters are listed in the human-bodies section below.
- **Console:** no page errors or console errors in the final test runs. The only earlier 404 was the missing favicon, fixed with an inline icon.
- **Screenshots checked by eye:** `intro.png`, `order.png`, `cooking.png`, `prep.png`, `serving.png` (desktop) and `mobile-intro.png`, `mobile-order.png`, `mobile-cooking.png` (touch layout 880×400). The intro shows the complete shop front; customer faces face the shop; toast and ticket HUD are readable; the wrapped parcel is held at bottom right without covering the prompt; the step guide fits between joystick and USE on the phone layout.

**Human bodies and hands (latest round, cloud Chromium at 1280×720 High and 880×400 Medium touch layout)**

- Three customers (Aslam Bhai in kurta, Sana in dupatta, Chacha Rafiq with cap and beard) walked in, queued and showed the new bodies, faces, dupatta border, cap, beard, hands and shoes. Draw calls and triangles stayed in the range above; no console errors.
- Chacha Rafiq was seen ordering with his right hand raised in front of his chest. Sana was served through the debug API (+Rs 156 and +Rs 164 in two runs); after serving, her parcel prop was visible (`propVis: true`) and she left holding it in the right hand with both arms lifting during the cheer.
- A short kid (Babu) and all three adult looks were rendered together; the kid keeps the larger head and shorter proportions, and the serve raycast still hit the customer correctly (served count went to 1/5 and later 2/5).
- First-person arms were checked in the cooking and prep screenshots: both forearms enter from the bottom corners with sleeves, palms, four fingers and thumbs clearly visible, and the held egg/bun and parcel align with the right hand. The intro screen still hides the arms.
- New screenshots from this round: `intro.png`, `order.png`, `cooking.png`, `prep.png`, `serving.png`, `mobile-intro.png`, `mobile-order.png`, `mobile-cooking.png`. They were checked by eye.

**Clean-up:** the old Karachi City/GTA prototype was deleted: its 13 JavaScript modules, `public/models`, `public/textures`, `public/audio` (voice clips and Azan), `scripts/`, old screenshots and the old APK. The new game uses 4 JavaScript modules and one font file.

## Not verified here

- **The APK was not installed or run on a phone or Android emulator.** No device or emulator is attached to this workspace. Install, real touch feel, WebView quirks and real frame rate still need a phone test.
- **Real FPS on a phone is unknown, so “lag free” is not claimed.** The cloud browser uses software WebGL and runs at about 2–4 fps, which says nothing about a phone GPU. The new game is still much lighter than the old one in download size (5.2 MB APK instead of about 20 MB, no external models or audio files) and much smaller than a full city, but it now draws detailed human characters (about 80k–160k triangles with 3–4 customers) and Low/Medium/High on a real device still need to be checked. If a phone struggles, pick **Low** in the gear menu.
- **Automatic quality drop was not observed in the cloud browser.** The auto-tier and resolution-scaling code is in `src/main.js`; the browser runs used `?quality=…&auto=0` to keep tiers fixed for measurement.
- **Nobody listened to the sounds here.** Audio was checked only as engine state and code paths; the synthesised sizzle, jingles and ambience volume on a phone speaker were not judged by ear.
- **Mouse look with real pointer lock was not exercised.** Keyboard movement, touch-layout USE/HOLD and joystick drag were tested; desktop pointer-lock capture and sensitivity on a real mouse still need a quick manual check.
- **The three-day run used the debug API with fixed-step simulation**, not a person playing with hands. Real play will have slower reactions, so patience, tips and the day-1 difficulty should be judged on a phone and can be tuned in `ITEMS` and `startOrder()` in `src/main.js`.
- Only a **debug-signed APK** exists. A Play Store release needs your own keystore and signing configuration.

## Quick tuning guide

- Menu names, prices, egg counts, cheese flag and base patience: `ITEMS` at the top of `src/main.js`.
- Daily customer count: `5 + (day - 1)`, capped at 8, in `nextDay()` / `openDaySummary()`.
- Customer walk-in speed, line slots and spawn interval: `SLOTS`, `spawnCustomer()` and `spawnTick()` in `src/main.js`.
- Cooking bar speeds and perfect/burn thresholds: `updateHold()` and `releaseUse()` in `src/main.js` (toast 2.35 s, fry 2.75 s, good ≥ 0.72, perfect ≤ 0.96, burn at 1.12).
- Graphics tiers: `TIERS` in `src/main.js`; lights, props and extra details: `applyQuality()` in `src/world.js`.
- Station hitboxes and look-at points: `STATIONS` in `src/world.js`.

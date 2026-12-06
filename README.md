# Sejuk

Prototype app for our SCC.7010 group project: one controller that runs the air conditioner, dehumidifier and fan together to reach a comfort target using less electricity.

The sensors and devices are simulated. The comfort model and energy figures come from our report, so the app shows the same numbers:

- PMV −1.31 at 22°C and 80% humidity
- PMV −1.32 with AC at 25.5°C, humidity 50%, air speed 0.8 m/s
- About 11% less electricity than the AC alone over an evening

## Run it on your phone

### 1. Install the tools (once)

- **Node.js 22.13 or newer**, Node 24 recommended. Check with `node -v`. On Node 20 the server crashes with `Promise.withResolvers is not a function`. If you use nvm, run `nvm install` in the project folder and it picks the version from `.nvmrc`. Otherwise install Node 24 LTS from https://nodejs.org.
- **Expo Go** on your phone, from the App Store or Google Play

### 2. Get the code

```bash
git clone https://github.com/PlayinFancy/demo.git sejuk
cd sejuk
npm install
```

### 3. Start it

```bash
npx expo start
```

Scan the QR code that appears:

- **iPhone:** scan with the Camera app. Expo Go only opens it if you're signed in to the same Expo account in Expo Go and on the laptop (`npx expo login`).
- **Android:** scan from inside the Expo Go app.

Your phone and laptop need to be on the same Wi-Fi. If the app won't connect (uni Wi-Fi often blocks this), stop the server and run `npx expo start --tunnel` instead.

## Demo script

1. **Demo** tab → load **Arriving home**.
2. **Room** tab → **Turn on auto**. The sheet shows the four options the controller compared and picks the cheapest one that keeps you comfortable.
3. **Demo** tab → set speed to **10 min/s**. Then open **Energy** and watch the saving pass the 10% study goal.
4. **Demo** tab → load **Feeling warm**. On **Room**, tap **How do you feel?**, pick **+1** and **Too humid**. The app turns on the dehumidifier and fan instead of lowering the AC.
5. **Activity** shows every decision, piece of feedback and override, which is the log the user study would analyse.

## Where things are

| Path | What it is |
| --- | --- |
| `src/sim/pmv.ts` | ISO 7730 comfort model (PMV and PPD) |
| `src/sim/model.ts` | Room and device simulation, and the planner that compares options |
| `src/sim/store.tsx` | App state, simulated clock and controller loop |
| `src/app/` | Screens (Expo Router): Room, Energy, Activity, Demo |
| `src/screens/Sheets.tsx` | Feedback, plan and take-control sheets |
| `src/ui/` | Theme, comfort scale, charts and controls |

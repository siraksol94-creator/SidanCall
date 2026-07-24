# SidanCall — mobile app

React Native + Expo. Android first, iOS later.

## First-time setup

```powershell
cd c:/Users/LENOVO/Documents/projects/SidanCall/mobile
npm install
```

If Expo complains about version mismatches, run:
```powershell
npx expo install --check
```
and accept its suggested updates.

## Run in dev

1. Make sure the backend is running (`cd ../backend && npm run dev`).
2. Set the API URL for the mobile app to reach it. Two options:

   **On the Android emulator** (10.0.2.2 is the emulator's alias for your PC):
   ```
   set EXPO_PUBLIC_API_URL=http://10.0.2.2:5400
   ```

   **On a real phone (via Expo Go on Wi-Fi)** — put your PC's LAN IP:
   ```
   set EXPO_PUBLIC_API_URL=http://192.168.x.x:5400
   ```
   Find your LAN IP with `ipconfig` → look for "IPv4 Address" under your Wi-Fi
   adapter. The phone and PC must be on the same Wi-Fi.

3. Start the dev server:
   ```powershell
   npx expo start
   ```
4. On your phone, install **Expo Go** from Play Store, then scan the QR code
   printed in the terminal.

## What works now (Phase 3 skeleton)

- **OTP screen** — enter phone → get 6-digit code (dev echoes it on-screen
  in yellow so no SMS provider needed yet) → verify → JWT saved.
- **Home screen** — balance card, top-up button (placeholder alert),
  Make-a-call button, recent calls, recent transactions.
- **Dial pad** — as you type, the backend `/rates/lookup` fires and shows
  the destination country + per-minute price. Call button placeholder.

## What's next

- **Phase 2** — Lenco top-up (real Airtel/MTN Money payments)
- **Phase 4** — wire the SIP client (`react-native-webrtc` + `jssip`)
  through Asterisk to Voxbeam. Real voice calls.

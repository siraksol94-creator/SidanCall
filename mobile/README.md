# SidanCall — mobile app

React Native + Expo. Android first, iOS later.

## Bootstrap (once)

Run this in this folder to scaffold the Expo project:

```bash
npx create-expo-app@latest . --template blank
```

Then install the extras we'll need:

```bash
npx expo install @react-navigation/native @react-navigation/native-stack \
                 react-native-screens react-native-safe-area-context \
                 expo-secure-store axios
```

## Dev

```bash
npx expo start
```

Scan the QR with **Expo Go** on your Android phone. Backend must be running on
`http://<your-lan-ip>:5400` — set `EXPO_PUBLIC_API_URL` in a `.env` next to
`app.json` before starting.

## Phase 3 files (not yet created)

- `App.js` — nav stack
- `src/api.js` — axios instance with bearer token
- `src/screens/OtpScreen.js` — phone → SMS OTP → auto-login
- `src/screens/HomeScreen.js` — balance + top-up + recent calls
- `src/screens/DialPadScreen.js` — dial pad + live rate lookup + call button
- `src/screens/CallScreen.js` — SIP call UI (in-call timer + mute + hangup)
- `src/sip/` — SIP client wrapper (Phase 4 — react-native-webrtc + jssip)

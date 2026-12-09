# BlackoutMode

Offline-first mobile app (iPhone + Android) for power outages and other emergencies: offline maps with turn-by-turn car navigation, an on-device AI model you download from Settings, food and water rationing, a preparation planner with a multi-currency budget, and direct phone-to-phone messaging without a network. Romanian and English.

Plan de funcționalități: https://claude.ai/artifact/M78uogUpuMpbjsTjUxMujX

## Status

Early foundation. What works today:

- Expo (SDK 58) + Expo Router app with six tabs: Home, Map, Rations, Prepare, Messages, Settings
- Romanian / English UI, language and region detected from the phone
- Water calculator: daily need per person, hot weather, potable vs. non-potable water
- Food calculator: daily kcal per household, reduced ration that never cuts children, pregnant people or seniors
- Prepare mode: target days from official national guidance, wallet in several currencies (e.g. RON + EUR + USD), shopping list that spends the budget by priority
- AI model catalogue (Hugging Face, GGUF) shown in Settings; download comes next

Not yet: offline maps and routing, model download and inference, photo inventory, messaging.

## Design rules

- Everything must work in airplane mode once maps and the model are downloaded.
- The app installs **without** an AI model. The model is downloaded from Settings, straight from Hugging Face.
- The AI only recognises and explains. Rations, water and budget are computed by plain, tested code in `src/core`.

## Layout

```
src/app/        screens (Expo Router)
src/core/       pure TypeScript logic, no React, fully unit tested
src/i18n/       Romanian and English strings
src/state/      React context for settings and household
```

## Develop

```bash
npm install
npm run typecheck
npm test
npx expo start
```

## Builds

GitHub Actions (`.github/workflows/build.yml`) runs typecheck, lint and tests, then builds:

- **Android:** release APK (signed with the debug key), `BlackoutMode.apk`
- **iOS:** unsigned IPA, `BlackoutMode-unsigned.ipa`, for sideloading with Sideloadly or AltStore

Every push to `main` publishes both as a GitHub Release (`build-<run number>`). Pull requests only build.

The numbers in `src/core` (calories, litres, safe days without power) are approximate planning figures, not medical advice.

## Before Starting

Run the command below before starting:

```bash
npm install
```

<br>

## Run on Android Studio Emulator

```bash
npx expo start --android
```

<br>

## Run on Physical Device (Unrestricted Wi-Fi)

Install ngrok, then start the project with tunnel mode:

```bash
npm install --save-dev @expo/ngrok@^4.1.0
npx expo start --tunnel
```

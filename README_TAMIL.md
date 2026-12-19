# JARVIS AI Android — தொடங்குவது எப்படி

இந்த project React Native + Expo மூலம் Android APK உருவாக்கும் starter app.

## இதில் உள்ளவை
- Tap-to-talk Tamil/English speech recognition
- Gemini AI chat (உங்கள் சொந்த API key)
- Android text-to-speech
- YouTube / Google திறக்கும் அடிப்படை voice commands
- API key Android SecureStore-ல் சேமிக்கப்படும்

## முக்கியம்
- இது எப்போதும் background-ல் "Hey JARVIS" என்று கேட்கும் wake-word app அல்ல. Android battery/privacy கட்டுப்பாடுகள் காரணமாக முதலில் tap-to-talk முறையில் அமைக்கப்பட்டுள்ளது.
- Gemini AI பயன்படுத்த internet மற்றும் Gemini API key தேவை.
- API key-ஐ யாரிடமும் பகிர வேண்டாம். இந்த project-ல் key source code-ல் hardcode செய்யப்படவில்லை.
- Speech recognition Android-ல் கிடைக்கும் Google/தேர்ந்தெடுக்கப்பட்ட speech service-ஐப் பொறுத்தது.

## Android phone-லிருந்து APK build
1. இந்த ZIP-ஐ கணினியில் அல்லது GitHub repository-யில் extract செய்யவும்.
2. Node.js LTS நிறுவவும்.
3. Project folder-ல் terminal திறந்து:
   ```bash
   npm install
   npm install -g eas-cli
   eas login
   eas build:configure
   eas build -p android --profile preview
   ```
4. Build முடிந்ததும் Expo தரும் APK link-ஐ Android phone-ல் திறந்து download செய்து install செய்யவும்.
5. Android settings-ல் browser/downloads-க்கு "Install unknown apps" அனுமதி தேவைப்படலாம்.

## Gemini API key
Google AI Studio-ல் API key உருவாக்கி app-ஐ திறந்தபின் GEMINI API KEY பகுதியில் paste செய்து SAVE KEY அழுத்தவும்.
API key: https://aistudio.google.com/app/apikey

## Expo / APK docs
https://docs.expo.dev/build-reference/apk/

CHESS LOCK — COMPLETE AND REORGANISED ANDROID PROJECT

Folder layout
- app/src/main/assets/www/index.html : page structure and content
- app/src/main/assets/www/style.css : all extracted page styles
- app/src/main/assets/www/index.js : chess engine, player features, coins, achievements, and Firebase integration
- app/src/main/res/mipmap-* and drawable : Android launcher icon assets
- firestore.rules : Firestore security rules
- .github/workflows/build-apk.yml : GitHub Actions APK build workflow

Firebase project already configured in index.js
- Project ID: chess-lock
- Firebase Web App ID: 1:591005301262:web:892df925289cfb59e39a5f
- Authentication: Anonymous sign-in is used
- Database: Cloud Firestore

IMPORTANT
1. The Firebase Console is an online service, so it is not packaged as a folder. Open https://console.firebase.google.com/ and select the existing Chess Lock project (chess-lock) to manage Authentication, Firestore, and project settings.
2. The Firebase web config is included in index.js. It is a client configuration, not a service-account private key. Never add service-account JSON or private credentials to this project.
3. Keep Firestore rules published in Firebase Console. The firestore.rules file is a backup/copy for the project.
4. The project uses AndroidX WebViewAssetLoader to load app/src/main/assets/www/index.html from a local HTTPS origin. This supports the Firebase JavaScript module imports. Keep index.html, style.css, and index.js together in that www folder.
5. The GitHub Actions workflow builds a debug APK. A successful workflow run still needs to be downloaded and tested on a device.
6. The Firestore client rules currently permit authenticated users to read player documents and only write their own document. Client-side scores/coins are not cheat-proof; do not use them for cash prizes or valuable rewards without trusted server-side validation.

Build via GitHub
- Upload the CONTENTS of this project folder to the repository root (not the outer folder itself).
- Open the repository Actions tab and run/check “Build Chess Lock APK”.
- If it fails, inspect the build log before changing files.

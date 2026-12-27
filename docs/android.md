# The Android app

It is the same Kerno as on the computer, with the phone layout it already had. What a phone does in its own way is in two places that talk to each other:

| | |
|---|---|
| `src/android.js` | the page: reminders, sharing, fingerprint, scanning the code of the computer |
| `src-tauri/gen/android/app/src/main/java/app/kerno/` | Android: `KernoPlugin.kt` answers the page, `Reminders.kt` keeps the clock with Kerno closed, `Fingerprint.kt` keeps the password behind the fingerprint, `Updates.kt` installs new versions |
| `src-tauri/src/phone.rs` | the door between them |
| `scripts/engines.sh android` | the engines of KernoAI and of dictation, for `arm64-v8a` |

## Building it

You need [Node.js](https://nodejs.org), [Rust](https://rustup.rs) with the target `aarch64-linux-android`, a JDK 21 and the Android SDK with its NDK (`ANDROID_HOME` and `NDK_HOME`).

```bash
npm install
scripts/engines.sh android          # optional: without it, everything works but KernoAI and dictation
npx tauri android build --apk --target aarch64
```

Without a key of your own, the package is signed with the test key of your computer.

## Trying it

With a phone or an emulator connected, `scripts/try-android.sh <package.apk>` installs a debug build and tries writing, sharing, reminders, the back button, the microphone and the camera. GitHub does the same with every version before publishing it.

## The key that signs it

Android only accepts a new version over the old one if both are signed with the same key, so it cannot be lost or shared. GitHub reads it from two secrets of the repository (**Settings › Secrets and variables › Actions**):

- `ANDROID_KEYSTORE`: the file of the key (PKCS12, alias `kerno`), in Base64
- `ANDROID_PASSWORD`: its password

Without them, the workflow still builds the app to try it, but does not publish it.

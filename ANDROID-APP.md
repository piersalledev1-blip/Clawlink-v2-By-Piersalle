# ClawLink Android app

The `android-app/` directory contains the native Android/WebView ClawLink app, maintained alongside the original ClawLink V2 web application at the repository root.

## Download

The current debug APK is available at [`releases/ClawLink-Android-debug.apk`](releases/ClawLink-Android-debug.apk). Verify it with the SHA-256 value in the adjacent `.sha256` file.

This is a debug build, not a Play Store-signed release. Install it as an update only if it is signed with the same key as the existing installation; do not uninstall an existing app if its local WhatsApp session/data must be preserved.

## Build

Open `android-app/android/` in Android Studio, or run `./gradlew assembleDebug` from that directory after configuring the local Android SDK path in `local.properties`.

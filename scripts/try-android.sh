#!/usr/bin/env bash
# Installs Kerno on the phone or emulator that is connected and tries it: scripts/try-android.mjs says what.
#   scripts/try-android.sh <package.apk>
set -uo pipefail
adb wait-for-device
adb logcat -c
adb install -r -g "$1" || exit 1
node scripts/try-android.mjs
R=$?
adb logcat -d >android-log.txt
[ $R = 0 ] || grep -E "FATAL EXCEPTION|AndroidRuntime|RustStdoutStderr|chromium" android-log.txt | tail -40
exit $R

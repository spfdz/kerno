#!/usr/bin/env bash
# Installs Kerno on the phone or emulator that is connected and tries it: scripts/try-android.mjs says what.
#   scripts/try-android.sh <package.apk>
# The emulators of GitHub sometimes hang by themselves, so there is a second try, from nothing. What fails twice is Kerno.
set -uo pipefail
adb wait-for-device
adb shell settings put global hide_error_dialogs 1   # a slow emulator says that things do not respond, on top of Kerno
R=1
for T in 1 2; do
  [ $T = 2 ] && { echo "::warning::The first try did not work: trying again from nothing"; adb uninstall app.kerno >/dev/null; sleep 5; }
  adb logcat -c
  adb install -r -g "$1" || continue
  LAST=$([ $T = 1 ] && echo no || echo yes) node scripts/try-android.mjs
  R=$?
  adb logcat -d >android-log.txt
  [ $R = 0 ] && break
  grep -E "FATAL EXCEPTION|AndroidRuntime|RustStdoutStderr|chromium|ANR in" android-log.txt | tail -40
done
exit $R

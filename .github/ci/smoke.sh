#!/usr/bin/env bash
# Installs the APK on the emulator, walks through the main screens with taps,
# saves a screenshot after each step, and fails if the app crashes or logs a JS error.
set -u
OUT=test-out; mkdir -p $OUT
PKG=com.moneytracker.app
APK=android/app/build/outputs/apk/release/app-release.apk
adb install -r -g $APK
adb logcat -c
n=0
shot() { n=$((n+1)); adb exec-out screencap -p > "$OUT/$(printf %02d $n)-$1.png"; }
tap() { adb shell input tap $1 $2; sleep ${3:-3}; }
# Pixel 6: 1080 x 2400. Tab bar centre y = 2235.
TAB_Y=2235; OVERVIEW=165; EXPENSES=414; BANK=663; SETTINGS=915
adb shell am start -n $PKG/.MainActivity; sleep 30
shot launch
tap $SETTINGS $TAB_Y; shot settings
adb shell input swipe 540 1900 540 400 500; sleep 2; adb shell input swipe 540 1900 540 400 500; sleep 3; shot settings-bottom
tap $EXPENSES $TAB_Y; shot expenses-empty
tap $BANK $TAB_Y; shot bank
tap $OVERVIEW $TAB_Y
tap 945 2010 4; shot add-open
adb shell input text 450; sleep 2; shot add-typed
adb shell input keyevent 4; sleep 2; shot add-keyboard-closed
adb logcat -d > $OUT/logcat.txt
grep -E "FATAL EXCEPTION|E ReactNativeJS|E AndroidRuntime|ReactNativeJS.*Error" $OUT/logcat.txt > $OUT/errors.txt || true
grep -E "ReactNativeJS" $OUT/logcat.txt | tail -20
if ! adb shell pidof $PKG > /dev/null; then echo "App is not running: it crashed"; cat $OUT/errors.txt; exit 1; fi
if [ -s $OUT/errors.txt ]; then echo "Errors found:"; cat $OUT/errors.txt; exit 1; fi
echo "Smoke test passed"

#!/usr/bin/env bash
# Installs the APK on the emulator, opens every tab, adds an expense, switches theme,
# and fails if the app crashes or logs a JavaScript error.
set -u
OUT=test-out; mkdir -p $OUT
PKG=com.moneytracker.app
APK=android/app/build/outputs/apk/release/app-release.apk
adb install -r -g $APK
adb logcat -c
shot() { adb exec-out screencap -p > "$OUT/$1.png"; }
ui() { adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1; adb pull /sdcard/ui.xml "$OUT/ui.xml" > /dev/null 2>&1; }
texts() { ui; grep -o '\(text\|content-desc\)="[^"]\+"' "$OUT/ui.xml" | head -40 | tr '\n' ' '; echo; }
tap_text() { # tap the centre of the first element whose text or content-desc is $1
  ui
  local b=$(grep -o "<node[^>]*\(text\|content-desc\)=\"$1\"[^>]*>" "$OUT/ui.xml" | head -1 | grep -o 'bounds="[^"]*"' | grep -o '[0-9]\+' | tr '\n' ' ')
  if [ -z "$b" ]; then echo "NOT FOUND: $1"; return 1; fi
  set -- $b; adb shell input tap $(( ($1+$3)/2 )) $(( ($2+$4)/2 )); sleep 3
}
adb shell am start -n $PKG/.MainActivity; sleep 30
shot 01-launch
echo "Foreground: $(adb shell dumpsys activity activities | grep -m1 -E 'mResumedActivity|topResumedActivity')"
echo "Screen text at launch: $(texts)"
tap_text "Settings" && shot 02-settings
tap_text "Load sample data" && sleep 4 && shot 03-overview-sample
echo "Screen text after sample data: $(texts)"
adb shell input swipe 540 1800 540 600 600; sleep 3; shot 04-overview-scrolled
adb shell input swipe 540 1800 540 600 600; sleep 3; shot 05-overview-bottom
tap_text "Expenses" && shot 06-expenses
tap_text "Bank &amp; UPI" && shot 07-bank
tap_text "Overview"
tap_text "Add expense" && sleep 2
adb shell input text "450"; sleep 1; shot 08-add
tap_text "Save" && shot 09-after-save
tap_text "Settings"
tap_text "Light" && sleep 3 && shot 10-light-settings
tap_text "Overview" && shot 11-light-overview
tap_text "Dark" || true
tap_text "Settings"; tap_text "Dark" && sleep 3 && tap_text "Overview" && shot 12-dark-overview
adb logcat -d > $OUT/logcat.txt
grep -E "FATAL EXCEPTION|E ReactNativeJS|E AndroidRuntime|ReactNativeJS.*Error" $OUT/logcat.txt > $OUT/errors.txt || true
grep -E "ReactNativeJS" $OUT/logcat.txt | tail -20
if ! adb shell pidof $PKG > /dev/null; then echo "App is not running: it crashed"; cat $OUT/errors.txt; exit 1; fi
if [ -s $OUT/errors.txt ]; then echo "Errors found:"; cat $OUT/errors.txt; exit 1; fi
echo "Smoke test passed"

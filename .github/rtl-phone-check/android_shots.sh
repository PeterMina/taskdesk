#!/bin/bash
# android_shots.sh <apk> <out dir>, on a running emulator
set -euo pipefail
apk="$1"; out="$2"; pkg=dev.dreamshift.mobile; activity="$pkg/dev.taskdesk.mobile.MainActivity"
mkdir -p "$out"
adb wait-for-device
adb install -r "$apk"
for s in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $s 0; done
adb shell settings put global sysui_demo_allowed 1
adb shell settings put global hide_error_dialogs 1 # no "isn't responding" box of the system over the pictures
bar() {
  adb shell am broadcast -a com.android.systemui.demo -e command enter >/dev/null
  adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0941 >/dev/null
  adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false >/dev/null
}
shot() { # name, light|dark, wait, start args
  local name="$1" look="$2" wait="$3"; shift 3
  adb shell am force-stop "$pkg"
  adb shell cmd uimode night "$([ "$look" = dark ] && echo yes || echo no)" >/dev/null
  adb shell am start -W -n "$activity" --ez demo true --ez noDemoBar true "$@" >/dev/null
  sleep "$wait"; bar; sleep 1
  case "${MOVE:-}" in
    down) for _ in 1 2 3; do adb shell input swipe 540 1700 540 500 250; sleep 1; done ;;
    top) for _ in 1 2 3; do adb shell input swipe 540 700 540 1700 250; sleep 1; done ;;
  esac
  adb shell screencap -p "/sdcard/$name.png"; adb pull "/sdcard/$name.png" "$out/$name.png" >/dev/null
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml "$out/$name.xml" >/dev/null || true
}
shot _warmup light 20; rm -f "$out"/_warmup.*
shot list-light light 8
MOVE=down shot list-end-light light 8
shot reply-light light 8 --es taskId ar1
shot reply-dark dark 8 --es taskId ar1
shot blocks-light light 8 --es taskId ar2
MOVE=top shot blocks-top-light light 8 --es taskId ar2
shot card-light light 8 --es taskId ar3
shot card-dark dark 8 --es taskId ar3
shot english-light light 8 --es taskId en1
ls -la "$out"
if grep -l "responding" "$out"/*.xml; then echo "A system box covers these pictures"; exit 1; fi

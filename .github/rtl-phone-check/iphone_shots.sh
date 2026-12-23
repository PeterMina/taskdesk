#!/bin/bash
# iphone_shots.sh <Dreamshift.app> <demo.json> <out dir> <simulator udid>
set -euo pipefail
src="$1"; demo="$2"; out="$3"; dev="$4"; id=dev.taskdesk.mobile
mkdir -p "$out"
app="$(mktemp -d)/Dreamshift.app"
ditto "$src" "$app"
[ -f "$app/demo.json" ] || { echo "no demo.json in the app" >&2; exit 1; }
cp "$demo" "$app/demo.json"
xcrun simctl boot "$dev" 2>/dev/null || true
xcrun simctl bootstatus "$dev" -b
xcrun simctl install "$dev" "$app"
xcrun simctl status_bar "$dev" override --time "9:41" --batteryState discharging --batteryLevel 100 || true
shot() { # name, light|dark, wait, launch args
  local name="$1" look="$2" wait="$3"; shift 3
  xcrun simctl ui "$dev" appearance "$look"
  xcrun simctl terminate "$dev" "$id" 2>/dev/null || true
  xcrun simctl launch "$dev" "$id" -AppleLanguages "(en)" -AppleLocale en_US -demoApp 1 "$@"
  sleep "$wait"
  xcrun simctl io "$dev" screenshot "$out/$name.png"
}
shot _warmup light 25; rm -f "$out/_warmup.png"
shot list-light light 10
shot reply-light light 10 -demoOpen ar1
shot reply-dark dark 10 -demoOpen ar1
shot blocks-light light 10 -demoOpen ar2
shot blocks-top-light light 12 -demoOpen ar2 -demoScrollTop 1
shot card-light light 10 -demoOpen ar3
shot card-dark dark 10 -demoOpen ar3
shot english-light light 10 -demoOpen en1
ls -la "$out"

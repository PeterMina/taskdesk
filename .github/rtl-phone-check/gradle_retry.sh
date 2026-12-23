#!/bin/bash
# gradle_retry.sh <gradle args>: again only when a download was refused for too many requests (429), never for a failed test.
set -uo pipefail
log="$(mktemp)"
for wait in 60 120 0; do
  ./gradlew --no-daemon "$@" 2>&1 | tee "$log"; code=${PIPESTATUS[0]}
  [ "$code" = 0 ] && exit 0
  grep -q 'Received status code 429' "$log" || exit "$code"
  [ "$wait" = 0 ] || { echo "Too many requests: again in ${wait}s"; sleep "$wait"; }
done
exit "$code"

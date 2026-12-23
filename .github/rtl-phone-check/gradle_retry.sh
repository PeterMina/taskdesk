#!/bin/bash
# gradle_retry.sh <gradle args>: again only when a download was refused (429, or Robolectric's own files), never for a failed test.
set -uo pipefail
log="$(mktemp)"
for wait in 60 120 0; do
  ./gradlew --no-daemon "$@" 2>&1 | tee "$log"; code=${PIPESTATUS[0]}
  [ "$code" = 0 ] && exit 0
  grep -q 'Received status code 429' "$log" || grep -rqs 'Failed to fetch maven artifact' app/build/test-results || exit "$code"
  [ "$wait" = 0 ] || { echo "A download was refused: again in ${wait}s"; sleep "$wait"; }
done
exit "$code"

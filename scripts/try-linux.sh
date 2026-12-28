#!/usr/bin/env bash
# Opens Kerno on a pretend desktop, writes a note as a person would and checks that it is on the disk after closing it.
#   scripts/try-linux.sh <program> <picture.png>
# The computers of GitHub are sometimes very slow: if it does not work, it tries again from nothing and with more patience.
set -uo pipefail
export PROGRAM=$1 PICTURE=${2:-kerno.png}
attempt() { # how many seconds to wait each time
D=$(mktemp -d)
export PATIENCE=$1
mkdir -p "$D/run" && chmod 700 "$D/run"
export KERNO_DATA_DIR=$D XDG_RUNTIME_DIR=$D/run XDG_CONFIG_HOME=$D/config XDG_DATA_HOME=$D/share D
xvfb-run -a -s '-screen 0 1400x900x24' dbus-run-session -- bash -c '
  openbox >/dev/null 2>&1 &
  "$PROGRAM" >"$D/log" 2>&1 & P=$!
  for _ in $(seq 60); do W=$(xdotool search --onlyvisible --name "^Kerno$" 2>/dev/null | tail -1); [ -n "$W" ] && break; sleep 1; done
  [ -n "$W" ] || { echo "The window does not open"; exit 1; }
  sleep $((PATIENCE * 2))
  xdotool windowactivate "$W"
  eval "$(xdotool getwindowgeometry --shell "$W")"
  # "Go to an empty note", under the button
  xdotool mousemove $((X + WIDTH / 2)) $((Y + 594)) click 1; sleep $PATIENCE
  xdotool type --delay 40 "Written on Linux"; xdotool key Return; sleep .5
  xdotool type --delay 40 "[] Call the dentist tomorrow at 17:00"; sleep $((PATIENCE + 1))
  import -window root "$PICTURE"
  xdotool windowclose "$W" 2>/dev/null; sleep $((PATIENCE + 1))
  kill $P 2>/dev/null
' >"$D/desktop" 2>&1
[ -s "$D/models/devices.txt" ] || { WHY="the engine of KernoAI does not answer"; return 1; }
grep -rqs "Written on Linux" "$D/notes" || { WHY="the note is not on the disk"; return 1; }
}
for P in 2 6 15; do
  attempt $P && { echo "$PROGRAM: it opens, writes and saves"; exit 0; }
  echo "$PROGRAM, waiting $P s: $WHY"; grep "The window" "$D/desktop"; tail -20 "$D/log"
done
echo "::error::$PROGRAM: $WHY"; ls -R "$D" | head -60; exit 1

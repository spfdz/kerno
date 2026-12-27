#!/usr/bin/env bash
# Opens Kerno on a pretend desktop, writes a note as a person would and checks that it is on the disk after closing it.
#   scripts/try-linux.sh <program> <picture.png>
set -uo pipefail
D=$(mktemp -d)
mkdir -p "$D/run" && chmod 700 "$D/run"
export PROGRAM=$1 PICTURE=${2:-kerno.png} KERNO_DATA_DIR=$D XDG_RUNTIME_DIR=$D/run XDG_CONFIG_HOME=$D/config XDG_DATA_HOME=$D/share D
xvfb-run -a -s '-screen 0 1400x900x24' dbus-run-session -- bash -c '
  openbox >/dev/null 2>&1 &
  "$PROGRAM" >"$D/log" 2>&1 & P=$!
  for _ in $(seq 60); do W=$(xdotool search --onlyvisible --name "^Kerno$" 2>/dev/null | tail -1); [ -n "$W" ] && break; sleep 1; done
  [ -n "$W" ] || { echo "The window does not open"; exit 1; }
  sleep 4
  xdotool windowactivate "$W"
  eval "$(xdotool getwindowgeometry --shell "$W")"
  # "Go to an empty note", under the button
  xdotool mousemove $((X + WIDTH / 2)) $((Y + 594)) click 1; sleep 2
  xdotool type --delay 40 "Written on Linux"; xdotool key Return; sleep .5
  xdotool type --delay 40 "[] Call the dentist tomorrow at 17:00"; sleep 3
  import -window root "$PICTURE"
  xdotool windowclose "$W" 2>/dev/null; sleep 3
  kill $P 2>/dev/null
' >"$D/desktop" 2>&1
[ -s "$D/models/devices.txt" ] || { echo "::error::$1: the engine of KernoAI does not answer"; ls -R "$D/models"; exit 1; }
if grep -rqs "Written on Linux" "$D/notes"; then echo "$1: it opens, writes and saves"; else echo "::error::$1: the note is not on the disk"; grep "The window" "$D/desktop"; tail -20 "$D/log"; ls -R "$D" | head -40; exit 1; fi

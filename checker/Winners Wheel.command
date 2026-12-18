#!/bin/zsh
# Syllabus Quest winners wheel: one click from the run card.
# Downloads the responses Sheet (Gap's professional Chrome profile), runs check.py,
# opens https://gapnapats.github.io/spin-wheel/ with the valid IDs in the URL fragment
# (never sent to the server), tidies up, and closes this window. Failures say why on screen.
SHEET_ID="1zY46xceD231TPT6elnOvc5ZSg8pparfcrnJGmA4iQCs"
DIR="${0:A:h}"
DL="$HOME/Downloads"
say_fail() { osascript -e "display notification \"$1\" with title \"Winners wheel\" sound name \"Basso\"" >/dev/null 2>&1; echo "\n$1\n(press any key)"; read -k1; exit 1; }

clear; echo "Building the winners wheel..."
MARK=$(mktemp)
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --profile-directory="Profile 1" "https://docs.google.com/spreadsheets/d/$SHEET_ID/export?format=csv" >/dev/null 2>&1 &

CSV=""
for i in {1..40}; do
  sleep 0.5
  CSV=$(find "$DL" -maxdepth 1 -name "*Responses*.csv" -newer "$MARK" ! -name "*valid finishers*" ! -name "*wrong-code*" 2>/dev/null | head -1)
  [ -n "$CSV" ] && [ -z "$(find "$DL" -maxdepth 1 -name "*.crdownload" 2>/dev/null)" ] && break
  CSV=""
done
rm -f "$MARK"
[ -z "$CSV" ] && say_fail "No CSV arrived. Is Chrome signed in to the professional Gmail? Download the Sheet by hand, then run: python3 \"$DIR/check.py\" <file>"

# close the leftover download tab in Chrome, if there is one
osascript -e 'tell application "Google Chrome" to repeat with w in windows
  repeat with t in (tabs of w whose URL contains "export?format=csv")
    close t
  end repeat
end repeat' >/dev/null 2>&1

SUMMARY=$(python3 "$DIR/check.py" "$CSV") || say_fail "check.py failed: $SUMMARY"
rm -f "$CSV"                                   # raw responses are not left in Downloads; the Sheet still has them
VALID="$DL/Syllabus Quest — valid finishers.csv"
URL=$(python3 - "$VALID" <<'PY'
import sys, csv, json, base64
ids = [r[0] for r in list(csv.reader(open(sys.argv[1], encoding="utf-8")))[1:] if r]
if not ids: sys.exit(1)
d = base64.b64encode(json.dumps(ids).encode()).decode().replace("+", "-").replace("/", "_")
print("https://gapnapats.github.io/spin-wheel/#d=" + d)
PY
) || say_fail "No valid finishers yet, so there is nothing to spin. $SUMMARY"

"$CHROME" --profile-directory="Profile 1" "$URL" >/dev/null 2>&1 &
osascript -e "display notification \"$(echo $SUMMARY | head -1)\" with title \"Winners wheel ready\"" >/dev/null 2>&1
# close this Terminal window
osascript -e 'tell application "Terminal" to close (every window whose name contains "Winners Wheel")' >/dev/null 2>&1 &
exit 0

#!/bin/zsh
# Syllabus Quest winners wheel: one click from the run card.
# 1) downloads the responses Sheet as CSV in Gap's professional Chrome profile, 2) runs check.py, 3) opens https://gapnapats.github.io/spin-wheel/ with the valid IDs in the URL fragment (never sent to the server).
SHEET_ID="1zY46xceD231TPT6elnOvc5ZSg8pparfcrnJGmA4iQCs"
DIR="${0:A:h}"
DL="$HOME/Downloads"
MARK=$(mktemp)
open -a "Google Chrome" --args --profile-directory="Profile 1" "https://docs.google.com/spreadsheets/d/$SHEET_ID/export?format=csv"
echo "Downloading the responses Sheet (Chrome, professional profile)..."
CSV=""
for i in {1..30}; do
  sleep 1
  CSV=$(find "$DL" -maxdepth 1 -name "*Responses*.csv" -newer "$MARK" ! -name "*valid finishers*" ! -name "*wrong-code*" 2>/dev/null | head -1)
  [ -n "$CSV" ] && break
done
rm -f "$MARK"
if [ -z "$CSV" ]; then echo "No CSV arrived in ~/Downloads. Is Chrome signed in to the professional Gmail? Download the Sheet by hand and run: python3 $DIR/check.py <file>"; read -k1; exit 1; fi
sleep 1
python3 "$DIR/check.py" "$CSV" || { read -k1; exit 1; }
VALID="$DL/Syllabus Quest — valid finishers.csv"
python3 - "$VALID" <<'PY' | xargs open
import sys, csv, json, base64
ids = [r[0] for r in list(csv.reader(open(sys.argv[1], encoding="utf-8")))[1:] if r]
d = base64.b64encode(json.dumps(ids).encode()).decode().replace("+", "-").replace("/", "_")
print("https://gapnapats.github.io/spin-wheel/#d=" + d)
PY

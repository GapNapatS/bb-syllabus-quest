#!/usr/bin/env python3
"""Check Syllabus Quest finishers.

Usage:  python3 checker/check.py ~/Downloads/<responses>.csv
  (the CSV = File > Download > CSV from the form's responses Sheet)

Recomputes each row's finish code from the student ID and the right answers,
drops duplicates (keeps the first finish), and flags rows whose code doesn't match
(someone posted to the form without playing). The terminal shows counts only;
the valid list (ID, first finish time, order) goes to ~/Downloads so no student ID
is printed here.
"""
import csv, hashlib, json, sys
from pathlib import Path

SALT = "bbsq27"
ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
ANSWERS = json.loads((Path(__file__).parent / "answers.local.json").read_text())["answers"]

def finish_code(sid: str) -> str:
    h = hashlib.sha256(f"{SALT}|code|{sid}|{'|'.join(ANSWERS)}".encode()).hexdigest()
    n, out = int(h[:15], 16), ""
    for _ in range(6):
        out += ALPHABET[n % 31]; n //= 31
    return "BB-" + out

def main(path):
    rows = list(csv.reader(open(path, newline="", encoding="utf-8-sig")))
    head, body = rows[0], rows[1:]
    low = [h.lower() for h in head]
    i_id = next(i for i, h in enumerate(low) if "student" in h)
    i_code = next(i for i, h in enumerate(low) if "code" in h)
    i_time = 0  # Google Forms puts Timestamp first
    seen, valid, bad, dupes = set(), [], 0, 0
    for r in body:
        sid, code = r[i_id].strip(), r[i_code].strip().upper()
        if len(sid) != 10 or not sid.isdigit() or code != finish_code(sid):
            bad += 1; continue
        if sid in seen:
            dupes += 1; continue
        seen.add(sid); valid.append((len(valid) + 1, sid, r[i_time]))
    out = Path.home() / "Downloads" / "Syllabus Quest — valid finishers.csv"
    with open(out, "w", newline="") as f:
        w = csv.writer(f); w.writerow(["order", "student_id", "first_finish"]); w.writerows(valid)
    print(f"{len(valid)} valid finishers, {dupes} repeat entries dropped, {bad} rows with a wrong code.")
    print(f"List: {out}")

if __name__ == "__main__":
    if len(sys.argv) == 2 and sys.argv[1] == "--code":
        print(finish_code(input("Student ID: ").strip()))
    else:
        main(sys.argv[1])

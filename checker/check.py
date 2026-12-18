#!/usr/bin/env python3
"""Check Syllabus Quest finishers.

Usage:  python3 checker/check.py ~/Downloads/<responses>.csv
  (the CSV = File > Download > CSV from the form's responses Sheet)

Recomputes each row's finish code from the student ID and the right answers,
keeps EVERY valid entry (a student may re-enter, Gap 2026-12-18) and lists each ID once
with how many times it was entered and when, so Gap can spot an ID entered many times or
at odd times; rows whose code doesn't match (posted to the form without playing) are
counted and listed apart. The terminal shows counts only; the lists go to ~/Downloads
so no student ID is printed here.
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
    ids, bad_rows = {}, []
    for r in body:
        sid, code = r[i_id].strip(), r[i_code].strip().upper()
        if len(sid) != 10 or not sid.isdigit() or code != finish_code(sid):
            bad_rows.append((r[i_time], sid)); continue
        ids.setdefault(sid, []).append(r[i_time])
    out = Path.home() / "Downloads" / "Syllabus Quest — valid finishers.csv"
    with open(out, "w", newline="") as f:
        w = csv.writer(f); w.writerow(["student_id", "entries", "first_finish", "last_finish"])
        for sid, ts in ids.items(): w.writerow([sid, len(ts), ts[0], ts[-1]])
    multi = sum(1 for ts in ids.values() if len(ts) > 1)
    print(f"{len(ids)} valid finishers ({multi} entered more than once), {len(bad_rows)} rows with a wrong code.")
    print(f"List: {out}")
    if bad_rows:
        bad = Path.home() / "Downloads" / "Syllabus Quest — wrong-code rows.csv"
        with open(bad, "w", newline="") as f:
            w = csv.writer(f); w.writerow(["time", "student_id_typed"]); w.writerows(bad_rows)
        print(f"Wrong-code rows: {bad}")

if __name__ == "__main__":
    if len(sys.argv) == 2 and sys.argv[1] == "--code":
        print(finish_code(input("Student ID: ").strip()))
    else:
        main(sys.argv[1])

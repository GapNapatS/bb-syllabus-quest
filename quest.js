// Syllabus Quest. Answers are stored only as SHA-256 hashes of the normalised answer.
// The finish code = hash(student ID + all normalised answers), so it can't be made without the answers.
(function () {
  "use strict";

  const SALT = "bbsq27";

  const QUESTIONS = [
    { q: "How many lab sheets count toward your grade?", type: "number",
      hash: "f514eb78aebeb493922148a22d4dfeb162c807bd41cab6604b5ae7b622601e35",
      hint: "Look in section 27 of the syllabus, under “Weekly lab sheets”. Some of your lowest marks are dropped." },
    { q: "How many A4 sheets of your own notes may you bring into each exam?", type: "number",
      hash: "094a7cf7403ce1c286004c04d1f32e5b09bdb851f7e52f4a855ecb26ad6e6242",
      hint: "Look in section 27, under “Examinations”." },
    { q: "Up to how many minutes late can you arrive at an exam and still be let in?", type: "number",
      hash: "45937dd74a23087e6c450fe406f805023e938c6ce7b2e975dc2c2ff61178853b",
      hint: "Look in section 27, “Arriving late to an exam”." },
    { q: "Within how many hours of a missed exam must you hand in a doctor's note?", type: "number",
      hash: "99b8c5126c06ffa8af114e6d342b0fa0665a893585fb1c2866103058828fa26f",
      hint: "Look in section 27, the paragraph about make-up exams." },
    { q: "What is the maximum word count of the research proposal?", type: "number",
      hash: "fae0fd0ccdd17a07f933deeae94a8d6c9d4f7c96ca4bfbe89a2869abb632b99b",
      hint: "Look in section 27, under “Research proposal”." },
    { q: "When is the research proposal due? Write the full date.", type: "date",
      hash: "2de883a5068dd40783a428280aca0527f40d845c546a2a650add2320bb5c8c69",
      hint: "Look in section 27, near the end of “Research proposal”.",
      placeholder: "e.g. 1 January 2027" },
    { q: "How many points (out of 100) does a late research proposal lose per day?", type: "number",
      hash: "e790ec642431924e2d3b101182c8431b6d78c18b6cb2347dbc62785f3b447073",
      hint: "Look in section 29, the late submission policy." },
    { q: "What is the biggest lab team allowed?", type: "number",
      hash: "7cac87ac7683fc712cb5b4b28aac77137070ff4b54da6fee4979ef09795cb89f",
      hint: "Look in section 27, under “Weekly lab sheets”." },
  ];

  // ---------- normalising answers ----------

  const WORD_NUMBERS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
    eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, thirty: 30 };

  function normNumber(raw) {
    let s = String(raw).toLowerCase().trim();
    s = s.replace(/\ba4\b/g, " ");                     // "1 A4 sheet" must not read as 4
    s = s.replace(/(\d)[,\s](?=\d{3}\b)/g, "$1");     // 2,500 / 2 500 → 2500
    const m = s.match(/\d+/);
    if (m) return { value: String(parseInt(m[0], 10)) };
    const w = s.match(/[a-z]+/g) || [];
    for (const x of w) if (x in WORD_NUMBERS) return { value: String(WORD_NUMBERS[x]) };
    return { error: "Please type a number." };
  }

  const MONTHS = [
    ["january", "jan", "มกราคม", "ม.ค."], ["february", "feb", "กุมภาพันธ์", "ก.พ."],
    ["march", "mar", "มีนาคม", "มี.ค."], ["april", "apr", "เมษายน", "เม.ย."],
    ["may", "may", "พฤษภาคม", "พ.ค."], ["june", "jun", "มิถุนายน", "มิ.ย."],
    ["july", "jul", "กรกฎาคม", "ก.ค."], ["august", "aug", "สิงหาคม", "ส.ค."],
    ["september", "sep", "กันยายน", "ก.ย."], ["october", "oct", "ตุลาคม", "ต.ค."],
    ["november", "nov", "พฤศจิกายน", "พ.ย."], ["december", "dec", "ธันวาคม", "ธ.ค."],
  ];

  function fullYear(y) {
    if (y >= 2400) return y - 543;          // Thai Buddhist-era year (2570 → 2027)
    if (y >= 1900) return y;
    if (y < 100) return y >= 50 ? y + 1957 : y + 2000;   // 27 → 2027, 70 (BE short) → 2027
    return null;
  }

  function normDate(raw) {
    let s = String(raw).toLowerCase().trim();
    // Thai month abbreviations first (they contain dots)
    let month = null;
    MONTHS.forEach((names, i) => {
      if (month === null && (s.includes(names[2]) || s.includes(names[3]))) {
        month = i + 1; s = s.replace(names[2], " ").replace(names[3], " ");
      }
    });
    s = s.replace(/\b\d{1,2}[:.]\d{2}\b/g, " ");             // drop a time like 23:59 / 23.59
    s = s.replace(/(\d)(st|nd|rd|th)\b/g, "$1");
    if (month === null) {
      const words = s.match(/[a-z]+/g) || [];
      for (const w of words) {
        const i = MONTHS.findIndex(n => w === n[0] || (w.length >= 3 && n[0].startsWith(w)));
        if (i >= 0) { month = i + 1; break; }
      }
    }
    const nums = (s.match(/\d+/g) || []).map(Number);
    let d, m, y;
    if (month !== null) {
      m = month;
      const four = nums.find(n => n >= 100);
      const small = nums.filter(n => n < 100);
      if (four !== undefined) { y = four; d = small[0]; }
      else if (small.length >= 2) { d = small[0]; y = small[1]; }
      else { d = small[0]; }
    } else if (nums.length >= 3) {
      if (nums[0] >= 100) { [y, m, d] = nums; }               // 2027-01-05
      else { [d, m, y] = nums; if (m > 12 && d <= 12) [d, m] = [m, d]; } // 21/03/2027 (or US 03/21/2027)
    } else if (nums.length === 2) {
      return { error: "Write the full date, including the month and the year." };
    } else {
      return { error: "Write the date, for example “1 January 2027”." };
    }
    if (y === undefined) return { error: "Almost: write the full date, including the year." };
    if (d === undefined) return { error: "Write the full date, including the day." };
    y = fullYear(y);
    if (!y || m < 1 || m > 12 || d < 1 || d > 31) return { error: "That doesn't look like a date. Try “1 January 2027”." };
    return { value: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` };
  }

  function normalise(type, raw) { return type === "date" ? normDate(raw) : normNumber(raw); }

  // ---------- hashing ----------

  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";   // no 0/O, 1/I/L
  async function finishCode(studentId, answers) {
    const h = await sha256(`${SALT}|code|${studentId}|${answers.join("|")}`);
    let n = BigInt("0x" + h.slice(0, 15)), out = "";
    for (let i = 0; i < 6; i++) { out += ALPHABET[Number(n % 31n)]; n /= 31n; }
    return "BB-" + out;
  }

  const api = { QUESTIONS, normNumber, normDate, normalise, sha256, finishCode, SALT };
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document === "undefined") return;

  // ---------- the page ----------

  const $ = id => document.getElementById(id);
  const KEY = "bbsq27-progress";
  let state = JSON.parse(localStorage.getItem(KEY) || "null") || { i: 0, answers: [], tries: 0 };
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));

  function show(id) {
    for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
  }

  function renderQuestion() {
    const q = QUESTIONS[state.i];
    $("qnum").textContent = `Question ${state.i + 1} of ${QUESTIONS.length}`;
    $("qtext").textContent = q.q;
    $("answer").value = "";
    $("answer").placeholder = q.placeholder || "Type a number";
    $("answer").inputMode = q.type === "date" ? "text" : "numeric";
    $("feedback").textContent = "";
    $("feedback").className = "";
    $("bar").style.width = `${(state.i / QUESTIONS.length) * 100}%`;
    show("quiz");
    $("answer").focus();
  }

  function route() {
    if (state.done) return showDone();
    if (state.i >= QUESTIONS.length) return show("idscreen");
    if (state.i > 0 || state.started) return renderQuestion();
    show("intro");
  }

  $("start").onclick = () => { state.started = true; save(); renderQuestion(); };

  $("qform").onsubmit = async e => {
    e.preventDefault();
    const q = QUESTIONS[state.i];
    const raw = $("answer").value;
    if (!raw.trim()) return;
    const fb = $("feedback");
    const n = normalise(q.type, raw);
    if (n.error) { fb.textContent = n.error; fb.className = "bad"; return; }
    const ok = (await sha256(`${SALT}|q${state.i + 1}|${n.value}`)) === q.hash;
    if (!ok) {
      state.tries++; save();
      fb.textContent = "Not quite. " + q.hint;
      fb.className = "bad";
      $("answer").classList.remove("shake"); void $("answer").offsetWidth; $("answer").classList.add("shake");
      return;
    }
    state.answers[state.i] = n.value;
    state.i++; save();
    fb.textContent = "Correct!"; fb.className = "ok";
    $("bar").style.width = `${(state.i / QUESTIONS.length) * 100}%`;
    setTimeout(route, 600);
  };

  $("idform").onsubmit = async e => {
    e.preventDefault();
    const sid = $("sid").value.replace(/\D/g, "");
    const fb = $("idfeedback");
    if (sid.length !== 10) { fb.textContent = "A student ID has 10 digits."; fb.className = "bad"; return; }
    const btn = e.submitter || document.querySelector("#idform button");
    btn.disabled = true;
    const code = await finishCode(sid, state.answers);
    const cfg = window.QUEST_CONFIG || {};
    let saved = false;
    if (cfg.formAction) {
      try {
        const body = new URLSearchParams({ [cfg.fieldId]: sid, [cfg.fieldCode]: code });
        await fetch(cfg.formAction, { method: "POST", mode: "no-cors", body });
        saved = true;
      } catch (err) { saved = false; }
    }
    state.done = { sid, code, saved }; save();
    btn.disabled = false;
    showDone();
  };

  function showDone() {
    const d = state.done;
    document.querySelector("#done h2").textContent = d.saved ? "You're on the list ✅" : "All done ✅";
    $("donemsg").textContent = d.saved
      ? `Saved for student ID ${d.sid}. Dr. Napat will announce the winners in class.`
      : `We couldn't save your ID (${d.sid}) automatically. Screenshot your code below and show it to Dr. Napat in class.`;
    $("code").textContent = d.code;
    $("fallback").hidden = d.saved;
    show("done");
  }

  $("again").onclick = e => { e.preventDefault(); delete state.done; save(); $("sid").value = ""; show("idscreen"); };

  route();
})();

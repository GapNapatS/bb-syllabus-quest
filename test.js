const q = require("./quest.js");
const crypto = require("crypto");
globalThis.crypto ??= crypto.webcrypto;
let fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fail++; console.log(ok ? "PASS" : "FAIL", name, "→", JSON.stringify(got)); };
const dates = ["5 January 2027","January 5, 2027","05/01/2027","5/1/2027","5 Jan 2027","Tuesday 5 January 2027, 08:00","5th January 2027","2027-01-05","5 มกราคม 2570","5 ม.ค. 2570","วันอังคารที่ 5 มกราคม 2570","05-01-2027","5-1-27","5 january 2570"];
for (const d of dates) eq("date " + d, q.normDate(d).value, "2027-01-05");
eq("no year", !!q.normDate("5 January").error, true);
eq("no year numeric", !!q.normDate("5/1").error, true);
eq("US order", q.normDate("01/13/2027").value, "2027-01-13");

const nums = [["7","7"],["best 7","7"],["2,500","2500"],["2500 words","2500"],["2 500","2500"],["two A4 sheets","2"],["2 A4 sheets","2"],["15 minutes","15"],["six","6"],["24 hrs","24"],["15%","15"]];
for (const [i,w] of nums) eq("num " + i, q.normNumber(i).value, w);
(async () => {
  const ans = require("./checker/answers.local.json").answers;
  for (let i = 0; i < 8; i++) eq("hash q" + (i+1), await q.sha256(`${q.SALT}|q${i+1}|${ans[i]}`), q.QUESTIONS[i].hash);
  const c = await q.finishCode("6912345678", ans);
  eq("code format", /^BB-[2-9A-HJKMNP-Z]{6}$/.test(c), true);
  eq("code stable", await q.finishCode("6912345678", ans), c);
  eq("code differs by id", (await q.finishCode("6912345679", ans)) !== c, true);
  console.log(fail ? `${fail} FAILED` : "ALL PASS");
})();

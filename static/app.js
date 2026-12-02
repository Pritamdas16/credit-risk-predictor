const API_URL = "/predict"; // same origin; change to a full URL if the UI is hosted elsewhere
const $ = (id) => document.getElementById(id);
const form = $("form"), needle = $("needle"), cut = $("cut");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const angle = (p) => -90 + Math.min(Math.max(p, 0), 1) * 180;
const setNeedle = (p) => (needle.style.transform = `rotate(${angle(p)}deg)`);

// Loan as a share of income, kept in sync as the person types
function share() {
  const inc = parseFloat(form.person_income.value), amt = parseFloat(form.loan_amnt.value);
  const v = inc > 0 && amt >= 0 ? amt / inc : 0;
  $("pct").textContent = (v * 100).toFixed(1) + "%";
  return Math.round(v * 100) / 100;
}
form.addEventListener("input", share);
share();

// One opening moment: the needle sweeps across the dial, then rests at zero
if (!reduce) {
  setTimeout(() => setNeedle(1), 250);
  setTimeout(() => setNeedle(0), 1100);
}

function countUp(el, to) {
  if (reduce) { el.textContent = to.toFixed(1); return; }
  const t0 = performance.now(), dur = 1200;
  const tick = (t) => {
    const k = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
    el.textContent = (to * e).toFixed(1);
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function showError(msg) { const e = $("err"); e.textContent = msg; e.hidden = !msg; }

function readPayload() {
  const f = new FormData(form), int = (k) => parseInt(f.get(k), 10), num = (k) => parseFloat(f.get(k));
  return {
    person_age: int("person_age"),
    person_income: int("person_income"),
    person_home_ownership: f.get("person_home_ownership"),
    person_emp_length: num("person_emp_length"),
    loan_intent: f.get("loan_intent"),
    loan_grade: f.get("loan_grade"),
    loan_amnt: int("loan_amnt"),
    loan_int_rate: num("loan_int_rate"),
    loan_percent_income: share(),
    cb_person_default_on_file: f.get("cb_person_default_on_file"),
    cb_person_cred_hist_length: int("cb_person_cred_hist_length"),
  };
}

function render(r) {
  const p = r.default_probability, t = r.threshold, high = r.default_prediction === 1;
  const v = $("verdict");
  v.className = "verdict " + (high ? "high" : "low");
  $("zLow").style.strokeDasharray = `${t * 100} 100`;
  $("zHigh").style.strokeDasharray = `${(1 - t) * 100} 100`;
  $("zHigh").style.strokeDashoffset = -t * 100;
  cut.style.transform = `rotate(${angle(t)}deg)`;
  cut.style.opacity = 1;
  setNeedle(p);
  countUp($("prob"), p * 100);
  $("label").textContent = high ? "High risk" : "Low risk";
  $("note").textContent = high
    ? `Above the ${(t * 100).toFixed(1)}% cutoff. This loan is likely to be flagged for review.`
    : `Below the ${(t * 100).toFixed(1)}% cutoff. This applicant looks likely to repay.`;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  showError("");
  const bad = [...form.querySelectorAll("input[type=number]")].filter((i) => {
    const ok = i.value !== "" && i.checkValidity();
    i.classList.toggle("bad", !ok);
    return !ok;
  });
  if (bad.length) return showError("Check the highlighted fields. Each needs a valid number.");

  const btn = $("go");
  btn.disabled = true; btn.classList.add("loading");
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(readPayload()),
    });
    if (!res.ok) throw new Error(res.status === 422 ? "The server rejected one of the values." : `Server error (${res.status}).`);
    render(await res.json());
  } catch (err) {
    showError(err.message.includes("Failed to fetch") ? "Can't reach the server. If it was idle, wait a minute and try again." : err.message);
  } finally {
    btn.disabled = false; btn.classList.remove("loading");
  }
});
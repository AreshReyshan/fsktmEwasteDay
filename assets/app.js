/* ─────────────────────────────────────────────────────────────
   PlugOff — e-waste awareness quiz
   No database, no tracking: everything runs in the browser.
   ───────────────────────────────────────────────────────────── */

const CONFIG = {
  questionsPerRound: 5,   // how many questions each visitor sees
  passMark: 4,            // correct answers needed to win a prize
  prizePrefix: "PLG",
  timeLimitSeconds: 0     // 0 = untimed
};

/* ── the 10-question bank ─────────────────────────────────────
   a = correct option, d = distractors (shuffled every round)
   ──────────────────────────────────────────────────────────── */
const QUESTION_BANK = [
  {
    q: "Which of these counts as e-waste?",
    a: "A tangled charger you never use anymore",
    d: ["A stack of old newspapers", "An empty glass bottle", "A worn-out cotton T-shirt"],
    fact: "E-waste is anything with a plug, a battery or a circuit board that has reached the end of its life — cables, chargers, mice, phones, power banks."
  },
  {
    q: "Your charger has stopped working. Where should it go?",
    a: "An e-waste drop-off like this booth",
    d: [
      "The general rubbish bin — it's small",
      "The paper and plastic recycling bin",
      "Buried in a plant pot so the copper 'feeds' the soil"
    ],
    fact: "Small e-waste is the most commonly mis-binned. The copper and plastic inside are recoverable, but only if it reaches a proper e-waste channel."
  },
  {
    q: "Which toxic metal is common in older electronics and harms the developing brain?",
    a: "Lead",
    d: ["Calcium", "Sodium", "Iron"],
    fact: "Lead, mercury and cadmium hide in old solder, screens and batteries. In a landfill they leach into soil and groundwater."
  },
  {
    q: "Before handing over an old phone, what should you do first?",
    a: "Back it up, then factory reset and remove your accounts",
    d: ["Nothing — the recycler wipes it for you", "Remove the screen protector", "Charge it to 100%"],
    fact: "Your data is the real e-waste risk in your pocket. Back up, sign out, then wipe — don't make a stranger guess."
  },
  {
    q: "Why is e-waste in a normal rubbish bin a problem?",
    a: "Toxics leach into soil and water, and the metals are lost for good",
    d: [
      "It makes the bin heavier to lift",
      "It only matters for whole computers",
      "It smells bad in the lorry"
    ],
    fact: "One cracked screen or swollen battery doesn't vanish — it slowly releases heavy metals while recoverable copper, gold and aluminium go to landfill."
  },
  {
    q: "Which habit reduces e-waste the most?",
    a: "Repairing or keeping the device you already own",
    d: [
      "Buying the newest model every year",
      "Keeping broken gadgets 'just in case'",
      "Buying a spare charger for every room"
    ],
    fact: "The greenest device is the one already in your hand. Repair it, resell it, or pass it on before you think about recycling it."
  },
  {
    q: "Old circuit boards contain small amounts of which valuable metal?",
    a: "Gold",
    d: ["Chalk", "Salt", "Sand"],
    fact: "A tonne of circuit boards holds more gold than a tonne of ore — which is why informal burning for it is so toxic, and why formal recycling matters."
  },
  {
    q: "How is e-waste officially classified in Malaysia?",
    a: "Scheduled (hazardous) waste under the Department of Environment",
    d: ["Ordinary household waste", "Green garden waste", "Construction debris"],
    fact: "E-waste has been listed as scheduled waste since 2005, so only licensed collectors and facilities may handle it."
  },
  {
    q: "Which item is outside the scope of this drop-off?",
    a: "A broken refrigerator",
    d: ["Dead AA batteries", "A snapped USB cable", "An old keyboard"],
    fact: "PlugOff takes small to medium peripherals only. Large appliances need a licensed bulky-waste collection — not a foyer booth."
  },
  {
    q: "Roughly how much of the world's e-waste is collected and properly recycled?",
    a: "About 1 in 5",
    d: ["About half", "About 3 in 4", "Nearly all of it"],
    fact: "Global e-waste monitors put formal recycling at roughly 22% — so about four in five devices are dumped, hoarded or handled informally."
  }
];

/* ── tiny helpers ── */
const $ = (sel) => document.querySelector(sel);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const LETTERS = ["A", "B", "C", "D"];

/* ── state ── */
const state = {
  round: [],
  index: 0,
  correct: 0,
  answers: [],
  locked: false,
  score: 0,
  prizeWon: false
};

/* ── screen switching ── */
const screens = {
  intro: $("#screen-intro"),
  quiz: $("#screen-quiz"),
  result: $("#screen-result")
};
function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle("is-active", key === name);
  });
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}

/* ── build a round: 5 random questions, options shuffled ── */
function buildRound() {
  const picked = shuffle(QUESTION_BANK).slice(0, CONFIG.questionsPerRound);
  return picked.map((item) => {
    const options = shuffle([{ text: item.a, correct: true }, ...item.d.map((t) => ({ text: t, correct: false }))]);
    return { q: item.q, fact: item.fact, options, correctText: item.a };
  });
}

/* ── render one question ── */
function renderQuestion() {
  const item = state.round[state.index];
  state.locked = false;

  const card = $("#qcard");
  card.classList.remove("enter");
  void card.offsetWidth; // restart the entrance animation
  card.classList.add("enter");

  $("#q-counter").textContent = `Question ${state.index + 1} of ${state.round.length}`;
  $("#q-tag").textContent = `E-waste check · ${state.index + 1}/${state.round.length}`;
  $("#q-text").textContent = item.q;

  const list = $("#options");
  list.innerHTML = "";
  item.options.forEach((opt, i) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    btn.dataset.index = String(i);
    btn.innerHTML = `
      <span class="option-key" aria-hidden="true">${LETTERS[i]}</span>
      <span class="option-text">${opt.text}</span>
      <span class="option-mark" aria-hidden="true"></span>`;
    btn.addEventListener("click", () => answer(i));
    li.appendChild(btn);
    list.appendChild(li);
  });

  const fb = $("#feedback");
  fb.hidden = true;
  fb.classList.remove("is-bad");
  $("#feedback-title").textContent = "";
  $("#feedback-body").textContent = "";
  $("#btn-next").hidden = true;

  updateProgress();
  updateScoreChip();
}

function updateProgress() {
  const total = state.round.length;
  const pct = Math.round(((state.index + (state.locked ? 1 : 0)) / total) * 100);
  $("#progress-fill").style.width = `${pct}%`;
  $("#progress-bar").setAttribute("aria-valuenow", String(pct));
}

function updateScoreChip(bump = false) {
  const chip = $("#score-chip");
  chip.textContent = `${state.correct} correct`;
  chip.setAttribute("aria-label", `${state.correct} correct answers so far`);
  if (bump && !reduceMotion) {
    chip.classList.add("bump");
    setTimeout(() => chip.classList.remove("bump"), 500);
  }
}

/* ── answering ── */
function answer(choiceIndex) {
  if (state.locked) return;
  state.locked = true;

  const item = state.round[state.index];
  const buttons = [...document.querySelectorAll(".option")];
  const chosen = item.options[choiceIndex];
  const isRight = chosen.correct;

  buttons.forEach((btn, i) => {
    btn.classList.add("is-locked");
    const opt = item.options[i];
    if (opt.correct) {
      btn.classList.add("is-correct");
      btn.querySelector(".option-mark").textContent = "✓";
    } else if (i === choiceIndex) {
      btn.classList.add("is-wrong");
      btn.querySelector(".option-mark").textContent = "✕";
    } else {
      btn.classList.add("is-dim");
    }
  });

  if (isRight) {
    state.correct += 1;
    updateScoreChip(true);
    burstAt(buttons[choiceIndex], ["#38e5a0", "#c9f75a", "#e9f7f0"]);
  }

  state.answers.push({ question: item.q, chosen: chosen.text, correct: item.correctText, isRight });

  const fb = $("#feedback");
  fb.hidden = false;
  fb.classList.toggle("is-bad", !isRight);
  $("#feedback-title").textContent = isRight ? "Correct — that one counts." : `Not quite. Answer: ${item.correctText}`;
  $("#feedback-body").textContent = item.fact;

  const next = $("#btn-next");
  next.hidden = false;
  $("#btn-next-label").textContent = state.index + 1 === state.round.length ? "See my result" : "Next question";
  updateProgress();

  if (!reduceMotion) next.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function nextQuestion() {
  if (!state.locked) return;
  if (state.index + 1 < state.round.length) {
    state.index += 1;
    renderQuestion();
    const first = document.querySelector(".option");
    if (first) first.focus({ preventScroll: true });
  } else {
    finish();
  }
}

/* ── finish + result ── */
function finish() {
  showScreen("result");
  const total = state.round.length;
  const score = state.correct;

  const ring = $("#ring-fill");
  const circumference = 2 * Math.PI * 60;
  ring.style.strokeDasharray = String(circumference);
  ring.style.strokeDashoffset = String(circumference);
  ring.classList.toggle("is-low", score < CONFIG.passMark);

  const scoreEl = $("#ring-score");
  scoreEl.textContent = "0";
  requestAnimationFrame(() => {
    ring.style.strokeDashoffset = String(circumference * (1 - score / total));
  });

  // count-up
  const duration = reduceMotion ? 0 : 900;
  const start = performance.now();
  (function tick(now) {
    const t = duration === 0 ? 1 : Math.min((now - start) / duration, 1);
    scoreEl.textContent = String(Math.round(score * (1 - Math.pow(1 - t, 2))));
    if (t < 1) requestAnimationFrame(tick);
  })(performance.now());

  const copy = resultCopy(score, total);
  $("#result-eyebrow").textContent = copy.eyebrow;
  $("#result-title").textContent = copy.title;
  $("#result-body").textContent = copy.body;

  const won = score >= CONFIG.passMark;
  state.prizeWon = won;
  const prize = $("#prize");
  prize.hidden = !won;
  if (won) {
    $("#claim-code").textContent = makeCode(score);
    $("#prize-note").textContent = score === total
      ? "Perfect round. One prize per person — the booth team checks each code once."
      : "One prize per person — the booth team checks each code once.";
  }

  // review list
  const review = $("#review");
  review.innerHTML = "";
  review.hidden = true;
  $("#btn-review").setAttribute("aria-expanded", "false");
  state.answers.forEach((a) => {
    const div = document.createElement("div");
    div.className = "review-item";
    div.innerHTML = `
      <p class="review-q">${a.question}</p>
      <p class="review-a">
        <span class="${a.isRight ? "ok" : "no"}">${a.isRight ? "✓ You said" : "✕ You said"}</span>
        ${escapeHtml(a.chosen)}${a.isRight ? "" : ` — correct: <span class="ok">${escapeHtml(a.correct)}</span>`}
      </p>`;
    review.appendChild(div);
  });

  if (won && !reduceMotion) fireConfetti();
}

function resultCopy(score, total) {
  if (score === total) {
    return {
      eyebrow: "Perfect score",
      title: "Recycling legend.",
      body: "Five out of five. You already know where e-waste belongs — so tell the next person who bins a charger. Your prize code is below."
    };
  }
  if (score >= CONFIG.passMark) {
    return {
      eyebrow: "Prize unlocked",
      title: "You've earned it.",
      body: `${score} of ${total} correct. Solid instincts — keep the one you missed in mind, and grab your prize at the booth.`
    };
  }
  if (score === CONFIG.passMark - 1) {
    return {
      eyebrow: "So close",
      title: "One question short.",
      body: `${score} of ${total}. The good news: the answers above are the whole lesson. Play again — the questions reshuffle.`
    };
  }
  return {
    eyebrow: "Result",
    title: "Now you know more than most.",
    body: `${score} of ${total}. E-waste is the fastest-growing waste stream on earth, and most of it is small stuff like chargers. Have another go — new questions come up.`
  };
}

/* ── prize code (client-side, no database) ── */
function makeCode(score) {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no I, L, O, 0, 1
  const bytes = new Uint32Array(4);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 4; i++) bytes[i] = Math.floor(Math.random() * 4294967296);
  }
  let body = "";
  for (let i = 0; i < 4; i++) body += alphabet[bytes[i] % alphabet.length];
  const stamp = new Date();
  const dd = String(stamp.getDate()).padStart(2, "0");
  const hh = String(stamp.getHours()).padStart(2, "0");
  return `${CONFIG.prizePrefix}-${body}-${dd}${hh}-${score}`;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ── copy code ── */
async function copyCode() {
  const text = $("#claim-code").textContent;
  const btn = $("#btn-copy");
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const range = document.createRange();
    range.selectNodeContents($("#claim-code"));
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    document.execCommand("copy");
    sel.removeAllRanges();
  }
  const original = btn.textContent;
  btn.textContent = "Copied ✓";
  setTimeout(() => { btn.textContent = original; }, 1600);
}

/* ═════════════════════════════════════════════════════════════
   Ambient background: drifting circuit nodes + slow line icons
   ═════════════════════════════════════════════════════════════ */
(function ambient() {
  const canvas = $("#bg-canvas");
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  let nodes = [];
  let icons = [];
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  // pre-rendered glow sprites — shadowBlur per node per frame is far too slow
  function makeSprite(rgb) {
    const size = 64;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, `rgba(${rgb},0.95)`);
    grad.addColorStop(0.28, `rgba(${rgb},0.55)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }
  const sprites = {
    "56,229,160": makeSprite("56,229,160"),
    "201,247,90": makeSprite("201,247,90")
  };

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function seed() {
    const count = Math.round(Math.min(46, (w * h) / 26000));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -0.06 - Math.random() * 0.18,
      r: 0.8 + Math.random() * 1.7,
      hue: Math.random() > 0.65 ? "201,247,90" : "56,229,160",
      a: 0.18 + Math.random() * 0.42
    }));
    const types = ["battery", "plug", "chip", "cable"];
    icons = Array.from({ length: w < 700 ? 3 : 5 }, (_, i) => ({
      type: types[i % types.length],
      x: Math.random() * w,
      y: Math.random() * h,
      size: 26 + Math.random() * 34,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.0016,
      vy: -0.05 - Math.random() * 0.12,
      a: 0.07 + Math.random() * 0.07
    }));
  }

  function drawIcon(icon) {
    const s = icon.size;
    ctx.save();
    ctx.translate(icon.x, icon.y);
    ctx.rotate(icon.rot);
    ctx.strokeStyle = `rgba(180,255,220,${icon.a})`;
    ctx.lineWidth = 1.4;
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (icon.type === "battery") {
      ctx.roundRect(-s * 0.36, -s * 0.2, s * 0.62, s * 0.4, 4);
      ctx.rect(s * 0.26, -s * 0.07, s * 0.09, s * 0.14);
    } else if (icon.type === "plug") {
      ctx.roundRect(-s * 0.3, -s * 0.18, s * 0.4, s * 0.36, 5);
      ctx.moveTo(s * 0.1, -s * 0.06); ctx.lineTo(s * 0.34, -s * 0.06);
      ctx.moveTo(s * 0.1, s * 0.06); ctx.lineTo(s * 0.34, s * 0.06);
      ctx.moveTo(-s * 0.3, -s * 0.06); ctx.lineTo(s * 0.3, -s * 0.06);
    } else if (icon.type === "chip") {
      ctx.roundRect(-s * 0.26, -s * 0.26, s * 0.52, s * 0.52, 4);
      ctx.roundRect(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24, 2);
      for (let i = -1; i <= 1; i++) {
        ctx.moveTo(-s * 0.26, i * s * 0.12); ctx.lineTo(-s * 0.4, i * s * 0.12);
        ctx.moveTo(s * 0.26, i * s * 0.12); ctx.lineTo(s * 0.4, i * s * 0.12);
      }
    } else {
      ctx.moveTo(-s * 0.38, s * 0.18);
      ctx.bezierCurveTo(-s * 0.1, s * 0.34, s * 0.05, -s * 0.3, s * 0.4, -s * 0.1);
      ctx.moveTo(s * 0.4, -s * 0.1);
      ctx.lineTo(s * 0.28, -s * 0.14);
      ctx.moveTo(s * 0.4, -s * 0.1);
      ctx.lineTo(s * 0.36, 0.02);
    }
    ctx.stroke();
    ctx.restore();
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    // connecting lines
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < 130) {
          ctx.strokeStyle = `rgba(120,240,190,${(1 - dist / 130) * 0.09})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    nodes.forEach((n) => {
      n.x += n.vx + pointer.x * 0.35;
      n.y += n.vy + pointer.y * 0.35;
      if (n.y < -20) { n.y = h + 20; n.x = Math.random() * w; }
      if (n.x < -20) n.x = w + 20;
      if (n.x > w + 20) n.x = -20;

      const sprite = sprites[n.hue];
      const size = Math.max(10, n.r * 7);
      ctx.globalAlpha = n.a;
      ctx.drawImage(sprite, n.x - size / 2, n.y - size / 2, size, size);
      ctx.globalAlpha = 1;
    });

    icons.forEach((ic) => {
      ic.y += ic.vy;
      ic.rot += ic.spin;
      if (ic.y < -80) { ic.y = h + 80; ic.x = Math.random() * w; }
      drawIcon(ic);
    });

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    pointer.tx = (e.clientX / w - 0.5) * 2;
    pointer.ty = (e.clientY / h - 0.5) * 2;
  }, { passive: true });

  resize();
  if (reduceMotion) { frame(); } else { requestAnimationFrame(frame); }
})();

/* ═════════════════════════════════════════════════════════════
   Particle burst on a correct answer
   ═════════════════════════════════════════════════════════════ */
const fx = $("#fx-canvas");
const fctx = fx.getContext("2d");
let particles = [];
let fxRunning = false;

function sizeFx() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fx.width = Math.floor(window.innerWidth * dpr);
  fx.height = Math.floor(window.innerHeight * dpr);
  fx.style.width = window.innerWidth + "px";
  fx.style.height = window.innerHeight + "px";
  fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
sizeFx();
window.addEventListener("resize", sizeFx);

function runFx() {
  if (fxRunning) return;
  fxRunning = true;
  (function loop() {
    fctx.clearRect(0, 0, fx.width, fx.height);
    particles = particles.filter((p) => p.life > 0);
    particles.forEach((p) => {
      p.vy += p.g;
      p.vx *= 0.995;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= 1;
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      fctx.save();
      fctx.globalAlpha = alpha;
      fctx.translate(p.x, p.y);
      fctx.rotate(p.rot);
      fctx.fillStyle = p.color;
      if (p.shape === "rect") {
        fctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      } else {
        fctx.beginPath();
        fctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        fctx.fill();
      }
      fctx.restore();
    });
    if (particles.length) {
      requestAnimationFrame(loop);
    } else {
      fctx.clearRect(0, 0, fx.width, fx.height);
      fxRunning = false;
    }
  })();
}

function burstAt(el, colors) {
  if (reduceMotion || !el) return;
  const r = el.getBoundingClientRect();
  const cx = r.width * 0.14 + r.left;
  const cy = r.top + r.height / 2;
  for (let i = 0; i < 22; i++) {
    const ang = Math.random() * Math.PI * 2;
    const speed = 1.6 + Math.random() * 5.2;
    particles.push({
      x: cx, y: cy,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 1.4,
      g: 0.09,
      w: 2 + Math.random() * 4,
      h: 2 + Math.random() * 7,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.25,
      life: 34 + Math.random() * 26,
      maxLife: 60,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: Math.random() > 0.5 ? "rect" : "dot"
    });
  }
  runFx();
}

function fireConfetti() {
  const colors = ["#38e5a0", "#c9f75a", "#e9f7f0", "#ff6b4a", "#7defc2"];
  for (let i = 0; i < 170; i++) {
    particles.push({
      x: window.innerWidth * (0.15 + Math.random() * 0.7),
      y: -20 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 3.4,
      vy: 1 + Math.random() * 3.4,
      g: 0.12,
      w: 4 + Math.random() * 6,
      h: 6 + Math.random() * 10,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      life: 150 + Math.random() * 90,
      maxLife: 240,
      color: colors[Math.floor(Math.random() * colors.length)],
      shape: Math.random() > 0.3 ? "rect" : "dot"
    });
  }
  runFx();
}

/* ═════════════════════════════════════════════════════════════
   Wiring
   ═════════════════════════════════════════════════════════════ */
function startRound() {
  state.round = buildRound();
  state.index = 0;
  state.correct = 0;
  state.answers = [];
  state.locked = false;
  showScreen("quiz");
  renderQuestion();
}

$("#btn-start").addEventListener("click", startRound);
$("#btn-next").addEventListener("click", nextQuestion);
$("#btn-again").addEventListener("click", () => { showScreen("intro"); });
$("#btn-copy").addEventListener("click", copyCode);

$("#btn-review").addEventListener("click", (e) => {
  const review = $("#review");
  const open = review.hidden;
  review.hidden = !open;
  e.currentTarget.setAttribute("aria-expanded", String(open));
  e.currentTarget.textContent = open ? "Hide answers" : "Review answers";
});

document.addEventListener("keydown", (e) => {
  if (!$("#screen-quiz").classList.contains("is-active")) return;
  if (e.key >= "1" && e.key <= "4") {
    const btn = document.querySelectorAll(".option")[Number(e.key) - 1];
    if (btn && !state.locked) btn.click();
  } else if (e.key === "Enter" && state.locked) {
    e.preventDefault();
    nextQuestion();
  }
});

// warm up the first screen
updateScoreChip();

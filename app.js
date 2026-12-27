{
const $ = id => document.getElementById(id);
const ROUNDS = 10;

const TYPES = {
  glioma: {
    name: "Glioma",
    where: "Inside the brain tissue itself",
    look: "Grows from glial cells, the cells that support neurons. On a contrast scan it often has blurry, uneven edges because it spreads into healthy tissue. Fast-growing gliomas can show a bright ring around a darker, dead center.",
    tell: "Look for an irregular shape buried inside the brain, not touching the skull."
  },
  meningioma: {
    name: "Meningioma",
    where: "On the brain's outer lining",
    look: "Grows from the meninges, the protective layers between the brain and the skull. It usually lights up evenly and has smooth, rounded edges, with a broad flat side resting against the skull. Most are slow-growing and benign.",
    tell: "Look for a bright, round mass pressed against the edge of the brain."
  },
  pituitary: {
    name: "Pituitary tumor",
    where: "At the base of the brain, behind the eyes",
    look: "Grows in the pituitary gland, the small hormone gland that sits in a bony pocket called the sella turcica, right in the middle. It can press up on the optic chiasm, where the nerves from both eyes cross.",
    tell: "Look in the center, at the bottom of the brain, just below where the eye nerves meet."
  }
};

const CASES_DETECTIVE = [
  { s: "Maya, 52, keeps losing her balance and her hand shakes when she reaches for a cup. Her strength is normal.", a: "cerebellum", why: "The cerebellum coordinates movement and balance. Damage there makes movements clumsy and shaky even though the muscles are strong." },
  { s: "Leo, 44, has started bumping into door frames. He can't see things off to either side, and blood tests show his hormone levels are off.", a: "pituitary", why: "A pituitary tumor can press on the optic chiasm, where nerve fibers from the outer side of each eye's view cross. That causes tunnel vision on both sides, and the gland's hormones go out of balance." },
  { s: "Ana, 61, has healthy eyes, but part of her field of vision has gone dark on one side.", a: "occipital", why: "The occipital lobe at the back of the brain processes vision. Damage on one side causes loss of the opposite half of what you see, in both eyes." },
  { s: "Sam, 38, has become impulsive and rude, which isn't like him. He struggles to plan his day.", a: "frontal", why: "The frontal lobe, especially the prefrontal cortex, handles planning, judgement and self-control, so damage can change someone's personality." },
  { s: "Priya, 57, knows what she wants to say, but the words come out slow and broken. She understands everything said to her.", a: "frontal", why: "Broca's area, in the left frontal lobe, produces speech. Damage there causes halting speech while understanding stays intact." },
  { s: "Tom, 66, talks fluently, but his sentences make little sense and he can't follow what others say.", a: "temporal", why: "Wernicke's area, in the left temporal lobe, handles understanding language. Damage there gives fluent speech with confused meaning." },
  { s: "Grace, 49, can't form new memories. She forgets conversations from an hour ago but remembers her childhood.", a: "temporal", why: "The hippocampus, deep in the temporal lobe, turns new experiences into long-term memories. Old memories are stored elsewhere, so they survive." },
  { s: "Omar, 55, feels numb on his left side and has trouble telling where his left arm is without looking.", a: "parietal", why: "The parietal lobe processes touch and body position. Each side of the brain feels the opposite side of the body." },
  { s: "Elena, 63, has trouble swallowing, slurred speech, and doctors notice her breathing pattern is irregular.", a: "brainstem", why: "The brainstem connects the brain to the spinal cord and runs automatic functions such as breathing, heart rate and swallowing." },
  { s: "Ben, 47, suddenly has weakness in his right arm and leg.", a: "frontal", why: "The motor cortex, at the back of the frontal lobe, sends movement commands. The left side controls the right side of the body." }
];

const REGION = { frontal: "Frontal lobe", parietal: "Parietal lobe", occipital: "Occipital lobe", temporal: "Temporal lobe", cerebellum: "Cerebellum", brainstem: "Brainstem", pituitary: "Pituitary gland" };

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// geometry
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const segD = (x, y, [x1, y1], [x2, y2]) => { const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy; let t = L ? ((x - x1) * dx + (y - y1) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - x1 - t * dx, y - y1 - t * dy); };
const edgeD = (x, y, p) => { let d = Infinity; for (let i = 0; i < p.length; i++) d = Math.min(d, segD(x, y, p[i], p[(i + 1) % p.length])); return d; };

let cases = [];
let S = null; // game state
let D = null; // detective state

function newGame() {
  const by = t => shuffle(cases.filter(c => c.type === t));
  const g = by("glioma"), m = by("meningioma"), p = by("pituitary");
  const pick = [...g.slice(0, 3), ...m.slice(0, 3), ...p.slice(0, 3)];
  const rest = shuffle([...g.slice(3), ...m.slice(3), ...p.slice(3)]);
  const order = shuffle([...pick, ...rest.slice(0, ROUNDS - pick.length)]).map(c => c.id);
  S = { order, i: 0, pts: 0, hits: 0, typeOk: 0, phase: "mark", mark: null, guess: null, hint: false, log: [] };
  $("end").classList.remove("show");
  drawRound();
}

const cur = () => cases.find(c => c.id === S.order[S.i]);

function drawRound() {
  const c = cur();
  $("scan").src = c.img;
  $("diff").textContent = `Scan ${S.i + 1} · ${c.level}`;
  $("round").textContent = `${S.i + 1}/${S.order.length}`;
  $("pts").textContent = S.pts;
  $("hits").textContent = S.hits;
  $("prog").style.width = (S.i / S.order.length * 100) + "%";
  $("viewer").classList.toggle("locked", S.phase === "reveal");
  drawOverlay();
  S.phase === "reveal" ? drawReveal() : drawAsk();
}

function drawOverlay() {
  const c = cur();
  let h = "";
  if (S.hint && S.phase !== "reveal") h += `<circle cx="${c.cx}" cy="${c.cy}" r="120" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="3" stroke-dasharray="10 8"/>`;
  const outline = `<polygon points="${c.poly.map(p => p.join(",")).join(" ")}" fill="#ffd23f" fill-opacity=".22" stroke="#ffd23f" stroke-width="3" stroke-linejoin="round"/>`;
  if (S.mark) {
    const { x, y } = S.mark;
    // after the reveal the mark shrinks to a dot so the outline stays visible
    h += S.phase === "reveal"
      ? `<path d="M${x - 30},${y}h16M${x + 14},${y}h16M${x},${y - 30}v16M${x},${y + 14}v16" stroke="#6fd3ff" stroke-width="3" stroke-linecap="round"/>${outline}<circle cx="${x}" cy="${y}" r="4.5" fill="#6fd3ff" stroke="#000" stroke-width="1.5"/>`
      : `<circle cx="${x}" cy="${y}" r="14" fill="none" stroke="#6fd3ff" stroke-width="4"/><path d="M${x - 24},${y}h14M${x + 10},${y}h14M${x},${y - 24}v14M${x},${y + 10}v14" stroke="#6fd3ff" stroke-width="4" stroke-linecap="round"/>`;
  } else if (S.phase === "reveal") h += outline;
  $("ov").innerHTML = h;
}

function drawAsk() {
  const ready = S.mark && S.guess;
  $("panel").innerHTML = `
    <h3>${S.mark ? "Now, what type is it?" : "Click where you think the tumor is"}</h3>
    <p>${S.mark ? "Click the scan again to move your mark." : "Bright areas on this kind of scan show where a contrast dye has collected. Tumors often soak it up."}</p>
    <div class="choices">${Object.entries(TYPES).map(([k, t]) => `<button data-t="${k}" class="${S.guess === k ? "on" : ""}" aria-pressed="${S.guess === k}">${t.name}</button>`).join("")}</div>
    <div class="choices">
      <button class="go" id="check" ${ready ? "" : "disabled"}>Check answer</button>
      <button id="hint" ${S.hint ? "disabled" : ""}>${S.hint ? "Hint shown" : "Hint (−25)"}</button>
    </div>`;
  $("panel").querySelectorAll("[data-t]").forEach(b => b.onclick = () => { S.guess = b.dataset.t; save(); drawAsk(); });
  $("check").onclick = check;
  $("hint").onclick = () => { S.hint = true; save(); drawOverlay(); drawAsk(); };
}

function check() {
  const c = cur(), { x, y } = S.mark;
  const inside = inPoly(x, y, c.poly);
  const d = inside ? 0 : edgeD(x, y, c.poly);
  const loc = inside ? 100 : d < 30 ? 50 : 0;
  const typ = S.guess === c.type ? 50 : 0;
  const gained = Math.max(0, loc + typ - (S.hint ? 25 : 0));
  S.pts += gained;
  if (inside) S.hits++;
  if (typ) S.typeOk++;
  S.log.push({ id: c.id, type: c.type, guess: S.guess, loc, gained });
  S.last = { inside, d: Math.round(d * 0.49), loc, typ, gained };
  S.phase = "reveal";
  save();
  drawRound();
}

function drawReveal() {
  const c = cur(), r = S.last, t = TYPES[c.type];
  const locText = r.inside ? "Direct hit. Your mark is inside the tumor." : r.loc ? `Close. You were about ${r.d} mm from the edge.` : `Missed by about ${r.d} mm.`;
  const last = S.i === S.order.length - 1;
  $("panel").innerHTML = `
    <div class="result">
      <div class="big ${r.gained >= 100 ? "good" : r.gained ? "" : "bad"}">+${r.gained} points</div>
      <div class="${r.inside ? "good" : r.loc ? "" : "bad"}">${locText}</div>
      <div class="${r.typ ? "good" : "bad"}">${r.typ ? "Right type" : `Not quite. You said ${TYPES[S.guess].name.toLowerCase()}`}: this is a <b>${t.name.toLowerCase()}</b>.</div>
      <div class="keyrow"><span><i style="background:var(--true)"></i>Radiologist's outline</span><span><i style="background:var(--you)"></i>Your mark</span></div>
    </div>
    <div class="learn"><h3>${t.name}: ${t.where.toLowerCase()}</h3><p>${t.look}</p></div>
    <div class="choices"><button class="go" id="next">${last ? "See my results" : "Next scan"}</button></div>`;
  $("next").onclick = next;
}

function next() {
  if (S.i === S.order.length - 1) { S.phase = "done"; save(); return showEnd(); }
  S.i++; S.phase = "mark"; S.mark = null; S.guess = null; S.hint = false;
  save(); drawRound();
}

function showEnd() {
  const n = S.order.length;
  const per = Object.keys(TYPES).map(k => {
    const rows = S.log.filter(l => l.type === k);
    return `<div>${TYPES[k].name}: ${rows.filter(l => l.guess === k).length} of ${rows.length} named correctly</div>`;
  }).join("");
  $("prog").style.width = "100%";
  $("endcard").innerHTML = `
    <h2>${S.pts} points</h2>
    <p>You found ${S.hits} of ${n} tumors with a direct hit, and named ${S.typeOk} of ${n} correctly.</p>
    <div class="keyrow" style="display:grid;gap:4px;font-size:16px;color:var(--ink)">${per}</div>
    <p>Radiologists train for years to read scans like these. Next, try matching symptoms to brain regions in Symptom Detective.</p>
    <div class="choices"><button class="go" id="again">Play again</button><button id="todet">Symptom Detective</button></div>`;
  $("end").classList.add("show");
  $("again").onclick = newGame;
  $("todet").onclick = () => { $("end").classList.remove("show"); $("detective").scrollIntoView({ behavior: "smooth" }); };
}

$("viewer").addEventListener("click", e => {
  if (!S || S.phase !== "mark") return;
  const r = $("viewer").getBoundingClientRect();
  S.mark = { x: Math.round((e.clientX - r.left) / r.width * 512), y: Math.round((e.clientY - r.top) / r.height * 512) };
  save(); drawOverlay(); drawAsk();
});

// Symptom Detective
function newDetective() { D = { order: shuffle(CASES_DETECTIVE.map((_, i) => i)), i: 0, ok: 0, picked: null }; drawDet(); }

function drawDet() {
  const q = CASES_DETECTIVE[D.order[D.i]];
  $("dq").textContent = `${D.i + 1}/${D.order.length}`;
  $("dpts").textContent = D.ok;
  document.querySelectorAll("#brain .lobe").forEach(l => l.classList.remove("right", "wrong"));
  if (D.picked == null) {
    $("dpanel").innerHTML = `<h3>The patient</h3><p>${q.s}</p><p style="color:var(--dim)">Click the part of the brain you think the tumor is affecting.</p>`;
    return;
  }
  const right = D.picked === q.a;
  document.querySelector(`#brain [data-r="${q.a}"]`).classList.add("right");
  if (!right) document.querySelector(`#brain [data-r="${D.picked}"]`).classList.add("wrong");
  const last = D.i === D.order.length - 1;
  $("dpanel").innerHTML = `<h3 class="${right ? "good" : "bad"}">${right ? "Correct" : `Not the ${REGION[D.picked].toLowerCase()}`}: it's the ${REGION[q.a].toLowerCase()}</h3>
    <p>${q.why}</p>
    <div class="choices"><button class="go" id="dnext">${last ? `Done: ${D.ok} of ${D.order.length}. Play again` : "Next patient"}</button></div>`;
  $("dnext").onclick = () => { if (last) return newDetective(); D.i++; D.picked = null; drawDet(); };
}

document.querySelectorAll("#brain .lobe").forEach(l => {
  const pick = () => { if (!D || D.picked != null) return; D.picked = l.dataset.r; if (D.picked === CASES_DETECTIVE[D.order[D.i]].a) D.ok++; drawDet(); };
  l.addEventListener("click", pick);
  l.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
  l.setAttribute("role", "button");
  l.setAttribute("aria-label", REGION[l.dataset.r]);
});

// Tumor guide
$("guide").innerHTML = Object.values(TYPES).map(t => `<div class="card"><h3>${t.name}</h3><p><b>${t.where}.</b> ${t.look}</p><p style="color:var(--true)">${t.tell}</p></div>`).join("");

// keep the game through page reloads in the Claude viewer
const hot = window.claude?.hot;
function save() { /* snapshot is pulled lazily */ }
hot?.snapshot?.(() => ({ S }));

function start(data) {
  fetch("cases.json").then(r => r.json()).then(list => {
    cases = list;
    const s = data && data.S;
    if (s && s.order && s.order.every(id => cases.some(c => c.id === id))) { S = s; if (S.phase === "done") { drawRound(); showEnd(); } else drawRound(); }
    else newGame();
  }).catch(() => { $("panel").innerHTML = "<h3>Couldn't load the scans</h3><p>Open this page from a web server (such as GitHub Pages) rather than as a local file.</p>"; });
  newDetective();
}
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}

"use strict";

const STORAGE_KEY = "vm2026-scramble-round-v1";
const HOLE_COUNT = 18;
const DEFAULT_PAR = 4;
const MIN_DRIVES_PER_PLAYER = 2;

const els = {
  setupScreen: document.getElementById("setup-screen"),
  roundScreen: document.getElementById("round-screen"),
  setupForm: document.getElementById("setup-form"),
  holesList: document.getElementById("holes-list"),
  statStrokes: document.getElementById("stat-strokes"),
  statPar: document.getElementById("stat-par"),
  statScore: document.getElementById("stat-score"),
  driverTally: document.getElementById("driver-tally"),
  menuBtn: document.getElementById("menu-btn"),
  menuSheet: document.getElementById("menu-sheet"),
  editPlayersBtn: document.getElementById("edit-players-btn"),
  newRoundBtn: document.getElementById("new-round-btn"),
  holeSheet: document.getElementById("hole-sheet"),
  holeSheetTitle: document.getElementById("hole-sheet-title"),
  parSegmented: document.getElementById("par-segmented"),
  driverGrid: document.getElementById("driver-grid"),
  strokesValue: document.getElementById("strokes-value"),
  strokesMinus: document.getElementById("strokes-minus"),
  strokesPlus: document.getElementById("strokes-plus"),
  holeClearBtn: document.getElementById("hole-clear-btn"),
  holeSaveBtn: document.getElementById("hole-save-btn"),
  toast: document.getElementById("toast"),
};

let state = null;
let editingHoleIndex = null;
let toastTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.players) || !Array.isArray(parsed.holes)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function makeFreshRound(players) {
  return {
    players,
    holes: Array.from({ length: HOLE_COUNT }, (_, i) => ({
      number: i + 1,
      par: DEFAULT_PAR,
      driver: null,
      strokes: null,
    })),
  };
}

function scoreLabel(diff) {
  if (diff === 0) return "E";
  return diff > 0 ? `+${diff}` : `${diff}`;
}

function scoreClass(diff) {
  if (diff < 0) return "score-under";
  if (diff > 0) return "score-over";
  return "score-even";
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 1800);
}

function openSheet(sheet) {
  sheet.classList.remove("hidden");
}

function closeSheet(sheet) {
  sheet.classList.add("hidden");
}

document.querySelectorAll("[data-sheet]").forEach((backdrop) => {
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeSheet(backdrop);
  });
});

document.querySelectorAll("[data-close-sheet]").forEach((btn) => {
  btn.addEventListener("click", () => closeSheet(btn.closest(".sheet-backdrop")));
});

els.menuBtn.addEventListener("click", () => openSheet(els.menuSheet));

els.editPlayersBtn.addEventListener("click", () => {
  closeSheet(els.menuSheet);
  renderSetupForm(state.players);
  showScreen("setup");
});

els.newRoundBtn.addEventListener("click", () => {
  closeSheet(els.menuSheet);
  if (!confirm("Starte en helt ny runde? Nåværende scorekort blir slettet.")) return;
  localStorage.removeItem(STORAGE_KEY);
  state = null;
  renderSetupForm(["", "", "", ""]);
  showScreen("setup");
});

function renderSetupForm(players) {
  const inputs = els.setupForm.querySelectorAll("input");
  inputs.forEach((input, i) => {
    input.value = players[i] || "";
  });
}

els.setupForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(els.setupForm);
  const players = [0, 1, 2, 3].map((i) => (data.get(`p${i}`) || "").toString().trim().slice(0, 24));
  if (players.some((p) => !p)) return;

  if (state && Array.isArray(state.holes)) {
    state.players = players;
  } else {
    state = makeFreshRound(players);
  }
  saveState();
  showScreen("round");
  renderRound();
});

function showScreen(name) {
  els.setupScreen.classList.toggle("hidden", name !== "setup");
  els.roundScreen.classList.toggle("hidden", name !== "round");
}

function driveCounts() {
  const counts = [0, 0, 0, 0];
  for (const hole of state.holes) {
    if (hole.driver !== null && hole.driver >= 0 && hole.driver < 4) counts[hole.driver] += 1;
  }
  return counts;
}

function renderSummary() {
  const played = state.holes.filter((h) => h.strokes !== null);
  const totalStrokes = played.reduce((sum, h) => sum + h.strokes, 0);
  const totalPar = played.reduce((sum, h) => sum + h.par, 0);
  const diff = totalStrokes - totalPar;

  els.statStrokes.textContent = played.length ? String(totalStrokes) : "0";
  els.statPar.textContent = played.length ? String(totalPar) : "0";
  els.statScore.textContent = played.length ? scoreLabel(diff) : "E";
  els.statScore.classList.remove("score-under", "score-over", "score-even");
  els.statScore.classList.add(played.length ? scoreClass(diff) : "score-even");

  const counts = driveCounts();
  const allPlayed = played.length === HOLE_COUNT;
  els.driverTally.innerHTML = "";
  state.players.forEach((name, i) => {
    const chip = document.createElement("div");
    const low = counts[i] < MIN_DRIVES_PER_PLAYER;
    chip.className = "driver-chip " + (low ? "driver-chip--low" : "driver-chip--ok");
    chip.innerHTML = `<span class="driver-chip__name">${escapeHtml(name)}</span><span class="driver-chip__count">${counts[i]}</span>`;
    els.driverTally.appendChild(chip);
  });

  if (allPlayed) {
    const shortPlayers = state.players.filter((_, i) => counts[i] < MIN_DRIVES_PER_PLAYER);
    if (shortPlayers.length) {
      showToast(`Runde ferdig — ${shortPlayers.join(", ")} har under ${MIN_DRIVES_PER_PLAYER} tellende utslag`);
    }
  }
}

function renderHolesList() {
  els.holesList.innerHTML = "";
  state.holes.forEach((hole, i) => {
    const li = document.createElement("li");
    const filled = hole.strokes !== null;
    const diff = filled ? hole.strokes - hole.par : 0;

    const driverName = hole.driver !== null ? state.players[hole.driver] : null;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hole-row" + (filled ? " hole-row--filled" : "");
    btn.innerHTML = `
      <span class="hole-row__num">${hole.number}</span>
      <span class="hole-row__mid">
        <span class="hole-row__driver ${driverName ? "" : "placeholder"}">${driverName ? escapeHtml(driverName) : "Ingen utslag valgt"}</span>
        <span class="hole-row__par">Par ${hole.par}</span>
      </span>
      <span class="hole-row__right">
        <span class="hole-row__strokes">${filled ? hole.strokes : "–"}</span>
        <span class="score-pill ${filled ? scoreClass(diff) : ""}">${filled ? scoreLabel(diff) : "–"}</span>
      </span>
    `;
    btn.addEventListener("click", () => openHoleSheet(i));

    li.appendChild(btn);
    els.holesList.appendChild(li);
  });
}

function renderRound() {
  renderSummary();
  renderHolesList();
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function openHoleSheet(index) {
  editingHoleIndex = index;
  const hole = state.holes[index];
  els.holeSheetTitle.textContent = `Hull ${hole.number}`;

  els.parSegmented.querySelectorAll(".segmented__btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.par) === hole.par);
  });

  els.driverGrid.innerHTML = "";
  state.players.forEach((name, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "driver-btn" + (hole.driver === i ? " active" : "");
    btn.textContent = name;
    btn.dataset.driver = String(i);
    btn.addEventListener("click", () => {
      const isActive = btn.classList.contains("active");
      els.driverGrid.querySelectorAll(".driver-btn").forEach((b) => b.classList.remove("active"));
      if (!isActive) btn.classList.add("active");
    });
    els.driverGrid.appendChild(btn);
  });

  els.strokesValue.textContent = String(hole.strokes ?? hole.par);

  openSheet(els.holeSheet);
}

els.parSegmented.addEventListener("click", (e) => {
  const btn = e.target.closest(".segmented__btn");
  if (!btn) return;
  els.parSegmented.querySelectorAll(".segmented__btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
});

els.strokesMinus.addEventListener("click", () => {
  const v = Math.max(1, Number(els.strokesValue.textContent) - 1);
  els.strokesValue.textContent = String(v);
});

els.strokesPlus.addEventListener("click", () => {
  const v = Math.min(20, Number(els.strokesValue.textContent) + 1);
  els.strokesValue.textContent = String(v);
});

els.holeClearBtn.addEventListener("click", () => {
  if (editingHoleIndex === null) return;
  const hole = state.holes[editingHoleIndex];
  hole.driver = null;
  hole.strokes = null;
  saveState();
  renderRound();
  closeSheet(els.holeSheet);
});

els.holeSaveBtn.addEventListener("click", () => {
  if (editingHoleIndex === null) return;
  const hole = state.holes[editingHoleIndex];

  const activePar = els.parSegmented.querySelector(".segmented__btn.active");
  hole.par = activePar ? Number(activePar.dataset.par) : DEFAULT_PAR;

  const activeDriver = els.driverGrid.querySelector(".driver-btn.active");
  hole.driver = activeDriver ? Number(activeDriver.dataset.driver) : null;

  hole.strokes = Number(els.strokesValue.textContent);

  saveState();
  renderRound();
  closeSheet(els.holeSheet);

  const next = editingHoleIndex + 1;
  if (next < HOLE_COUNT) {
    const nextEl = els.holesList.children[next];
    if (nextEl) nextEl.scrollIntoView({ block: "center", behavior: "smooth" });
  }
});

function init() {
  state = loadState();
  if (state && state.players.every((p) => p)) {
    showScreen("round");
    renderRound();
  } else {
    renderSetupForm(state ? state.players : ["", "", "", ""]);
    showScreen("setup");
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  }
}

init();

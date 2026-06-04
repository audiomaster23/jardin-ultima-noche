(function () {
  "use strict";

  const W = 1080;
  const H = 720;
  const rows = 5;
  const cols = 9;
  const grid = { x: 118, y: 116, w: 86, h: 96, gap: 8 };
  const storageKey = "jardin-ultima-noche-scores-v1";
  const settingsKey = "jardin-ultima-noche-settings-v1";
  const localHostnames = ["localhost", "127.0.0.1", "::1"];
  const privateNetworkHost = /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(location.hostname);
  const sameOriginScoreEndpoint = localHostnames.includes(location.hostname) || privateNetworkHost ? "./api/scores" : "";
  const globalEndpoint = String(window.JARDIN_GLOBAL_SCORE_ENDPOINT || sameOriginScoreEndpoint).trim();

  const plantTypes = {
    nopal: {
      name: "Nopalito Punzón",
      short: "Nopal",
      icon: "N",
      cost: 45,
      load: 1,
      hp: 120,
      range: 4,
      fireRate: 0.95,
      damage: 16,
      color: "#58c96b",
      kind: "spike",
      text: "Espinas rectas y confiables."
    },
    maiz: {
      name: "Maíz Chispero",
      short: "Maíz",
      icon: "M",
      cost: 70,
      load: 3,
      hp: 105,
      range: 4,
      fireRate: 1.25,
      damage: 18,
      color: "#ffd166",
      kind: "pop",
      text: "Cada tercer grano explota."
    },
    bocina: {
      name: "Flor Bocina",
      short: "Bocina",
      icon: "F",
      cost: 60,
      load: 2,
      hp: 95,
      range: 3,
      fireRate: 1.55,
      damage: 8,
      color: "#f58bd0",
      kind: "sonic",
      text: "Empuja y aturde grupos."
    },
    chile: {
      name: "Chile Relámpago",
      short: "Chile",
      icon: "C",
      cost: 90,
      load: 4,
      hp: 90,
      range: 3,
      fireRate: 1.75,
      damage: 24,
      color: "#ff5c57",
      kind: "arc",
      text: "Rayo que salta entre enemigos."
    },
    hongo: {
      name: "Hongo Velador",
      short: "Hongo",
      icon: "H",
      cost: 55,
      load: -2,
      hp: 85,
      range: 0,
      fireRate: 0,
      damage: 0,
      color: "#5bd6d6",
      kind: "economy",
      text: "Genera energía y aumenta capacidad."
    }
  };

  const enemyTypes = {
    vecino: {
      name: "Vecino Marchito",
      hp: 72,
      speed: 22,
      damage: 1,
      reward: 8,
      color: "#9aa68f"
    },
    repartidor: {
      name: "Repartidor Oxidado",
      hp: 52,
      speed: 40,
      damage: 1,
      reward: 10,
      color: "#c38b52"
    },
    mariachi: {
      name: "Mariachi Momificado",
      hp: 120,
      speed: 24,
      damage: 1,
      reward: 14,
      color: "#7f63c7",
      aura: true
    },
    barrendero: {
      name: "Barrendero Reanimado",
      hp: 160,
      shield: 55,
      speed: 20,
      damage: 2,
      reward: 18,
      color: "#6f8f9e",
      shielded: true
    },
    jefe: {
      name: "Señor del Compost",
      hp: 520,
      shield: 140,
      speed: 15,
      damage: 4,
      reward: 90,
      color: "#594273",
      boss: true,
      shielded: true
    }
  };

  const skins = {
    azotea: { name: "Azotea", sky: "#14103c", soil: "#34214f", lane: "#1f4f48", glow: "#c8ff38", accent: "#ff3d8b" },
    callejon: { name: "Callejón", sky: "#071d39", soil: "#12243f", lane: "#153f6a", glow: "#27f5e7", accent: "#7d5cff" },
    mercado: { name: "Mercado", sky: "#35143f", soil: "#4b2537", lane: "#62314b", glow: "#ffd166", accent: "#ff8a2a" },
    lluvia: { name: "Lluvia", sky: "#091d2d", soil: "#1d3644", lane: "#164653", glow: "#8ae3ff", accent: "#b38cff" }
  };

  const els = {
    startScreen: document.getElementById("startScreen"),
    gameScreen: document.getElementById("gameScreen"),
    form: document.getElementById("playerForm"),
    playerName: document.getElementById("playerName"),
    currentPlayer: document.getElementById("currentPlayer"),
    scoreValue: document.getElementById("scoreValue"),
    roundValue: document.getElementById("roundValue"),
    baseValue: document.getElementById("baseValue"),
    energyValue: document.getElementById("energyValue"),
    loadValue: document.getElementById("loadValue"),
    plantBar: document.getElementById("plantBar"),
    selectedInfo: document.getElementById("selectedInfo"),
    skinPicker: document.getElementById("skinPicker"),
    scoreList: document.getElementById("scoreList"),
    globalScoreList: document.getElementById("globalScoreList"),
    globalStatus: document.getElementById("globalStatus"),
    canvas: document.getElementById("gameCanvas"),
    posterCanvas: document.getElementById("posterCanvas"),
    toast: document.getElementById("toast"),
    pauseOverlay: document.getElementById("pauseOverlay"),
    messageOverlay: document.getElementById("messageOverlay"),
    messageTitle: document.getElementById("messageTitle"),
    messageBody: document.getElementById("messageBody"),
    restartButton: document.getElementById("restartButton"),
    resumeButton: document.getElementById("resumeButton"),
    pauseButton: document.getElementById("pauseButton"),
    newPlayerButton: document.getElementById("newPlayerButton"),
    upgradeButton: document.getElementById("upgradeButton"),
    sellButton: document.getElementById("sellButton"),
    shareButton: document.getElementById("shareButton"),
    clearScoresButton: document.getElementById("clearScoresButton"),
    refreshGlobalButton: document.getElementById("refreshGlobalButton")
  };

  const ctx = els.canvas.getContext("2d");
  const poster = els.posterCanvas.getContext("2d");
  let activePlayer = "Jugador";
  let selectedPlant = "nopal";
  let selectedDefenseId = null;
  let animationId = 0;
  let lastTime = 0;
  let paused = false;
  let running = false;
  let toastTimer = 0;

  const state = {
    round: 1,
    phase: "prep",
    phaseTime: 12,
    score: 0,
    baseHp: 10,
    energy: 80,
    energyMax: 140,
    regenBase: 0.75,
    loadLimit: 12,
    grid: [],
    defenses: [],
    enemies: [],
    projectiles: [],
    sparks: [],
    spawnQueue: [],
    spawnTimer: 0,
    sparkTimer: 5,
    skin: "azotea",
    perks: { startEnergy: 0, regen: 0, load: 0, upgradeDiscount: 0, reward: 0 },
    mutator: "Normal"
  };

  function sanitizeName(name) {
    return String(name || "")
      .normalize("NFC")
      .replace(/[^\p{L}\p{N}\p{M} ._'~-]+/gu, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 22) || "Jugador";
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function choice(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function cellRect(row, col) {
    return {
      x: grid.x + col * (grid.w + grid.gap),
      y: grid.y + row * (grid.h + grid.gap),
      w: grid.w,
      h: grid.h
    };
  }

  function cellCenter(row, col) {
    const r = cellRect(row, col);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }

  function pointerToCanvas(event) {
    const rect = els.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height)
    };
  }

  function pointToCell(x, y) {
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const r = cellRect(row, col);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { row, col };
      }
    }
    return null;
  }

  function loadScores() {
    try {
      const scores = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return Array.isArray(scores) ? scores : [];
    } catch {
      return [];
    }
  }

  function saveScores(scores) {
    localStorage.setItem(storageKey, JSON.stringify(scores.slice(0, 15)));
  }

  function saveSettings() {
    localStorage.setItem(settingsKey, JSON.stringify({ skin: state.skin, player: activePlayer }));
  }

  function loadSettings() {
    try {
      return JSON.parse(localStorage.getItem(settingsKey) || "{}") || {};
    } catch {
      return {};
    }
  }

  function renderScoreList(target, scores, emptyText) {
    target.innerHTML = "";
    if (!scores.length) {
      const li = document.createElement("li");
      li.innerHTML = `<span>-</span><span class="score-name">${emptyText}</span><span class="score-points">0</span>`;
      target.appendChild(li);
      return;
    }
    scores.slice(0, 15).forEach((entry, index) => {
      const li = document.createElement("li");
      const date = new Date(entry.date);
      li.title = Number.isNaN(date.getTime()) ? entry.name : date.toLocaleString();
      li.innerHTML = `<span>${index + 1}</span><span class="score-name"></span><span class="score-points">${Number(entry.score) || 0}</span>`;
      li.querySelector(".score-name").textContent = entry.name || "Jugador";
      target.appendChild(li);
    });
  }

  function renderLocalScores() {
    renderScoreList(els.scoreList, loadScores().sort((a, b) => Number(b.score) - Number(a.score)), "Sin partidas");
  }

  function recordLocalScore() {
    const scores = loadScores();
    scores.push({ name: activePlayer, score: state.score, round: state.round, date: new Date().toISOString() });
    scores.sort((a, b) => Number(b.score) - Number(a.score));
    saveScores(scores);
    renderLocalScores();
  }

  async function submitGlobalScore() {
    if (!globalEndpoint) return;
    try {
      await fetch(globalEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: activePlayer, score: state.score, round: state.round, date: new Date().toISOString() })
      });
      refreshGlobalScores();
    } catch {
      els.globalStatus.textContent = "Score local guardado. El leaderboard general no respondió.";
    }
  }

  async function refreshGlobalScores() {
    if (!globalEndpoint) {
      els.globalStatus.textContent = "Sin endpoint global configurado.";
      renderScoreList(els.globalScoreList, [], "No conectado");
      return;
    }
    els.globalStatus.textContent = "Consultando leaderboard general...";
    try {
      const response = await fetch(globalEndpoint, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const scores = Array.isArray(data) ? data : data.scores;
      renderScoreList(els.globalScoreList, Array.isArray(scores) ? scores : [], "Sin scores");
      els.globalStatus.textContent = "Leaderboard general actualizado.";
    } catch (error) {
      els.globalStatus.textContent = `No se pudo leer: ${error.message}`;
      renderScoreList(els.globalScoreList, [], "Error");
    }
  }

  function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.remove("hidden");
    toastTimer = 2.6;
  }

  function hideToast(dt) {
    if (toastTimer <= 0) return;
    toastTimer -= dt;
    if (toastTimer <= 0) els.toast.classList.add("hidden");
  }

  function currentLoad() {
    return state.defenses.reduce((sum, d) => sum + plantTypes[d.type].load, 0);
  }

  function chapter() {
    return Math.floor((state.round - 1) / 20) + 1;
  }

  function maxPlantLevel() {
    return 5 + Math.floor(state.round / 10) + Math.floor((chapter() - 1) / 2);
  }

  function updateHud() {
    els.currentPlayer.textContent = activePlayer;
    els.scoreValue.textContent = String(Math.floor(state.score));
    els.roundValue.textContent = `${state.round}`;
    els.baseValue.textContent = String(Math.max(0, state.baseHp));
    els.energyValue.textContent = `${Math.floor(state.energy)}/${Math.floor(state.energyMax)}`;
    els.loadValue.textContent = `${currentLoad()}/${state.loadLimit}`;
    els.upgradeButton.disabled = !selectedDefenseId;
    els.sellButton.disabled = !selectedDefenseId;
  }

  function initGrid() {
    state.grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => null));
  }

  function resetGame() {
    state.round = 1;
    state.phase = "prep";
    state.phaseTime = 12;
    state.score = 0;
    state.baseHp = 10;
    state.energy = 80 + state.perks.startEnergy;
    state.energyMax = 140;
    state.regenBase = 0.75 + state.perks.regen;
    state.loadLimit = 12 + state.perks.load;
    state.defenses = [];
    state.enemies = [];
    state.projectiles = [];
    state.sparks = [];
    state.spawnQueue = [];
    state.spawnTimer = 0;
    state.sparkTimer = 4;
    selectedDefenseId = null;
    initGrid();
    updateHud();
  }

  function startGame() {
    resetGame();
    running = true;
    paused = false;
    lastTime = performance.now();
    els.startScreen.classList.add("hidden");
    els.gameScreen.classList.remove("hidden");
    els.messageOverlay.classList.add("hidden");
    els.pauseOverlay.classList.add("hidden");
    showToast("Ronda 1: siembra rápido, la banqueta se está levantando.");
    cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(loop);
  }

  function finishGame() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(animationId);
    recordLocalScore();
    submitGlobalScore();
    els.messageTitle.textContent = "El jardín cayó";
    els.messageBody.textContent = `${activePlayer}: ${Math.floor(state.score)} pts, ronda ${state.round}.`;
    els.messageOverlay.classList.remove("hidden");
    updateHud();
  }

  function generateWave(round) {
    const amount = 6 + Math.floor(round * 1.65);
    const queue = [];
    const add = (type, count) => {
      for (let i = 0; i < count; i += 1) queue.push(type);
    };
    if (round <= 2) add("vecino", amount);
    else {
      for (let i = 0; i < amount; i += 1) {
        const weights = [
          ["vecino", Math.max(20, 80 - round * 3)],
          ["repartidor", Math.min(35, 10 + round * 1.3)],
          ["mariachi", round >= 6 ? Math.min(26, round * 1.2) : 0],
          ["barrendero", round >= 10 ? Math.min(30, round - 5) : 0]
        ];
        const total = weights.reduce((sum, item) => sum + item[1], 0);
        let roll = Math.random() * total;
        let picked = "vecino";
        for (const [type, weight] of weights) {
          roll -= weight;
          if (roll <= 0) {
            picked = type;
            break;
          }
        }
        queue.push(picked);
      }
    }
    if (round % 5 === 0) queue.push(round % 15 === 0 ? "jefe" : "barrendero", "barrendero");
    return queue.sort(() => Math.random() - 0.5);
  }

  function startWave() {
    state.phase = "combat";
    state.phaseTime = 0;
    state.spawnQueue = generateWave(state.round);
    state.spawnTimer = 0.4;
    showToast(`Oleada ${state.round}: ${mutationLabel()} activa.`);
  }

  function mutationLabel() {
    const labels = ["Normal", "Prisa rara", "Hueso grueso", "Austeridad solar", "Chispas nerviosas"];
    state.mutator = labels[Math.floor((state.round - 1) / 12) % labels.length];
    return state.mutator;
  }

  function nextRound() {
    const perfect = state.baseHp >= 10;
    const bonus = 80 + state.round * 14 + (perfect ? 60 : 0);
    state.score += bonus;
    state.round += 1;
    state.phase = "prep";
    state.phaseTime = Math.max(6, 14 - Math.floor(state.round / 5));
    state.energy = Math.min(state.energyMax, state.energy + 35 + Math.floor(state.round * 1.5));
    state.loadLimit = 12 + state.perks.load + Math.floor(state.round / 10);
    if (state.round % 20 === 1 && state.round > 1) {
      state.energyMax += 20;
      state.perks.regen += 0.03;
      showToast(`Capítulo ${chapter()}: el fondo mutó y las macetas aprendieron sarcasmo.`);
    } else {
      showToast(`Preparación: ${Math.ceil(state.phaseTime)}s para la ronda ${state.round}.`);
    }
  }

  function enemyStats(type) {
    const base = enemyTypes[type];
    const round = state.round;
    const chap = chapter();
    const mut = mutationLabel();
    let hp = base.hp * (1 + round * 0.11) * (1.06 ** Math.floor(round / 5)) * (1 + (chap - 1) * 0.18);
    let speed = base.speed * (1 + Math.min(0.38, round * 0.006));
    let reward = Math.floor(base.reward * (1 + round * 0.025) * (1 + state.perks.reward) * (1 + (chap - 1) * 0.08));
    if (mut === "Prisa rara") speed *= 1.1;
    if (mut === "Hueso grueso") hp *= 1.15;
    if (mut === "Austeridad solar") reward = Math.floor(reward * 0.92);
    return { hp, maxHp: hp, speed, reward, shield: (base.shield || 0) * (1 + round * 0.08), damage: base.damage };
  }

  function spawnEnemy() {
    if (!state.spawnQueue.length) return;
    const type = state.spawnQueue.shift();
    const row = Math.floor(Math.random() * rows);
    const stats = enemyStats(type);
    state.enemies.push({
      id: cryptoId(),
      type,
      row,
      x: W + rand(15, 90),
      y: cellCenter(row, 0).y,
      hp: stats.hp,
      maxHp: stats.maxHp,
      shield: stats.shield,
      speed: stats.speed,
      reward: stats.reward,
      damage: stats.damage,
      slow: 0,
      stun: 0,
      biteTimer: 0,
      wobble: rand(0, Math.PI * 2)
    });
  }

  function cryptoId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function defenseAt(row, col) {
    const id = state.grid[row]?.[col];
    return id ? state.defenses.find((d) => d.id === id) : null;
  }

  function placeDefense(type, row, col) {
    const def = plantTypes[type];
    if (!def || defenseAt(row, col)) return;
    if (state.energy < def.cost) {
      showToast(`Falta energía para ${def.short}. Toca chispas, no esperanzas.`);
      return;
    }
    state.energy -= def.cost;
    const id = cryptoId();
    state.grid[row][col] = id;
    state.defenses.push({
      id,
      type,
      row,
      col,
      hp: def.hp,
      maxHp: def.hp,
      level: 1,
      invested: def.cost,
      cooldown: rand(0, 0.25),
      shots: 0,
      pulse: 0
    });
    selectedDefenseId = id;
    updateSelectionText();
  }

  function upgradeCost(defense) {
    const base = plantTypes[defense.type].cost;
    return Math.floor(base * (1.45 ** defense.level) * (1 - state.perks.upgradeDiscount));
  }

  function upgradeSelected() {
    const defense = state.defenses.find((d) => d.id === selectedDefenseId);
    if (!defense) return;
    if (defense.level >= maxPlantLevel()) {
      showToast("Nivel máximo por ahora. La botánica también tiene techo.");
      return;
    }
    const cost = upgradeCost(defense);
    if (state.energy < cost) {
      showToast(`Mejorar cuesta ${cost} energía.`);
      return;
    }
    state.energy -= cost;
    defense.level += 1;
    defense.invested += cost;
    defense.maxHp = Math.floor(defense.maxHp * 1.18);
    defense.hp = defense.maxHp;
    state.score += 12 * defense.level;
    updateSelectionText();
  }

  function sellSelected() {
    const defense = state.defenses.find((d) => d.id === selectedDefenseId);
    if (!defense) return;
    const refund = Math.floor(defense.invested * 0.4);
    state.energy = Math.min(state.energyMax, state.energy + refund);
    state.grid[defense.row][defense.col] = null;
    state.defenses = state.defenses.filter((d) => d.id !== defense.id);
    selectedDefenseId = null;
    showToast(`Vendido por ${refund} energía. Dolió, pero fiscalmente tiene sentido.`);
  }

  function updateSelectionText() {
    const defense = state.defenses.find((d) => d.id === selectedDefenseId);
    if (defense) {
      const def = plantTypes[defense.type];
      els.selectedInfo.textContent = `${def.name} nivel ${defense.level}. Vida ${Math.ceil(defense.hp)}/${defense.maxHp}. Mejora: ${upgradeCost(defense)} energía.`;
    } else {
      const def = plantTypes[selectedPlant];
      els.selectedInfo.textContent = `${def.name}: ${def.text} Costo ${def.cost}, carga ${def.load}.`;
    }
    updateHud();
  }

  function collectSpark(spark) {
    state.energy = Math.min(state.energyMax, state.energy + spark.value);
    state.sparks = state.sparks.filter((s) => s.id !== spark.id);
    state.score += 6;
    showToast(`+${spark.value} energía cosechada.`);
  }

  function handleCanvasPress(event) {
    event.preventDefault();
    if (!running || paused) return;
    const p = pointerToCanvas(event);
    const spark = state.sparks.find((s) => Math.hypot(s.x - p.x, s.y - p.y) < 34);
    if (spark) {
      collectSpark(spark);
      return;
    }
    const cell = pointToCell(p.x, p.y);
    if (!cell) return;
    const existing = defenseAt(cell.row, cell.col);
    if (existing) {
      selectedDefenseId = existing.id;
      updateSelectionText();
      return;
    }
    selectedDefenseId = null;
    placeDefense(selectedPlant, cell.row, cell.col);
  }

  function updateEconomy(dt) {
    const hongoBonus = state.defenses
      .filter((d) => d.type === "hongo")
      .reduce((sum, d) => sum + 0.42 * (1.2 ** (d.level - 1)), 0);
    const maxBonus = state.defenses
      .filter((d) => d.type === "hongo")
      .reduce((sum, d) => sum + 8 + d.level * 4, 0);
    const overload = Math.max(0, currentLoad() - state.loadLimit) * 0.08;
    let regen = Math.max(0.15, state.regenBase + hongoBonus - overload);
    if (state.mutator === "Austeridad solar") regen *= 0.9;
    state.energyMax = 140 + maxBonus + Math.floor((chapter() - 1) * 20);
    state.energy = Math.min(state.energyMax, state.energy + regen * dt);

    state.sparkTimer -= dt;
    if (state.sparkTimer <= 0) {
      const row = Math.floor(Math.random() * rows);
      const col = Math.floor(Math.random() * cols);
      const c = cellCenter(row, col);
      state.sparks.push({ id: cryptoId(), row, col, x: c.x + rand(-18, 18), y: c.y + rand(-18, 18), value: 18, life: state.mutator === "Chispas nerviosas" ? 3 : 4 });
      state.sparkTimer = rand(7, 11);
    }
    state.sparks.forEach((s) => { s.life -= dt; });
    state.sparks = state.sparks.filter((s) => s.life > 0);
  }

  function updatePhase(dt) {
    if (state.phase === "prep") {
      state.phaseTime -= dt;
      if (state.phaseTime <= 0) startWave();
      return;
    }
    state.spawnTimer -= dt;
    const interval = Math.max(0.45, 1.4 - state.round * 0.025);
    if (state.spawnTimer <= 0 && state.spawnQueue.length) {
      spawnEnemy();
      state.spawnTimer = interval;
    }
    if (!state.spawnQueue.length && state.enemies.length === 0) nextRound();
  }

  function enemyInRange(defense) {
    const origin = cellCenter(defense.row, defense.col);
    const range = plantTypes[defense.type].range + (defense.level >= 3 ? 1 : 0) + (defense.level >= 6 ? 1 : 0);
    const maxX = origin.x + range * (grid.w + grid.gap);
    return state.enemies
      .filter((e) => e.row === defense.row && e.x > origin.x - 12 && e.x < maxX)
      .sort((a, b) => a.x - b.x)[0];
  }

  function scaledDamage(defense) {
    return plantTypes[defense.type].damage * (1.22 ** (defense.level - 1));
  }

  function updateDefenses(dt) {
    state.defenses.forEach((d) => {
      d.cooldown -= dt;
      d.pulse = Math.max(0, d.pulse - dt);
      const def = plantTypes[d.type];
      if (def.kind === "economy" || def.kind === "block") return;
      const target = enemyInRange(d);
      if (!target || d.cooldown > 0) return;
      const origin = cellCenter(d.row, d.col);
      d.shots += 1;
      d.pulse = 0.2;
      const damage = scaledDamage(d);
      if (def.kind === "sonic") {
        state.projectiles.push({ kind: "sonic", row: d.row, x: origin.x + 18, y: origin.y, radius: 10, ttl: 0.28, damage, push: 28, owner: d.id });
      } else if (def.kind === "arc") {
        applyArcDamage(target, damage, d.row);
        state.projectiles.push({ kind: "arc", row: d.row, x: origin.x, y: origin.y, targetX: target.x, ttl: 0.16 });
      } else {
        state.projectiles.push({
          kind: def.kind,
          row: d.row,
          x: origin.x + 24,
          y: origin.y - 4,
          vx: def.kind === "pop" ? 360 : 440,
          damage: def.kind === "pop" && d.shots % 3 === 0 ? damage * 1.65 : damage,
          splash: def.kind === "pop" && d.shots % 3 === 0 ? 46 : 0,
          color: def.color
        });
      }
      d.cooldown = Math.max(0.35, def.fireRate * (0.94 ** (d.level - 1)));
    });
  }

  function applyDamage(enemy, damage, area) {
    if (!enemy) return;
    let remaining = damage;
    if (enemy.shield > 0) {
      const shieldDamage = area ? remaining * 0.5 : remaining;
      enemy.shield -= shieldDamage;
      remaining = enemy.shield < 0 ? Math.abs(enemy.shield) : 0;
      enemy.shield = Math.max(0, enemy.shield);
    }
    enemy.hp -= remaining;
  }

  function applyArcDamage(target, damage, row) {
    const candidates = state.enemies.filter((e) => e.row === row && Math.abs(e.x - target.x) < 170).sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x));
    candidates.slice(0, 3).forEach((enemy, index) => {
      applyDamage(enemy, damage * (index === 0 ? 1 : 0.65), false);
      enemy.stun = Math.max(enemy.stun, 0.18);
    });
  }

  function updateProjectiles(dt) {
    state.projectiles.forEach((p) => {
      if (p.kind === "sonic" || p.kind === "arc") {
        p.ttl -= dt;
        if (p.kind === "sonic") {
          p.radius += 260 * dt;
          state.enemies.filter((e) => e.row === p.row && Math.abs(e.x - p.x) < p.radius).forEach((e) => {
            applyDamage(e, p.damage * dt * 4, true);
            e.x += p.push * dt;
            e.stun = Math.max(e.stun, 0.08);
          });
        }
        return;
      }
      p.x += p.vx * dt;
      const hit = state.enemies.filter((e) => e.row === p.row && Math.abs(e.y - p.y) < 58 && e.x < p.x + 24 && e.x > p.x - 20).sort((a, b) => a.x - b.x)[0];
      if (hit) {
        applyDamage(hit, p.damage, p.splash > 0);
        if (p.kind === "spike") hit.slow = Math.max(hit.slow, 1.2);
        if (p.splash) {
          state.enemies.filter((e) => e.row === p.row && Math.abs(e.x - hit.x) < p.splash).forEach((e) => applyDamage(e, p.damage * 0.45, true));
        }
        p.dead = true;
      }
      if (p.x > W + 60) p.dead = true;
    });
    state.projectiles = state.projectiles.filter((p) => !p.dead && (p.ttl === undefined || p.ttl > 0));
  }

  function updateEnemies(dt) {
    state.enemies.forEach((e) => {
      e.wobble += dt * 5;
      if (e.stun > 0) {
        e.stun -= dt;
        return;
      }
      if (e.slow > 0) e.slow -= dt;
      const slowFactor = e.slow > 0 ? 0.62 : 1;
      if (enemyTypes[e.type].aura) {
        state.enemies.filter((other) => other.row === e.row && Math.abs(other.x - e.x) < 130).forEach((other) => { other.slow = Math.min(other.slow, 0.05); });
      }
      const blocker = state.defenses
        .filter((d) => d.row === e.row)
        .map((d) => ({ d, c: cellCenter(d.row, d.col) }))
        .filter((item) => e.x > item.c.x - 12 && e.x < item.c.x + 44)
        .sort((a, b) => b.c.x - a.c.x)[0];
      if (blocker) {
        e.biteTimer -= dt;
        if (e.biteTimer <= 0) {
          blocker.d.hp -= 18 * e.damage;
          e.biteTimer = enemyTypes[e.type].boss ? 0.42 : 0.72;
        }
      } else {
        e.x -= e.speed * slowFactor * dt;
      }
      if (e.x < 70) {
        state.baseHp -= e.damage;
        e.dead = true;
        showToast(`La base perdió ${e.damage}. Alguien dejó la puerta emocional abierta.`);
      }
    });

    state.defenses.filter((d) => d.hp <= 0).forEach((d) => {
      state.grid[d.row][d.col] = null;
      if (selectedDefenseId === d.id) selectedDefenseId = null;
    });
    state.defenses = state.defenses.filter((d) => d.hp > 0);

    state.enemies.filter((e) => e.hp <= 0 && !e.dead).forEach((e) => {
      e.dead = true;
      state.score += e.reward;
      state.energy = Math.min(state.energyMax, state.energy + Math.max(2, Math.floor(e.reward * 0.25)));
    });
    state.enemies = state.enemies.filter((e) => !e.dead);
    if (state.baseHp <= 0) finishGame();
  }

  function update(dt) {
    hideToast(dt);
    updateEconomy(dt);
    updatePhase(dt);
    updateDefenses(dt);
    updateProjectiles(dt);
    updateEnemies(dt);
    updateHud();
  }

  function drawBackground() {
    const skin = skins[state.skin];
    const danger = Math.min(0.62, state.round / 70);
    const time = performance.now();
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, mix(skin.sky, "#2b0b35", danger));
    grad.addColorStop(0.48, mix(skin.lane, "#11102a", danger * 0.65));
    grad.addColorStop(1, mix(skin.soil, "#1a0812", danger));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 22; i += 1) {
      const x = (i * 83 + time * 0.018) % (W + 120) - 60;
      const y = 26 + (i % 5) * 22;
      ctx.strokeStyle = i % 2 ? `${skin.glow}44` : `${skin.accent}38`;
      ctx.lineWidth = i % 3 === 0 ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 44 + (i % 4) * 18, y);
      ctx.stroke();
    }
    const halo = ctx.createRadialGradient(820, 170, 20, 820, 170, 420);
    halo.addColorStop(0, `${skin.accent}40`);
    halo.addColorStop(0.42, `${skin.glow}18`);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    if (state.skin === "lluvia") {
      ctx.strokeStyle = "rgba(174,226,255,0.26)";
      ctx.lineWidth = 2;
      for (let x = -100; x < W; x += 42) {
        ctx.beginPath();
        ctx.moveTo(x + (time * 0.05) % 42, 0);
        ctx.lineTo(x + 120 + (time * 0.05) % 42, H);
        ctx.stroke();
      }
    }

    ctx.fillStyle = "rgba(4,5,14,0.46)";
    ctx.fillRect(0, 0, 96, H);
    ctx.strokeStyle = `${skin.accent}99`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, 0);
    ctx.lineTo(96, H);
    ctx.stroke();

    ctx.fillStyle = skin.glow;
    ctx.font = "900 17px system-ui";
    ctx.textAlign = "left";
    ctx.fillText(`Ronda ${state.round} · ${state.phase === "prep" ? `preparación ${Math.ceil(state.phaseTime)}s` : "oleada"}`, 118, 62);
    ctx.fillText(`Capítulo ${chapter()} · ${state.mutator}`, 118, 88);
  }

  function mix(a, b, t) {
    const ah = parseInt(a.slice(1), 16);
    const bh = parseInt(b.slice(1), 16);
    const ar = ah >> 16;
    const ag = (ah >> 8) & 255;
    const ab = ah & 255;
    const br = bh >> 16;
    const bg = (bh >> 8) & 255;
    const bb = bh & 255;
    const rr = Math.round(ar + (br - ar) * t);
    const rg = Math.round(ag + (bg - ag) * t);
    const rb = Math.round(ab + (bb - ab) * t);
    return `rgb(${rr},${rg},${rb})`;
  }

  function drawBoard() {
    const skin = skins[state.skin];
    ctx.save();
    ctx.shadowColor = `${skin.glow}40`;
    ctx.shadowBlur = 20;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.roundRect(98, grid.y - 16, W - 136, rows * (grid.h + grid.gap) - grid.gap + 32, 18);
    ctx.fill();
    ctx.restore();

    for (let row = 0; row < rows; row += 1) {
      const laneY = cellRect(row, 0).y - 8;
      const laneGrad = ctx.createLinearGradient(100, laneY, W - 42, laneY);
      laneGrad.addColorStop(0, row % 2 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.16)");
      laneGrad.addColorStop(0.72, `${skin.lane}cc`);
      laneGrad.addColorStop(1, rowThreat(row) ? "rgba(255,79,94,0.32)" : "rgba(255,255,255,0.08)");
      ctx.fillStyle = laneGrad;
      ctx.beginPath();
      ctx.roundRect(100, laneY, W - 142, grid.h + 16, 14);
      ctx.fill();
      ctx.strokeStyle = rowThreat(row) ? "rgba(255,79,94,0.9)" : `${skin.glow}24`;
      ctx.lineWidth = rowThreat(row) ? 4 : 1;
      ctx.stroke();

      for (let col = 0; col < cols; col += 1) {
        const r = cellRect(row, col);
        const tile = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
        tile.addColorStop(0, "rgba(255,255,255,0.12)");
        tile.addColorStop(0.16, `${skin.lane}d8`);
        tile.addColorStop(1, "rgba(0,0,0,0.16)");
        ctx.fillStyle = tile;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 8);
        ctx.fill();
        ctx.strokeStyle = col % 2 ? "rgba(255,255,255,0.11)" : `${skin.glow}24`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = `${skin.glow}10`;
        ctx.fillRect(r.x + 8, r.y + 8, r.w - 16, 3);
      }
    }

    const baseHeight = rows * (grid.h + grid.gap) - grid.gap + 20;
    ctx.fillStyle = "rgba(2,3,9,0.78)";
    ctx.beginPath();
    ctx.roundRect(24, grid.y - 10, 58, baseHeight, 10);
    ctx.fill();
    ctx.strokeStyle = `${skin.accent}88`;
    ctx.stroke();
    const hpRatio = clamp(state.baseHp / 10, 0, 1);
    const hpH = (baseHeight - 42) * hpRatio;
    const hpGrad = ctx.createLinearGradient(42, grid.y + baseHeight, 62, grid.y);
    hpGrad.addColorStop(0, "#ff4f5e");
    hpGrad.addColorStop(0.55, "#ff8a2a");
    hpGrad.addColorStop(1, "#c8ff38");
    ctx.fillStyle = hpGrad;
    ctx.fillRect(42, grid.y + baseHeight - 22 - hpH, 20, hpH);
    ctx.fillStyle = "#fffaf0";
    ctx.font = "900 16px system-ui";
    ctx.save();
    ctx.translate(50, 390);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`BASE ${state.baseHp}`, 0, 0);
    ctx.restore();
  }

  function rowThreat(row) {
    return state.enemies.some((e) => e.row === row && e.x < cellRect(row, 6).x);
  }

  function drawDefenses() {
    state.defenses.forEach((d) => {
      const c = cellCenter(d.row, d.col);
      const def = plantTypes[d.type];
      ctx.save();
      ctx.translate(c.x, c.y + Math.sin(performance.now() / 250 + d.col) * 2);
      if (selectedDefenseId === d.id) {
        ctx.shadowColor = "#c8ff38";
        ctx.shadowBlur = 18;
        ctx.strokeStyle = "#c8ff38";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-grid.w / 2 + 5, -grid.h / 2 + 5, grid.w - 10, grid.h - 10, 10);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 30, 30, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = def.color;
      ctx.shadowBlur = d.type === "hongo" ? 18 : 10 + d.pulse * 40;
      if (d.type === "nopal") drawNopal(def.color, d.pulse);
      if (d.type === "maiz") drawCorn(def.color, d.pulse);
      if (d.type === "bocina") drawFlower(def.color, d.pulse);
      if (d.type === "chile") drawChile(def.color, d.pulse);
      if (d.type === "hongo") drawMushroom(def.color, d.pulse);
      ctx.shadowBlur = 0;
      drawHpBar(-32, 42, 64, d.hp / d.maxHp, "#c8ff38");
      ctx.fillStyle = "#090814";
      ctx.font = "900 13px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(`L${d.level}`, 0, -42);
      ctx.restore();
    });
  }

  function strokeShape() {
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#263238";
    ctx.stroke();
  }

  function drawNopal(color, pulse) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18 + pulse * 20, 30, 0, 0, Math.PI * 2);
    ctx.fill(); strokeShape();
    ctx.beginPath(); ctx.ellipse(-17, -6, 10, 20, -0.5, 0, Math.PI * 2); ctx.fill(); strokeShape();
    ctx.beginPath(); ctx.ellipse(18, -12, 9, 18, 0.5, 0, Math.PI * 2); ctx.fill(); strokeShape();
    drawEyes(-6, -6);
    ctx.fillStyle = "#f3e7c4";
    for (let i = -2; i <= 2; i += 1) ctx.fillRect(i * 8 - 1, 12, 3, 9);
  }

  function drawCorn(color, pulse) {
    ctx.fillStyle = "#58c96b";
    ctx.beginPath(); ctx.ellipse(-11, 12, 12, 30, -0.45, 0, Math.PI * 2); ctx.fill(); strokeShape();
    ctx.beginPath(); ctx.ellipse(12, 12, 12, 30, 0.45, 0, Math.PI * 2); ctx.fill(); strokeShape();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, -4, 16 + pulse * 18, 32, 0, 0, Math.PI * 2); ctx.fill(); strokeShape();
    ctx.fillStyle = "#f5a742";
    for (let y = -24; y < 17; y += 10) for (let x = -8; x <= 8; x += 8) ctx.fillRect(x - 2, y, 5, 6);
    drawEyes(-6, -9);
  }

  function drawFlower(color, pulse) {
    ctx.fillStyle = "#58c96b";
    ctx.fillRect(-5, 6, 10, 32);
    ctx.strokeStyle = "#263238"; ctx.lineWidth = 4; ctx.strokeRect(-5, 6, 10, 32);
    for (let i = 0; i < 6; i += 1) {
      const a = i * Math.PI / 3;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 18, Math.sin(a) * 18 - 10, 11 + pulse * 16, 18, a, 0, Math.PI * 2); ctx.fill(); strokeShape();
    }
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(0, -10, 15, 0, Math.PI * 2); ctx.fill(); strokeShape();
    drawEyes(-6, -13);
  }

  function drawChile(color, pulse) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, 2, 14 + pulse * 24, 34, -0.25, 0, Math.PI * 2); ctx.fill(); strokeShape();
    ctx.fillStyle = "#58c96b";
    ctx.beginPath(); ctx.ellipse(-4, -31, 12, 7, -0.3, 0, Math.PI * 2); ctx.fill(); strokeShape();
    drawEyes(-6, -9);
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(12, -8); ctx.lineTo(28, -16); ctx.lineTo(18, 2); ctx.stroke();
  }

  function drawMushroom(color) {
    ctx.fillStyle = "#f3e7c4";
    ctx.beginPath(); ctx.roundRect(-14, -5, 28, 40, 10); ctx.fill(); strokeShape();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, -18, 30, 20, 0, Math.PI, Math.PI * 2); ctx.lineTo(30, -18); ctx.quadraticCurveTo(0, 10, -30, -18); ctx.fill(); strokeShape();
    ctx.fillStyle = "rgba(196,240,94,0.45)"; ctx.beginPath(); ctx.arc(0, -22, 42, 0, Math.PI * 2); ctx.fill();
    drawEyes(-6, 5);
  }

  function drawEyes(x, y) {
    ctx.fillStyle = "#263238";
    ctx.fillRect(x, y, 5, 7);
    ctx.fillRect(x + 14, y, 5, 7);
  }

  function drawEnemies() {
    state.enemies.forEach((e) => {
      const base = enemyTypes[e.type];
      ctx.save();
      ctx.translate(e.x, e.y + Math.sin(e.wobble) * 2);
      const scale = base.boss ? 1.32 : 1;
      ctx.scale(scale, scale);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath(); ctx.ellipse(0, 34, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = base.boss ? "#ff3d8b" : base.color;
      ctx.shadowBlur = base.boss ? 24 : 10;
      ctx.fillStyle = base.color;
      ctx.beginPath(); ctx.roundRect(-20, -18, 40, 54, 12); ctx.fill(); strokeShape();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#b9cbb6";
      ctx.beginPath(); ctx.arc(0, -30, 19, 0, Math.PI * 2); ctx.fill(); strokeShape();
      ctx.fillStyle = "#263238";
      ctx.fillRect(-8, -34, 5, 7);
      ctx.fillRect(6, -32, 5, 7);
      ctx.fillRect(-8, -20, 18, 4);
      if (e.type === "repartidor") {
        ctx.fillStyle = "#ffd166"; ctx.fillRect(-24, -45, 48, 8); strokeShape();
        ctx.fillStyle = "#9b6a3c"; ctx.fillRect(10, -3, 24, 20); strokeShape();
      }
      if (e.type === "mariachi") {
        ctx.fillStyle = "#0d1715"; ctx.beginPath(); ctx.ellipse(0, -48, 35, 10, 0, 0, Math.PI * 2); ctx.fill(); strokeShape();
        ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.strokeRect(-26, -2, 20, 20);
      }
      if (e.type === "barrendero" || e.type === "jefe") {
        ctx.strokeStyle = "#f3e7c4"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(20, -10); ctx.lineTo(38, 35); ctx.stroke();
      }
      if (e.shield > 0) {
        ctx.strokeStyle = "rgba(91,214,214,0.8)";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(0, 0, 30, 48, 0, 0, Math.PI * 2); ctx.stroke();
      }
      drawHpBar(-28, 45, 56, e.hp / e.maxHp, "#ff6b66");
      ctx.restore();
    });
  }

  function drawHpBar(x, y, w, pct, color) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, 7, 4);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w * clamp(pct, 0, 1), 7, 4);
    ctx.fill();
  }

  function drawProjectiles() {
    state.projectiles.forEach((p) => {
      if (p.kind === "sonic") {
        ctx.shadowColor = "#ff3d8b";
        ctx.shadowBlur = 18;
        ctx.strokeStyle = "rgba(245,139,208,0.65)";
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
        return;
      }
      if (p.kind === "arc") {
        ctx.shadowColor = "#ffd166";
        ctx.shadowBlur = 18;
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.targetX, p.y + Math.sin(performance.now() / 40) * 24); ctx.stroke();
        ctx.shadowBlur = 0;
        return;
      }
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.splash ? 20 : 12;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.splash ? 8 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#263238";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  function drawSparks() {
    state.sparks.forEach((s) => {
      const pulse = 1 + Math.sin(performance.now() / 120) * 0.12;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = i * Math.PI / 4;
        const r = i % 2 ? 9 : 20;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#263238";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    drawBoard();
    drawSparks();
    drawDefenses();
    drawEnemies();
    drawProjectiles();
    if (state.phase === "prep") {
      const skin = skins[state.skin];
      ctx.save();
      ctx.shadowColor = skin.glow;
      ctx.shadowBlur = 24;
      ctx.fillStyle = "rgba(6,7,18,0.72)";
      ctx.beginPath();
      ctx.roundRect(298, 22, 484, 62, 12);
      ctx.fill();
      ctx.strokeStyle = `${skin.glow}66`;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fffaf0";
      ctx.font = "900 24px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(`Prepara defensa: ${Math.ceil(state.phaseTime)}s`, 540, 60);
      ctx.restore();
    }
  }

  function drawPoster() {
    const now = performance.now();
    poster.clearRect(0, 0, 720, 720);
    const grad = poster.createLinearGradient(0, 0, 0, 720);
    grad.addColorStop(0, "#14103c");
    grad.addColorStop(0.52, "#10394a");
    grad.addColorStop(1, "#35143f");
    poster.fillStyle = grad;
    poster.fillRect(0, 0, 720, 720);
    poster.save();
    poster.globalCompositeOperation = "lighter";
    for (let i = 0; i < 20; i += 1) {
      poster.strokeStyle = i % 2 ? "rgba(39,245,231,0.22)" : "rgba(255,61,139,0.2)";
      poster.lineWidth = i % 3 === 0 ? 6 : 3;
      const x = (i * 64 + now * 0.022) % 760 - 40;
      const y = 58 + (i % 7) * 62;
      poster.beginPath();
      poster.moveTo(x, y);
      poster.lineTo(x + 86, y);
      poster.stroke();
    }
    poster.restore();
    poster.fillStyle = "rgba(0,0,0,0.22)";
    poster.beginPath();
    poster.roundRect(54, 205, 612, 330, 24);
    poster.fill();
    for (let y = 232; y < 520; y += 62) {
      const row = poster.createLinearGradient(72, y, 650, y);
      row.addColorStop(0, "rgba(200,255,56,0.12)");
      row.addColorStop(1, "rgba(255,61,139,0.14)");
      poster.fillStyle = row;
      poster.beginPath();
      poster.roundRect(72, y, 570, 42, 12);
      poster.fill();
    }
    drawPosterPlant(225, 330 + Math.sin(now / 240) * 5, "#58c96b", "nopal");
    drawPosterPlant(350, 370 + Math.sin(now / 270) * 5, "#ffd166", "maiz");
    drawPosterPlant(490, 315 + Math.sin(now / 290) * 5, "#ff5c57", "chile");
    poster.fillStyle = "#f7ffe9";
    poster.font = "900 56px system-ui";
    poster.textAlign = "center";
    poster.fillText("Jardín", 360, 105);
    poster.fillText("Última Noche", 360, 165);
    poster.fillStyle = "#ffd166";
    poster.font = "900 22px system-ui";
    poster.fillText("defiende la azotea, cobra las chispas", 360, 650);
    requestAnimationFrame(drawPoster);
  }

  function drawPosterPlant(x, y, color, type) {
    poster.save();
    poster.translate(x, y);
    poster.scale(2.15, 2.15);
    poster.fillStyle = "rgba(0,0,0,0.28)";
    poster.beginPath();
    poster.ellipse(0, 34, 28, 9, 0, 0, Math.PI * 2);
    poster.fill();
    poster.lineWidth = 4;
    poster.strokeStyle = "#263238";
    if (type === "nopal") {
      poster.fillStyle = color;
      poster.beginPath(); poster.ellipse(0, 0, 18, 30, 0, 0, Math.PI * 2); poster.fill(); poster.stroke();
      poster.beginPath(); poster.ellipse(-17, -6, 10, 20, -0.5, 0, Math.PI * 2); poster.fill(); poster.stroke();
      poster.beginPath(); poster.ellipse(18, -12, 9, 18, 0.5, 0, Math.PI * 2); poster.fill(); poster.stroke();
    }
    if (type === "maiz") {
      poster.fillStyle = "#58c96b";
      poster.beginPath(); poster.ellipse(-11, 12, 12, 30, -0.45, 0, Math.PI * 2); poster.fill(); poster.stroke();
      poster.beginPath(); poster.ellipse(12, 12, 12, 30, 0.45, 0, Math.PI * 2); poster.fill(); poster.stroke();
      poster.fillStyle = color;
      poster.beginPath(); poster.ellipse(0, -4, 16, 32, 0, 0, Math.PI * 2); poster.fill(); poster.stroke();
    }
    if (type === "chile") {
      poster.fillStyle = color;
      poster.beginPath(); poster.ellipse(0, 2, 14, 34, -0.25, 0, Math.PI * 2); poster.fill(); poster.stroke();
      poster.fillStyle = "#58c96b";
      poster.beginPath(); poster.ellipse(-4, -31, 12, 7, -0.3, 0, Math.PI * 2); poster.fill(); poster.stroke();
    }
    poster.fillStyle = "#263238";
    poster.fillRect(-8, -10, 5, 8);
    poster.fillRect(6, -9, 5, 8);
    poster.restore();
  }

  function loop(time) {
    const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
    lastTime = time;
    if (running && !paused) update(dt);
    draw();
    if (running) animationId = requestAnimationFrame(loop);
  }

  function renderPlantBar() {
    els.plantBar.innerHTML = "";
    Object.entries(plantTypes).forEach(([key, plant]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `plant-card${selectedPlant === key ? " active" : ""}`;
      button.innerHTML = `<strong>${plant.icon}</strong><span>${plant.short}</span><small>${plant.cost}</small>`;
      button.title = plant.name;
      button.addEventListener("click", () => {
        selectedPlant = key;
        selectedDefenseId = null;
        renderPlantBar();
        updateSelectionText();
      });
      els.plantBar.appendChild(button);
    });
  }

  function renderSkinPicker() {
    els.skinPicker.innerHTML = "";
    Object.entries(skins).forEach(([key, skin]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `skin-button${state.skin === key ? " active" : ""}`;
      button.innerHTML = `<span>${skin.name}</span>`;
      button.style.background = `linear-gradient(135deg, ${skin.sky}, ${skin.lane})`;
      button.addEventListener("click", () => {
        state.skin = key;
        saveSettings();
        renderSkinPicker();
      });
      els.skinPicker.appendChild(button);
    });
  }

  function togglePause(force) {
    if (!running) return;
    paused = typeof force === "boolean" ? force : !paused;
    els.pauseOverlay.classList.toggle("hidden", !paused);
    els.pauseButton.textContent = paused ? "▶" : "II";
    els.pauseButton.setAttribute("aria-label", paused ? "Continuar" : "Pausar");
  }

  async function shareGame() {
    const text = `${activePlayer} llegó a la ronda ${state.round} con ${Math.floor(state.score)} puntos en Jardín Última Noche.`;
    const url = location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Jardín Última Noche", text, url });
        return;
      } catch {
        // User cancellation is harmless; fallback keeps the button useful.
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      showToast("Reto copiado al portapapeles.");
    } catch {
      showToast(text);
    }
  }

  function bindEvents() {
    els.form.addEventListener("submit", (event) => {
      event.preventDefault();
      activePlayer = sanitizeName(els.playerName.value);
      els.playerName.value = activePlayer;
      saveSettings();
      startGame();
    });
    els.canvas.addEventListener("pointerdown", handleCanvasPress, { passive: false });
    els.canvas.addEventListener("pointercancel", () => { selectedDefenseId = null; updateSelectionText(); });
    els.pauseButton.addEventListener("click", () => togglePause());
    els.resumeButton.addEventListener("click", () => togglePause(false));
    els.restartButton.addEventListener("click", startGame);
    els.newPlayerButton.addEventListener("click", () => {
      running = false;
      cancelAnimationFrame(animationId);
      els.gameScreen.classList.add("hidden");
      els.startScreen.classList.remove("hidden");
      els.playerName.focus();
    });
    els.upgradeButton.addEventListener("click", upgradeSelected);
    els.sellButton.addEventListener("click", sellSelected);
    els.shareButton.addEventListener("click", shareGame);
    els.clearScoresButton.addEventListener("click", () => {
      localStorage.removeItem(storageKey);
      renderLocalScores();
    });
    els.refreshGlobalButton.addEventListener("click", refreshGlobalScores);
    window.addEventListener("keydown", (event) => {
      if (event.key === " " || event.key === "Escape") {
        event.preventDefault();
        togglePause();
      }
      if (event.key >= "1" && event.key <= "5") {
        selectedPlant = Object.keys(plantTypes)[Number(event.key) - 1] || selectedPlant;
        selectedDefenseId = null;
        renderPlantBar();
        updateSelectionText();
      }
    });
  }

  function init() {
    const settings = loadSettings();
    if (skins[settings.skin]) state.skin = settings.skin;
    if (settings.player) {
      activePlayer = sanitizeName(settings.player);
      els.playerName.value = activePlayer;
    }
    renderPlantBar();
    renderSkinPicker();
    renderLocalScores();
    refreshGlobalScores();
    updateSelectionText();
    updateHud();
    bindEvents();
    drawPoster();
  }

  init();
})();

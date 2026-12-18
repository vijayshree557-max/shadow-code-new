(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudLevel = document.getElementById("hud-level");
  const hudScore = document.getElementById("hud-score");
  const hudState = document.getElementById("hud-state");
  const dashCompleted = document.getElementById("dash-completed");
  const dashUnlocked = document.getElementById("dash-unlocked");
  const dashCurrent = document.getElementById("dash-current");
  const dashScore = document.getElementById("dash-score");
  const dashBarFill = document.getElementById("dash-bar-fill");
  const achievementsBar = document.getElementById("achievements-bar");
  const statusMessage = document.getElementById("status-message");
  const overlay = document.getElementById("overlay");

  const btnHome = document.getElementById("btn-home");
  const btnLevels = document.getElementById("btn-levels");
  const btnSound = document.getElementById("btn-sound");
  const btnStats = document.getElementById("btn-stats");
  const btnStatsClose = document.getElementById("btn-stats-close");
  const statsModal = document.getElementById("stats-modal");
  const statsList = document.getElementById("stats-list");
  const btnSettings = document.getElementById("btn-settings");
  const btnSettingsClose = document.getElementById("btn-settings-close");
  const settingsModal = document.getElementById("settings-modal");
  const settingSound = document.getElementById("setting-sound");
  const settingAnimations = document.getElementById("setting-animations");
  const settingHints = document.getElementById("setting-hints");
  const btnPause = document.getElementById("btn-pause");
  const btnStart = document.getElementById("btn-start");
  const btnRetry = document.getElementById("btn-retry");
  const btnReset = document.getElementById("btn-reset");
  const btnOverlayStart = document.getElementById("btn-overlay-start");

  const GameState = {
    READY: "READY",
    LEVEL_SELECT: "LEVEL SELECT",
    RUNNING: "RUNNING",
    PAUSED: "PAUSED",
  };

  /** Shape drawing helpers centered at (0, 0) with approximate radius r. */
  const SHAPES = {
    rocket(c, r, fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(0, -r);
      c.lineTo(r * 0.55, r * 0.25);
      c.lineTo(r * 0.85, r * 0.75);
      c.lineTo(r * 0.3, r * 0.55);
      c.lineTo(0, r * 0.9);
      c.lineTo(-r * 0.3, r * 0.55);
      c.lineTo(-r * 0.85, r * 0.75);
      c.lineTo(-r * 0.55, r * 0.25);
      c.closePath();
      c.fill();
    },
    shield(c, r, fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(0, -r * 0.9);
      c.lineTo(r * 0.8, -r * 0.55);
      c.lineTo(r * 0.68, r * 0.25);
      c.lineTo(0, r * 0.95);
      c.lineTo(-r * 0.68, r * 0.25);
      c.lineTo(-r * 0.8, -r * 0.55);
      c.closePath();
      c.fill();
    },
    crystal(c, r, fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(0, -r);
      c.lineTo(r * 0.65, -r * 0.2);
      c.lineTo(r * 0.45, r * 0.85);
      c.lineTo(-r * 0.45, r * 0.85);
      c.lineTo(-r * 0.65, -r * 0.2);
      c.closePath();
      c.fill();
    },
    star(c, r, fill) {
      c.fillStyle = fill;
      c.beginPath();
      const spikes = 5;
      const outer = r;
      const inner = r * 0.44;
      for (let i = 0; i < spikes * 2; i += 1) {
        const rad = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const x = Math.cos(angle) * rad;
        const y = Math.sin(angle) * rad;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.fill();
    },
    key(c, r, fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(-r * 0.42, 0, r * 0.42, 0, Math.PI * 2);
      c.fill();
      c.fillRect(-r * 0.05, -r * 0.14, r * 0.95, r * 0.28);
      c.fillRect(r * 0.5, r * 0.14, r * 0.16, r * 0.28);
      c.fillRect(r * 0.74, r * 0.14, r * 0.16, r * 0.22);
    },
    crown(c, r, fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(-r * 0.85, r * 0.6);
      c.lineTo(-r * 0.9, -r * 0.45);
      c.lineTo(-r * 0.35, r * 0.05);
      c.lineTo(0, -r * 0.75);
      c.lineTo(r * 0.35, r * 0.05);
      c.lineTo(r * 0.9, -r * 0.45);
      c.lineTo(r * 0.85, r * 0.6);
      c.closePath();
      c.fill();
    },
  };

  const SHAPE_NAMES = Object.keys(SHAPES);
  const PUZZLES_PER_LEVEL = 5;
  const LEVEL1_TIME_LIMIT = 35;
  const LEVEL2_ROUNDS = 3;
  const LEVEL2_MAX_ATTEMPTS = 3;
  const LEVEL2_TIME_LIMIT = 28;
  const LEVEL3_ROUNDS = 3;
  const LEVEL3_MAX_ATTEMPTS = 2;
  const LEVEL3_TIME_LIMIT = 22;
  const LEVEL4_ROUNDS = 3;
  const LEVEL4_MAX_ATTEMPTS = 2;
  const LEVEL4_RECALL_TIME = 18;
  const LEVEL5_ROUNDS = 3;
  const LEVEL5_MAX_ATTEMPTS = 2;
  const MAX_HINTS = 3;
  const HINTS_BY_LEVEL = { 1: 3, 2: 3, 3: 2, 4: 2, 5: 1 };
  const HINT_COST = 20;
  const STORAGE_KEY = "shadow_code_progress_v1";
  const SETTINGS_KEY = "shadow_code_settings_v1";

  const LEVELS = [
    { id: 1, name: "Shadow Basics", icon: "rocket" },
    { id: 2, name: "Neon Mirage", icon: "shield" },
    { id: 3, name: "Phantom Vault", icon: "crystal" },
    { id: 4, name: "Cipher Core", icon: "star" },
    { id: 5, name: "Eclipse Protocol", icon: "crown" },
  ];

  const nextButtonRect = {
    x: canvas.width / 2 - 95,
    y: 484,
    width: 190,
    height: 40,
  };

  const backButtonRect = {
    x: 32,
    y: 28,
    width: 110,
    height: 36,
  };

  const hintButtonRect = {
    x: 40,
    y: 484,
    width: 170,
    height: 38,
  };

  const ACHIEVEMENTS = [
    { id: "first_shadow", label: "★ First Shadow", bonus: 50 },
    { id: "no_hints", label: "◆ Pure Mind (No Hints)", bonus: 100 },
    { id: "high_scorer", label: "⚡ Shadow Master (1000+)", bonus: 100 },
    { id: "eclipse_victor", label: "♛ Eclipse Victor", bonus: 250 },
  ];

  const state = {
    mode: GameState.READY,
    level: 1,
    unlockedLevel: 1,
    score: 0,
    hintsLeft: MAX_HINTS,
    usedHintThisLevel: false,
    levelStartTime: 0,
    levelAttemptsUsed: 0,
    levelHintsUsed: 0,
    levelStats: {}, // { [levelId]: { timeSec, score, attempts, hints } }
    achievements: [],
    soundEnabled: true,
    animationsEnabled: true,
    showHints: true,
    puzzleIndex: 0,
    levelComplete: false,
    levelFailed: false,
    lastTime: 0,
    anim: {
      time: 0,
      transition: 0,
      shake: 0,
      bursts: [], // [{ x, y, radius, alpha, color }]
    },
    puzzleQueue: [],
    puzzle: {
      targetShape: "rocket",
      options: [],
      selectedIndex: -1,
      feedback: null, // { type: "correct" | "wrong", text: string }
      solved: false,
      timeLeft: LEVEL1_TIME_LIMIT,
    },
    level2: {
      round: 0,
      attemptsLeft: LEVEL2_MAX_ATTEMPTS,
      timeLeft: LEVEL2_TIME_LIMIT,
      targetCombo: null, // { shapeA, rotA, shapeB, rotB, offsetX, offsetY }
      options: [],
      feedback: null,
      solved: false,
    },
    level3: {
      round: 0,
      attemptsLeft: LEVEL3_MAX_ATTEMPTS,
      timeLeft: LEVEL3_TIME_LIMIT,
      animTime: 0,
      sequence: [], // [{ shape, rot, isMissing }]
      missingIndex: 3,
      options: [],
      feedback: null,
      solved: false,
    },
    level4: {
      round: 0,
      phase: "MEMORIZE", // "MEMORIZE" | "RECALL"
      memorizeTimer: 3.0,
      recallTimeLeft: LEVEL4_RECALL_TIME,
      attemptsLeft: LEVEL4_MAX_ATTEMPTS,
      tiles: [], // [{ shape, rot, x, y, width, height, revealed, status }]
      targetShape: "rocket",
      targetRot: 0,
      feedback: null,
      solved: false,
    },
    level5: {
      round: 0,
      attemptsLeft: LEVEL5_MAX_ATTEMPTS,
      timeLeft: 22,
      animTime: 0,
      targetCombo: null,
      options: [],
      feedback: null,
      solved: false,
    },
  };

  const SoundFX = (() => {
    let audioCtx = null;

    function getCtx() {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      return audioCtx;
    }

    function playTone(freq, duration, type = "sine", delay = 0, gainVal = 0.12) {
      if (!state.soundEnabled) return;
      const ctxAudio = getCtx();
      if (!ctxAudio) return;

      const osc = ctxAudio.createOscillator();
      const gain = ctxAudio.createGain();
      const startTime = ctxAudio.currentTime + delay;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(gainVal, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctxAudio.destination);
      osc.start(startTime);
      osc.stop(startTime + duration);
    }

    return {
      click() {
        playTone(620, 0.05, "sine", 0, 0.08);
      },
      correct() {
        playTone(523.25, 0.12, "triangle", 0, 0.14);
        playTone(783.99, 0.18, "triangle", 0.09, 0.14);
      },
      wrong() {
        playTone(220, 0.14, "sawtooth", 0, 0.09);
        playTone(155, 0.18, "sawtooth", 0.1, 0.09);
      },
      levelComplete() {
        playTone(523.25, 0.12, "triangle", 0, 0.14);
        playTone(659.25, 0.12, "triangle", 0.1, 0.14);
        playTone(783.99, 0.24, "triangle", 0.2, 0.16);
      },
      gameOver() {
        playTone(329.63, 0.15, "sawtooth", 0, 0.1);
        playTone(261.63, 0.15, "sawtooth", 0.14, 0.1);
        playTone(196.0, 0.28, "sawtooth", 0.28, 0.1);
      },
    };
  })();

  function saveSettings() {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          soundEnabled: state.soundEnabled,
          animationsEnabled: state.animationsEnabled,
          showHints: state.showHints,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.soundEnabled === "boolean") state.soundEnabled = data.soundEnabled;
      if (typeof data.animationsEnabled === "boolean") {
        state.animationsEnabled = data.animationsEnabled;
      }
      if (typeof data.showHints === "boolean") state.showHints = data.showHints;
    } catch {
      // Ignore malformed settings
    }
    if (settingSound) settingSound.checked = state.soundEnabled;
    if (settingAnimations) settingAnimations.checked = state.animationsEnabled;
    if (settingHints) settingHints.checked = state.showHints;
    if (btnSound) btnSound.textContent = state.soundEnabled ? "Sound: ON" : "Sound: OFF";
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          unlockedLevel: state.unlockedLevel,
          score: state.score,
          achievements: state.achievements,
          levelStats: state.levelStats,
        })
      );
    } catch {
      // Ignore storage errors (e.g., private browsing)
    }
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.unlockedLevel === "number") {
        state.unlockedLevel = Math.max(1, Math.min(LEVELS.length, data.unlockedLevel));
      }
      if (typeof data.score === "number" && data.score >= 0) {
        state.score = data.score;
      }
      if (Array.isArray(data.achievements)) {
        state.achievements = data.achievements;
      }
      if (data.levelStats && typeof data.levelStats === "object") {
        state.levelStats = data.levelStats;
      }
    } catch {
      // Ignore malformed storage data
    }
  }

  function recordLevelStats(levelId) {
    const elapsed = Math.max(0.1, (performance.now() - state.levelStartTime) / 1000);
    state.levelStats[levelId] = {
      timeSec: elapsed.toFixed(1),
      score: state.score,
      attempts: state.levelAttemptsUsed,
      hints: state.levelHintsUsed,
    };
    saveProgress();
  }

  function renderStatsModal() {
    if (!statsList) return;
    const header = `<div class="stat-row header"><span>Level</span><span>Time</span><span>Score</span><span>Attempts</span><span>Hints</span></div>`;
    const rows = LEVELS.map((lvl) => {
      const s = state.levelStats[lvl.id];
      if (!s) {
        return `<div class="stat-row"><span>L${lvl.id}: ${lvl.name}</span><span>—</span><span>—</span><span>—</span><span>—</span></div>`;
      }
      return `<div class="stat-row"><span>L${lvl.id}: ${lvl.name}</span><span>${s.timeSec}s</span><span>${s.score}</span><span>${s.attempts}</span><span>${s.hints}</span></div>`;
    }).join("");
    statsList.innerHTML = header + rows;
  }

  function unlockAchievement(id) {
    if (state.achievements.includes(id)) return;
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return;
    state.achievements.push(id);
    state.score += ach.bonus;
    saveProgress();
    setStatus(`Achievement Unlocked: ${ach.label} (+${ach.bonus} pts)!`);
  }

  function renderAchievements() {
    if (!achievementsBar) return;
    achievementsBar.innerHTML = ACHIEVEMENTS.map((ach) => {
      const unlocked = state.achievements.includes(ach.id);
      return `<span class="ach-badge ${unlocked ? "unlocked" : ""}">${ach.label}</span>`;
    }).join("");
  }

  function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildPuzzleQueue() {
    state.puzzleQueue = shuffle(SHAPE_NAMES).slice(0, PUZZLES_PER_LEVEL);
  }

  /** Level 1: 1 target object and 4 randomized shadow options. */
  function createPuzzle() {
    const targetShape = state.puzzleQueue[state.puzzleIndex] || SHAPE_NAMES[0];
    const distractors = shuffle(SHAPE_NAMES.filter((name) => name !== targetShape)).slice(0, 3);
    const optionShapes = shuffle([targetShape, ...distractors]);

    const cardWidth = 170;
    const cardHeight = 144;
    const gap = 28;
    const totalWidth = optionShapes.length * cardWidth + (optionShapes.length - 1) * gap;
    const startX = (canvas.width - totalWidth) / 2;
    const cardY = 316;

    state.puzzle.targetShape = targetShape;
    state.puzzle.selectedIndex = -1;
    state.puzzle.feedback = null;
    state.puzzle.solved = false;
    state.puzzle.timeLeft = LEVEL1_TIME_LIMIT;
    state.anim.transition = 0;
    state.puzzle.options = optionShapes.map((shape, index) => ({
      shape,
      x: startX + index * (cardWidth + gap),
      y: cardY,
      width: cardWidth,
      height: cardHeight,
      status: "idle",
    }));
  }

  /** Level 2: Complex overlapping rotated shadow combinations in a 2x2 grid. */
  function createLevel2Puzzle() {
    const shapes = shuffle(SHAPE_NAMES);
    const angles = [-0.8, -0.45, 0.35, 0.75, 1.1];
    const rotA = angles[Math.floor(Math.random() * angles.length)];
    const rotB = angles[Math.floor(Math.random() * angles.length)];

    const targetCombo = {
      shapeA: shapes[0],
      rotA,
      shapeB: shapes[1],
      rotB,
      offsetX: 14,
      offsetY: 10,
      isCorrect: true,
    };

    const distractor1 = {
      shapeA: shapes[0],
      rotA: rotA + 0.9,
      shapeB: shapes[1],
      rotB: rotB - 0.7,
      offsetX: -14,
      offsetY: 12,
      isCorrect: false,
    };

    const distractor2 = {
      shapeA: shapes[2],
      rotA,
      shapeB: shapes[1],
      rotB,
      offsetX: 14,
      offsetY: 10,
      isCorrect: false,
    };

    const distractor3 = {
      shapeA: shapes[0],
      rotA,
      shapeB: shapes[3],
      rotB: -rotB,
      offsetX: -12,
      offsetY: -10,
      isCorrect: false,
    };

    const allCombos = shuffle([targetCombo, distractor1, distractor2, distractor3]);

    // 2x2 grid on the right panel
    const gridStartX = 430;
    const gridStartY = 92;
    const cardW = 235;
    const cardH = 175;
    const gapX = 20;
    const gapY = 18;

    state.level2.targetCombo = targetCombo;
    state.level2.attemptsLeft = LEVEL2_MAX_ATTEMPTS;
    state.level2.timeLeft = LEVEL2_TIME_LIMIT;
    state.level2.feedback = null;
    state.level2.solved = false;
    state.level2.options = allCombos.map((combo, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      return {
        ...combo,
        x: gridStartX + col * (cardW + gapX),
        y: gridStartY + row * (cardH + gapY),
        width: cardW,
        height: cardH,
        status: "idle",
        patternSeed: idx + 1,
      };
    });
  }

  /** Level 3: Shadow Sequence Decoder with rotating shadows & missing slot. */
  function createLevel3Puzzle() {
    const cycle = shuffle(SHAPE_NAMES).slice(0, 3);
    const rotStep = (Math.PI / 4) * (Math.random() < 0.5 ? 1 : -1); // +/- 45 deg per step
    const baseRot = (Math.floor(Math.random() * 4) * Math.PI) / 4;
    const missingIndex = 2 + Math.floor(Math.random() * 2); // slot 2 or 3

    const sequence = [];
    for (let i = 0; i < 5; i += 1) {
      sequence.push({
        shape: cycle[i % cycle.length],
        rot: baseRot + i * rotStep,
        isMissing: i === missingIndex,
      });
    }

    const answer = sequence[missingIndex];
    const wrongShapes = SHAPE_NAMES.filter((s) => s !== answer.shape);
    const distractors = [
      { shape: answer.shape, rot: answer.rot + Math.PI / 2, isCorrect: false },
      { shape: wrongShapes[0], rot: answer.rot, isCorrect: false },
      { shape: wrongShapes[1], rot: answer.rot - rotStep, isCorrect: false },
    ];

    const allOptions = shuffle([
      { shape: answer.shape, rot: answer.rot, isCorrect: true },
      ...distractors,
    ]);

    const cardW = 170;
    const cardH = 140;
    const gap = 26;
    const totalW = allOptions.length * cardW + (allOptions.length - 1) * gap;
    const startX = (canvas.width - totalW) / 2;
    const y = 320;

    state.level3.missingIndex = missingIndex;
    state.level3.sequence = sequence;
    state.level3.attemptsLeft = LEVEL3_MAX_ATTEMPTS;
    state.level3.timeLeft = LEVEL3_TIME_LIMIT;
    state.level3.feedback = null;
    state.level3.solved = false;
    state.level3.options = allOptions.map((opt, idx) => ({
      ...opt,
      x: startX + idx * (cardW + gap),
      y,
      width: cardW,
      height: cardH,
      status: "idle",
    }));
  }

  /** Level 4: Shadow Memory Challenge with brief reveal & hidden tile recall. */
  function createLevel4Puzzle() {
    const round = state.level4.round;
    const cols = round === 0 ? 3 : 4;
    const rows = 2;
    const totalTiles = cols * rows;
    const memorizeTimes = [2.6, 2.0, 1.4];

    const pool = shuffle([...SHAPE_NAMES, ...SHAPE_NAMES]).slice(0, totalTiles);
    const tileW = 140;
    const tileH = 126;
    const gapX = 22;
    const gapY = 20;
    const totalW = cols * tileW + (cols - 1) * gapX;
    const startX = (canvas.width - totalW) / 2;
    const startY = 178;

    const tiles = pool.map((shape, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const rot = round >= 2 ? ((idx % 4) * Math.PI) / 2 : 0;
      return {
        shape,
        rot,
        x: startX + col * (tileW + gapX),
        y: startY + row * (tileH + gapY),
        width: tileW,
        height: tileH,
        revealed: false,
        status: "idle",
      };
    });

    const targetTile = tiles[Math.floor(Math.random() * tiles.length)];

    state.level4.phase = "MEMORIZE";
    state.level4.memorizeTimer = memorizeTimes[round] || 1.7;
    state.level4.recallTimeLeft = LEVEL4_RECALL_TIME;
    state.level4.attemptsLeft = LEVEL4_MAX_ATTEMPTS;
    state.level4.tiles = tiles;
    state.level4.targetShape = targetTile.shape;
    state.level4.targetRot = targetTile.rot;
    state.level4.feedback = null;
    state.level4.solved = false;
  }

  /** Level 5: Ultimate Shadow Code Challenge with rotating mixed puzzles & timer. */
  function createLevel5Puzzle() {
    const round = state.level5.round;
    const timeLimits = [20, 16, 13];
    const shapes = shuffle(SHAPE_NAMES);
    const angles = [-0.9, -0.5, 0.4, 0.85, 1.2];
    const rotA = angles[Math.floor(Math.random() * angles.length)];
    const rotB = angles[Math.floor(Math.random() * angles.length)];

    const targetCombo = {
      shapeA: shapes[0],
      rotA,
      shapeB: shapes[1],
      rotB,
      offsetX: 16,
      offsetY: 10,
      isCorrect: true,
    };

    const allCombos = shuffle([
      targetCombo,
      {
        shapeA: shapes[0],
        rotA: rotA + Math.PI / 2,
        shapeB: shapes[1],
        rotB: rotB - 0.6,
        offsetX: -14,
        offsetY: 12,
        isCorrect: false,
      },
      {
        shapeA: shapes[2],
        rotA,
        shapeB: shapes[1],
        rotB,
        offsetX: 16,
        offsetY: 10,
        isCorrect: false,
      },
      {
        shapeA: shapes[0],
        rotA,
        shapeB: shapes[3],
        rotB: -rotB,
        offsetX: -12,
        offsetY: -12,
        isCorrect: false,
      },
    ]);

    const cardW = 195;
    const cardH = 148;
    const gap = 22;
    const totalW = allCombos.length * cardW + (allCombos.length - 1) * gap;
    const startX = (canvas.width - totalW) / 2;
    const y = 312;

    state.level5.attemptsLeft = LEVEL5_MAX_ATTEMPTS;
    state.level5.timeLeft = timeLimits[round] || 15;
    state.level5.targetCombo = targetCombo;
    state.level5.feedback = null;
    state.level5.solved = false;
    state.level5.options = allCombos.map((combo, idx) => ({
      ...combo,
      x: startX + idx * (cardW + gap),
      y,
      width: cardW,
      height: cardH,
      status: "idle",
      patternSeed: idx + 1,
    }));
  }

  function getLevelCardRects() {
    const cardW = 156;
    const cardH = 220;
    const gap = 20;
    const totalW = LEVELS.length * cardW + (LEVELS.length - 1) * gap;
    const startX = (canvas.width - totalW) / 2;
    const y = 175;
    return LEVELS.map((lvl, idx) => ({
      ...lvl,
      x: startX + idx * (cardW + gap),
      y,
      width: cardW,
      height: cardH,
    }));
  }

  function updateHud() {
    hudLevel.textContent = String(state.level);
    hudScore.textContent = String(state.score);
    hudState.textContent = state.mode;

    const completed =
      state.level === LEVELS.length && state.levelComplete
        ? LEVELS.length
        : Math.max(0, state.unlockedLevel - 1);
    const pct = Math.round((completed / LEVELS.length) * 100);

    if (dashCompleted) dashCompleted.textContent = `${completed} / ${LEVELS.length}`;
    if (dashUnlocked) dashUnlocked.textContent = `${state.unlockedLevel} / ${LEVELS.length}`;
    if (dashCurrent) dashCurrent.textContent = `Level ${state.level}`;
    if (dashScore) dashScore.textContent = String(state.score);
    if (dashBarFill) dashBarFill.style.width = `${pct}%`;
    if (state.score >= 1000) unlockAchievement("high_scorer");
    renderAchievements();

    saveProgress();
  }

  function setStatus(message) {
    statusMessage.textContent = message;
  }

  function openLevelSelect() {
    state.mode = GameState.LEVEL_SELECT;
    state.levelComplete = false;
    state.levelFailed = false;
    if (btnPause) btnPause.textContent = "Pause";
    overlay.classList.add("hidden");
    updateHud();
    setStatus("Select an unlocked level to begin.");
  }

  function startLevel(levelId) {
    if (levelId > state.unlockedLevel) {
      setStatus(`Level ${levelId} is locked. Complete Level ${levelId - 1} first.`);
      return;
    }
    state.level = levelId;
    state.hintsLeft = HINTS_BY_LEVEL[levelId] ?? MAX_HINTS;
    state.usedHintThisLevel = false;
    state.levelStartTime = performance.now();
    state.levelAttemptsUsed = 0;
    state.levelHintsUsed = 0;
    state.puzzleIndex = 0;
    state.levelComplete = false;
    state.levelFailed = false;
    state.mode = GameState.RUNNING;
    overlay.classList.add("hidden");

    if (levelId === 2) {
      state.level2.round = 0;
      createLevel2Puzzle();
      updateHud();
      setStatus(
        `Level 2 (Round 1/${LEVEL2_ROUNDS}): Match the overlapping rotated shadow before time runs out!`
      );
    } else if (levelId === 3) {
      state.level3.round = 0;
      createLevel3Puzzle();
      updateHud();
      setStatus(
        `Level 3 (Round 1/${LEVEL3_ROUNDS}): Decode the rotating shadow sequence and fill the missing slot!`
      );
    } else if (levelId === 4) {
      state.level4.round = 0;
      createLevel4Puzzle();
      updateHud();
      setStatus(
        `Level 4 (Round 1/${LEVEL4_ROUNDS}): Memorize the shadow positions before they hide!`
      );
    } else if (levelId === 5) {
      state.level5.round = 0;
      createLevel5Puzzle();
      updateHud();
      setStatus(
        `Level 5 (Eclipse 1/${LEVEL5_ROUNDS}): Decode the rotating Eclipse Protocol before time runs out!`
      );
    } else {
      buildPuzzleQueue();
      createPuzzle();
      updateHud();
      setStatus(
        `Level ${state.level} (Puzzle ${state.puzzleIndex + 1}/${PUZZLES_PER_LEVEL}): Select the matching shadow.`
      );
    }
  }

  function togglePause() {
    if (state.levelComplete || state.levelFailed) return;
    if (state.mode === GameState.RUNNING) {
      state.mode = GameState.PAUSED;
      btnPause.textContent = "Resume";
      updateHud();
      setStatus("Game paused. Click Resume (or press P) to continue.");
    } else if (state.mode === GameState.PAUSED) {
      state.mode = GameState.RUNNING;
      btnPause.textContent = "Pause";
      updateHud();
      setStatus(`Level ${state.level} resumed.`);
    }
  }

  function backToOverlay() {
    state.mode = GameState.READY;
    state.levelComplete = false;
    state.levelFailed = false;
    if (btnPause) btnPause.textContent = "Pause";
    overlay.classList.remove("hidden");
    updateHud();
    setStatus("System ready. Press Start to open Level Selection.");
  }

  function resetGame() {
    state.mode = GameState.READY;
    state.level = 1;
    state.unlockedLevel = 1;
    state.score = 0;
    state.hintsLeft = MAX_HINTS;
    state.usedHintThisLevel = false;
    state.achievements = [];
    state.puzzleIndex = 0;
    state.levelComplete = false;
    state.levelFailed = false;
    saveProgress();
    buildPuzzleQueue();
    createPuzzle();
    overlay.classList.remove("hidden");
    updateHud();
    setStatus("System reset. Waiting for input...");
  }

  function advancePuzzle() {
    if (state.levelFailed) {
      startLevel(state.level);
      return;
    }

    if (state.levelComplete) {
      if (state.unlockedLevel < state.level + 1 || state.level >= LEVELS.length) {
        openLevelSelect();
        return;
      }
      startLevel(state.level + 1);
      return;
    }

    if (state.level === 2) {
      if (!state.level2.solved) return;
      if (state.level2.round + 1 < LEVEL2_ROUNDS) {
        state.level2.round += 1;
        createLevel2Puzzle();
        setStatus(
          `Level 2 (Round ${state.level2.round + 1}/${LEVEL2_ROUNDS}): Match the overlapping rotated shadow!`
        );
      } else {
        state.levelComplete = true;
        state.unlockedLevel = Math.max(state.unlockedLevel, 3);
        recordLevelStats(2);
        if (!state.usedHintThisLevel) unlockAchievement("no_hints");
        saveProgress();
        SoundFX.levelComplete();
        setStatus(`Level 2 Complete! Final Score: ${state.score}. Level 3 unlocked!`);
      }
      return;
    }

    if (state.level === 3) {
      if (!state.level3.solved) return;
      if (state.level3.round + 1 < LEVEL3_ROUNDS) {
        state.level3.round += 1;
        createLevel3Puzzle();
        setStatus(
          `Level 3 (Round ${state.level3.round + 1}/${LEVEL3_ROUNDS}): Decode the missing shadow!`
        );
      } else {
        state.levelComplete = true;
        state.unlockedLevel = Math.max(state.unlockedLevel, 4);
        recordLevelStats(3);
        if (!state.usedHintThisLevel) unlockAchievement("no_hints");
        saveProgress();
        SoundFX.levelComplete();
        setStatus(`Level 3 Complete! Final Score: ${state.score}. Level 4 unlocked!`);
      }
      return;
    }

    if (state.level === 4) {
      if (!state.level4.solved) return;
      if (state.level4.round + 1 < LEVEL4_ROUNDS) {
        state.level4.round += 1;
        createLevel4Puzzle();
        setStatus(
          `Level 4 (Round ${state.level4.round + 1}/${LEVEL4_ROUNDS}): Memorize the new shadow grid!`
        );
      } else {
        state.levelComplete = true;
        state.unlockedLevel = Math.max(state.unlockedLevel, 5);
        recordLevelStats(4);
        if (!state.usedHintThisLevel) unlockAchievement("no_hints");
        saveProgress();
        SoundFX.levelComplete();
        setStatus(`Level 4 Complete! Final Score: ${state.score}. Level 5 unlocked!`);
      }
      return;
    }

    if (state.level === 5) {
      if (!state.level5.solved) return;
      if (state.level5.round + 1 < LEVEL5_ROUNDS) {
        state.level5.round += 1;
        createLevel5Puzzle();
        setStatus(
          `Level 5 (Eclipse ${state.level5.round + 1}/${LEVEL5_ROUNDS}): Decode the next rotating pattern!`
        );
      } else {
        state.levelComplete = true;
        recordLevelStats(5);
        unlockAchievement("eclipse_victor");
        if (!state.usedHintThisLevel) unlockAchievement("no_hints");
        saveProgress();
        SoundFX.levelComplete();
        setStatus(`VICTORY! You mastered all 5 levels of Shadow Code! Final Score: ${state.score}`);
      }
      return;
    }

    if (!state.puzzle.solved) return;

    if (state.puzzleIndex + 1 < PUZZLES_PER_LEVEL) {
      state.puzzleIndex += 1;
      createPuzzle();
      setStatus(
        `Level ${state.level} (Puzzle ${state.puzzleIndex + 1}/${PUZZLES_PER_LEVEL}): Select the matching shadow.`
      );
    } else {
      state.levelComplete = true;
      recordLevelStats(1);
      unlockAchievement("first_shadow");
      if (!state.usedHintThisLevel) unlockAchievement("no_hints");
      if (state.level < LEVELS.length) {
        state.unlockedLevel = Math.max(state.unlockedLevel, state.level + 1);
        saveProgress();
        SoundFX.levelComplete();
        setStatus(
          `Level ${state.level} Complete! Final Score: ${state.score}. Level ${state.level + 1} unlocked!`
        );
      } else {
        SoundFX.levelComplete();
        setStatus(`All Levels Complete! Final Score: ${state.score}.`);
      }
    }
  }

  function useHint() {
    if (state.mode !== GameState.RUNNING || state.levelComplete || state.levelFailed) return;
    if (state.hintsLeft <= 0) {
      setStatus("No hints remaining for this level!");
      return;
    }

    if (state.level === 4) {
      if (state.level4.phase !== "RECALL" || state.level4.solved) return;
      const wrongTiles = state.level4.tiles.filter(
        (t) =>
          !t.revealed &&
          !(t.shape === state.level4.targetShape && t.rot === state.level4.targetRot)
      );
      if (wrongTiles.length === 0) return;
      const revealCount = Math.min(2, wrongTiles.length);
      for (let i = 0; i < revealCount; i += 1) {
        wrongTiles[i].revealed = true;
        wrongTiles[i].status = "wrong";
      }
    } else {
      let options = state.puzzle.options;
      let isSolved = state.puzzle.solved;
      const isCorrectFn = (opt) => opt.shape === state.puzzle.targetShape;

      if (state.level === 2) {
        options = state.level2.options;
        isSolved = state.level2.solved;
      } else if (state.level === 3) {
        options = state.level3.options;
        isSolved = state.level3.solved;
      } else if (state.level === 5) {
        options = state.level5.options;
        isSolved = state.level5.solved;
      }

      if (isSolved) return;
      const wrongOpts = options.filter((opt) =>
        state.level === 1 ? !isCorrectFn(opt) && opt.status === "idle" : !opt.isCorrect && opt.status === "idle"
      );
      if (wrongOpts.length === 0) return;
      wrongOpts[0].status = "wrong";
    }

    state.hintsLeft -= 1;
    state.usedHintThisLevel = true;
    state.levelHintsUsed += 1;
    state.score = Math.max(0, state.score - HINT_COST);
    updateHud();
    setStatus(`Hint used (-${HINT_COST} pts). ${state.hintsLeft} hints remaining.`);
  }

  function renderHintButton() {
    if (!state.showHints) return;
    const { x, y, width, height } = hintButtonRect;
    const disabled = state.hintsLeft <= 0;
    ctx.fillStyle = disabled ? "rgba(17, 21, 32, 0.5)" : "rgba(17, 21, 32, 0.92)";
    ctx.strokeStyle = disabled ? "#232b3e" : "#00e5ff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = disabled ? "#5c6578" : "#00e5ff";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Hint (${state.hintsLeft}) -${HINT_COST}pts`, x + width / 2, y + 24);
  }

  function checkLevel2Answer(index) {
    if (state.level2.solved || state.levelFailed || state.levelComplete) return;
    const option = state.level2.options[index];
    if (!option) return;

    if (option.isCorrect) {
      option.status = "correct";
      state.level2.solved = true;
      const timeBonus = Math.ceil(state.level2.timeLeft) * 5;
      const gained = 150 + timeBonus;
      state.score += gained;
      state.level2.feedback = {
        type: "correct",
        text: `MATCHED! +${gained} pts`,
      };
      updateHud();
      setStatus(`Correct combination! +${gained} pts. Click Next to continue.`);
    } else {
      option.status = "wrong";
      state.levelAttemptsUsed += 1;
      state.level2.attemptsLeft -= 1;
      state.score = Math.max(0, state.score - 30);
      updateHud();

      if (state.level2.attemptsLeft <= 0) {
        state.levelFailed = true;
        state.level2.feedback = {
          type: "wrong",
          text: "OUT OF ATTEMPTS!",
        };
        setStatus("Out of attempts! Click Retry Level 2 to try again.");
      } else {
        state.level2.feedback = {
          type: "wrong",
          text: `WRONG! ${state.level2.attemptsLeft} attempts left`,
        };
        setStatus(`Wrong combination! ${state.level2.attemptsLeft} attempts remaining.`);
      }
    }
  }

  function checkLevel3Answer(index) {
    if (state.level3.solved || state.levelFailed || state.levelComplete) return;
    const option = state.level3.options[index];
    if (!option) return;

    if (option.isCorrect) {
      option.status = "correct";
      state.level3.solved = true;
      const timeBonus = Math.ceil(state.level3.timeLeft) * 8;
      const gained = 200 + timeBonus;
      state.score += gained;
      state.level3.feedback = {
        type: "correct",
        text: `SEQUENCE DECODED! +${gained} pts`,
      };
      updateHud();
      setStatus(`Sequence decoded! +${gained} pts. Click Next to continue.`);
    } else {
      option.status = "wrong";
      state.levelAttemptsUsed += 1;
      state.level3.attemptsLeft -= 1;
      state.score = Math.max(0, state.score - 40);
      updateHud();

      if (state.level3.attemptsLeft <= 0) {
        state.levelFailed = true;
        state.level3.feedback = {
          type: "wrong",
          text: "DECODER LOCKED! OUT OF ATTEMPTS",
        };
        setStatus("Out of attempts! Click Retry Level 3 to try again.");
      } else {
        state.level3.feedback = {
          type: "wrong",
          text: `WRONG! ${state.level3.attemptsLeft} attempt left`,
        };
        setStatus(`Wrong sequence piece! ${state.level3.attemptsLeft} attempt remaining.`);
      }
    }
  }

  function checkLevel4Answer(index) {
    if (
      state.level4.phase !== "RECALL" ||
      state.level4.solved ||
      state.levelFailed ||
      state.levelComplete
    ) {
      return;
    }
    const tile = state.level4.tiles[index];
    if (!tile || tile.revealed) return;

    tile.revealed = true;

    if (tile.shape === state.level4.targetShape && tile.rot === state.level4.targetRot) {
      tile.status = "correct";
      state.level4.solved = true;
      const gained = 250 + state.level4.round * 50;
      state.score += gained;
      state.level4.feedback = {
        type: "correct",
        text: `MEMORY MATCH! +${gained} pts`,
      };
      updateHud();
      setStatus(`Found the hidden shadow! +${gained} pts. Click Next to continue.`);
    } else {
      tile.status = "wrong";
      state.levelAttemptsUsed += 1;
      state.level4.attemptsLeft -= 1;
      state.score = Math.max(0, state.score - 50);
      updateHud();

      if (state.level4.attemptsLeft <= 0) {
        state.levelFailed = true;
        state.level4.feedback = {
          type: "wrong",
          text: "MEMORY FAILED! OUT OF ATTEMPTS",
        };
        setStatus("Out of attempts! Click Retry Level 4 to try again.");
      } else {
        state.level4.feedback = {
          type: "wrong",
          text: `WRONG TILE! ${state.level4.attemptsLeft} attempt left`,
        };
        setStatus(`Wrong tile! ${state.level4.attemptsLeft} attempt remaining.`);
      }
    }
  }

  function checkLevel5Answer(index) {
    if (state.level5.solved || state.levelFailed || state.levelComplete) return;
    const option = state.level5.options[index];
    if (!option) return;

    if (option.isCorrect) {
      option.status = "correct";
      state.level5.solved = true;
      const timeBonus = Math.ceil(state.level5.timeLeft) * 10;
      const gained = 350 + timeBonus;
      state.score += gained;
      state.level5.feedback = {
        type: "correct",
        text: `ECLIPSE DECODED! +${gained} pts`,
      };
      updateHud();
      setStatus(`Eclipse decoded! +${gained} pts. Click Next to continue.`);
    } else {
      option.status = "wrong";
      state.levelAttemptsUsed += 1;
      state.level5.attemptsLeft -= 1;
      state.score = Math.max(0, state.score - 60);
      updateHud();

      if (state.level5.attemptsLeft <= 0) {
        state.levelFailed = true;
        state.level5.feedback = {
          type: "wrong",
          text: "PROTOCOL BREACHED! OUT OF ATTEMPTS",
        };
        setStatus("Out of attempts! Click Retry Level 5 to try again.");
      } else {
        state.level5.feedback = {
          type: "wrong",
          text: `WRONG! ${state.level5.attemptsLeft} attempt left`,
        };
        setStatus(`Wrong pattern! ${state.level5.attemptsLeft} attempt remaining.`);
      }
    }
  }

  function checkAnswer(index) {
    if (state.mode !== GameState.RUNNING || state.levelComplete || state.levelFailed) return;

    if (state.level === 2) {
      checkLevel2Answer(index);
      return;
    }

    if (state.level === 3) {
      checkLevel3Answer(index);
      return;
    }

    if (state.level === 4) {
      checkLevel4Answer(index);
      return;
    }

    if (state.level === 5) {
      checkLevel5Answer(index);
      return;
    }

    if (state.puzzle.solved) return;
    const option = state.puzzle.options[index];
    if (!option) return;

    state.puzzle.selectedIndex = index;

    if (option.shape === state.puzzle.targetShape) {
      option.status = "correct";
      state.puzzle.solved = true;
      state.score += 100;
      state.puzzle.feedback = {
        type: "correct",
        text: "CORRECT! +100 pts",
      };
      updateHud();
      setStatus("Correct shadow matched! Click Next (or press Enter) to continue.");
    } else {
      option.status = "wrong";
      state.levelAttemptsUsed += 1;
      state.score = Math.max(0, state.score - 25);
      state.puzzle.feedback = {
        type: "wrong",
        text: "WRONG SHADOW! -25 pts",
      };
      updateHud();
      setStatus("Wrong shadow! Try another option.");
    }
  }

  function spawnBurst(x, y, color = "#00e5ff") {
    state.anim.bursts.push({ x, y, radius: 14, alpha: 0.9, color });
  }

  function update(dt) {
    state.anim.time += dt;
    state.anim.transition = Math.min(1, state.anim.transition + dt * 4);
    state.anim.shake = Math.max(0, state.anim.shake - dt);
    if (state.anim.bursts.length > 0) {
      for (let i = state.anim.bursts.length - 1; i >= 0; i -= 1) {
        const b = state.anim.bursts[i];
        b.radius += dt * 190;
        b.alpha -= dt * 1.6;
        if (b.alpha <= 0) state.anim.bursts.splice(i, 1);
      }
    }

    if (state.mode !== GameState.RUNNING || state.levelComplete || state.levelFailed) {
      return;
    }

    if (state.level === 1 && !state.puzzle.solved) {
      state.puzzle.timeLeft = Math.max(0, state.puzzle.timeLeft - dt);
      if (state.puzzle.timeLeft <= 0) {
        state.levelFailed = true;
        state.puzzle.feedback = {
          type: "wrong",
          text: "TIME'S UP!",
        };
        setStatus("Time ran out! Click Retry Level 1 to try again.");
      }
    } else if (state.level === 2 && !state.level2.solved) {
      state.level2.timeLeft = Math.max(0, state.level2.timeLeft - dt);
      if (state.level2.timeLeft <= 0) {
        state.levelFailed = true;
        state.level2.feedback = {
          type: "wrong",
          text: "TIME'S UP!",
        };
        setStatus("Time ran out! Click Retry Level 2 to try again.");
      }
    } else if (state.level === 3 && !state.level3.solved) {
      state.level3.animTime += dt;
      state.level3.timeLeft = Math.max(0, state.level3.timeLeft - dt);
      if (state.level3.timeLeft <= 0) {
        state.levelFailed = true;
        state.level3.feedback = {
          type: "wrong",
          text: "DECODER TIMEOUT!",
        };
        setStatus("Time ran out! Click Retry Level 3 to try again.");
      }
    } else if (state.level === 4) {
      if (state.level4.phase === "MEMORIZE") {
        state.level4.memorizeTimer = Math.max(0, state.level4.memorizeTimer - dt);
        if (state.level4.memorizeTimer <= 0) {
          state.level4.phase = "RECALL";
          setStatus("Shadows hidden! Click the tile where the target shadow was located.");
        }
      } else if (state.level4.phase === "RECALL" && !state.level4.solved) {
        state.level4.recallTimeLeft = Math.max(0, state.level4.recallTimeLeft - dt);
        if (state.level4.recallTimeLeft <= 0) {
          state.levelFailed = true;
          state.level4.feedback = {
            type: "wrong",
            text: "TIME'S UP!",
          };
          setStatus("Time ran out! Click Retry Level 4 to try again.");
        }
      }
    } else if (state.level === 5 && !state.level5.solved) {
      state.level5.animTime += dt;
      state.level5.timeLeft = Math.max(0, state.level5.timeLeft - dt);
      if (state.level5.timeLeft <= 0) {
        state.levelFailed = true;
        state.level5.feedback = {
          type: "wrong",
          text: "ECLIPSE TIMEOUT!",
        };
        setStatus("Time ran out! Click Retry Level 5 to try again.");
      }
    }
  }

  const gridCanvas = document.createElement("canvas");
  gridCanvas.width = canvas.width;
  gridCanvas.height = canvas.height;
  (() => {
    const gCtx = gridCanvas.getContext("2d");
    gCtx.strokeStyle = "rgba(35, 43, 62, 0.45)";
    gCtx.lineWidth = 1;
    const step = 40;
    for (let x = 0; x <= gridCanvas.width; x += step) {
      gCtx.beginPath();
      gCtx.moveTo(x, 0);
      gCtx.lineTo(x, gridCanvas.height);
      gCtx.stroke();
    }
    for (let y = 0; y <= gridCanvas.height; y += step) {
      gCtx.beginPath();
      gCtx.moveTo(0, y);
      gCtx.lineTo(gridCanvas.width, y);
      gCtx.stroke();
    }
  })();

  function renderGrid() {
    ctx.drawImage(gridCanvas, 0, 0);
  }

  function renderLevelSelect() {
    const { x: bx, y: by, width: bw, height: bh } = backButtonRect;
    ctx.fillStyle = "rgba(17, 21, 32, 0.92)";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#00e5ff";
    ctx.font = "600 14px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("← Back", bx + bw / 2, by + 23);

    ctx.fillStyle = "#00e5ff";
    ctx.font = "700 28px 'Segoe UI', sans-serif";
    ctx.fillText("SELECT LEVEL", canvas.width / 2, 92);

    ctx.fillStyle = "#8a94a6";
    ctx.font = "400 14px 'Segoe UI', sans-serif";
    ctx.fillText(
      `Progress: ${state.unlockedLevel} / ${LEVELS.length} Levels Unlocked  •  Total Score: ${state.score}`,
      canvas.width / 2,
      122
    );

    const cards = getLevelCardRects();
    cards.forEach((card) => {
      const unlocked = card.id <= state.unlockedLevel;
      ctx.fillStyle = unlocked ? "rgba(17, 21, 32, 0.95)" : "rgba(12, 15, 22, 0.8)";
      ctx.strokeStyle = unlocked ? "#00e5ff" : "#232b3e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(card.x, card.y, card.width, card.height, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = unlocked ? "#e5e9f0" : "#5c6578";
      ctx.font = "700 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`LEVEL ${card.id}`, card.x + card.width / 2, card.y + 30);

      ctx.save();
      ctx.translate(card.x + card.width / 2, card.y + 98);
      SHAPES[card.icon](ctx, 34, unlocked ? "#00e5ff" : "#2d3548");
      ctx.restore();

      ctx.fillStyle = unlocked ? "#e5e9f0" : "#5c6578";
      ctx.font = "600 14px 'Segoe UI', sans-serif";
      ctx.fillText(card.name, card.x + card.width / 2, card.y + 162);

      ctx.fillStyle = unlocked ? "#00e5ff" : "#ff3b5c";
      ctx.font = "700 12px 'Segoe UI', sans-serif";
      ctx.fillText(unlocked ? "UNLOCKED" : "LOCKED", card.x + card.width / 2, card.y + 194);
    });
  }

  function renderTargetObject() {
    const centerX = canvas.width / 2;
    const centerY = 145;

    ctx.fillStyle = "rgba(17, 21, 32, 0.9)";
    ctx.strokeStyle = "#232b3e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(centerX - 120, 44, 240, 190, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#8a94a6";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      `PUZZLE ${state.puzzleIndex + 1} / ${PUZZLES_PER_LEVEL} — TARGET OBJECT`,
      centerX,
      68
    );

    ctx.save();
    ctx.translate(centerX, centerY + 8);
    SHAPES[state.puzzle.targetShape](ctx, 56, "#00e5ff");
    ctx.restore();
  }

  function renderOptions() {
    ctx.fillStyle = "#8a94a6";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SELECT THE MATCHING SHADOW", canvas.width / 2, 294);

    state.puzzle.options.forEach((opt, idx) => {
      let borderColor = "#232b3e";
      let bgColor = "rgba(17, 21, 32, 0.92)";

      if (opt.status === "correct") {
        borderColor = "#00e5ff";
        bgColor = "rgba(0, 229, 255, 0.14)";
      } else if (opt.status === "wrong") {
        borderColor = "#ff3b5c";
        bgColor = "rgba(255, 59, 92, 0.14)";
      }

      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(opt.x, opt.y, opt.width, opt.height, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#8a94a6";
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${idx + 1}`, opt.x + 12, opt.y + 22);

      ctx.save();
      ctx.translate(opt.x + opt.width / 2, opt.y + opt.height / 2 + 4);
      SHAPES[opt.shape](ctx, 42, "#04060a");
      ctx.strokeStyle = "rgba(229, 233, 240, 0.18)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });
  }

  function renderCombo(c, combo, cx, cy, scale, colorA, colorB, isShadow) {
    c.save();
    c.translate(cx - combo.offsetX * scale, cy - combo.offsetY * scale);
    c.rotate(combo.rotA);
    SHAPES[combo.shapeA](c, 38 * scale, colorA);
    if (isShadow) {
      c.strokeStyle = "rgba(229, 233, 240, 0.16)";
      c.lineWidth = 1.5;
      c.stroke();
    }
    c.restore();

    c.save();
    c.translate(cx + combo.offsetX * scale, cy + combo.offsetY * scale);
    c.rotate(combo.rotB);
    SHAPES[combo.shapeB](c, 36 * scale, colorB);
    if (isShadow) {
      c.strokeStyle = "rgba(229, 233, 240, 0.16)";
      c.lineWidth = 1.5;
      c.stroke();
    }
    c.restore();
  }

  function renderConfusingPattern(x, y, w, h, seed) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.clip();
    ctx.strokeStyle = "rgba(138, 148, 166, 0.12)";
    ctx.lineWidth = 1;
    const step = 16;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath();
      if (seed % 2 === 0) {
        ctx.moveTo(x + i, y);
        ctx.lineTo(x + i + h, y + h);
      } else {
        ctx.moveTo(x + i + h, y);
        ctx.lineTo(x + i, y + h);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderLevel2() {
    // Top status bar inside canvas: Round, Attempts, Timer
    ctx.fillStyle = "rgba(17, 21, 32, 0.9)";
    ctx.strokeStyle = "#232b3e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(40, 24, canvas.width - 80, 44, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = "700 14px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#00e5ff";
    ctx.fillText(`ROUND ${state.level2.round + 1} / ${LEVEL2_ROUNDS}`, 64, 51);

    ctx.textAlign = "center";
    ctx.fillStyle = state.level2.attemptsLeft <= 1 ? "#ff3b5c" : "#e5e9f0";
    ctx.fillText(
      `ATTEMPTS: ${state.level2.attemptsLeft} / ${LEVEL2_MAX_ATTEMPTS}`,
      canvas.width / 2,
      51
    );

    const timeSec = Math.ceil(state.level2.timeLeft);
    ctx.textAlign = "right";
    ctx.fillStyle = timeSec <= 8 ? "#ff3b5c" : "#00e5ff";
    ctx.fillText(`TIME: ${timeSec}s`, canvas.width - 64, 51);

    // Left Panel: Target Overlapping Combination
    const leftX = 40;
    const leftY = 92;
    const leftW = 350;
    const leftH = 368;

    ctx.fillStyle = "rgba(17, 21, 32, 0.92)";
    ctx.strokeStyle = "#232b3e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(leftX, leftY, leftW, leftH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#8a94a6";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TARGET COMBINATION", leftX + leftW / 2, leftY + 32);

    if (state.level2.targetCombo) {
      renderCombo(
        ctx,
        state.level2.targetCombo,
        leftX + leftW / 2,
        leftY + leftH / 2 + 6,
        1.45,
        "rgba(0, 229, 255, 0.85)",
        "rgba(110, 245, 255, 0.65)",
        false
      );
    }

    // Feedback text inside left panel
    if (state.level2.feedback) {
      const isCorrect = state.level2.feedback.type === "correct";
      ctx.fillStyle = isCorrect ? "#00e5ff" : "#ff3b5c";
      ctx.font = "700 18px 'Segoe UI', sans-serif";
      ctx.fillText(state.level2.feedback.text, leftX + leftW / 2, leftY + leftH - 24);
    }

    // Right Panel: 2x2 Grid of Confusing Shadow Combinations
    state.level2.options.forEach((opt, idx) => {
      let borderColor = "#232b3e";
      let bgColor = "rgba(17, 21, 32, 0.92)";

      if (opt.status === "correct") {
        borderColor = "#00e5ff";
        bgColor = "rgba(0, 229, 255, 0.14)";
      } else if (opt.status === "wrong") {
        borderColor = "#ff3b5c";
        bgColor = "rgba(255, 59, 92, 0.14)";
      }

      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(opt.x, opt.y, opt.width, opt.height, 10);
      ctx.fill();
      ctx.stroke();

      renderConfusingPattern(opt.x, opt.y, opt.width, opt.height, opt.patternSeed);

      ctx.fillStyle = "#8a94a6";
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${idx + 1}`, opt.x + 12, opt.y + 22);

      renderCombo(
        ctx,
        opt,
        opt.x + opt.width / 2,
        opt.y + opt.height / 2 + 4,
        1.0,
        "rgba(4, 6, 10, 0.92)",
        "rgba(10, 14, 22, 0.85)",
        true
      );
    });

    if (state.level2.solved) {
      const label = state.level2.round + 1 < LEVEL2_ROUNDS ? "Next Round →" : "Finish Level →";
      renderNextButton(label);
    } else if (state.levelFailed) {
      renderNextButton("Retry Level 2");
    }
  }

  function renderLevel3() {
    // Top bar: Round, Attempts, Timer
    ctx.fillStyle = "rgba(17, 21, 32, 0.9)";
    ctx.strokeStyle = "#232b3e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(40, 24, canvas.width - 80, 44, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = "700 14px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#00e5ff";
    ctx.fillText(`DECODER ${state.level3.round + 1} / ${LEVEL3_ROUNDS}`, 64, 51);

    ctx.textAlign = "center";
    ctx.fillStyle = state.level3.attemptsLeft <= 1 ? "#ff3b5c" : "#e5e9f0";
    ctx.fillText(
      `ATTEMPTS: ${state.level3.attemptsLeft} / ${LEVEL3_MAX_ATTEMPTS}`,
      canvas.width / 2,
      51
    );

    const timeSec = Math.ceil(state.level3.timeLeft);
    ctx.textAlign = "right";
    ctx.fillStyle = timeSec <= 7 ? "#ff3b5c" : "#00e5ff";
    ctx.fillText(`TIME: ${timeSec}s`, canvas.width - 64, 51);

    // Sequence strip (5 slots)
    const slotW = 140;
    const slotH = 140;
    const slotGap = 24;
    const totalSeqW = 5 * slotW + 4 * slotGap;
    const seqStartX = (canvas.width - totalSeqW) / 2;
    const seqY = 104;

    ctx.fillStyle = "#8a94a6";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("DECODE THE ROTATING SHADOW SEQUENCE", canvas.width / 2, 90);

    state.level3.sequence.forEach((item, idx) => {
      const sx = seqStartX + idx * (slotW + slotGap);
      ctx.fillStyle = item.isMissing ? "rgba(0, 229, 255, 0.08)" : "rgba(17, 21, 32, 0.92)";
      ctx.strokeStyle = item.isMissing ? "#00e5ff" : "#232b3e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx, seqY, slotW, slotH, 10);
      ctx.fill();
      ctx.stroke();

      if (item.isMissing && !state.level3.solved) {
        ctx.fillStyle = "#00e5ff";
        ctx.font = "700 36px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("?", sx + slotW / 2, seqY + slotH / 2 + 12);
      } else {
        const wobble = Math.sin(state.level3.animTime * 2.5 + idx) * 0.06;
        ctx.save();
        ctx.translate(sx + slotW / 2, seqY + slotH / 2);
        ctx.rotate(item.rot + wobble);
        SHAPES[item.shape](ctx, 38, item.isMissing ? "#00e5ff" : "#04060a");
        ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    });

    // Feedback
    if (state.level3.feedback) {
      const isCorrect = state.level3.feedback.type === "correct";
      ctx.fillStyle = isCorrect ? "#00e5ff" : "#ff3b5c";
      ctx.font = "700 18px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.level3.feedback.text, canvas.width / 2, 278);
    } else {
      ctx.fillStyle = "#8a94a6";
      ctx.font = "600 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SELECT THE MISSING SHADOW PIECE", canvas.width / 2, 298);
    }

    // 4 Options
    state.level3.options.forEach((opt, idx) => {
      let borderColor = "#232b3e";
      let bgColor = "rgba(17, 21, 32, 0.92)";

      if (opt.status === "correct") {
        borderColor = "#00e5ff";
        bgColor = "rgba(0, 229, 255, 0.14)";
      } else if (opt.status === "wrong") {
        borderColor = "#ff3b5c";
        bgColor = "rgba(255, 59, 92, 0.14)";
      }

      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(opt.x, opt.y, opt.width, opt.height, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#8a94a6";
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${idx + 1}`, opt.x + 12, opt.y + 22);

      ctx.save();
      ctx.translate(opt.x + opt.width / 2, opt.y + opt.height / 2 + 4);
      ctx.rotate(opt.rot);
      SHAPES[opt.shape](ctx, 38, "#04060a");
      ctx.strokeStyle = "rgba(229, 233, 240, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });

    if (state.level3.solved) {
      const label = state.level3.round + 1 < LEVEL3_ROUNDS ? "Next Sequence →" : "Finish Level →";
      renderNextButton(label);
    } else if (state.levelFailed) {
      renderNextButton("Retry Level 3");
    }
  }

  function renderLevel4() {
    // Top bar: Round, Attempts, Phase/Timer
    ctx.fillStyle = "rgba(17, 21, 32, 0.9)";
    ctx.strokeStyle = "#232b3e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(40, 24, canvas.width - 80, 44, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = "700 14px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#00e5ff";
    ctx.fillText(`MEMORY ${state.level4.round + 1} / ${LEVEL4_ROUNDS}`, 64, 51);

    ctx.textAlign = "center";
    ctx.fillStyle = state.level4.attemptsLeft <= 1 ? "#ff3b5c" : "#e5e9f0";
    ctx.fillText(
      `ATTEMPTS: ${state.level4.attemptsLeft} / ${LEVEL4_MAX_ATTEMPTS}`,
      canvas.width / 2,
      51
    );

    ctx.textAlign = "right";
    if (state.level4.phase === "MEMORIZE") {
      ctx.fillStyle = "#00e5ff";
      ctx.fillText(`MEMORIZE: ${state.level4.memorizeTimer.toFixed(1)}s`, canvas.width - 64, 51);
    } else {
      const timeSec = Math.ceil(state.level4.recallTimeLeft);
      ctx.fillStyle = timeSec <= 6 ? "#ff3b5c" : "#00e5ff";
      ctx.fillText(`TIME: ${timeSec}s`, canvas.width - 64, 51);
    }

    // Target Prompt Area
    if (state.level4.phase === "MEMORIZE") {
      ctx.fillStyle = "#00e5ff";
      ctx.font = "700 18px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MEMORIZE THE SHADOW POSITIONS!", canvas.width / 2, 122);
    } else {
      ctx.fillStyle = "#8a94a6";
      ctx.font = "600 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FIND THIS HIDDEN SHADOW:", canvas.width / 2 - 60, 124);

      ctx.save();
      ctx.translate(canvas.width / 2 + 70, 118);
      ctx.rotate(state.level4.targetRot);
      SHAPES[state.level4.targetShape](ctx, 26, "#00e5ff");
      ctx.restore();
    }

    // Memory Grid Tiles
    state.level4.tiles.forEach((tile) => {
      let borderColor = "#232b3e";
      let bgColor = "rgba(17, 21, 32, 0.92)";

      if (tile.status === "correct") {
        borderColor = "#00e5ff";
        bgColor = "rgba(0, 229, 255, 0.14)";
      } else if (tile.status === "wrong") {
        borderColor = "#ff3b5c";
        bgColor = "rgba(255, 59, 92, 0.14)";
      }

      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(tile.x, tile.y, tile.width, tile.height, 10);
      ctx.fill();
      ctx.stroke();

      const showShape = state.level4.phase === "MEMORIZE" || tile.revealed;
      if (showShape) {
        ctx.save();
        ctx.translate(tile.x + tile.width / 2, tile.y + tile.height / 2);
        ctx.rotate(tile.rot);
        SHAPES[tile.shape](ctx, 34, tile.status === "correct" ? "#00e5ff" : "#04060a");
        ctx.strokeStyle = "rgba(0, 229, 255, 0.32)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = "#232b3e";
        ctx.font = "700 28px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("?", tile.x + tile.width / 2, tile.y + tile.height / 2 + 10);
      }
    });

    if (state.level4.feedback) {
      const isCorrect = state.level4.feedback.type === "correct";
      ctx.fillStyle = isCorrect ? "#00e5ff" : "#ff3b5c";
      ctx.font = "700 18px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.level4.feedback.text, canvas.width / 2, 468);
    }

    if (state.level4.solved) {
      const label = state.level4.round + 1 < LEVEL4_ROUNDS ? "Next Grid →" : "Finish Level →";
      renderNextButton(label);
    } else if (state.levelFailed) {
      renderNextButton("Retry Level 4");
    }
  }

  function renderLevel5() {
    // Top bar: Round, Attempts, Timer
    ctx.fillStyle = "rgba(17, 21, 32, 0.9)";
    ctx.strokeStyle = "#232b3e";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(40, 24, canvas.width - 80, 44, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = "700 14px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#00e5ff";
    ctx.fillText(`ECLIPSE ${state.level5.round + 1} / ${LEVEL5_ROUNDS}`, 64, 51);

    ctx.textAlign = "center";
    ctx.fillStyle = state.level5.attemptsLeft <= 1 ? "#ff3b5c" : "#e5e9f0";
    ctx.fillText(
      `ATTEMPTS: ${state.level5.attemptsLeft} / ${LEVEL5_MAX_ATTEMPTS}`,
      canvas.width / 2,
      51
    );

    const timeSec = Math.ceil(state.level5.timeLeft);
    ctx.textAlign = "right";
    ctx.fillStyle = timeSec <= 6 ? "#ff3b5c" : "#00e5ff";
    ctx.fillText(`TIME: ${timeSec}s`, canvas.width - 64, 51);

    // Center-top rotating Eclipse Ring
    const cx = canvas.width / 2;
    const cy = 172;
    ctx.fillStyle = "rgba(17, 21, 32, 0.94)";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (state.level5.targetCombo) {
      const spin = state.level5.animTime * (0.6 + state.level5.round * 0.35);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(spin);
      renderCombo(
        ctx,
        state.level5.targetCombo,
        0,
        0,
        1.1,
        "rgba(0, 229, 255, 0.85)",
        "rgba(110, 245, 255, 0.6)",
        false
      );
      ctx.restore();
    }

    if (state.level5.feedback) {
      const isCorrect = state.level5.feedback.type === "correct";
      ctx.fillStyle = isCorrect ? "#00e5ff" : "#ff3b5c";
      ctx.font = "700 18px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.level5.feedback.text, cx, 286);
    } else {
      ctx.fillStyle = "#8a94a6";
      ctx.font = "600 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MATCH THE ROTATING ECLIPSE SHADOW", cx, 286);
    }

    // 4 Eclipse Options
    state.level5.options.forEach((opt, idx) => {
      let borderColor = "#232b3e";
      let bgColor = "rgba(17, 21, 32, 0.92)";

      if (opt.status === "correct") {
        borderColor = "#00e5ff";
        bgColor = "rgba(0, 229, 255, 0.14)";
      } else if (opt.status === "wrong") {
        borderColor = "#ff3b5c";
        bgColor = "rgba(255, 59, 92, 0.14)";
      }

      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(opt.x, opt.y, opt.width, opt.height, 10);
      ctx.fill();
      ctx.stroke();

      renderConfusingPattern(opt.x, opt.y, opt.width, opt.height, opt.patternSeed);

      ctx.fillStyle = "#8a94a6";
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${idx + 1}`, opt.x + 12, opt.y + 22);

      renderCombo(
        ctx,
        opt,
        opt.x + opt.width / 2,
        opt.y + opt.height / 2 + 4,
        0.92,
        "rgba(4, 6, 10, 0.94)",
        "rgba(10, 14, 22, 0.85)",
        true
      );
    });

    if (state.level5.solved) {
      const label = state.level5.round + 1 < LEVEL5_ROUNDS ? "Next Eclipse →" : "Claim Victory →";
      renderNextButton(label);
    } else if (state.levelFailed) {
      renderNextButton("Retry Level 5");
    }
  }

  function renderFeedback() {
    const { feedback } = state.puzzle;
    if (!feedback) return;

    const isCorrect = feedback.type === "correct";
    ctx.fillStyle = isCorrect ? "#00e5ff" : "#ff3b5c";
    ctx.font = "700 20px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(feedback.text, canvas.width / 2, 266);
  }

  function renderNextButton(label) {
    const { x, y, width, height } = nextButtonRect;
    ctx.fillStyle = "rgba(0, 229, 255, 0.16)";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e5e9f0";
    ctx.font = "700 15px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + width / 2, y + 25);
  }

  function renderLevelComplete() {
    const cardW = 460;
    const cardH = 220;
    const cardX = (canvas.width - cardW) / 2;
    const cardY = 140;

    ctx.fillStyle = "rgba(17, 21, 32, 0.96)";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#00e5ff";
    ctx.font = "700 28px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`LEVEL ${state.level} COMPLETE!`, canvas.width / 2, cardY + 66);

    ctx.fillStyle = "#e5e9f0";
    ctx.font = "600 18px 'Segoe UI', sans-serif";
    ctx.fillText(`Final Score: ${state.score}`, canvas.width / 2, cardY + 114);

    ctx.fillStyle = "#8a94a6";
    ctx.font = "400 14px 'Segoe UI', sans-serif";
    const subText =
      state.level < LEVELS.length
        ? `Level ${state.level + 1} Unlocked!`
        : "You completed all levels!";
    ctx.fillText(subText, canvas.width / 2, cardY + 148);

    const btnLabel =
      state.level < LEVELS.length ? `Next: Level ${state.level + 1} →` : "Level Select →";
    renderNextButton(btnLabel);
  }

  function renderBursts() {
    state.anim.bursts.forEach((b) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.alpha);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  function renderPausedOverlay() {
    ctx.fillStyle = "rgba(5, 7, 10, 0.86)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#00e5ff";
    ctx.font = "700 32px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2 - 12);

    ctx.fillStyle = "#8a94a6";
    ctx.font = "400 15px 'Segoe UI', sans-serif";
    ctx.fillText("Click Resume or press P to continue.", canvas.width / 2, canvas.height / 2 + 24);
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    if (state.anim.shake > 0) {
      const mag = state.anim.shake * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    renderGrid();

    if (state.mode === GameState.LEVEL_SELECT) {
      renderLevelSelect();
      renderBursts();
      ctx.restore();
      return;
    }

    if (state.levelComplete) {
      renderLevelComplete();
      renderBursts();
      ctx.restore();
      return;
    }

    if (state.level === 2) {
      renderLevel2();
      renderHintButton();
      renderBursts();
      ctx.restore();
      return;
    }

    if (state.level === 3) {
      renderLevel3();
      renderHintButton();
      renderBursts();
      ctx.restore();
      return;
    }

    if (state.level === 4) {
      renderLevel4();
      renderHintButton();
      renderBursts();
      ctx.restore();
      return;
    }

    if (state.level === 5) {
      renderLevel5();
      renderHintButton();
      renderBursts();
      ctx.restore();
      return;
    }

    renderTargetObject();
    renderOptions();
    renderFeedback();
    renderHintButton();
    renderBursts();
    if (state.mode === GameState.PAUSED) {
      renderPausedOverlay();
    }
    ctx.restore();

    // Level 1 Timer
    const l1Time = Math.ceil(state.puzzle.timeLeft);
    ctx.fillStyle = l1Time <= 8 ? "#ff3b5c" : "#00e5ff";
    ctx.font = "700 15px 'Segoe UI', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`TIME: ${l1Time}s`, canvas.width - 40, 38);

    if (state.puzzle.solved) {
      const label =
        state.puzzleIndex + 1 < PUZZLES_PER_LEVEL ? "Next Puzzle →" : "Finish Level →";
      renderNextButton(label);
    } else if (state.levelFailed) {
      renderNextButton("Retry Level 1");
    }
  }

  function loop(timestamp) {
    const dt = state.lastTime ? Math.min(0.05, (timestamp - state.lastTime) / 1000) : 0;
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function isInsideRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
  }

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (state.mode === GameState.LEVEL_SELECT) {
      if (isInsideRect(x, y, backButtonRect)) {
        backToOverlay();
        return;
      }
      const cards = getLevelCardRects();
      const clickedCard = cards.find((card) => isInsideRect(x, y, card));
      if (clickedCard) {
        startLevel(clickedCard.id);
      }
      return;
    }

    if (state.mode !== GameState.RUNNING) return;

    const canAdvance =
      state.puzzle.solved ||
      state.level2.solved ||
      state.level3.solved ||
      state.level4.solved ||
      state.level5.solved ||
      state.levelComplete ||
      state.levelFailed;

    if (canAdvance && isInsideRect(x, y, nextButtonRect)) {
      advancePuzzle();
      return;
    }

    if (isInsideRect(x, y, hintButtonRect)) {
      useHint();
      return;
    }

    let activeOptions = state.puzzle.options;
    if (state.level === 2) activeOptions = state.level2.options;
    else if (state.level === 3) activeOptions = state.level3.options;
    else if (state.level === 4) activeOptions = state.level4.tiles;
    else if (state.level === 5) activeOptions = state.level5.options;
    const index = activeOptions.findIndex((opt) => isInsideRect(x, y, opt));
    if (index !== -1) {
      checkAnswer(index);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "p" || e.key === "P" || e.key === "Escape") {
      togglePause();
      return;
    }
    if (state.mode !== GameState.RUNNING) return;
    const canAdvance =
      state.puzzle.solved ||
      state.level2.solved ||
      state.levelComplete ||
      state.levelFailed;

    if (e.key >= "1" && e.key <= "4") {
      checkAnswer(Number(e.key) - 1);
    } else if (e.key === "h" || e.key === "H") {
      useHint();
    } else if ((e.key === "Enter" || e.key === " ") && canAdvance) {
      e.preventDefault();
      advancePuzzle();
    }
  });

  btnHome.addEventListener("click", () => {
    SoundFX.click();
    backToOverlay();
  });
  btnLevels.addEventListener("click", () => {
    SoundFX.click();
    openLevelSelect();
  });
  btnSound.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    btnSound.textContent = state.soundEnabled ? "Sound: ON" : "Sound: OFF";
    if (settingSound) settingSound.checked = state.soundEnabled;
    saveSettings();
    if (state.soundEnabled) SoundFX.click();
  });
  btnStats.addEventListener("click", () => {
    SoundFX.click();
    renderStatsModal();
    statsModal.classList.remove("hidden");
  });
  btnStatsClose.addEventListener("click", () => {
    SoundFX.click();
    statsModal.classList.add("hidden");
  });
  btnSettings.addEventListener("click", () => {
    SoundFX.click();
    settingsModal.classList.remove("hidden");
  });
  btnSettingsClose.addEventListener("click", () => {
    SoundFX.click();
    state.soundEnabled = settingSound.checked;
    state.animationsEnabled = settingAnimations.checked;
    state.showHints = settingHints.checked;
    btnSound.textContent = state.soundEnabled ? "Sound: ON" : "Sound: OFF";
    saveSettings();
    settingsModal.classList.add("hidden");
  });
  btnPause.addEventListener("click", () => {
    SoundFX.click();
    togglePause();
  });
  btnStart.addEventListener("click", () => {
    SoundFX.click();
    openLevelSelect();
  });
  btnRetry.addEventListener("click", () => {
    SoundFX.click();
    if (state.mode === GameState.RUNNING) {
      startLevel(state.level);
    }
  });
  btnOverlayStart.addEventListener("click", () => {
    SoundFX.click();
    openLevelSelect();
  });
  btnReset.addEventListener("click", () => {
    SoundFX.click();
    if (
      window.confirm(
        "Restart the entire game? This will reset your saved progress and unlocked levels."
      )
    ) {
      resetGame();
    }
  });

  loadSettings();
  loadProgress();
  buildPuzzleQueue();
  createPuzzle();
  updateHud();
  requestAnimationFrame(loop);
})();

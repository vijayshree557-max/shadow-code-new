(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudLevel = document.getElementById("hud-level");
  const hudScore = document.getElementById("hud-score");
  const hudState = document.getElementById("hud-state");
  const statusMessage = document.getElementById("status-message");
  const overlay = document.getElementById("overlay");

  const btnStart = document.getElementById("btn-start");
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
  const LEVEL2_ROUNDS = 3;
  const LEVEL2_MAX_ATTEMPTS = 3;
  const LEVEL2_TIME_LIMIT = 30;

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

  const state = {
    mode: GameState.READY,
    level: 1,
    unlockedLevel: 1,
    score: 0,
    puzzleIndex: 0,
    levelComplete: false,
    levelFailed: false,
    lastTime: 0,
    puzzleQueue: [],
    puzzle: {
      targetShape: "rocket",
      options: [],
      selectedIndex: -1,
      feedback: null, // { type: "correct" | "wrong", text: string }
      solved: false,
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
  };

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
  }

  function setStatus(message) {
    statusMessage.textContent = message;
  }

  function openLevelSelect() {
    state.mode = GameState.LEVEL_SELECT;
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
    } else {
      buildPuzzleQueue();
      createPuzzle();
      updateHud();
      setStatus(
        `Level ${state.level} (Puzzle ${state.puzzleIndex + 1}/${PUZZLES_PER_LEVEL}): Select the matching shadow.`
      );
    }
  }

  function backToOverlay() {
    state.mode = GameState.READY;
    overlay.classList.remove("hidden");
    updateHud();
    setStatus("System ready. Press Start to open Level Selection.");
  }

  function resetGame() {
    state.mode = GameState.READY;
    state.level = 1;
    state.unlockedLevel = 1;
    state.score = 0;
    state.puzzleIndex = 0;
    state.levelComplete = false;
    state.levelFailed = false;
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
        setStatus(`Level 2 Complete! Final Score: ${state.score}. Level 3 unlocked!`);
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
      if (state.level < LEVELS.length) {
        state.unlockedLevel = Math.max(state.unlockedLevel, state.level + 1);
        setStatus(
          `Level ${state.level} Complete! Final Score: ${state.score}. Level ${state.level + 1} unlocked!`
        );
      } else {
        setStatus(`All Levels Complete! Final Score: ${state.score}.`);
      }
    }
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

  function checkAnswer(index) {
    if (state.mode !== GameState.RUNNING || state.levelComplete || state.levelFailed) return;

    if (state.level === 2) {
      checkLevel2Answer(index);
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
      state.score = Math.max(0, state.score - 25);
      state.puzzle.feedback = {
        type: "wrong",
        text: "WRONG SHADOW! -25 pts",
      };
      updateHud();
      setStatus("Wrong shadow! Try another option.");
    }
  }

  function update(dt) {
    if (
      state.mode !== GameState.RUNNING ||
      state.level !== 2 ||
      state.level2.solved ||
      state.levelComplete ||
      state.levelFailed
    ) {
      return;
    }

    state.level2.timeLeft = Math.max(0, state.level2.timeLeft - dt);
    if (state.level2.timeLeft <= 0) {
      state.levelFailed = true;
      state.level2.feedback = {
        type: "wrong",
        text: "TIME'S UP!",
      };
      setStatus("Time ran out! Click Retry Level 2 to try again.");
    }
  }

  function renderGrid() {
    ctx.strokeStyle = "rgba(35, 43, 62, 0.45)";
    ctx.lineWidth = 1;
    const step = 40;

    for (let x = 0; x <= canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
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
    ctx.fillText("Complete each level to unlock the next challenge.", canvas.width / 2, 122);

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

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    renderGrid();

    if (state.mode === GameState.LEVEL_SELECT) {
      renderLevelSelect();
      return;
    }

    if (state.levelComplete) {
      renderLevelComplete();
      return;
    }

    if (state.level === 2) {
      renderLevel2();
      return;
    }

    renderTargetObject();
    renderOptions();
    renderFeedback();

    if (state.puzzle.solved) {
      const label =
        state.puzzleIndex + 1 < PUZZLES_PER_LEVEL ? "Next Puzzle →" : "Finish Level →";
      renderNextButton(label);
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
      state.levelComplete ||
      state.levelFailed;

    if (canAdvance && isInsideRect(x, y, nextButtonRect)) {
      advancePuzzle();
      return;
    }

    const activeOptions = state.level === 2 ? state.level2.options : state.puzzle.options;
    const index = activeOptions.findIndex((opt) => isInsideRect(x, y, opt));
    if (index !== -1) {
      checkAnswer(index);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (state.mode !== GameState.RUNNING) return;
    const canAdvance =
      state.puzzle.solved ||
      state.level2.solved ||
      state.levelComplete ||
      state.levelFailed;

    if (e.key >= "1" && e.key <= "4") {
      checkAnswer(Number(e.key) - 1);
    } else if ((e.key === "Enter" || e.key === " ") && canAdvance) {
      e.preventDefault();
      advancePuzzle();
    }
  });

  btnStart.addEventListener("click", openLevelSelect);
  btnOverlayStart.addEventListener("click", openLevelSelect);
  btnReset.addEventListener("click", resetGame);

  resetGame();
  requestAnimationFrame(loop);
})();

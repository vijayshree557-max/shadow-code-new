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
    puzzleQueue: [],
    puzzle: {
      targetShape: "rocket",
      options: [],
      selectedIndex: -1,
      feedback: null, // { type: "correct" | "wrong", text: string }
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

  /** Build a shadow matching puzzle with 1 target object and 4 randomized shadow options. */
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
      status: "idle", // "idle" | "correct" | "wrong"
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
    buildPuzzleQueue();
    createPuzzle();
    state.mode = GameState.RUNNING;
    overlay.classList.add("hidden");
    updateHud();
    setStatus(
      `Level ${state.level} (Puzzle ${state.puzzleIndex + 1}/${PUZZLES_PER_LEVEL}): Select the matching shadow.`
    );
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
    buildPuzzleQueue();
    createPuzzle();
    overlay.classList.remove("hidden");
    updateHud();
    setStatus("System reset. Waiting for input...");
  }

  function advancePuzzle() {
    if (state.levelComplete) {
      if (state.unlockedLevel < state.level + 1 || state.level >= LEVELS.length) {
        openLevelSelect();
        return;
      }
      startLevel(state.level + 1);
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

  function checkAnswer(index) {
    if (state.mode !== GameState.RUNNING || state.puzzle.solved || state.levelComplete) return;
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
    // Back button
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

    // Title
    ctx.fillStyle = "#00e5ff";
    ctx.font = "700 28px 'Segoe UI', sans-serif";
    ctx.fillText("SELECT LEVEL", canvas.width / 2, 92);

    ctx.fillStyle = "#8a94a6";
    ctx.font = "400 14px 'Segoe UI', sans-serif";
    ctx.fillText("Complete each level to unlock the next challenge.", canvas.width / 2, 122);

    // 5 Level Cards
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

      // Level number
      ctx.fillStyle = unlocked ? "#e5e9f0" : "#5c6578";
      ctx.font = "700 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`LEVEL ${card.id}`, card.x + card.width / 2, card.y + 30);

      // Unique icon
      ctx.save();
      ctx.translate(card.x + card.width / 2, card.y + 98);
      SHAPES[card.icon](ctx, 34, unlocked ? "#00e5ff" : "#2d3548");
      ctx.restore();

      // Level name
      ctx.fillStyle = unlocked ? "#e5e9f0" : "#5c6578";
      ctx.font = "600 14px 'Segoe UI', sans-serif";
      ctx.fillText(card.name, card.x + card.width / 2, card.y + 162);

      // Lock / Unlock status badge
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

    renderTargetObject();
    renderOptions();
    renderFeedback();

    if (state.puzzle.solved) {
      const label =
        state.puzzleIndex + 1 < PUZZLES_PER_LEVEL ? "Next Puzzle →" : "Finish Level →";
      renderNextButton(label);
    }
  }

  function loop() {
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

    if ((state.puzzle.solved || state.levelComplete) && isInsideRect(x, y, nextButtonRect)) {
      advancePuzzle();
      return;
    }

    const index = state.puzzle.options.findIndex((opt) => isInsideRect(x, y, opt));
    if (index !== -1) {
      checkAnswer(index);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (state.mode !== GameState.RUNNING) return;
    if (e.key >= "1" && e.key <= "4") {
      checkAnswer(Number(e.key) - 1);
    } else if ((e.key === "Enter" || e.key === " ") && (state.puzzle.solved || state.levelComplete)) {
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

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

  const state = {
    mode: GameState.READY,
    level: 1,
    score: 0,
    lastTime: 0,
    puzzle: {
      targetShape: "rocket",
      options: [],
      selectedIndex: -1,
      feedback: null, // { type: "correct" | "wrong", text: string, timer: number }
      locked: false,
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

  /** Build a shadow matching puzzle with 1 target object and 4 shadow options. */
  function createPuzzle() {
    const shuffled = shuffle(SHAPE_NAMES);
    const targetShape = shuffled[0];
    const optionShapes = shuffle(shuffled.slice(0, 4));

    const cardWidth = 170;
    const cardHeight = 150;
    const gap = 28;
    const totalWidth = optionShapes.length * cardWidth + (optionShapes.length - 1) * gap;
    const startX = (canvas.width - totalWidth) / 2;
    const cardY = 320;

    state.puzzle.targetShape = targetShape;
    state.puzzle.selectedIndex = -1;
    state.puzzle.feedback = null;
    state.puzzle.locked = false;
    state.puzzle.options = optionShapes.map((shape, index) => ({
      shape,
      x: startX + index * (cardWidth + gap),
      y: cardY,
      width: cardWidth,
      height: cardHeight,
      status: "idle", // "idle" | "correct" | "wrong"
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

  function startGame() {
    if (state.mode === GameState.RUNNING) return;
    if (state.puzzle.options.length === 0) {
      createPuzzle();
    }
    state.mode = GameState.RUNNING;
    overlay.classList.add("hidden");
    updateHud();
    setStatus("Level 1: Click the shadow that matches the object above (or press 1-4).");
  }

  function resetGame() {
    state.mode = GameState.READY;
    state.level = 1;
    state.score = 0;
    createPuzzle();
    overlay.classList.remove("hidden");
    updateHud();
    setStatus("System reset. Waiting for input...");
  }

  function checkAnswer(index) {
    if (state.mode !== GameState.RUNNING || state.puzzle.locked) return;
    const option = state.puzzle.options[index];
    if (!option) return;

    state.puzzle.selectedIndex = index;

    if (option.shape === state.puzzle.targetShape) {
      option.status = "correct";
      state.puzzle.locked = true;
      state.score += 100;
      state.puzzle.feedback = {
        type: "correct",
        text: "CORRECT! +100 pts",
        timer: 1.1,
      };
      updateHud();
      setStatus("Correct shadow matched! +100 points. Loading next puzzle...");
    } else {
      option.status = "wrong";
      state.score = Math.max(0, state.score - 25);
      state.puzzle.feedback = {
        type: "wrong",
        text: "WRONG SHADOW! -25 pts",
        timer: 1.0,
      };
      updateHud();
      setStatus("Wrong shadow! Try another option.");
    }
  }

  function update(dt) {
    if (state.mode !== GameState.RUNNING) return;

    const { feedback } = state.puzzle;
    if (feedback) {
      feedback.timer -= dt;
      if (feedback.timer <= 0) {
        if (feedback.type === "correct") {
          state.level += 1;
          createPuzzle();
          updateHud();
          setStatus(`Level ${state.level}: Match the new object to its shadow.`);
        } else {
          state.puzzle.feedback = null;
        }
      }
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

  function renderTargetObject() {
    const centerX = canvas.width / 2;
    const centerY = 145;

    // Pedestal / frame
    ctx.fillStyle = "rgba(17, 21, 32, 0.9)";
    ctx.strokeStyle = "#232b3e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(centerX - 110, 48, 220, 190, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#8a94a6";
    ctx.font = "600 13px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TARGET OBJECT", centerX, 72);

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

      // Option number badge
      ctx.fillStyle = "#8a94a6";
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${idx + 1}`, opt.x + 12, opt.y + 22);

      // Shadow silhouette
      ctx.save();
      ctx.translate(opt.x + opt.width / 2, opt.y + opt.height / 2 + 4);
      SHAPES[opt.shape](ctx, 44, "#04060a");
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

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    renderGrid();
    renderTargetObject();
    renderOptions();
    renderFeedback();
  }

  function loop(timestamp) {
    const dt = state.lastTime ? Math.min(0.05, (timestamp - state.lastTime) / 1000) : 0;
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  canvas.addEventListener("click", (e) => {
    if (state.mode !== GameState.RUNNING) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const index = state.puzzle.options.findIndex(
      (opt) => x >= opt.x && x <= opt.x + opt.width && y >= opt.y && y <= opt.y + opt.height
    );
    if (index !== -1) {
      checkAnswer(index);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (state.mode !== GameState.RUNNING) return;
    if (e.key >= "1" && e.key <= "4") {
      checkAnswer(Number(e.key) - 1);
    }
  });

  btnStart.addEventListener("click", startGame);
  btnOverlayStart.addEventListener("click", startGame);
  btnReset.addEventListener("click", resetGame);

  resetGame();
  requestAnimationFrame(loop);
})();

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

  const state = {
    mode: GameState.READY,
    level: 1,
    score: 0,
    lastTime: 0,
    keys: new Set(),
    player: {
      x: canvas.width / 2,
      y: canvas.height / 2,
      radius: 14,
      speed: 240,
      color: "#00e5ff",
    },
    nodes: [],
  };

  /** Spawn collectible data nodes on the canvas. */
  function spawnNodes(count = 5) {
    state.nodes = [];
    const padding = 40;
    for (let i = 0; i < count; i += 1) {
      state.nodes.push({
        x: padding + Math.random() * (canvas.width - padding * 2),
        y: padding + Math.random() * (canvas.height - padding * 2),
        radius: 8,
        collected: false,
      });
    }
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
    if (state.nodes.length === 0) {
      spawnNodes(5);
    }
    state.mode = GameState.RUNNING;
    overlay.classList.add("hidden");
    updateHud();
    setStatus("Infiltration active. Collect glowing data nodes.");
  }

  function resetGame() {
    state.mode = GameState.READY;
    state.level = 1;
    state.score = 0;
    state.player.x = canvas.width / 2;
    state.player.y = canvas.height / 2;
    spawnNodes(5);
    overlay.classList.remove("hidden");
    updateHud();
    setStatus("System reset. Waiting for input...");
  }

  function update(dt) {
    if (state.mode !== GameState.RUNNING) return;

    const { player, keys } = state;
    let dx = 0;
    let dy = 0;

    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;
    }

    player.x = Math.max(
      player.radius,
      Math.min(canvas.width - player.radius, player.x + dx * player.speed * dt)
    );
    player.y = Math.max(
      player.radius,
      Math.min(canvas.height - player.radius, player.y + dy * player.speed * dt)
    );

    // Check node collection
    let remaining = 0;
    for (const node of state.nodes) {
      if (node.collected) continue;
      const dist = Math.hypot(player.x - node.x, player.y - node.y);
      if (dist < player.radius + node.radius) {
        node.collected = true;
        state.score += 100;
        updateHud();
      } else {
        remaining += 1;
      }
    }

    if (remaining === 0) {
      state.level += 1;
      spawnNodes(4 + state.level);
      updateHud();
      setStatus(`Level ${state.level} reached. New nodes deployed.`);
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

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    renderGrid();

    // Render data nodes
    for (const node of state.nodes) {
      if (node.collected) continue;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = "#ff3b5c";
      ctx.fill();
    }

    // Render player
    const { player } = state;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = player.color;
    ctx.fill();
  }

  function loop(timestamp) {
    const dt = state.lastTime ? Math.min(0.05, (timestamp - state.lastTime) / 1000) : 0;
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", (e) => {
    state.keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    state.keys.delete(e.code);
  });

  btnStart.addEventListener("click", startGame);
  btnOverlayStart.addEventListener("click", startGame);
  btnReset.addEventListener("click", resetGame);

  resetGame();
  requestAnimationFrame(loop);
})();

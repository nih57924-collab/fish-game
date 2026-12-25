(function () {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI elements
  const hud = document.getElementById('hud');
  const scoreValueEl = document.getElementById('scoreValue');
  const hudBestValueEl = document.getElementById('hudBestValue');
  const comboBadgeEl = document.getElementById('comboBadge');
  const stageNameEl = document.getElementById('stageName');
  const sizeLabelEl = document.getElementById('sizeLabel');
  const progressFillEl = document.getElementById('progressFill');
  const muteBtn = document.getElementById('muteBtn');
  const soundOnIcon = document.getElementById('soundOnIcon');
  const soundOffIcon = document.getElementById('soundOffIcon');
  const pauseBtn = document.getElementById('pauseBtn');
  const statusBar = document.getElementById('statusBar');
  const shieldPill = document.getElementById('shieldPill');
  const speedPill = document.getElementById('speedPill');
  const toastBanner = document.getElementById('toastBanner');
  const toastText = document.getElementById('toastText');
  const boostBtn = document.getElementById('boostBtn');
  const boostRingFill = document.getElementById('boostRingFill');

  const startOverlay = document.getElementById('startOverlay');
  const startBestRow = document.getElementById('startBestRow');
  const startBestValueEl = document.getElementById('startBestValue');
  const startBtn = document.getElementById('startBtn');

  const pauseOverlay = document.getElementById('pauseOverlay');
  const resumeBtn = document.getElementById('resumeBtn');
  const restartFromPauseBtn = document.getElementById('restartFromPauseBtn');
  const homeFromPauseBtn = document.getElementById('homeFromPauseBtn');

  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const newRecordBadge = document.getElementById('newRecordBadge');
  const gameOverTitle = document.getElementById('gameOverTitle');
  const finalScoreEl = document.getElementById('finalScore');
  const finalBestEl = document.getElementById('finalBest');
  const finalEatenEl = document.getElementById('finalEaten');
  const finalStageEl = document.getElementById('finalStage');
  const retryBtn = document.getElementById('retryBtn');
  const homeFromOverBtn = document.getElementById('homeFromOverBtn');

  const sound = new window.SoundEngine();

  const BEST_KEY = 'fish_game_best_score_v1';
  const RING_CIRCUMFERENCE = 2 * Math.PI * 39;

  // Evolution stages
  const STAGES = [
    { level: 1, name: '小鱼苗', minRadius: 15, maxRadius: 21, bodyColor: '#ff922b', finColor: '#ffd43b', stripeColor: '#fff5e6', glow: 'rgba(255, 200, 87, 0.35)' },
    { level: 2, name: '珊瑚精灵', minRadius: 21, maxRadius: 28, bodyColor: '#ff6b6b', finColor: '#ffe066', stripeColor: '#fff0f3', glow: 'rgba(255, 120, 120, 0.35)' },
    { level: 3, name: '碧波猎手', minRadius: 28, maxRadius: 36, bodyColor: '#22b8cf', finColor: '#63e6be', stripeColor: '#e6fcf5', glow: 'rgba(77, 224, 240, 0.38)' },
    { level: 4, name: '蔚蓝领主', minRadius: 36, maxRadius: 46, bodyColor: '#4c6ef5', finColor: '#ffd43b', stripeColor: '#edf2ff', glow: 'rgba(116, 143, 252, 0.42)' },
    { level: 5, name: '金鳞霸主', minRadius: 46, maxRadius: 58, bodyColor: '#f59f00', finColor: '#ffec99', stripeColor: '#fff9db', glow: 'rgba(255, 212, 59, 0.5)' },
    { level: 6, name: '深海巨兽', minRadius: 58, maxRadius: 82, bodyColor: '#7950f2', finColor: '#ff922b', stripeColor: '#f3f0ff', glow: 'rgba(167, 139, 250, 0.5)' },
  ];

  // Species templates for NPC fish
  const SPECIES = [
    { kind: 'sardine', colors: ['#74c0fc', '#a5d8ff', '#e7f5ff'], fin: '#339af0', speed: 1.18, scoreMul: 1.0, aspect: 0.52 },
    { kind: 'clown', colors: ['#ff7a18', '#ff922b', '#ffd8a8'], fin: '#ff6b00', speed: 1.0, scoreMul: 1.2, aspect: 0.62 },
    { kind: 'angel', colors: ['#f783ac', '#fcc2d7', '#ffe3ec'], fin: '#ffd43b', speed: 0.92, scoreMul: 1.25, aspect: 0.78 },
    { kind: 'tang', colors: ['#20c997', '#38d9a9', '#c3fae8'], fin: '#ffe066', speed: 1.08, scoreMul: 1.3, aspect: 0.66 },
    { kind: 'puffer', colors: ['#fcc419', '#ffe066', '#fff9db'], fin: '#f59f00', speed: 0.75, scoreMul: 1.6, aspect: 0.85 },
    { kind: 'barracuda', colors: ['#495057', '#868e96', '#dee2e6'], fin: '#339af0', speed: 1.32, scoreMul: 1.8, aspect: 0.42 },
    { kind: 'shark', colors: ['#2b4c6f', '#4f709c', '#dce7f3'], fin: '#1d3557', speed: 1.15, scoreMul: 2.5, aspect: 0.46 },
  ];

  const state = {
    mode: 'start', // 'start' | 'playing' | 'paused' | 'gameover'
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    scale: 1,
    time: 0,
    score: 0,
    bestScore: parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0,
    eatenCount: 0,
    combo: 0,
    comboTimer: 0,
    stageIndex: 0,
    shakeTime: 0,
    shakeStrength: 0,
    hitstop: 0,
    toastTimer: 0,
    spawnTimer: 0,
    pickupTimer: 0,
    hazardTimer: 0,
    bgFishTimer: 0,
    lastFrame: 0,
    rafId: null,
  };

  // Player state
  const player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: 16,
    targetRadius: 16,
    baseSpeed: 265,
    stamina: 100,
    maxStamina: 100,
    boosting: false,
    boostPressed: false,
    mouthOpen: 0,
    tailPhase: 0,
    shield: false,
    speedTimer: 0,
    stunTimer: 0,
    invulnTimer: 0,
    scalePop: 1,
  };

  // Input state
  const input = {
    pointerActive: false,
    pointerId: null,
    targetX: 0,
    targetY: 0,
    isMouseHover: false,
    keys: new Set(),
    lastPointerType: 'touch',
  };

  // World entities
  let fishes = [];
  let pickups = [];
  let jellies = [];
  let particles = [];
  let popups = [];
  let ripples = [];
  let bubbles = [];
  let corals = [];
  let kelps = [];
  let sunbeams = [];
  let motes = [];

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function getStageForRadius(r) {
    for (let i = STAGES.length - 1; i >= 0; i--) {
      if (r >= STAGES[i].minRadius) return i;
    }
    return 0;
  }

  function updateMuteIcon() {
    soundOnIcon.classList.toggle('hidden', sound.muted);
    soundOffIcon.classList.toggle('hidden', !sound.muted);
  }

  function updateBestUI() {
    hudBestValueEl.textContent = String(state.bestScore);
    startBestValueEl.textContent = String(state.bestScore);
    startBestRow.classList.toggle('hidden', state.bestScore <= 0);
  }

  function showToast(text, duration = 2.0) {
    toastText.textContent = text;
    toastBanner.classList.remove('hidden');
    // Force animation restart
    toastBanner.style.animation = 'none';
    void toastBanner.offsetWidth;
    toastBanner.style.animation = '';
    state.toastTimer = duration;
  }

  function buildEnvironment() {
    const w = state.width;
    const h = state.height;

    bubbles = Array.from({ length: Math.round(clamp(w / 28, 18, 42)) }, () => ({
      x: rand(0, w),
      y: rand(0, h),
      r: rand(1.6, 5.5),
      vy: rand(18, 46),
      swayAmp: rand(6, 20),
      swayFreq: rand(0.6, 1.8),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.14, 0.42),
    }));

    motes = Array.from({ length: Math.round(clamp(w / 32, 16, 36)) }, () => ({
      x: rand(0, w),
      y: rand(0, h),
      r: rand(0.8, 2.2),
      vx: rand(-8, 10),
      vy: rand(-5, 5),
      alpha: rand(0.12, 0.36),
    }));

    sunbeams = Array.from({ length: 6 }, (_, i) => ({
      x: (i / 5) * w + rand(-40, 40),
      width: rand(70, 150),
      alpha: rand(0.05, 0.11),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.25, 0.55),
    }));

    // Seabed corals
    corals = [];
    const coralPalette = ['#ff7a8a', '#ffa94d', '#b197fc', '#38d9a9', '#f783ac', '#66d9e8'];
    const count = Math.max(7, Math.floor(w / 95));
    for (let i = 0; i < count; i++) {
      corals.push({
        x: (i + rand(0.1, 0.9)) * (w / count),
        size: rand(24, 52) * state.scale,
        type: i % 3,
        color: coralPalette[i % coralPalette.length],
        alpha: rand(0.45, 0.72),
      });
    }

    // Swaying kelp
    kelps = [];
    const kelpCount = Math.max(6, Math.floor(w / 120));
    for (let i = 0; i < kelpCount; i++) {
      kelps.push({
        x: rand(20, w - 20),
        height: rand(70, 175) * Math.min(state.scale * 1.05, 1.25),
        segments: Math.floor(rand(4, 7)),
        phase: rand(0, Math.PI * 2),
        speed: rand(1.1, 1.9),
        width: rand(8, 15),
        hue: rand(152, 172),
      });
    }
  }

  function resize() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Keep fish comfortable on portrait mobile and desktop
    state.scale = clamp(Math.min(state.width / 460, state.height / 760), 0.78, 1.15);

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    if (player.x === 0 && player.y === 0) {
      player.x = state.width * 0.5;
      player.y = state.height * 0.5;
    } else {
      player.x = clamp(player.x, 30, state.width - 30);
      player.y = clamp(player.y, 30, state.height - 30);
    }

    buildEnvironment();
  }

  function resetGame(toPlaying = true) {
    state.score = 0;
    state.eatenCount = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.stageIndex = 0;
    state.shakeTime = 0;
    state.hitstop = 0;
    state.spawnTimer = 0.2;
    state.pickupTimer = 6;
    state.hazardTimer = 14;
    state.toastTimer = 0;
    toastBanner.classList.add('hidden');

    player.x = state.width * 0.5;
    player.y = state.height * 0.56;
    player.vx = 0;
    player.vy = 0;
    player.angle = 0;
    player.radius = 16;
    player.targetRadius = 16;
    player.stamina = player.maxStamina;
    player.boosting = false;
    player.boostPressed = false;
    player.mouthOpen = 0;
    player.shield = false;
    player.speedTimer = 0;
    player.stunTimer = 0;
    player.invulnTimer = toPlaying ? 1.8 : 0;
    player.scalePop = 1;

    input.pointerActive = false;
    input.targetX = player.x;
    input.targetY = player.y;

    fishes = [];
    pickups = [];
    jellies = [];
    particles = [];
    popups = [];
    ripples = [];

    // Seed an inviting initial ocean
    if (toPlaying) {
      for (let i = 0; i < 8; i++) {
        spawnFish('edible', true);
      }
      for (let i = 0; i < 2; i++) {
        spawnFish('peer', true);
      }
      spawnFish('predator', false);
      state.mode = 'playing';
      startOverlay.classList.add('hidden');
      pauseOverlay.classList.add('hidden');
      gameOverOverlay.classList.add('hidden');
      hud.classList.remove('hidden');
      hud.setAttribute('aria-hidden', 'false');
      statusBar.classList.remove('hidden');
      boostBtn.classList.remove('hidden');
      updateHUD();
      showToast('吃小躲大，开始进化！', 1.6);
    } else {
      for (let i = 0; i < 14; i++) {
        spawnAmbientFish();
      }
      state.mode = 'start';
      startOverlay.classList.remove('hidden');
      pauseOverlay.classList.add('hidden');
      gameOverOverlay.classList.add('hidden');
      hud.classList.add('hidden');
      hud.setAttribute('aria-hidden', 'true');
      statusBar.classList.add('hidden');
      boostBtn.classList.add('hidden');
    }
  }

  function pickSpeciesForRadius(r, kindHint) {
    if (kindHint === 'predator' && r > 32) {
      return Math.random() < 0.55 ? SPECIES[6] : SPECIES[5];
    }
    if (r < 17) return Math.random() < 0.65 ? SPECIES[0] : SPECIES[1];
    if (r < 26) return SPECIES[Math.floor(rand(0, 4))];
    if (r < 36) return SPECIES[Math.floor(rand(1, 5))];
    if (r < 50) return Math.random() < 0.5 ? SPECIES[5] : SPECIES[4];
    return Math.random() < 0.72 ? SPECIES[6] : SPECIES[5];
  }

  function spawnAmbientFish() {
    const goRight = Math.random() < 0.5;
    const r = rand(11, 46) * state.scale;
    const sp = pickSpeciesForRadius(r, r > 34 ? 'predator' : 'edible');
    const margin = r * 2.5 + 30;
    const x = Math.random() < 0.75 ? rand(margin, state.width - margin) : goRight ? -margin : state.width + margin;
    const y = rand(70, state.height - 95);
    const speed = rand(38, 82) * sp.speed;
    fishes.push({
      x,
      y,
      vx: goRight ? speed : -speed,
      vy: rand(-8, 8),
      baseSpeed: speed,
      radius: r,
      species: sp,
      tailPhase: rand(0, Math.PI * 2),
      wobbleFreq: rand(1.1, 2.4),
      wobbleAmp: rand(10, 26),
      angle: goRight ? 0 : Math.PI,
      puffed: 0,
      aiTimer: rand(2, 5),
      facing: goRight ? 1 : -1,
    });
  }

  function spawnFish(category = 'auto', inside = false) {
    const pr = player.radius;
    const maxCap = Math.round(clamp((state.width * state.height) / 36000, 14, 28));
    if (fishes.length >= maxCap && !inside) return;

    let cat = category;
    if (cat === 'auto') {
      const roll = Math.random();
      const difficulty = clamp(state.score / 2200, 0, 0.16);
      if (roll < 0.58 - difficulty * 0.5) cat = 'edible';
      else if (roll < 0.8 - difficulty * 0.2) cat = 'peer';
      else cat = 'predator';
    }

    let r;
    if (cat === 'edible') {
      r = pr * rand(0.42, 0.88);
    } else if (cat === 'peer') {
      r = pr * rand(0.92, 1.18);
    } else {
      r = pr * rand(1.22, 1.72);
    }
    r = clamp(r, 9, 86);

    const sp = pickSpeciesForRadius(r, cat);
    const fromLeft = Math.random() < 0.5;
    const margin = r * 2.4 + 26;

    let x, y;
    if (inside) {
      let tries = 0;
      do {
        x = rand(40, state.width - 40);
        y = rand(80, state.height - 90);
        tries++;
      } while (dist(x, y, player.x, player.y) < Math.max(130, pr * 4.5) && tries < 14);
    } else {
      x = fromLeft ? -margin : state.width + margin;
      y = rand(75, state.height - 95);
    }

    const tierSpeedBoost = 1 + clamp(state.score / 4500, 0, 0.35);
    const baseSpeed = rand(48, 92) * sp.speed * tierSpeedBoost * (cat === 'predator' ? 0.96 : 1.0);
    const dir = fromLeft ? 1 : -1;

    fishes.push({
      x,
      y,
      vx: dir * baseSpeed,
      vy: rand(-10, 10),
      baseSpeed,
      radius: r,
      species: sp,
      tailPhase: rand(0, Math.PI * 2),
      wobbleFreq: rand(1.2, 2.6),
      wobbleAmp: rand(10, 30),
      angle: dir > 0 ? 0 : Math.PI,
      puffed: 0,
      aiTimer: rand(1.4, 3.8),
      facing: dir,
    });
  }

  function spawnPickup() {
    if (pickups.length >= 2) return;
    const types = ['pearl', 'pearl', 'shield', 'speed'];
    const type = types[Math.floor(Math.random() * types.length)];
    pickups.push({
      type,
      x: rand(60, state.width - 60),
      y: rand(100, state.height - 130),
      r: type === 'pearl' ? 14 : 16,
      phase: rand(0, Math.PI * 2),
      life: 16,
    });
  }

  function spawnJellyfish() {
    if (jellies.length >= 2 || state.stageIndex < 1) return;
    jellies.push({
      x: rand(60, state.width - 60),
      y: state.height + 40,
      vy: rand(-26, -42),
      r: rand(18, 24) * state.scale,
      phase: rand(0, Math.PI * 2),
      life: 22,
    });
  }

  function addBurst(x, y, color, count = 12, speed = 150) {
    for (let i = 0; i < count; i++) {
      const ang = rand(0, Math.PI * 2);
      const spd = rand(speed * 0.3, speed);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: rand(2.2, 5.4),
        color,
        life: rand(0.32, 0.72),
        maxLife: 0.72,
      });
    }
  }

  function addBubbleTrail(x, y, count = 2, spread = 8) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x + rand(-spread, spread),
        y: y + rand(-spread, spread),
        vx: rand(-22, 22),
        vy: rand(-68, -28),
        r: rand(2, 5),
        color: 'bubble',
        life: rand(0.35, 0.78),
        maxLife: 0.78,
      });
    }
  }

  function addPopup(x, y, text, color = '#fff7c2', size = 16) {
    popups.push({
      x,
      y,
      text,
      color,
      size,
      life: 0.92,
      maxLife: 0.92,
      vy: -58,
    });
  }

  function addRipple(x, y, startR, color = 'rgba(255,255,255,0.65)') {
    ripples.push({
      x,
      y,
      r: startR,
      maxR: startR + 58,
      color,
      life: 0.48,
      maxLife: 0.48,
    });
  }

  function updateHUD() {
    scoreValueEl.textContent = String(state.score);
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      localStorage.setItem(BEST_KEY, String(state.bestScore));
      hudBestValueEl.textContent = String(state.bestScore);
    }

    const idx = getStageForRadius(player.targetRadius);
    const stage = STAGES[idx];
    stageNameEl.textContent = stage.name;
    sizeLabelEl.textContent = `Lv.${stage.level}`;

    const progress = clamp((player.targetRadius - stage.minRadius) / (stage.maxRadius - stage.minRadius), 0, 1);
    progressFillEl.style.width = `${Math.max(8, Math.round(progress * 100))}%`;

    if (state.combo >= 2 && state.comboTimer > 0) {
      comboBadgeEl.textContent = `x${Math.min(state.combo, 8)} 连击`;
      comboBadgeEl.classList.remove('hidden');
    } else {
      comboBadgeEl.classList.add('hidden');
    }

    shieldPill.classList.toggle('hidden', !player.shield);
    speedPill.classList.toggle('hidden', player.speedTimer <= 0);

    // Boost stamina arc
    const ratio = clamp(player.stamina / player.maxStamina, 0, 1);
    boostRingFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));
    boostBtn.classList.toggle('active', player.boosting);
    boostBtn.classList.toggle('empty', player.stamina < 12);
  }

  function checkEvolution() {
    const newIdx = getStageForRadius(player.targetRadius);
    if (newIdx > state.stageIndex) {
      state.stageIndex = newIdx;
      const st = STAGES[newIdx];
      sound.playEvolve();
      addRipple(player.x, player.y, player.radius * 1.1, 'rgba(253, 224, 71, 0.85)');
      addRipple(player.x, player.y, player.radius * 0.7, 'rgba(255, 255, 255, 0.8)');
      addBurst(player.x, player.y, '#fde047', 24, 210);
      showToast(`进化！${st.name} (Lv.${st.level})`, 2.2);
      state.score += 100 * newIdx;
      state.shakeTime = 0.2;
      state.shakeStrength = 5;
    }
  }

  function triggerGameOver() {
    sound.playGameOver();
    state.mode = 'gameover';
    const prevBest = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
    const isRecord = state.score > 0 && state.score >= prevBest;

    addBurst(player.x, player.y, '#ff922b', 28, 220);
    addRipple(player.x, player.y, player.radius, 'rgba(255, 107, 107, 0.8)');

    hud.classList.add('hidden');
    hud.setAttribute('aria-hidden', 'true');
    statusBar.classList.add('hidden');
    boostBtn.classList.add('hidden');

    finalScoreEl.textContent = String(state.score);
    finalBestEl.textContent = String(state.bestScore);
    finalEatenEl.textContent = String(state.eatenCount);
    finalStageEl.textContent = STAGES[state.stageIndex].name;
    newRecordBadge.classList.toggle('hidden', !isRecord);
    gameOverTitle.textContent = isRecord ? '新的深海传说！' : '被大鱼吃掉了';

    gameOverOverlay.classList.remove('hidden');
    updateBestUI();
  }

  function updatePlayer(dt) {
    player.mouthOpen = Math.max(0, player.mouthOpen - dt * 3.8);
    player.scalePop = lerp(player.scalePop, 1, clamp(dt * 12, 0, 1));
    player.radius = lerp(player.radius, player.targetRadius, clamp(dt * 5.2, 0, 1));

    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.speedTimer > 0) player.speedTimer = Math.max(0, player.speedTimer - dt);
    if (player.stunTimer > 0) player.stunTimer = Math.max(0, player.stunTimer - dt);

    // Steering vector
    let dirX = 0;
    let dirY = 0;
    let desiredMag = 0;

    if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) dirY -= 1;
    if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) dirY += 1;
    if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) dirX -= 1;
    if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) dirX += 1;

    if (dirX !== 0 || dirY !== 0) {
      const len = Math.hypot(dirX, dirY);
      dirX /= len;
      dirY /= len;
      desiredMag = 1;
    } else if (input.pointerActive || input.isMouseHover) {
      const dx = input.targetX - player.x;
      const dy = input.targetY - player.y;
      const d = Math.hypot(dx, dy);
      if (d > 8) {
        dirX = dx / d;
        dirY = dy / d;
        desiredMag = clamp(d / 64, 0.25, 1);
      }
    }

    // Boost logic
    const wantsBoost = player.boostPressed || input.keys.has('Space') || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
    const canBoost = player.stamina > (player.boosting ? 2 : 12) && player.stunTimer <= 0;
    player.boosting = wantsBoost && canBoost && desiredMag > 0.05;

    if (player.boosting) {
      player.stamina = Math.max(0, player.stamina - dt * 38);
      if (Math.random() < 0.65) {
        addBubbleTrail(player.x - Math.cos(player.angle) * player.radius * 0.9, player.y - Math.sin(player.angle) * player.radius * 0.9, 1, 6);
      }
      sound.playDash();
    } else {
      player.stamina = Math.min(player.maxStamina, player.stamina + dt * 21);
    }

    const sizeFactor = clamp(1.06 - (player.radius - 16) * 0.0042, 0.78, 1.06);
    const speedBonus = (player.boosting ? 1.72 : 1) * (player.speedTimer > 0 ? 1.32 : 1) * (player.stunTimer > 0 ? 0.42 : 1);
    const maxSpeed = player.baseSpeed * sizeFactor * speedBonus;

    const targetVx = dirX * maxSpeed * desiredMag;
    const targetVy = dirY * maxSpeed * desiredMag;
    const accel = player.boosting ? 11.5 : 8.2;
    player.vx = lerp(player.vx, targetVx, clamp(dt * accel, 0, 1));
    player.vy = lerp(player.vy, targetVy, clamp(dt * accel, 0, 1));

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Gentle soft bounds
    const pad = player.radius * 0.85;
    player.x = clamp(player.x, pad, state.width - pad);
    player.y = clamp(player.y, pad + 38, state.height - pad - 18);

    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 12) {
      const targetAngle = Math.atan2(player.vy, player.vx);
      let diff = targetAngle - player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.angle += diff * clamp(dt * 10.5, 0, 1);
    }

    player.tailPhase += dt * (6 + (speed / 240) * 14);
  }

  function updateFishes(dt) {
    for (let i = fishes.length - 1; i >= 0; i--) {
      const f = fishes[i];
      f.tailPhase += dt * (5 + (Math.hypot(f.vx, f.vy) / 90) * 8);
      f.aiTimer -= dt;

      if (state.mode === 'playing') {
        const d = dist(f.x, f.y, player.x, player.y);
        const isPredator = f.radius > player.radius * 1.12;
        const isEdible = f.radius < player.radius * 0.96;

        // Smart local steering
        if (isPredator && d < 220 + f.radius * 2 && player.invulnTimer <= 0) {
          // Slight chase toward player
          const ang = Math.atan2(player.y - f.y, player.x - f.x);
          const chaseSpd = f.baseSpeed * 1.28;
          f.vx = lerp(f.vx, Math.cos(ang) * chaseSpd, clamp(dt * 2.2, 0, 1));
          f.vy = lerp(f.vy, Math.sin(ang) * chaseSpd, clamp(dt * 2.2, 0, 1));
        } else if (isEdible && d < 120 + player.radius * 1.4 && player.boosting) {
          // Small fish scatter slightly when player dashes
          const ang = Math.atan2(f.y - player.y, f.x - player.x);
          const fleeSpd = f.baseSpeed * 1.42;
          f.vx = lerp(f.vx, Math.cos(ang) * fleeSpd, clamp(dt * 3.0, 0, 1));
          f.vy = lerp(f.vy, Math.sin(ang) * fleeSpd, clamp(dt * 3.0, 0, 1));
        } else {
          // Gentle horizontal cruise with sinusoidal drift
          const desiredVx = f.facing * f.baseSpeed;
          const desiredVy = Math.sin(state.time * f.wobbleFreq + f.tailPhase * 0.15) * f.wobbleAmp;
          f.vx = lerp(f.vx, desiredVx, clamp(dt * 1.6, 0, 1));
          f.vy = lerp(f.vy, desiredVy, clamp(dt * 2.0, 0, 1));
        }

        // Pufferfish puff reaction when threatened
        if (f.species.kind === 'puffer') {
          const wantPuff = d < 130 && f.radius <= player.radius * 1.15;
          f.puffed = lerp(f.puffed, wantPuff ? 1 : 0, clamp(dt * 5, 0, 1));
        }
      } else {
        // Ambient cruise on start screen
        f.vy = Math.sin(state.time * f.wobbleFreq + i) * f.wobbleAmp * 0.6;
      }

      f.x += f.vx * dt;
      f.y += f.vy * dt;

      if (f.y < 66) f.vy = Math.abs(f.vy) * 0.8 + 14;
      if (f.y > state.height - 68) f.vy = -Math.abs(f.vy) * 0.8 - 14;

      if (Math.hypot(f.vx, f.vy) > 4) {
        f.angle = Math.atan2(f.vy, f.vx);
      }

      // Remove offscreen
      const margin = f.radius * 3 + 90;
      if (f.x < -margin || f.x > state.width + margin) {
        fishes.splice(i, 1);
        continue;
      }

      // Collision with player
      if (state.mode === 'playing') {
        const d = dist(f.x, f.y, player.x, player.y);
        const touchDist = (f.radius * (1 + f.puffed * 0.25) + player.radius) * 0.78;
        if (d < touchDist) {
          if (player.radius >= f.radius * 0.94) {
            // Eat the fish!
            fishes.splice(i, 1);
            player.mouthOpen = 1;
            player.scalePop = 1.18;
            state.eatenCount += 1;

            if (state.comboTimer > 0) {
              state.combo = Math.min(state.combo + 1, 8);
            } else {
              state.combo = 1;
            }
            state.comboTimer = 2.6;

            const basePts = Math.round(f.radius * 1.4 * f.species.scoreMul);
            const pts = basePts * state.combo;
            state.score += pts;

            // Growth formula (feels snappy early, smooth late)
            const growth = Math.max(0.65, (f.radius * f.radius) / (player.targetRadius * 16.5));
            player.targetRadius = Math.min(82, player.targetRadius + growth);
            player.stamina = Math.min(player.maxStamina, player.stamina + 14);

            sound.playEat(state.combo);
            addBurst(f.x, f.y, f.species.colors[0], 12, 165);
            addBubbleTrail(f.x, f.y, 4, 12);
            addRipple(f.x, f.y, f.radius * 0.75, 'rgba(255,255,255,0.6)');

            const label = state.combo >= 2 ? `+${pts} ×${state.combo}` : `+${pts}`;
            addPopup(f.x, f.y - f.radius * 0.5, label, state.combo >= 3 ? '#fde047' : '#fffdf0', state.combo >= 3 ? 19 : 16);

            if (f.radius > player.radius * 0.7) {
              state.hitstop = 0.032;
              state.shakeTime = 0.1;
              state.shakeStrength = 3.2;
            }

            checkEvolution();
            updateHUD();
          } else if (player.invulnTimer <= 0) {
            if (player.shield) {
              // Shield blocks one bite
              player.shield = false;
              player.invulnTimer = 1.6;
              const pushAng = Math.atan2(player.y - f.y, player.x - f.x);
              player.vx = Math.cos(pushAng) * 320;
              player.vy = Math.sin(pushAng) * 320;
              f.vx = -Math.cos(pushAng) * f.baseSpeed * 1.6;
              f.vy = -Math.sin(pushAng) * f.baseSpeed * 1.6;
              sound.playShieldBreak();
              addBurst(player.x, player.y, '#7dd3fc', 20, 220);
              addRipple(player.x, player.y, player.radius * 1.2, 'rgba(125,211,252,0.9)');
              addPopup(player.x, player.y - player.radius, '护盾抵挡！', '#bae6fd', 18);
              state.shakeTime = 0.18;
              state.shakeStrength = 6;
              updateHUD();
            } else {
              triggerGameOver();
              return;
            }
          }
        }
      }
    }
  }

  function updatePickups(dt) {
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.phase += dt * 3;
      p.life -= dt;
      if (p.life <= 0) {
        pickups.splice(i, 1);
        continue;
      }

      if (state.mode === 'playing') {
        const d = dist(p.x, p.y, player.x, player.y);
        if (d < p.r + player.radius + 6) {
          pickups.splice(i, 1);
          sound.playPearl();
          addRipple(p.x, p.y, p.r, 'rgba(253, 224, 71, 0.85)');
          if (p.type === 'pearl') {
            const bonus = 80 + state.stageIndex * 35;
            state.score += bonus;
            player.targetRadius = Math.min(82, player.targetRadius + 2.4);
            addBurst(p.x, p.y, '#fef08a', 18, 175);
            addPopup(p.x, p.y - 10, `珍珠 +${bonus}`, '#fde047', 18);
            checkEvolution();
          } else if (p.type === 'shield') {
            player.shield = true;
            addBurst(p.x, p.y, '#7dd3fc', 16, 160);
            addPopup(p.x, p.y - 10, '获得护盾！', '#7dd3fc', 17);
          } else if (p.type === 'speed') {
            player.speedTimer = 6;
            player.stamina = player.maxStamina;
            addBurst(p.x, p.y, '#6ee7b7', 16, 160);
            addPopup(p.x, p.y - 10, '疾流加速！', '#6ee7b7', 17);
          }
          updateHUD();
        }
      }
    }
  }

  function updateJellies(dt) {
    for (let i = jellies.length - 1; i >= 0; i--) {
      const j = jellies[i];
      j.phase += dt * 3.2;
      j.life -= dt;
      j.y += (j.vy + Math.sin(j.phase) * 16) * dt;
      j.x += Math.cos(j.phase * 0.7) * 12 * dt;

      if (j.y < -60 || j.life <= 0) {
        jellies.splice(i, 1);
        continue;
      }

      if (state.mode === 'playing' && dist(j.x, j.y, player.x, player.y) < j.r + player.radius * 0.72) {
        if (!player.shield && player.invulnTimer <= 0 && player.stunTimer <= 0) {
          player.stunTimer = 1.1;
          sound.playShock();
          addBurst(player.x, player.y, '#e879f9', 14, 150);
          addPopup(player.x, player.y - player.radius, '触电减速！', '#f5d0fe', 16);
          state.shakeTime = 0.14;
          state.shakeStrength = 4;
        }
      }
    }
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.color !== 'bubble') {
        pt.vx *= 0.94;
        pt.vy *= 0.94;
      }
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      p.life -= dt;
      if (p.life <= 0) {
        popups.splice(i, 1);
        continue;
      }
      p.y += p.vy * dt;
      p.vy *= 0.95;
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.life -= dt;
      if (r.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      r.r = lerp(r.r, r.maxR, clamp(dt * 8, 0, 1));
    }

    for (const b of bubbles) {
      b.y -= b.vy * dt;
      if (b.y < -12) {
        b.y = state.height + 12;
        b.x = rand(0, state.width);
      }
    }

    for (const m of motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < 0) m.x = state.width;
      if (m.x > state.width) m.x = 0;
      if (m.y < 0) m.y = state.height;
      if (m.y > state.height) m.y = 0;
    }
  }

  function update(dt) {
    if (state.mode === 'paused') return;

    state.time += dt;

    if (state.hitstop > 0) {
      state.hitstop -= dt;
      updateEffects(dt * 0.25);
      return;
    }

    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);

    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) toastBanner.classList.add('hidden');
    }

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        comboBadgeEl.classList.add('hidden');
      }
    }

    if (state.mode === 'playing') {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnFish('auto', false);
        state.spawnTimer = rand(0.55, 1.05);
      }

      state.pickupTimer -= dt;
      if (state.pickupTimer <= 0) {
        spawnPickup();
        state.pickupTimer = rand(9, 14);
      }

      state.hazardTimer -= dt;
      if (state.hazardTimer <= 0) {
        spawnJellyfish();
        state.hazardTimer = rand(12, 18);
      }

      updatePlayer(dt);
      updateHUD();
    } else if (state.mode === 'start') {
      state.bgFishTimer -= dt;
      if (state.bgFishTimer <= 0 && fishes.length < 15) {
        spawnAmbientFish();
        state.bgFishTimer = 1.2;
      }
    }

    updateFishes(dt);
    updatePickups(dt);
    updateJellies(dt);
    updateEffects(dt);
  }

  // Rendering helpers
  function drawOceanBackground() {
    const w = state.width;
    const h = state.height;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#10b9c8');
    grad.addColorStop(0.24, '#0284c7');
    grad.addColorStop(0.65, '#074878');
    grad.addColorStop(1, '#03203c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle sunlit surface glow
    const surfaceGlow = ctx.createRadialGradient(w * 0.5, -h * 0.08, 10, w * 0.5, -h * 0.02, Math.max(w, h) * 0.65);
    surfaceGlow.addColorStop(0, 'rgba(207, 250, 254, 0.38)');
    surfaceGlow.addColorStop(0.5, 'rgba(56, 189, 248, 0.1)');
    surfaceGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = surfaceGlow;
    ctx.fillRect(0, 0, w, h * 0.7);

    // Animated sunbeams
    ctx.save();
    for (const beam of sunbeams) {
      const sway = Math.sin(state.time * beam.speed + beam.phase) * 32;
      const topX = beam.x + sway;
      const g = ctx.createLinearGradient(topX, 0, topX + 90, h * 0.85);
      g.addColorStop(0, `rgba(224, 255, 255, ${beam.alpha})`);
      g.addColorStop(0.6, `rgba(125, 211, 252, ${beam.alpha * 0.45})`);
      g.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(topX - beam.width * 0.35, 0);
      ctx.lineTo(topX + beam.width * 0.35, 0);
      ctx.lineTo(topX + beam.width * 1.1 + 85, h * 0.9);
      ctx.lineTo(topX - beam.width * 0.1 + 45, h * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floating plankton motes
    for (const m of motes) {
      ctx.fillStyle = `rgba(207, 250, 254, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant reef hills
    ctx.fillStyle = 'rgba(2, 34, 62, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 40) {
      const y = h - 46 - Math.sin(x * 0.008 + 1.1) * 20 - Math.cos(x * 0.017) * 10;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Swaying kelp
    for (const k of kelps) {
      ctx.save();
      ctx.strokeStyle = `hsla(${k.hue}, 58%, 36%, 0.55)`;
      ctx.lineWidth = k.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const baseY = h + 6;
      ctx.moveTo(k.x, baseY);
      const segH = k.height / k.segments;
      let cx = k.x;
      let cy = baseY;
      for (let s = 1; s <= k.segments; s++) {
        const sway = Math.sin(state.time * k.speed + k.phase + s * 0.65) * (s * 6.5);
        const nx = k.x + sway;
        const ny = baseY - s * segH;
        ctx.quadraticCurveTo(cx, cy - segH * 0.5, nx, ny);
        cx = nx;
        cy = ny;
      }
      ctx.stroke();
      ctx.restore();
    }

    // Corals
    for (const c of corals) {
      ctx.save();
      ctx.globalAlpha = c.alpha;
      ctx.fillStyle = c.color;
      ctx.translate(c.x, h - 18);
      if (c.type === 0) {
        // Fan coral
        for (let b = -2; b <= 2; b++) {
          ctx.beginPath();
          ctx.ellipse(b * c.size * 0.24, -c.size * 0.45, c.size * 0.16, c.size * 0.52, b * 0.24, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (c.type === 1) {
        // Rounded brain coral
        ctx.beginPath();
        ctx.arc(0, 0, c.size * 0.52, Math.PI, 0);
        ctx.fill();
      } else {
        // Staghorn silhouette
        ctx.strokeStyle = c.color;
        ctx.lineWidth = c.size * 0.16;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(0, -c.size * 0.68);
        ctx.moveTo(0, -c.size * 0.35);
        ctx.lineTo(-c.size * 0.38, -c.size * 0.72);
        ctx.moveTo(0, -c.size * 0.28);
        ctx.lineTo(c.size * 0.36, -c.size * 0.68);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sandy foreground floor
    const sandGrad = ctx.createLinearGradient(0, h - 38, 0, h);
    sandGrad.addColorStop(0, 'rgba(6, 52, 82, 0.72)');
    sandGrad.addColorStop(1, 'rgba(2, 24, 44, 0.94)');
    ctx.fillStyle = sandGrad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 36) {
      const y = h - 22 - Math.sin(x * 0.015) * 8 - Math.cos(x * 0.007) * 6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Ambient bubbles
    for (const b of bubbles) {
      const bx = b.x + Math.sin(state.time * b.swayFreq + b.phase) * b.swayAmp;
      ctx.strokeStyle = `rgba(224, 247, 255, ${b.alpha})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 255, 255, ${b.alpha * 0.6})`;
      ctx.beginPath();
      ctx.arc(bx - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFishEntity(x, y, radius, angle, tailPhase, opts) {
    const { bodyColor, topColor, bellyColor, finColor, stripeColor, aspect = 0.62, kind = 'clown', mouthOpen = 0, danger = false, edibleGlow = false, isPlayer = false, puffed = 0, scalePop = 1, crown = false } = opts;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Flip vertically when swimming left so fish is always right-side up
    if (Math.cos(angle) < 0) {
      ctx.scale(1, -1);
    }
    ctx.scale(scalePop, scalePop);

    const len = radius * (kind === 'shark' || kind === 'barracuda' ? 1.55 : 1.22);
    const ht = radius * (aspect + puffed * 0.28) * 1.48;
    const wag = Math.sin(tailPhase) * radius * 0.24;

    // Danger or edible soft aura (huge readability boost on phones)
    if (danger) {
      const pulse = 0.22 + Math.sin(state.time * 7) * 0.1;
      const halo = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius * 1.75);
      halo.addColorStop(0, `rgba(255, 75, 92, ${pulse})`);
      halo.addColorStop(1, 'rgba(255, 75, 92, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.75, 0, Math.PI * 2);
      ctx.fill();
    } else if (edibleGlow) {
      const halo = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius * 1.45);
      halo.addColorStop(0, 'rgba(134, 239, 172, 0.18)');
      halo.addColorStop(1, 'rgba(134, 239, 172, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (isPlayer) {
      const halo = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius * 1.7);
      halo.addColorStop(0, opts.glow || 'rgba(255,220,100,0.35)');
      halo.addColorStop(1, 'rgba(255,220,100,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tail fin
    ctx.fillStyle = finColor;
    ctx.beginPath();
    ctx.moveTo(-len * 0.72, 0);
    if (kind === 'shark') {
      ctx.quadraticCurveTo(-len * 1.05, -ht * 0.38 + wag, -len * 1.42, -ht * 0.88 + wag);
      ctx.quadraticCurveTo(-len * 1.06, wag * 0.4, -len * 1.32, ht * 0.52 + wag);
      ctx.quadraticCurveTo(-len * 0.98, ht * 0.18 + wag, -len * 0.72, 0);
    } else {
      ctx.lineTo(-len * 1.32, -ht * 0.62 + wag);
      ctx.quadraticCurveTo(-len * 1.12, wag * 0.6, -len * 1.32, ht * 0.62 + wag);
    }
    ctx.closePath();
    ctx.fill();

    // Dorsal fin
    ctx.fillStyle = finColor;
    ctx.beginPath();
    if (kind === 'shark') {
      ctx.moveTo(-len * 0.12, -ht * 0.72);
      ctx.lineTo(-len * 0.35, -ht * 1.45);
      ctx.quadraticCurveTo(-len * 0.42, -ht * 0.92, -len * 0.56, -ht * 0.55);
    } else {
      ctx.moveTo(len * 0.18, -ht * 0.72);
      ctx.quadraticCurveTo(-len * 0.12, -ht * 1.35, -len * 0.46, -ht * 0.62);
    }
    ctx.closePath();
    ctx.fill();

    // Bottom pelvic fin
    ctx.beginPath();
    ctx.moveTo(-len * 0.08, ht * 0.62);
    ctx.quadraticCurveTo(-len * 0.25, ht * 1.08, -len * 0.45, ht * 0.56);
    ctx.closePath();
    ctx.fill();

    // Puffer spikes when puffed
    if (kind === 'puffer' && puffed > 0.15) {
      ctx.strokeStyle = '#fff3bf';
      ctx.lineWidth = Math.max(1.5, radius * 0.1);
      const spikes = 10;
      for (let s = 0; s < spikes; s++) {
        const a = (s / spikes) * Math.PI * 2;
        const r1 = radius * 0.92;
        const r2 = radius * (1.02 + puffed * 0.48);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.9);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2 * 0.9);
        ctx.stroke();
      }
    }

    // Main body gradient
    const bGrad = ctx.createLinearGradient(0, -ht, 0, ht);
    bGrad.addColorStop(0, topColor || bodyColor);
    bGrad.addColorStop(0.55, bodyColor);
    bGrad.addColorStop(1, bellyColor || '#ffffff');
    ctx.fillStyle = bGrad;

    ctx.beginPath();
    if (mouthOpen > 0.08) {
      const m = mouthOpen * 0.28;
      ctx.moveTo(len * 0.56, 0);
      ctx.lineTo(len * 0.96, -ht * (0.28 + m));
      ctx.quadraticCurveTo(len * 0.42, -ht * 0.98, -len * 0.18, -ht * 0.85);
      ctx.quadraticCurveTo(-len * 0.72, -ht * 0.62, -len * 0.82, 0);
      ctx.quadraticCurveTo(-len * 0.72, ht * 0.62, -len * 0.18, ht * 0.85);
      ctx.quadraticCurveTo(len * 0.42, ht * 0.98, len * 0.96, ht * (0.28 + m));
      ctx.closePath();
    } else {
      ctx.moveTo(len, 0);
      ctx.quadraticCurveTo(len * 0.55, -ht * 0.96, -len * 0.16, -ht * 0.86);
      ctx.quadraticCurveTo(-len * 0.72, -ht * 0.64, -len * 0.84, 0);
      ctx.quadraticCurveTo(-len * 0.72, ht * 0.64, -len * 0.16, ht * 0.86);
      ctx.quadraticCurveTo(len * 0.55, ht * 0.96, len, 0);
    }
    ctx.fill();

    // Subtle crisp outline
    ctx.strokeStyle = danger ? 'rgba(255, 110, 110, 0.85)' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = danger ? 2.1 : 1.1;
    ctx.stroke();

    // Stripes for character
    if ((kind === 'clown' || kind === 'angel' || isPlayer) && stripeColor) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = stripeColor;
      ctx.globalAlpha = isPlayer ? 0.68 : 0.72;
      const sx1 = isPlayer ? 0.1 : -0.05;
      ctx.beginPath();
      ctx.ellipse(len * sx1, 0, len * 0.13, ht * 1.1, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-len * 0.34, 0, len * 0.09, ht * 0.95, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shark gills & teeth hint
    if (kind === 'shark') {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = Math.max(1.5, radius * 0.06);
      for (let g = 0; g < 3; g++) {
        const gx = len * (0.14 - g * 0.12);
        ctx.beginPath();
        ctx.moveTo(gx, -ht * 0.24);
        ctx.lineTo(gx - 3, ht * 0.16);
        ctx.stroke();
      }
    }

    // Side pectoral fin
    ctx.fillStyle = finColor;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.ellipse(len * 0.02, ht * 0.24, len * 0.2, ht * 0.14, 0.35 + Math.sin(tailPhase * 1.1) * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Eye
    const eyeX = len * 0.44;
    const eyeY = -ht * 0.22;
    const eyeR = Math.max(2.6, radius * (kind === 'shark' ? 0.14 : 0.19));
    ctx.fillStyle = danger && kind === 'shark' ? '#ffe066' : '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(eyeX + eyeR * 0.22, eyeY, eyeR * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Eye sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX + eyeR * 0.08, eyeY - eyeR * 0.26, eyeR * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Crown for high-level player evolution
    if (crown) {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.4;
      const cy = -ht * 0.92;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.28, cy + 4);
      ctx.lineTo(-radius * 0.32, cy - radius * 0.28);
      ctx.lineTo(-radius * 0.1, cy - radius * 0.1);
      ctx.lineTo(0, cy - radius * 0.38);
      ctx.lineTo(radius * 0.12, cy - radius * 0.1);
      ctx.lineTo(radius * 0.3, cy - radius * 0.28);
      ctx.lineTo(radius * 0.26, cy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawPlayer() {
    if (state.mode !== 'playing' && state.mode !== 'paused') return;
    const blink = player.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0;
    const st = STAGES[state.stageIndex];

    ctx.save();
    if (blink) ctx.globalAlpha = 0.58;

    drawFishEntity(player.x, player.y, player.radius, player.angle, player.tailPhase, {
      bodyColor: st.bodyColor,
      topColor: st.bodyColor,
      bellyColor: '#fff8eb',
      finColor: st.finColor,
      stripeColor: st.stripeColor,
      glow: st.glow,
      aspect: 0.62,
      kind: 'clown',
      mouthOpen: player.mouthOpen,
      isPlayer: true,
      scalePop: player.scalePop,
      crown: state.stageIndex >= 4,
    });

    // Bubble shield ring
    if (player.shield) {
      const sr = player.radius * 1.45 + Math.sin(state.time * 5) * 3;
      const sg = ctx.createRadialGradient(player.x - sr * 0.25, player.y - sr * 0.25, sr * 0.15, player.x, player.y, sr);
      sg.addColorStop(0, 'rgba(224, 242, 254, 0.08)');
      sg.addColorStop(0.75, 'rgba(56, 189, 248, 0.18)');
      sg.addColorStop(1, 'rgba(186, 230, 253, 0.72)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(player.x, player.y, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Subtle pointer guide ring when touch-dragging
    if (input.pointerActive && state.mode === 'playing') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(input.targetX, input.targetY, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.arc(input.targetX, input.targetY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPickups() {
    for (const p of pickups) {
      const bobY = p.y + Math.sin(p.phase) * 6;
      ctx.save();
      ctx.translate(p.x, bobY);

      const pulse = 1 + Math.sin(p.phase * 1.8) * 0.1;
      ctx.scale(pulse, pulse);

      if (p.type === 'pearl') {
        const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, p.r * 1.7);
        g.addColorStop(0, '#fffef2');
        g.addColorStop(0.5, '#fde047');
        g.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 1.7, 0, Math.PI * 2);
        ctx.fill();

        const pg = ctx.createRadialGradient(-4, -4, 1, 0, 0, p.r);
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(0.7, '#fef08a');
        pg.addColorStop(1, '#f59e0b');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'shield') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(6, -3);
        ctx.lineTo(5, 4);
        ctx.lineTo(0, 8);
        ctx.lineTo(-5, 4);
        ctx.lineTo(-6, -3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
        ctx.strokeStyle = '#a7f3d0';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ecfdf5';
        ctx.beginPath();
        ctx.moveTo(2, -8);
        ctx.lineTo(-5, 1);
        ctx.lineTo(0, 1);
        ctx.lineTo(-2, 8);
        ctx.lineTo(6, -1);
        ctx.lineTo(1, -1);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function drawJellies() {
    for (const j of jellies) {
      ctx.save();
      ctx.translate(j.x, j.y);
      const pulse = Math.sin(j.phase);

      // Soft glow
      const g = ctx.createRadialGradient(0, -4, 2, 0, 0, j.r * 1.9);
      g.addColorStop(0, 'rgba(240, 171, 252, 0.5)');
      g.addColorStop(1, 'rgba(240, 171, 252, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, j.r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Tentacles
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (let t = -2; t <= 2; t++) {
        ctx.beginPath();
        const tx = t * (j.r * 0.28);
        ctx.moveTo(tx, 2);
        ctx.quadraticCurveTo(tx + pulse * 8, j.r * 0.65, tx - pulse * 6, j.r * 1.25);
        ctx.stroke();
      }

      // Bell
      ctx.fillStyle = 'rgba(217, 70, 239, 0.75)';
      ctx.beginPath();
      ctx.arc(0, 0, j.r * (0.9 + pulse * 0.08), Math.PI, 0);
      ctx.quadraticCurveTo(0, j.r * 0.35, -j.r * (0.9 + pulse * 0.08), 0);
      ctx.fill();
      ctx.strokeStyle = '#fae8ff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawEffects() {
    for (const r of ripples) {
      const a = clamp(r.life / r.maxLife, 0, 1);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = a * 0.75;
      ctx.lineWidth = 2.4 * a;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const pt of particles) {
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      if (pt.color === 'bubble') {
        ctx.strokeStyle = `rgba(224, 247, 255, ${a * 0.85})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * a + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of popups) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = `900 ${p.size}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(2, 22, 42, 0.72)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.save();
    if (state.shakeTime > 0) {
      const s = state.shakeStrength * (state.shakeTime / 0.18);
      ctx.translate(rand(-s, s), rand(-s, s));
    }

    drawOceanBackground();
    drawPickups();
    drawJellies();

    // Draw NPC fish
    for (const f of fishes) {
      const danger = state.mode === 'playing' && f.radius > player.radius * 1.12;
      const edibleGlow = state.mode === 'playing' && f.radius < player.radius * 0.94 && dist(f.x, f.y, player.x, player.y) < 150;
      drawFishEntity(f.x, f.y, f.radius, f.angle, f.tailPhase, {
        topColor: f.species.colors[0],
        bodyColor: f.species.colors[1],
        bellyColor: f.species.colors[2],
        finColor: f.species.fin,
        stripeColor: 'rgba(255,255,255,0.68)',
        aspect: f.species.aspect,
        kind: f.species.kind,
        puffed: f.puffed,
        danger,
        edibleGlow,
      });
    }

    drawPlayer();
    drawEffects();
    ctx.restore();
  }

  function loop(now) {
    if (!state.lastFrame) state.lastFrame = now;
    const dt = Math.min((now - state.lastFrame) / 1000, 0.05);
    state.lastFrame = now;

    update(dt);
    render();
    state.rafId = requestAnimationFrame(loop);
  }

  // Event bindings
  function setPointerTarget(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    input.targetX = clientX - rect.left;
    input.targetY = clientY - rect.top;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    sound.ensureContext();
    input.lastPointerType = e.pointerType;
    input.pointerActive = true;
    input.pointerId = e.pointerId;
    setPointerTarget(e.clientX, e.clientY);
    if (e.button === 2) {
      player.boostPressed = true;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (state.mode !== 'playing') return;
    if (e.pointerType === 'mouse') {
      input.isMouseHover = true;
      setPointerTarget(e.clientX, e.clientY);
    } else if (input.pointerActive && e.pointerId === input.pointerId) {
      setPointerTarget(e.clientX, e.clientY);
    }
  });

  function endPointer(e) {
    if (e.pointerId === input.pointerId) {
      input.pointerActive = false;
      input.pointerId = null;
    }
    if (e.button === 2) {
      player.boostPressed = false;
    }
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => {
    input.isMouseHover = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Boost button
  boostBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    sound.ensureContext();
    player.boostPressed = true;
  });
  const releaseBoost = (e) => {
    e.stopPropagation();
    player.boostPressed = false;
  };
  boostBtn.addEventListener('pointerup', releaseBoost);
  boostBtn.addEventListener('pointercancel', releaseBoost);
  boostBtn.addEventListener('pointerleave', releaseBoost);

  // Keyboard
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    input.keys.add(e.code);
    if (e.code === 'Escape' || e.code === 'KeyP') {
      togglePause();
    }
  });

  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
  });

  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      pauseOverlay.classList.remove('hidden');
      sound.playClick();
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      pauseOverlay.classList.add('hidden');
      state.lastFrame = performance.now();
      sound.playClick();
    }
  }

  // Buttons
  startBtn.addEventListener('click', () => {
    sound.ensureContext();
    sound.playClick();
    resetGame(true);
  });

  retryBtn.addEventListener('click', () => {
    sound.ensureContext();
    sound.playClick();
    resetGame(true);
  });

  pauseBtn.addEventListener('click', () => togglePause());
  resumeBtn.addEventListener('click', () => togglePause());

  restartFromPauseBtn.addEventListener('click', () => {
    sound.playClick();
    resetGame(true);
  });

  homeFromPauseBtn.addEventListener('click', () => {
    sound.playClick();
    resetGame(false);
  });

  homeFromOverBtn.addEventListener('click', () => {
    sound.playClick();
    resetGame(false);
  });

  muteBtn.addEventListener('click', () => {
    sound.toggleMute();
    updateMuteIcon();
  });

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.mode === 'playing') {
      togglePause();
    }
  });

  // Boot
  updateMuteIcon();
  updateBestUI();
  resize();
  resetGame(false);
  state.rafId = requestAnimationFrame(loop);
})();

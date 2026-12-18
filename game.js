(() => {
  'use strict';

  // ---------- DOM ----------
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const panelMenu = document.getElementById('panel-menu');
  const panelPause = document.getElementById('panel-pause');
  const panelWin = document.getElementById('panel-win');
  const panelLose = document.getElementById('panel-lose');

  const statCoins = document.getElementById('stat-coins');
  const statLevel = document.getElementById('stat-level');
  const statDone = document.getElementById('stat-done');
  const menuBest = document.getElementById('menu-best');
  const menuCoins = document.getElementById('menu-coins');
  const orderSub = document.getElementById('order-sub');
  const orderBar = document.getElementById('order-bar');
  const timerEl = document.getElementById('timer');
  const winText = document.getElementById('win-text');
  const winCoins = document.getElementById('win-coins');
  const winLevel = document.getElementById('win-level');
  const loseText = document.getElementById('lose-text');
  const upgradeCostEl = document.getElementById('upgrade-cost');

  const btnStart = document.getElementById('btn-start');
  const btnPause = document.getElementById('btn-pause');
  const btnResume = document.getElementById('btn-resume');
  const btnRestart = document.getElementById('btn-restart');
  const btnNext = document.getElementById('btn-next');
  const btnRetry = document.getElementById('btn-retry');
  const btnUpgrade = document.getElementById('btn-upgrade');

  // ---------- Assets ----------
  const TILE = 16;
  const SCALE = 3; // draw scale on canvas
  const TILE_S = TILE * SCALE; // 48

  const imgNames = [
    'tile_0000.png','tile_0001.png','tile_0002.png','tile_0003.png',
    'tile_0012.png','tile_0013.png','tile_0014.png','tile_0015.png',
    'tile_0016.png','tile_0017.png','tile_0018.png','tile_0019.png',
    'tile_0024.png','tile_0025.png','tile_0026.png','tile_0027.png',
    'tile_0028.png','tile_0029.png','tile_0030.png','tile_0031.png',
    'tile_0036.png','tile_0037.png','tile_0038.png','tile_0039.png',
    'tile_0040.png','tile_0041.png','tile_0042.png','tile_0043.png',
    'tile_0044.png','tile_0045.png','tile_0046.png','tile_0047.png',
    'tile_0048.png','tile_0049.png','tile_0050.png','tile_0051.png',
    'tile_0052.png','tile_0053.png','tile_0058.png','tile_0059.png',
    'tile_0060.png','tile_0064.png','tile_0065.png','tile_0070.png',
    'tile_0076.png','tile_0080.png','tile_0088.png','tile_0089.png',
    'tile_0096.png','tile_0100.png','tile_0104.png','tile_0105.png',
    'tile_0112.png','tile_0116.png','tile_0120.png','tile_0124.png','tile_0128.png'
  ];
  const imgs = {};
  let assetsReady = false;
  function loadAssets(cb) {
    let left = imgNames.length;
    imgNames.forEach(name => {
      const img = new Image();
      img.onload = img.onerror = () => { left--; if (left <= 0) { assetsReady = true; cb(); } };
      img.src = 'assets/tiles/' + name;
      imgs[name] = img;
    });
  }
  function I(name) { return imgs[name]; }

  // ---------- Game state ----------
  const W = canvas.width;
  const H = canvas.height;
  let state = 'menu'; // menu, playing, paused, win, lose
  let coins = 0;
  let best = Number(localStorage.getItem('tinyFactoryBest') || 0);
  let level = 1;
  let target = 10;
  let delivered = 0;
  let timeLeft = 60;
  let upgradeCost = 30;
  let lastTime = 0;
  let spawnTimer = 0;
  let message = '';
  let messageTimer = 0;
  let particles = [];

  // stations: x,y in tiles (grid 20x11), size 2x2
  const stations = [
    { name: 'Резка',    key: 0, gx: 3,  gy: 4, level: 1, progress: 0, speed: 0.28, cooldown: 0, boost: 0, icon: 'tile_0016.png', topIcon: 'tile_0088.png' },
    { name: 'Сборка',   key: 1, gx: 9,  gy: 4, level: 1, progress: 0, speed: 0.24, cooldown: 0, boost: 0, icon: 'tile_0028.png', topIcon: 'tile_0089.png' },
    { name: 'Упаковка', key: 2, gx: 15, gy: 4, level: 1, progress: 0, speed: 0.22, cooldown: 0, boost: 0, icon: 'tile_0040.png', topIcon: 'tile_0100.png' }
  ];

  // items moving along the line
  // stage: 0 = moving to station0, 1 = processing at 0, 2 = moving to station1, 3 = processing at 1, 4 = moving to station2, 5 = processing at 2, 6 = moving to exit, 7 = done
  let items = [];

  function resetGame(newLevel) {
    level = newLevel || 1;
    target = 8 + level * 2; // 10,12,14...
    delivered = 0;
    timeLeft = Math.max(35, 62 - (level - 1) * 3);
    spawnTimer = 0.5;
    items = [];
    particles = [];
    message = 'Кликай по станциям для буста!';
    messageTimer = 2.5;
    stations.forEach((s, i) => {
      s.progress = 0;
      s.cooldown = 0;
      s.boost = 0;
      // keep levels across rounds? reset on full restart; keep on next level
    });
    syncUI();
  }

  function fullRestart() {
    coins = 0;
    upgradeCost = 30;
    stations.forEach(s => { s.level = 1; s.speed = [0.28,0.24,0.22][s.key]; s.progress = 0; s.cooldown = 0; s.boost = 0; });
    resetGame(1);
  }

  function nextLevel() {
    resetGame(level + 1);
  }

  function syncUI() {
    statCoins.textContent = coins;
    statLevel.textContent = level;
    statDone.textContent = delivered + ' / ' + target;
    menuBest.textContent = best;
    menuCoins.textContent = coins;
    orderSub.textContent = delivered + ' из ' + target;
    orderBar.style.width = Math.min(100, (delivered / target) * 100) + '%';
    timerEl.textContent = Math.ceil(timeLeft);
    upgradeCostEl.textContent = upgradeCost;
    document.getElementById('lvl-0').textContent = 'Lv ' + stations[0].level;
    document.getElementById('lvl-1').textContent = 'Lv ' + stations[1].level;
    document.getElementById('lvl-2').textContent = 'Lv ' + stations[2].level;
  }

  // ---------- Map ----------
  // 20 cols x 11 rows visible area (960/48=20, 528/48=11) with a top margin
  const COLS = 20;
  const ROWS = 11;
  const OX = 0;
  const OY = 12; // top offset in pixels

  function drawTile(name, gx, gy, w=1, h=1) {
    const img = I(name);
    if (!img || !img.complete || !img.naturalWidth) return;
    ctx.drawImage(img, OX + gx * TILE_S, OY + gy * TILE_S, TILE_S * w, TILE_S * h);
  }

  function drawMap() {
    // background fill
    ctx.fillStyle = '#7a9a6a';
    ctx.fillRect(0, 0, W, H);

    // floor grid
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const name = ((x + y) % 2 === 0) ? 'tile_0000.png' : 'tile_0001.png';
        drawTile(name, x, y);
      }
    }

    // border walls (top and bottom decorative)
    for (let x = 0; x < COLS; x++) {
      drawTile('tile_0002.png', x, 0);
      drawTile('tile_0002.png', x, ROWS - 1);
    }
    // side accents
    for (let y = 1; y < ROWS - 1; y++) {
      drawTile('tile_0002.png', 0, y);
      drawTile('tile_0002.png', COLS - 1, y);
    }

    // conveyor belt path (row 6 is the belt line)
    const beltY = 6;
    for (let x = 2; x <= 17; x++) {
      // alternate belt tiles for texture
      const t = (x % 2 === 0) ? 'tile_0013.png' : 'tile_0014.png';
      drawTile(t, x, beltY);
    }
    // entry conveyor
    drawTile('tile_0012.png', 1, beltY);
    // exit conveyor
    drawTile('tile_0015.png', 18, beltY);

    // station platforms (2x2 blocks above belt)
    stations.forEach((s, i) => {
      // platform base
      drawTile('tile_0016.png', s.gx, s.gy);
      drawTile('tile_0017.png', s.gx + 1, s.gy);
      drawTile('tile_0028.png', s.gx, s.gy + 1);
      drawTile('tile_0029.png', s.gx + 1, s.gy + 1);
      // machine top detail
      const tops = ['tile_0044.png', 'tile_0046.png', 'tile_0058.png'];
      drawTile(tops[i], s.gx, s.gy - 1);
      drawTile('tile_0003.png', s.gx + 1, s.gy - 1);
    });

    // input/output markers
    drawTile('tile_0112.png', 1, 5); // raw material crate
    drawTile('tile_0124.png', 18, 5); // shipped box

    // decorative robots/workers
    drawTile('tile_0088.png', 4, 3);
    drawTile('tile_0089.png', 10, 3);
    drawTile('tile_0100.png', 16, 3);

    // some decorative items
    drawTile('tile_0064.png', 2, 2);
    drawTile('tile_0065.png', 17, 2);
    drawTile('tile_0120.png', 7, 2);
    drawTile('tile_0128.png', 12, 2);
    drawTile('tile_0116.png', 6, 8);
    drawTile('tile_0116.png', 13, 8);

    // labels for stations
    ctx.save();
    ctx.font = 'bold 14px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = 'rgba(40,35,25,0.55)';
    ctx.lineWidth = 3;
    const labels = ['РЕЗКА', 'СБОРКА', 'УПАКОВКА'];
    stations.forEach((s, i) => {
      const lx = OX + (s.gx + 1) * TILE_S;
      const ly = OY + (s.gy - 1) * TILE_S - 6;
      ctx.strokeText(labels[i], lx, ly);
      ctx.fillText(labels[i], lx, ly);
    });
    ctx.restore();
  }
  function stationCenter(s) {
    return { x: OX + (s.gx + 1) * TILE_S, y: OY + (s.gy + 1) * TILE_S + 8 };
  }
  function beltYpx() { return OY + 6 * TILE_S + TILE_S * 0.5; }

  function spawnItem() {
    items.push({
      x: OX + 1.5 * TILE_S,
      y: beltYpx(),
      stage: 0, // moving to station 0
      progress: 0,
      speed: 90 + level * 4,
      alive: true
    });
  }

  function emit(x, y, color, n=6) {
    for (let i = 0; i < n; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 80,
        vy: -Math.random() * 70 - 20,
        life: 0.6 + Math.random() * 0.4,
        max: 0.6 + Math.random() * 0.4,
        color,
        size: 3 + Math.random() * 3
      });
    }
  }

  function update(dt) {
    if (state !== 'playing') return;

    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      syncUI();
      lose();
      return;
    }

    // spawn
    spawnTimer -= dt;
    const spawnInterval = Math.max(1.2, 2.6 - level * 0.12);
    const maxOnLine = 4 + Math.floor(level / 2);
    if (spawnTimer <= 0 && items.filter(it => it.alive).length < maxOnLine && delivered < target) {
      spawnItem();
      spawnTimer = spawnInterval;
    }

    // update stations
    stations.forEach(s => {
      if (s.boost > 0) s.boost -= dt;
      if (s.cooldown > 0) s.cooldown -= dt;
    });

    // move/process items
    items.forEach(it => {
      if (!it.alive) return;
      const stageStation = [0, -1, 1, -1, 2, -1, 99][it.stage]; // -1 none
      if (it.stage === 0 || it.stage === 2 || it.stage === 4 || it.stage === 6) {
        // moving
        let targetX;
        if (it.stage === 0) targetX = stationCenter(stations[0]).x - 30;
        else if (it.stage === 2) targetX = stationCenter(stations[1]).x - 30;
        else if (it.stage === 4) targetX = stationCenter(stations[2]).x - 30;
        else targetX = OX + 18.2 * TILE_S;
        it.x += it.speed * dt;
        // bobbing
        it.y = beltYpx() + Math.sin((it.x) * 0.08) * 1.5;
        if (it.x >= targetX) {
          it.x = targetX;
          if (it.stage === 6) {
            // delivered
            it.alive = false;
            delivered++;
            coins += 5 + Math.floor(level / 2);
            if (coins > best) { best = coins; localStorage.setItem('tinyFactoryBest', String(best)); }
            emit(it.x, it.y - 10, '#f3c24a', 10);
            message = '+ ' + (5 + Math.floor(level / 2)) + ' монет!';
            messageTimer = 0.8;
            if (delivered >= target) {
              syncUI();
              win();
              return;
            }
          } else {
            it.stage += 1; // enter processing
            it.progress = 0;
          }
        }
      } else if (it.stage === 1 || it.stage === 3 || it.stage === 5) {
        const si = (it.stage === 1) ? 0 : (it.stage === 3 ? 1 : 2);
        const s = stations[si];
        // sit at station
        const sc = stationCenter(s);
        it.x = sc.x - 10;
        it.y = beltYpx() - 8;
        const boostMul = s.boost > 0 ? 2.2 : 1;
        it.progress += s.speed * boostMul * dt;
        if (it.progress >= 1) {
          it.progress = 1;
          it.stage += 1;
          s.cooldown = 0.2;
          emit(sc.x, sc.y - 30, '#8fd06a', 5);
        }
      }
    });

    items = items.filter(it => it.alive || false);

    // particles
    particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.life -= dt; });
    particles = particles.filter(p => p.life > 0);

    if (messageTimer > 0) messageTimer -= dt;

    syncUI();
  }

  function drawItems() {
    items.forEach(it => {
      if (!it.alive) return;
      // shadow
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(it.x + 10, beltYpx() + 14, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // item sprite based on stage
      let sprite = 'tile_0112.png'; // raw
      if (it.stage >= 2 && it.stage <= 3) sprite = 'tile_0116.png'; // semi
      if (it.stage >= 4 && it.stage <= 5) sprite = 'tile_0120.png'; // assembled
      if (it.stage >= 6) sprite = 'tile_0124.png'; // packed
      const img = I(sprite);
      if (img && img.naturalWidth) {
        ctx.drawImage(img, it.x - 8, it.y - 28, 40, 40);
      }

      // processing bar
      if (it.stage === 1 || it.stage === 3 || it.stage === 5) {
        const bw = 36, bh = 6;
        const bx = it.x - 6, by = it.y - 38;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#8fd06a';
        ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, it.progress)), bh);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, bw, bh);
      }
    });
  }

  function drawStationsUI() {
    stations.forEach((s) => {
      const cx = OX + (s.gx + 1) * TILE_S;
      const cy = OY + (s.gy + 2) * TILE_S + 10;
      // level pips
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i < s.level ? '#f3c24a' : 'rgba(0,0,0,0.2)';
        ctx.fillRect(cx - 20 + i * 9, cy, 7, 5);
      }
      // boost glow
      if (s.boost > 0) {
        ctx.save();
        ctx.globalAlpha = 0.25 + Math.sin(performance.now() * 0.01) * 0.1;
        ctx.fillStyle = '#ffe06a';
        ctx.beginPath();
        ctx.ellipse(cx, OY + (s.gy + 0.8) * TILE_S, 52, 40, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // clickable hint ring when idle-ish
      if (state === 'playing') {
        ctx.save();
        ctx.strokeStyle = s.boost > 0 ? '#ffe06a' : 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(OX + s.gx * TILE_S - 4, OY + (s.gy - 1) * TILE_S - 4, TILE_S * 2 + 8, TILE_S * 3 + 8);
        ctx.restore();
      }
    });
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;
  }

  function drawHUD() {
    // top info strip
    ctx.save();
    ctx.fillStyle = 'rgba(38, 45, 36, 0.55)';
    ctx.fillRect(10, 10, 360, 34);
    ctx.fillStyle = '#fff8df';
    ctx.font = 'bold 16px Nunito, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Уровень ' + level + '   Заказ: ' + delivered + '/' + target + '   Время: ' + Math.ceil(timeLeft) + 'с', 20, 33);
    ctx.restore();

    if (messageTimer > 0 && message) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, messageTimer);
      ctx.font = 'bold 20px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff6c9';
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 4;
      ctx.strokeText(message, W / 2, H - 18);
      ctx.fillText(message, W / 2, H - 18);
      ctx.restore();
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    drawMap();
    drawStationsUI();
    drawItems();
    drawParticles();
    drawHUD();
  }

  // ---------- Game flow ----------
  function showPanel(which) {
    [panelMenu, panelPause, panelWin, panelLose].forEach(p => p.classList.add('hidden'));
    overlay.classList.remove('hidden');
    if (which === 'menu') panelMenu.classList.remove('hidden');
    if (which === 'pause') panelPause.classList.remove('hidden');
    if (which === 'win') panelWin.classList.remove('hidden');
    if (which === 'lose') panelLose.classList.remove('hidden');
  }
  function hidePanels() {
    overlay.classList.add('hidden');
    [panelMenu, panelPause, panelWin, panelLose].forEach(p => p.classList.add('hidden'));
  }

  function startGame() {
    fullRestart();
    state = 'playing';
    hidePanels();
  }
  function pauseGame() {
    if (state === 'playing') { state = 'paused'; showPanel('pause'); }
  }
  function resumeGame() {
    if (state === 'paused') { state = 'playing'; hidePanels(); }
  }
  function win() {
    state = 'win';
    winText.textContent = 'Ты собрал ' + delivered + ' товаров вовремя! Фабрика работает отлично.';
    winCoins.textContent = coins;
    winLevel.textContent = level;
    showPanel('win');
  }
  function lose() {
    state = 'lose';
    loseText.textContent = 'Время вышло. Собрано: ' + delivered + ' из ' + target + '. Попробуй ещё раз!';
    showPanel('lose');
  }

  // ---------- Input ----------
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }

  canvas.addEventListener('click', (e) => {
    if (state !== 'playing') return;
    const p = getCanvasPos(e);
    // check stations
    for (const s of stations) {
      const sx = OX + s.gx * TILE_S - 6;
      const sy = OY + (s.gy - 1) * TILE_S - 6;
      const sw = TILE_S * 2 + 12;
      const sh = TILE_S * 3 + 12;
      if (p.x >= sx && p.x <= sx + sw && p.y >= sy && p.y <= sy + sh) {
        // boost
        s.boost = 2.0;
        emit(p.x, p.y, '#ffe06a', 8);
        message = s.name + ': буст!';
        messageTimer = 0.7;
        return;
      }
    }
  });

  btnStart.addEventListener('click', startGame);
  btnPause.addEventListener('click', () => { if (state === 'playing') pauseGame(); else if (state === 'paused') resumeGame(); });
  btnResume.addEventListener('click', resumeGame);
  btnRestart.addEventListener('click', () => { startGame(); });
  btnRetry.addEventListener('click', () => { startGame(); });
  btnNext.addEventListener('click', () => { nextLevel(); state = 'playing'; hidePanels(); });
  btnUpgrade.addEventListener('click', () => {
    if (coins < upgradeCost) { message = 'Не хватает монет!'; messageTimer = 1.0; return; }
    // upgrade slowest/lowest station
    let target = stations[0];
    for (const s of stations) { if (s.level < target.level || (s.level === target.level && s.speed < target.speed)) target = s; }
    if (target.level >= 5) { message = 'Максимальный уровень!'; messageTimer = 1.0; return; }
    coins -= upgradeCost;
    target.level += 1;
    target.speed += 0.06;
    upgradeCost = Math.floor(upgradeCost * 1.6);
    message = target.name + ' улучшена до Lv ' + target.level + '!';
    messageTimer = 1.2;
    emit(stationCenter(target).x, stationCenter(target).y - 30, '#7fd0ff', 12);
    syncUI();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state === 'playing') pauseGame();
      else if (state === 'paused') resumeGame();
    }
  });

  // ---------- Loop ----------
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0);
    lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // ---------- Init ----------
  loadAssets(() => {
    // ensure crisp pixel scaling
    ctx.imageSmoothingEnabled = false;
    syncUI();
    showPanel('menu');
    requestAnimationFrame(loop);
  });

})();

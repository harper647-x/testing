(() => {
  const canvas = document.getElementById('bg');
  const ctx = canvas.getContext('2d', { alpha: true });

  const COLORS = ['#00ffff', '#ff00ff', '#00ff00', '#ffff00', '#ffffff', '#00a3ff'];

  const state = {
    dpr: 1,
    w: 0,
    h: 0,
    balls: [],
    pointer: { x: 0, y: 0, active: false },
  };

  function resize() {
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    state.dpr = dpr;
    state.w = Math.floor(window.innerWidth);
    state.h = Math.floor(window.innerHeight);

    canvas.width = Math.floor(state.w * dpr);
    canvas.height = Math.floor(state.h * dpr);
    canvas.style.width = state.w + 'px';
    canvas.style.height = state.h + 'px';

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeBall(x, y) {
    const r = 9; // 统一小球大小（更像早期网站的“粒子”）
    const speed = rand(0.9, 2.2);
    const a = rand(0, Math.PI * 2);
    return {
      x: x ?? rand(r, state.w - r),
      y: y ?? rand(r, state.h - r),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
    };
  }

  function init() {
    state.balls = [];
    const count = 18;
    for (let i = 0; i < count; i++) state.balls.push(makeBall());
  }

  function resolveBallCollision(b1, b2) {
    const dx = b2.x - b1.x;
    const dy = b2.y - b1.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const minDist = b1.r + b2.r;
    if (dist >= minDist || dist === 0) return;

    const nx = dx / dist;
    const ny = dy / dist;

    const v1n = b1.vx * nx + b1.vy * ny;
    const v2n = b2.vx * nx + b2.vy * ny;

    b1.vx += (v2n - v1n) * nx;
    b1.vy += (v2n - v1n) * ny;
    b2.vx += (v1n - v2n) * nx;
    b2.vy += (v1n - v2n) * ny;

    const overlap = minDist - dist;
    b1.x -= (nx * overlap) / 2;
    b1.y -= (ny * overlap) / 2;
    b2.x += (nx * overlap) / 2;
    b2.y += (ny * overlap) / 2;
  }

  function update() {
    const pushRadius = 140;
    const pushStrength = 0.06;

    for (const b of state.balls) {
      // 轻微阻尼，让运动更“丝滑”但仍有动感
      b.vx *= 0.999;
      b.vy *= 0.999;

      if (state.pointer.active) {
        const dx = b.x - state.pointer.x;
        const dy = b.y - state.pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 < pushRadius * pushRadius) {
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const f = (1 - d / pushRadius) * pushStrength;
          b.vx += nx * f;
          b.vy += ny * f;
        }
      }

      b.x += b.vx;
      b.y += b.vy;

      // 墙反弹
      if (b.x - b.r <= 0) {
        b.x = b.r;
        b.vx *= -1;
      } else if (b.x + b.r >= state.w) {
        b.x = state.w - b.r;
        b.vx *= -1;
      }

      if (b.y - b.r <= 0) {
        b.y = b.r;
        b.vy *= -1;
      } else if (b.y + b.r >= state.h) {
        b.y = state.h - b.r;
        b.vy *= -1;
      }
    }

    // 球-球碰撞
    for (let i = 0; i < state.balls.length; i++) {
      for (let j = i + 1; j < state.balls.length; j++) {
        resolveBallCollision(state.balls[i], state.balls[j]);
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, state.w, state.h);

    // 复古网格背景（可见但不刺眼）
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#00a3ff';
    ctx.lineWidth = 1;
    const step = 32;
    for (let x = 0; x <= state.w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, state.h);
      ctx.stroke();
    }
    for (let y = 0; y <= state.h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(state.w, y + 0.5);
      ctx.stroke();
    }
    ctx.restore();

    // 小球（纯平面，不加阴影/内发光）
    for (const b of state.balls) {
      ctx.beginPath();
      ctx.fillStyle = b.c;
      ctx.globalAlpha = 0.9;
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  function onPointerMove(e) {
    const x = e.clientX ?? (e.touches && e.touches[0] && e.touches[0].clientX);
    const y = e.clientY ?? (e.touches && e.touches[0] && e.touches[0].clientY);
    if (typeof x === 'number' && typeof y === 'number') {
      state.pointer.x = x;
      state.pointer.y = y;
      state.pointer.active = true;
    }
  }

  function onPointerLeave() {
    state.pointer.active = false;
  }

  function onClick(e) {
    // 点击生成一个新球（上限避免过多）
    if (state.balls.length >= 40) return;
    const x = e.clientX;
    const y = e.clientY;
    state.balls.push(makeBall(x, y));
  }

  window.addEventListener('resize', () => {
    resize();
  });

  window.addEventListener('mousemove', onPointerMove, { passive: true });
  window.addEventListener('mouseleave', onPointerLeave, { passive: true });
  window.addEventListener('click', onClick, { passive: true });

  window.addEventListener('touchstart', onPointerMove, { passive: true });
  window.addEventListener('touchmove', onPointerMove, { passive: true });
  window.addEventListener('touchend', onPointerLeave, { passive: true });

  resize();
  init();
  loop();
})();


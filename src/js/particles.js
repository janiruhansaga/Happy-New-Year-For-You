/**
 * ============================================================================
 *  CINEMATIC CANVAS ENGINE
 *  Lightweight, device-aware particle system supporting:
 *   - Scene 01: Mysterious glowing stardust + button click heart burst
 *   - Scene 02: Parametric luminous heart formation
 *   - Scene 03/04: Calm gallery & candlelit motes
 *   - Scene 05: Gentle tumbling rose petals
 *   - Scene 06: Gold & rose fireworks (including heart bursts) + subtle confetti
 *   - Scene 07: Serene rising glowing hearts & golden embers
 * ============================================================================
 */

const PALETTE = {
  rose: '#E8A0B8',
  roseBright: '#F7C9D9',
  gold: '#D9B978',
  goldBright: '#F2DFB4',
  ivory: '#F9F3F6',
  burgundyGlow: '#9E325D',
};

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Draw a crisp soft heart path centered at (0, 0) with radius `size`.
 */
function drawHeartPath(ctx, size) {
  const s = size;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.05, -s * 0.25, -s, -s * 0.25, -s, s * 0.25);
  ctx.bezierCurveTo(-s, s * 0.72, -s * 0.35, s * 0.98, 0, s * 1.25);
  ctx.bezierCurveTo(s * 0.35, s * 0.98, s, s * 0.72, s, s * 0.25);
  ctx.bezierCurveTo(s, -s * 0.25, s * 0.05, -s * 0.25, 0, s * 0.35);
  ctx.closePath();
}

export class AmbientCanvasEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isLowPower =
      window.innerWidth < 640 ||
      (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4);

    this.mode = 'intro';
    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this.isPaused = false;

    // Entity pools
    this.ambientParticles = [];
    this.heartParticles = [];
    this.burstParticles = [];
    this.petals = [];
    this.rockets = [];
    this.sparks = [];
    this.confetti = [];
    this.risingHearts = [];

    this.fireworkTimer = 0;
    this.nextFireworkDelay = 0.65;
    this.fireworkCount = 0;

    this._handleResize = this._onResize.bind(this);
    this._handleVisibility = this._onVisibilityChange.bind(this);
    this._tick = this._loop.bind(this);

    this._onResize();
    this._initAmbientParticles();
    window.addEventListener('resize', this._handleResize, { passive: true });
    document.addEventListener('visibilitychange', this._handleVisibility);
  }

  start() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  destroy() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._handleResize);
    document.removeEventListener('visibilitychange', this._handleVisibility);
  }

  setMode(newMode) {
    if (this.mode === newMode && newMode !== 'heart') return;
    this.mode = newMode;

    if (newMode === 'heart') {
      this._initHeartFormation();
    } else {
      this.heartParticles.length = 0;
    }

    if (newMode === 'petals') {
      this._initPetals();
    } else {
      this.petals.length = 0;
    }

    if (newMode === 'fireworks') {
      this._initConfetti();
      this.fireworkTimer = 0;
      this.nextFireworkDelay = 0.35;
      this.fireworkCount = 0;
      if (!this.reducedMotion) {
        // Opening celebratory duo
        this.launchFireworkAt(this.width * 0.28, this.height * 0.28, false);
        setTimeout(() => {
          if (this.mode === 'fireworks') {
            this.launchFireworkAt(this.width * 0.72, this.height * 0.24, true);
          }
        }, 420);
      }
    } else {
      this.rockets.length = 0;
      this.confetti.length = 0;
    }

    if (newMode === 'finale') {
      this._initRisingHearts();
    } else {
      this.risingHearts.length = 0;
    }
  }

  /**
   * Delicate glowing heart + sparkle burst emitted from a point (e.g., CTA button).
   */
  burstHearts(originX, originY) {
    if (this.reducedMotion) return;
    const count = this.isLowPower ? 18 : 28;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + rand(-0.22, 0.22);
      const speed = rand(65, 220);
      const isHeart = i % 2 === 0;
      this.burstParticles.push({
        x: originX + rand(-18, 18),
        y: originY + rand(-8, 8),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(20, 65),
        size: isHeart ? rand(4.5, 8.5) : rand(1.6, 3.2),
        isHeart,
        alpha: 1,
        decay: rand(0.65, 1.15),
        rotation: rand(-0.5, 0.5),
        color: pick([PALETTE.rose, PALETTE.roseBright, PALETTE.gold, PALETTE.ivory]),
      });
    }
  }

  /**
   * Trigger a celebratory firework burst directly at (x, y).
   */
  launchFireworkAt(targetX, targetY, forceHeart = false) {
    if (this.reducedMotion) return;
    const useHeart = forceHeart || this.fireworkCount % 4 === 2;
    this.fireworkCount += 1;

    const sparkBaseCount = this.isLowPower ? 38 : 64;
    const paletteSet = useHeart
      ? [PALETTE.rose, PALETTE.roseBright, PALETTE.goldBright]
      : pick([
          [PALETTE.gold, PALETTE.goldBright, PALETTE.ivory],
          [PALETTE.rose, PALETTE.gold, PALETTE.roseBright],
          [PALETTE.goldBright, PALETTE.rose, PALETTE.ivory],
        ]);

    if (useHeart) {
      const count = this.isLowPower ? 34 : 52;
      const scale = Math.min(this.width, this.height) * 0.0082;
      for (let i = 0; i < count; i++) {
        const t = (Math.PI * 2 * i) / count;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        );
        const jitter = rand(0.92, 1.08);
        this.sparks.push({
          x: targetX,
          y: targetY,
          vx: hx * scale * 11 * jitter,
          vy: hy * scale * 11 * jitter,
          drag: 0.945,
          gravity: 24,
          size: rand(1.8, 3.2),
          alpha: 1,
          decay: rand(0.55, 0.82),
          color: pick(paletteSet),
          twinkle: Math.random() > 0.4,
        });
      }
    } else {
      for (let i = 0; i < sparkBaseCount; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(55, this.isLowPower ? 190 : 250);
        this.sparks.push({
          x: targetX,
          y: targetY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.955,
          gravity: 52,
          size: rand(1.4, 2.9),
          alpha: 1,
          decay: rand(0.55, 0.95),
          color: pick(paletteSet),
          twinkle: Math.random() > 0.5,
        });
      }
    }
  }

  /**
   * Grand celebratory salvo (e.g., if midnight Jan 1, 2027 strikes live).
   */
  triggerMidnightSalvo() {
    if (this.reducedMotion) return;
    const spots = [
      [0.24, 0.28, false],
      [0.5, 0.22, true],
      [0.76, 0.28, false],
      [0.36, 0.36, true],
      [0.64, 0.34, false],
    ];
    spots.forEach(([rx, ry, isHeart], idx) => {
      setTimeout(() => {
        if (this.mode === 'fireworks') {
          this.launchFireworkAt(this.width * rx, this.height * ry, isHeart);
        }
      }, idx * 240);
    });
  }

  /* ------------------------------------------------------------------------
     INITIALIZERS
  ------------------------------------------------------------------------ */

  _onResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.mode === 'heart' && this.heartParticles.length > 0) {
      this._recomputeHeartTargets();
    }
  }

  _onVisibilityChange() {
    this.isPaused = document.hidden;
    if (!this.isPaused) {
      this.lastTime = performance.now();
    }
  }

  _initAmbientParticles() {
    const count = this.reducedMotion ? 18 : this.isLowPower ? 36 : 62;
    this.ambientParticles = Array.from({ length: count }, () => ({
      x: rand(0, this.width),
      y: rand(0, this.height),
      vx: rand(-7, 7),
      vy: rand(-14, -4),
      radius: rand(0.9, 2.5),
      baseAlpha: rand(0.18, 0.62),
      phase: rand(0, Math.PI * 2),
      twinkleSpeed: rand(1.1, 2.6),
      color: pick([PALETTE.rose, PALETTE.gold, PALETTE.ivory, PALETTE.roseBright]),
    }));
  }

  _initHeartFormation() {
    const count = this.reducedMotion ? 90 : this.isLowPower ? 155 : 230;
    const cx = this.width * 0.5;
    const cy = this.height * 0.39;
    const scale = Math.min(this.width * 0.02, this.height * 0.0175, 11.2);

    this.heartParticles = Array.from({ length: count }, (_, idx) => {
      const t = (Math.PI * 2 * idx) / count + rand(-0.04, 0.04);
      // Mix of crisp contour + soft inner luminous halo
      const layer = idx % 5 === 0 ? rand(0.62, 0.94) : rand(0.94, 1.07);
      const hx = 16 * Math.pow(Math.sin(t), 3) * scale * layer;
      const hy =
        -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        ) *
        scale *
        layer;

      const spreadRadius = Math.max(this.width, this.height) * rand(0.28, 0.68);
      const startAngle = rand(0, Math.PI * 2);

      return {
        x: this.reducedMotion ? cx + hx : cx + Math.cos(startAngle) * spreadRadius,
        y: this.reducedMotion ? cy + hy : cy + Math.sin(startAngle) * spreadRadius,
        tx: cx + hx,
        ty: cy + hy,
        t,
        layer,
        ease: rand(1.6, 2.9),
        size: rand(1.3, 3.1),
        alpha: rand(0.45, 0.95),
        phase: rand(0, Math.PI * 2),
        color: idx % 4 === 0 ? PALETTE.goldBright : pick([PALETTE.rose, PALETTE.roseBright, PALETTE.ivory]),
      };
    });
  }

  _recomputeHeartTargets() {
    const cx = this.width * 0.5;
    const cy = this.height * 0.39;
    const scale = Math.min(this.width * 0.02, this.height * 0.0175, 11.2);
    for (const p of this.heartParticles) {
      const hx = 16 * Math.pow(Math.sin(p.t), 3) * scale * p.layer;
      const hy =
        -(
          13 * Math.cos(p.t) -
          5 * Math.cos(2 * p.t) -
          2 * Math.cos(3 * p.t) -
          Math.cos(4 * p.t)
        ) *
        scale *
        p.layer;
      p.tx = cx + hx;
      p.ty = cy + hy;
    }
  }

  _initPetals() {
    const count = this.reducedMotion ? 8 : this.isLowPower ? 14 : 24;
    this.petals = Array.from({ length: count }, () => ({
      x: rand(0, this.width),
      y: rand(-this.height * 0.2, this.height),
      vx: rand(-12, 16),
      vy: rand(18, 42),
      size: rand(6, 12.5),
      rotation: rand(0, Math.PI * 2),
      rotSpeed: rand(-0.9, 0.9),
      swayAmp: rand(16, 40),
      swayFreq: rand(0.6, 1.4),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.24, 0.58),
      color: pick(['#E8A0B8', '#D87A9B', '#F3C1D2', '#B54E74']),
    }));
  }

  _initConfetti() {
    const count = this.reducedMotion ? 14 : this.isLowPower ? 24 : 40;
    this.confetti = Array.from({ length: count }, () => ({
      x: rand(0, this.width),
      y: rand(-this.height, this.height),
      vy: rand(24, 58),
      vx: rand(-12, 12),
      w: rand(3.5, 6.5),
      h: rand(7, 12),
      rot: rand(0, Math.PI * 2),
      rotSpeed: rand(-2.2, 2.2),
      wobble: rand(0, Math.PI * 2),
      alpha: rand(0.28, 0.68),
      color: pick([PALETTE.gold, PALETTE.goldBright, PALETTE.rose, PALETTE.ivory]),
    }));
  }

  _initRisingHearts() {
    const count = this.reducedMotion ? 6 : this.isLowPower ? 12 : 18;
    this.risingHearts = Array.from({ length: count }, () => ({
      x: rand(this.width * 0.08, this.width * 0.92),
      y: rand(this.height * 0.2, this.height * 1.15),
      vy: rand(-28, -12),
      size: rand(5, 11),
      sway: rand(12, 28),
      phase: rand(0, Math.PI * 2),
      alpha: rand(0.14, 0.42),
      color: pick([PALETTE.rose, PALETTE.roseBright, PALETTE.gold]),
    }));
  }

  _spawnRocket() {
    const startX = rand(this.width * 0.16, this.width * 0.84);
    const targetY = rand(this.height * 0.15, this.height * 0.42);
    this.rockets.push({
      x: startX,
      y: this.height + 12,
      vx: rand(-26, 26),
      vy: -rand(380, 520),
      targetY,
      color: pick([PALETTE.goldBright, PALETTE.roseBright]),
      trail: [],
    });
  }

  /* ------------------------------------------------------------------------
     MAIN RENDER LOOP
  ------------------------------------------------------------------------ */

  _loop(now) {
    this.rafId = requestAnimationFrame(this._tick);
    if (this.isPaused) return;

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Ambient stardust across every scene
    this._updateAndDrawAmbient(ctx, dt);

    // 2. Scene-specific layers
    if (this.mode === 'heart') {
      this._updateAndDrawHeart(ctx, dt);
    } else if (this.mode === 'petals') {
      this._updateAndDrawPetals(ctx, dt);
    } else if (this.mode === 'fireworks') {
      this._updateAndDrawFireworks(ctx, dt);
      this._updateAndDrawConfetti(ctx, dt);
    } else if (this.mode === 'finale') {
      this._updateAndDrawRisingHearts(ctx, dt);
    }

    // 3. Transient sparks & button heart bursts (always finish gracefully across transitions)
    if (this.sparks.length > 0 && this.mode !== 'fireworks') {
      this._updateAndDrawSparks(ctx, dt);
    }
    if (this.burstParticles.length > 0) {
      this._updateAndDrawBursts(ctx, dt);
    }
  }

  _updateAndDrawAmbient(ctx, dt) {
    const speedScale = this.reducedMotion ? 0.15 : 1;
    const modeOpacity = this.mode === 'photo1' ? 0.55 : this.mode === 'letter' ? 0.72 : 1;

    for (const p of this.ambientParticles) {
      p.x += p.vx * dt * speedScale;
      p.y += p.vy * dt * speedScale;

      if (p.y < -12) {
        p.y = this.height + 12;
        p.x = rand(0, this.width);
      }
      if (p.x < -12) p.x = this.width + 12;
      if (p.x > this.width + 12) p.x = -12;

      const twinkle = 0.55 + 0.45 * Math.sin(this.elapsed * p.twinkleSpeed + p.phase);
      const alpha = p.baseAlpha * twinkle * modeOpacity;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowBlur = p.radius * 4.5;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _updateAndDrawHeart(ctx, dt) {
    const pulse = this.reducedMotion ? 1 : 1 + 0.032 * Math.sin(this.elapsed * 2.2);
    const cx = this.width * 0.5;
    const cy = this.height * 0.39;

    ctx.save();
    for (const p of this.heartParticles) {
      const targetX = cx + (p.tx - cx) * pulse;
      const targetY = cy + (p.ty - cy) * pulse;

      if (!this.reducedMotion) {
        const lerp = 1 - Math.exp(-p.ease * dt);
        p.x += (targetX - p.x) * lerp;
        p.y += (targetY - p.y) * lerp;
      } else {
        p.x = targetX;
        p.y = targetY;
      }

      const shimmer = 0.65 + 0.35 * Math.sin(this.elapsed * 2.8 + p.phase);
      ctx.globalAlpha = p.alpha * shimmer;
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _updateAndDrawPetals(ctx, dt) {
    const speedScale = this.reducedMotion ? 0.15 : 1;
    for (const p of this.petals) {
      p.y += p.vy * dt * speedScale;
      p.x += (p.vx + Math.sin(this.elapsed * p.swayFreq + p.phase) * p.swayAmp) * dt * speedScale;
      p.rotation += p.rotSpeed * dt * speedScale;

      if (p.y > this.height + 24) {
        p.y = -24;
        p.x = rand(0, this.width);
      }
      if (p.x < -30) p.x = this.width + 30;
      if (p.x > this.width + 30) p.x = -30;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.scale(1, 0.72 + 0.28 * Math.sin(this.elapsed * 1.6 + p.phase));
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.55, p.size * 0.75, p.size * 0.65, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.75, p.size * 0.65, -p.size * 0.85, -p.size * 0.55, 0, -p.size);
      ctx.fill();
      ctx.restore();
    }
  }

  _updateAndDrawFireworks(ctx, dt) {
    if (!this.reducedMotion) {
      this.fireworkTimer += dt;
      if (this.fireworkTimer >= this.nextFireworkDelay) {
        this.fireworkTimer = 0;
        this.nextFireworkDelay = rand(0.95, 1.85);
        this._spawnRocket();
      }
    }

    // Rockets ascending
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 8) r.trail.shift();

      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy += 120 * dt;

      // Draw luminous tail
      ctx.save();
      for (let t = 0; t < r.trail.length; t++) {
        const pt = r.trail[t];
        const ratio = (t + 1) / r.trail.length;
        ctx.globalAlpha = ratio * 0.65;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.4 + ratio * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (r.y <= r.targetY || r.vy >= -40) {
        this.launchFireworkAt(r.x, r.y);
        this.rockets.splice(i, 1);
      }
    }

    this._updateAndDrawSparks(ctx, dt);
  }

  _updateAndDrawSparks(ctx, dt) {
    ctx.save();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      const damp = Math.pow(s.drag, dt * 60);
      s.vx *= damp;
      s.vy = s.vy * damp + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.alpha -= s.decay * dt;

      if (s.alpha <= 0.01) {
        this.sparks.splice(i, 1);
        continue;
      }

      const flicker = s.twinkle ? 0.65 + 0.35 * Math.sin(this.elapsed * 22 + i) : 1;
      ctx.globalAlpha = Math.max(0, s.alpha * flicker);
      ctx.fillStyle = s.color;
      ctx.shadowBlur = 9;
      ctx.shadowColor = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _updateAndDrawConfetti(ctx, dt) {
    const speedScale = this.reducedMotion ? 0.12 : 1;
    for (const c of this.confetti) {
      c.y += c.vy * dt * speedScale;
      c.x += (c.vx + Math.sin(this.elapsed * 1.8 + c.wobble) * 14) * dt * speedScale;
      c.rot += c.rotSpeed * dt * speedScale;

      if (c.y > this.height + 20) {
        c.y = -20;
        c.x = rand(0, this.width);
      }

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.scale(Math.cos(this.elapsed * 3.2 + c.wobble), 1);
      ctx.globalAlpha = c.alpha;
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
      ctx.restore();
    }
  }

  _updateAndDrawRisingHearts(ctx, dt) {
    const speedScale = this.reducedMotion ? 0.15 : 1;
    for (const h of this.risingHearts) {
      h.y += h.vy * dt * speedScale;
      const drawX = h.x + Math.sin(this.elapsed * 0.9 + h.phase) * h.sway;

      if (h.y < -30) {
        h.y = this.height + 24;
        h.x = rand(this.width * 0.08, this.width * 0.92);
      }

      ctx.save();
      ctx.translate(drawX, h.y);
      ctx.globalAlpha = h.alpha;
      ctx.fillStyle = h.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = h.color;
      drawHeartPath(ctx, h.size);
      ctx.fill();
      ctx.restore();
    }
  }

  _updateAndDrawBursts(ctx, dt) {
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const b = this.burstParticles[i];
      b.vx *= Math.pow(0.95, dt * 60);
      b.vy = b.vy * Math.pow(0.95, dt * 60) + 48 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.alpha -= b.decay * dt;

      if (b.alpha <= 0.01) {
        this.burstParticles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rotation);
      ctx.globalAlpha = Math.max(0, b.alpha);
      ctx.fillStyle = b.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = b.color;
      if (b.isHeart) {
        drawHeartPath(ctx, b.size);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, b.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

/* ==========================================================================
   KARCIANKA — Etap 3: Silnik animacji, cząsteczek i efektów specjalnych
   Plik: fx.js
   Eksportuje: window.KarciankaFX
   Architektura:
   - 3 tryby animacji w localStorage: 'full' | 'reduced' | 'off'
   - Warstwa tła (#spaceCanvas): 3-warstwowy kosmos z paralaksą, mgławica
     dopasowana do koloru aktywnej talii, spadające gwiazdy i subtelny
     emiter atmosferyczny (żar 16+, iskry 18+, kryształki, złoty pył)
   - Warstwa efektów (#fxCanvas): fale uderzeniowe, konfetti, wybuch bomby,
     złoty deszcz, kradzież punktów, podwójne łuki iskier (auto-usypianie
     gdy brak aktywnych cząsteczek = brak zbędnego zużycia baterii)
   - Mikro-interakcje UI: 3D tilt + holograficzny połysk (mysz i żyroskop),
     spotlight pod kursorem na kafelkach, odlot karty, banery combo,
     pływające delty punktów (+1/+2/-1), screen shake, błyski i kaskady
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_ANIM_KEY = 'karcianka_anim_mode';
  const LEGACY_REDUCED_KEY = 'karcianka_reduced_motion';

  const MODES = {
    FULL: 'full',
    REDUCED: 'reduced',
    OFF: 'off'
  };

  function resolveInitialMode() {
    const saved = localStorage.getItem(STORAGE_ANIM_KEY);
    if (saved === MODES.FULL || saved === MODES.REDUCED || saved === MODES.OFF) {
      return saved;
    }
    if (localStorage.getItem(LEGACY_REDUCED_KEY) === '1') {
      return MODES.REDUCED;
    }
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return MODES.REDUCED;
    }
    return MODES.FULL;
  }

  let animMode = resolveInitialMode();
  let initialized = false;
  let tabHidden = false;

  // Kanwy
  let bgCanvas = null;
  let bgCtx = null;
  let fgCanvas = null;
  let fgCtx = null;
  let overlayRoot = null;
  let flashEl = null;
  let bombVignetteEl = null;
  let holdVignetteEl = null;

  let vw = 0;
  let vh = 0;
  let bgRaf = null;
  let fgRaf = null;
  let lastBgTime = 0;
  let lastFgTime = 0;

  // Stan tła
  let stars = [];
  let meteors = [];
  let ambientParticles = [];
  let pointerNX = 0; // -0.5 .. 0.5
  let pointerNY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let currentMood = 'lobby';
  let targetAccent = { r: 229, g: 231, b: 235 };
  let currentAccent = { r: 229, g: 231, b: 235 };
  let meteorCooldown = 3.5;

  // Stan warstwy FX (pierwszy plan)
  let particles = [];
  let shockwaves = [];
  let streaks = [];

  // Stan 3D tilt karty
  let boundScene = null;
  let boundTilt = null;
  let tiltTargetX = 0;
  let tiltTargetY = 0;
  let tiltCurrentX = 0;
  let tiltCurrentY = 0;
  let foilTargetX = 50;
  let foilTargetY = 50;
  let foilCurrentX = 50;
  let foilCurrentY = 50;
  let foilActive = false;
  let tiltRaf = null;

  // Wstrząsy i timery
  let shakeTimer = null;
  let bombPulseTimer = null;

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (clean.length === 3) {
      return {
        r: parseInt(clean[0] + clean[0], 16) || 229,
        g: parseInt(clean[1] + clean[1], 16) || 231,
        b: parseInt(clean[2] + clean[2], 16) || 235
      };
    }
    if (clean.length === 6) {
      return {
        r: parseInt(clean.slice(0, 2), 16) || 229,
        g: parseInt(clean.slice(2, 4), 16) || 231,
        b: parseInt(clean.slice(4, 6), 16) || 235
      };
    }
    return { r: 229, g: 231, b: 235 };
  }

  function rgbaStr(rgb, alpha) {
    return `rgba(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}, ${clamp(alpha, 0, 1).toFixed(3)})`;
  }

  function getAnchorCenter(el) {
    if (el && typeof el.getBoundingClientRect === 'function') {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, rect: r };
      }
    }
    return { x: vw * 0.5, y: vh * 0.48, rect: null };
  }

  /* ------------------------------------------------------------------------
     ZARZĄDZANIE TRYBEM ANIMACJI ('full' | 'reduced' | 'off')
     ------------------------------------------------------------------------ */

  function applyModeClasses() {
    const root = document.documentElement;
    root.classList.remove('anim-full', 'anim-reduced', 'anim-off', 'reduced-motion');
    root.classList.add('anim-' + animMode);
    if (animMode !== MODES.FULL) {
      root.classList.add('reduced-motion');
    }
  }

  function getMode() {
    return animMode;
  }

  function isFull() {
    return animMode === MODES.FULL;
  }

  function isReduced() {
    return animMode === MODES.REDUCED;
  }

  function isOff() {
    return animMode === MODES.OFF;
  }

  function setMode(nextMode) {
    if (nextMode !== MODES.FULL && nextMode !== MODES.REDUCED && nextMode !== MODES.OFF) {
      return animMode;
    }
    animMode = nextMode;
    try {
      localStorage.setItem(STORAGE_ANIM_KEY, animMode);
      localStorage.setItem(LEGACY_REDUCED_KEY, animMode === MODES.FULL ? '0' : '1');
    } catch (e) {}

    applyModeClasses();

    if (animMode !== MODES.FULL) {
      resetCardTilt(true);
      meteors = [];
      ambientParticles = [];
      if (bombVignetteEl) bombVignetteEl.style.opacity = '0';
    }

    if (animMode === MODES.OFF) {
      particles = [];
      shockwaves = [];
      streaks = [];
      if (fgCtx) fgCtx.clearRect(0, 0, vw, vh);
      stopBgLoop();
      drawStaticBackground();
    } else if (animMode === MODES.REDUCED) {
      stopBgLoop();
      drawStaticBackground();
    } else {
      startBgLoop();
    }

    return animMode;
  }

  /* ------------------------------------------------------------------------
     INICJALIZACJA KANW I WARSTW OVERLAY
     ------------------------------------------------------------------------ */

  function ensureDOMLayers() {
    bgCanvas = document.getElementById('spaceCanvas');
    if (bgCanvas) {
      bgCtx = bgCanvas.getContext('2d');
    }

    fgCanvas = document.getElementById('fxCanvas');
    if (!fgCanvas) {
      fgCanvas = document.createElement('canvas');
      fgCanvas.id = 'fxCanvas';
      fgCanvas.setAttribute('aria-hidden', 'true');
      Object.assign(fgCanvas.style, {
        position: 'fixed',
        inset: '0',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: '45'
      });
      document.body.appendChild(fgCanvas);
    }
    fgCtx = fgCanvas.getContext('2d');

    overlayRoot = document.getElementById('fxOverlayRoot');
    if (!overlayRoot) {
      overlayRoot = document.createElement('div');
      overlayRoot.id = 'fxOverlayRoot';
      overlayRoot.setAttribute('aria-hidden', 'true');
      Object.assign(overlayRoot.style, {
        position: 'fixed',
        inset: '0',
        pointerEvents: 'none',
        zIndex: '46',
        overflow: 'hidden'
      });
      document.body.appendChild(overlayRoot);
    }

    flashEl = document.getElementById('fxScreenFlash');
    if (!flashEl) {
      flashEl = document.createElement('div');
      flashEl.id = 'fxScreenFlash';
      Object.assign(flashEl.style, {
        position: 'absolute',
        inset: '0',
        opacity: '0',
        pointerEvents: 'none',
        transition: 'opacity 0.25s ease-out'
      });
      overlayRoot.appendChild(flashEl);
    }

    bombVignetteEl = document.getElementById('fxBombVignette');
    if (!bombVignetteEl) {
      bombVignetteEl = document.createElement('div');
      bombVignetteEl.id = 'fxBombVignette';
      Object.assign(bombVignetteEl.style, {
        position: 'absolute',
        inset: '0',
        opacity: '0',
        pointerEvents: 'none',
        background: 'radial-gradient(circle at 50% 50%, transparent 42%, rgba(239, 68, 68, 0.48) 100%)',
        transition: 'opacity 0.14s ease-out'
      });
      overlayRoot.appendChild(bombVignetteEl);
    }

    holdVignetteEl = document.getElementById('fxHoldVignette');
    if (!holdVignetteEl) {
      holdVignetteEl = document.createElement('div');
      holdVignetteEl.id = 'fxHoldVignette';
      Object.assign(holdVignetteEl.style, {
        position: 'absolute',
        inset: '0',
        opacity: '0',
        pointerEvents: 'none',
        background: 'radial-gradient(circle at 50% 50%, transparent 50%, rgba(239, 68, 68, 0.34) 100%)',
        transition: 'opacity 1.15s linear'
      });
      overlayRoot.appendChild(holdVignetteEl);
    }
  }

  function resizeCanvases() {
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    vw = global.innerWidth;
    vh = global.innerHeight;

    if (bgCanvas && bgCtx) {
      bgCanvas.width = Math.floor(vw * dpr);
      bgCanvas.height = Math.floor(vh * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (fgCanvas && fgCtx) {
      fgCanvas.width = Math.floor(vw * dpr);
      fgCanvas.height = Math.floor(vh * dpr);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    buildStarfield();
    if (!isFull()) {
      drawStaticBackground();
    }
  }

  function buildStarfield() {
    const area = vw * vh;
    const count = clamp(Math.floor(area / 9500), 65, 170);
    stars = [];
    for (let i = 0; i < count; i++) {
      const layer = i % 3; // 0 = daleko, 1 = środek, 2 = blisko
      stars.push({
        x: Math.random() * vw,
        y: Math.random() * vh,
        r: layer === 2 ? (1.0 + Math.random() * 0.9) : (layer === 1 ? (0.65 + Math.random() * 0.65) : (0.35 + Math.random() * 0.45)),
        layer,
        baseAlpha: layer === 2 ? (0.32 + Math.random() * 0.42) : (0.14 + Math.random() * 0.32),
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.45 + Math.random() * 1.15,
        vy: -(3 + layer * 4.5 + Math.random() * 3.5),
        tint: Math.random() < 0.22
      });
    }
  }

  /* ------------------------------------------------------------------------
     WARSTWA TŁA: KOSMOS, MGŁAWICA, SPADAJĄCE GWIAZDY I EMITEK NASTROJU
     ------------------------------------------------------------------------ */

  function spawnAmbientParticle() {
    if (!isFull()) return;
    if (currentMood === 'hardcore') {
      // Unoszący się gorący żar od dołu
      ambientParticles.push({
        kind: 'ember',
        x: Math.random() * vw,
        y: vh + 10,
        vx: (Math.random() - 0.5) * 24,
        vy: -(38 + Math.random() * 56),
        r: 1.2 + Math.random() * 2.2,
        life: 1,
        decay: 0.24 + Math.random() * 0.22,
        wobble: Math.random() * Math.PI * 2,
        color: Math.random() < 0.5 ? '#fb923c' : '#f97316'
      });
    } else if (currentMood === 'dorosli') {
      // Karmazynowe powolne iskry z głębi
      ambientParticles.push({
        kind: 'ember',
        x: Math.random() * vw,
        y: vh + 8,
        vx: (Math.random() - 0.5) * 30,
        vy: -(44 + Math.random() * 68),
        r: 1.3 + Math.random() * 2.4,
        life: 1,
        decay: 0.22 + Math.random() * 0.2,
        wobble: Math.random() * Math.PI * 2,
        color: Math.random() < 0.65 ? '#fb7185' : '#e11d48'
      });
    } else if (currentMood === 'event') {
      // Złoty pył zdarzenia specjalnego
      ambientParticles.push({
        kind: 'mote',
        x: Math.random() * vw,
        y: Math.random() * vh,
        vx: (Math.random() - 0.5) * 14,
        vy: -(10 + Math.random() * 22),
        r: 1.1 + Math.random() * 1.9,
        life: 1,
        decay: 0.35 + Math.random() * 0.25,
        wobble: Math.random() * Math.PI * 2,
        color: '#fde68a'
      });
    } else if (currentMood === 'chill') {
      // Chłodne kryształki na rozgrzewkę
      ambientParticles.push({
        kind: 'mote',
        x: Math.random() * vw,
        y: vh + 6,
        vx: (Math.random() - 0.5) * 12,
        vy: -(16 + Math.random() * 22),
        r: 1.2 + Math.random() * 1.6,
        life: 1,
        decay: 0.22 + Math.random() * 0.16,
        wobble: Math.random() * Math.PI * 2,
        color: '#5eead4'
      });
    }
  }

  function spawnMeteor() {
    const startX = vw * (0.15 + Math.random() * 0.8);
    const startY = vh * (Math.random() * 0.35);
    const angle = Math.PI * (0.68 + Math.random() * 0.14);
    const speed = 520 + Math.random() * 340;
    meteors.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: 75 + Math.random() * 70,
      life: 1,
      decay: 1.35 + Math.random() * 0.6
    });
  }

  function drawStaticBackground() {
    if (!bgCtx) return;
    bgCtx.clearRect(0, 0, vw, vh);

    // Subtelna statyczna mgławica
    const grad = bgCtx.createRadialGradient(vw * 0.5, vh * 0.22, 10, vw * 0.5, vh * 0.22, Math.max(vw, vh) * 0.65);
    grad.addColorStop(0, rgbaStr(targetAccent, 0.08));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, vw, vh);

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      bgCtx.fillStyle = s.tint
        ? rgbaStr(targetAccent, s.baseAlpha * 0.9)
        : `rgba(226, 232, 245, ${s.baseAlpha.toFixed(3)})`;
      bgCtx.beginPath();
      bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      bgCtx.fill();
    }
  }

  function bgLoop(ts) {
    if (!isFull() || tabHidden) {
      bgRaf = null;
      return;
    }
    const dt = lastBgTime ? Math.min(0.05, (ts - lastBgTime) / 1000) : 0.016;
    lastBgTime = ts;

    if (bgCtx) {
      bgCtx.clearRect(0, 0, vw, vh);

      // Płynna interpolacja koloru mgławicy i pozycji paralaksy
      currentAccent.r = lerp(currentAccent.r, targetAccent.r, dt * 3.2);
      currentAccent.g = lerp(currentAccent.g, targetAccent.g, dt * 3.2);
      currentAccent.b = lerp(currentAccent.b, targetAccent.b, dt * 3.2);
      smoothPX = lerp(smoothPX, pointerNX, dt * 3.5);
      smoothPY = lerp(smoothPY, pointerNY, dt * 3.5);

      // Dynamiczna dwuwarstwowa mgławica
      const nx1 = vw * 0.5 + smoothPX * 60;
      const ny1 = vh * 0.26 + smoothPY * 40;
      const g1 = bgCtx.createRadialGradient(nx1, ny1, 10, nx1, ny1, Math.max(vw, vh) * 0.62);
      g1.addColorStop(0, rgbaStr(currentAccent, 0.11));
      g1.addColorStop(0.55, rgbaStr(currentAccent, 0.035));
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      bgCtx.fillStyle = g1;
      bgCtx.fillRect(0, 0, vw, vh);

      // Gwiazdy z 3-poziomową paralaksą
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.phase += s.twinkleSpeed * dt;
        s.y += s.vy * dt;
        if (s.y < -6) {
          s.y = vh + 6;
          s.x = Math.random() * vw;
        }
        const px = s.x + smoothPX * (s.layer + 1) * 14;
        const py = s.y + smoothPY * (s.layer + 1) * 10;
        const alpha = clamp(s.baseAlpha + Math.sin(s.phase) * 0.22, 0.06, 0.92);

        bgCtx.fillStyle = s.tint
          ? rgbaStr(currentAccent, alpha)
          : `rgba(226, 232, 245, ${alpha.toFixed(3)})`;
        bgCtx.beginPath();
        bgCtx.arc(px, py, s.r, 0, Math.PI * 2);
        bgCtx.fill();
      }

      // Spadające gwiazdy (rzadkie, subtelne — zero chaosu)
      meteorCooldown -= dt;
      if (meteorCooldown <= 0 && meteors.length < 2) {
        spawnMeteor();
        meteorCooldown = 5.5 + Math.random() * 8.5;
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life -= m.decay * dt;
        if (m.life <= 0) {
          meteors.splice(i, 1);
          continue;
        }
        const mag = Math.hypot(m.vx, m.vy) || 1;
        const tx = m.x - (m.vx / mag) * m.len;
        const ty = m.y - (m.vy / mag) * m.len;
        const grad = bgCtx.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, `rgba(255,255,255,${(m.life * 0.72).toFixed(3)})`);
        grad.addColorStop(0.35, rgbaStr(currentAccent, m.life * 0.35));
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        bgCtx.strokeStyle = grad;
        bgCtx.lineWidth = 1.4;
        bgCtx.beginPath();
        bgCtx.moveTo(m.x, m.y);
        bgCtx.lineTo(tx, ty);
        bgCtx.stroke();
      }

      // Emiter atmosferyczny pod nastrój talii
      const maxAmbient = (currentMood === 'hardcore' || currentMood === 'dorosli') ? 28 : (currentMood === 'event' || currentMood === 'chill' ? 16 : 0);
      if (maxAmbient > 0 && ambientParticles.length < maxAmbient && Math.random() < dt * 12) {
        spawnAmbientParticle();
      }

      for (let i = ambientParticles.length - 1; i >= 0; i--) {
        const p = ambientParticles[i];
        p.wobble += dt * 3.2;
        p.x += (p.vx + Math.sin(p.wobble) * 14) * dt;
        p.y += p.vy * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0 || p.y < -15) {
          ambientParticles.splice(i, 1);
          continue;
        }
        bgCtx.save();
        bgCtx.globalAlpha = clamp(p.life * 0.72, 0, 0.75);
        bgCtx.fillStyle = p.color;
        bgCtx.shadowColor = p.color;
        bgCtx.shadowBlur = p.kind === 'ember' ? 8 : 5;
        bgCtx.beginPath();
        bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        bgCtx.fill();
        bgCtx.restore();
      }
    }

    bgRaf = requestAnimationFrame(bgLoop);
  }

  function startBgLoop() {
    if (bgRaf || !isFull() || tabHidden) return;
    lastBgTime = 0;
    bgRaf = requestAnimationFrame(bgLoop);
  }

  function stopBgLoop() {
    if (bgRaf) {
      cancelAnimationFrame(bgRaf);
      bgRaf = null;
    }
  }

  function setMood(moodId, accentHex) {
    currentMood = moodId || 'lobby';
    targetAccent = hexToRgb(accentHex || '#e5e7eb');
    if (currentMood === 'lobby') {
      ambientParticles = [];
    }
    if (!isFull()) {
      drawStaticBackground();
    }
  }

  /* ------------------------------------------------------------------------
     WARSTWA FX (PIERWSZY PLAN): CZĄSTECZKI, KONFETTI, FALE UDERZENIOWE
     ------------------------------------------------------------------------ */

  function ensureFgLoop() {
    if (isOff() || tabHidden) return;
    if (!fgRaf) {
      lastFgTime = 0;
      fgRaf = requestAnimationFrame(fgLoop);
    }
  }

  function fgLoop(ts) {
    if (isOff() || tabHidden) {
      fgRaf = null;
      return;
    }
    const dt = lastFgTime ? Math.min(0.05, (ts - lastFgTime) / 1000) : 0.016;
    lastFgTime = ts;

    if (fgCtx) {
      fgCtx.clearRect(0, 0, vw, vh);

      // Fale uderzeniowe (shockwaves)
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.progress += dt / sw.duration;
        if (sw.progress >= 1) {
          shockwaves.splice(i, 1);
          continue;
        }
        const eased = 1 - Math.pow(1 - sw.progress, 3);
        const radius = lerp(sw.startR, sw.endR, eased);
        const alpha = (1 - sw.progress) * sw.alpha;

        fgCtx.save();
        fgCtx.strokeStyle = sw.color;
        fgCtx.globalAlpha = clamp(alpha, 0, 1);
        fgCtx.lineWidth = Math.max(0.8, sw.lineWidth * (1 - sw.progress * 0.72));
        fgCtx.shadowColor = sw.color;
        fgCtx.shadowBlur = sw.blur;
        fgCtx.beginPath();
        fgCtx.arc(sw.x, sw.y, radius, 0, Math.PI * 2);
        fgCtx.stroke();
        fgCtx.restore();
      }

      // Smugi kierunkowe (np. STEAL)
      for (let i = streaks.length - 1; i >= 0; i--) {
        const st = streaks[i];
        st.t += dt / st.duration;
        if (st.t >= 1) {
          streaks.splice(i, 1);
          continue;
        }
        const eased = 1 - Math.pow(1 - st.t, 2.5);
        const cx = lerp(st.x1, st.x2, eased);
        const cy = lerp(st.y1, st.y2, eased) - Math.sin(eased * Math.PI) * st.arc;
        const tailT = Math.max(0, eased - 0.18);
        const tx = lerp(st.x1, st.x2, tailT);
        const ty = lerp(st.y1, st.y2, tailT) - Math.sin(tailT * Math.PI) * st.arc;

        fgCtx.save();
        fgCtx.strokeStyle = st.color;
        fgCtx.globalAlpha = clamp((1 - st.t) * 0.9, 0, 1);
        fgCtx.lineWidth = st.width;
        fgCtx.lineCap = 'round';
        fgCtx.shadowColor = st.color;
        fgCtx.shadowBlur = 12;
        fgCtx.beginPath();
        fgCtx.moveTo(tx, ty);
        fgCtx.lineTo(cx, cy);
        fgCtx.stroke();
        fgCtx.restore();
      }

      // Cząsteczki (iskry, konfetti, kryształy, kule aury)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= p.decay * dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const dragFactor = Math.pow(p.drag, dt * 60);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        if (p.flutter) {
          p.x += Math.sin(p.rot * 2.2) * p.flutter * dt;
        }

        fgCtx.save();
        fgCtx.globalAlpha = clamp(p.life * p.alpha, 0, 1);
        fgCtx.translate(p.x, p.y);
        fgCtx.rotate(p.rot);
        fgCtx.fillStyle = p.color;

        if (p.glow > 0) {
          fgCtx.shadowColor = p.color;
          fgCtx.shadowBlur = p.glow;
        }

        if (p.shape === 'confetti') {
          const flipScale = Math.cos(p.rot * 2.5);
          fgCtx.scale(1, Math.max(0.22, Math.abs(flipScale)));
          fgCtx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        } else if (p.shape === 'diamond') {
          const s = p.size;
          fgCtx.beginPath();
          fgCtx.moveTo(0, -s);
          fgCtx.lineTo(s * 0.65, 0);
          fgCtx.lineTo(0, s);
          fgCtx.lineTo(-s * 0.65, 0);
          fgCtx.closePath();
          fgCtx.fill();
        } else if (p.shape === 'spark') {
          fgCtx.fillRect(-p.size * 1.4, -p.size * 0.28, p.size * 2.8, p.size * 0.56);
        } else {
          fgCtx.beginPath();
          fgCtx.arc(0, 0, p.size, 0, Math.PI * 2);
          fgCtx.fill();
        }
        fgCtx.restore();
      }
    }

    if (particles.length > 0 || shockwaves.length > 0 || streaks.length > 0) {
      fgRaf = requestAnimationFrame(fgLoop);
    } else {
      fgRaf = null;
    }
  }

  function shockwave(x, y, color, opts) {
    if (!isFull()) return;
    const o = opts || {};
    shockwaves.push({
      x: x !== undefined ? x : vw * 0.5,
      y: y !== undefined ? y : vh * 0.48,
      color: color || '#e5e7eb',
      startR: o.startR || 28,
      endR: o.endR || Math.min(vw, vh) * 0.44,
      duration: o.duration || 0.55,
      lineWidth: o.lineWidth || 2.8,
      alpha: o.alpha || 0.72,
      blur: o.blur !== undefined ? o.blur : 14,
      progress: 0
    });
    ensureFgLoop();
  }

  function burst(color, count, opts) {
    if (isOff()) return;
    const o = opts || {};
    const scaledCount = isReduced() ? Math.min(10, Math.ceil((count || 20) * 0.35)) : (count || 24);
    const palette = Array.isArray(o.palette) && o.palette.length > 0 ? o.palette : [color || '#f3f4f6'];
    const cx = o.x !== undefined ? o.x : vw * 0.5;
    const cy = o.y !== undefined ? o.y : vh * 0.48;
    const spreadMin = o.angleMin !== undefined ? o.angleMin : 0;
    const spreadMax = o.angleMax !== undefined ? o.angleMax : Math.PI * 2;
    const speedMin = o.speedMin !== undefined ? o.speedMin : 110;
    const speedMax = o.speedMax !== undefined ? o.speedMax : 340;
    const shape = o.shape || 'circle';

    for (let i = 0; i < scaledCount; i++) {
      const ang = spreadMin + Math.random() * (spreadMax - spreadMin);
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x: cx + (Math.random() - 0.5) * (o.jitterX || 12),
        y: cy + (Math.random() - 0.5) * (o.jitterY || 12),
        vx: Math.cos(ang) * spd + (o.biasX || 0),
        vy: Math.sin(ang) * spd + (o.biasY !== undefined ? o.biasY : -40),
        gravity: o.gravity !== undefined ? o.gravity : 380,
        drag: o.drag !== undefined ? o.drag : 0.965,
        size: (o.sizeMin || 2.2) + Math.random() * ((o.sizeMax || 4.8) - (o.sizeMin || 2.2)),
        w: 6 + Math.random() * 5,
        h: 3.5 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * (shape === 'confetti' ? 10 : 5),
        flutter: shape === 'confetti' ? (24 + Math.random() * 36) : 0,
        life: 1,
        decay: (o.decayMin || 0.9) + Math.random() * ((o.decayMax || 1.55) - (o.decayMin || 0.9)),
        alpha: o.alpha !== undefined ? o.alpha : 0.95,
        glow: isFull() ? (o.glow !== undefined ? o.glow : 8) : 0,
        shape,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }
    ensureFgLoop();
  }

  /* ------------------------------------------------------------------------
     EFEKTY EKRANOWE: SHAKE, FLASH, BOMB PULSE, HOLD TENSION
     ------------------------------------------------------------------------ */

  function shake(level) {
    if (!isFull()) return;
    const target = document.querySelector('.app') || document.body;
    if (!target) return;
    const cls = 'fx-shake-' + (level || 'light');
    target.classList.remove('fx-shake-micro', 'fx-shake-light', 'fx-shake-medium', 'fx-shake-heavy');
    void target.offsetWidth;
    target.classList.add(cls);
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => {
      target.classList.remove(cls);
    }, level === 'heavy' ? 520 : 380);
  }

  function flash(color, opacity, durationMs) {
    if (!isFull() || !flashEl) return;
    const dur = durationMs || 240;
    flashEl.style.transition = 'none';
    flashEl.style.background = `radial-gradient(circle at 50% 50%, ${color || 'rgba(255,255,255,0.6)'}, transparent 75%)`;
    flashEl.style.opacity = String(clamp(opacity || 0.25, 0, 0.75));
    void flashEl.offsetWidth;
    flashEl.style.transition = `opacity ${dur}ms ease-out`;
    flashEl.style.opacity = '0';
  }

  function bombPulse(intensity) {
    if (!isFull() || !bombVignetteEl) return;
    const t = clamp(Number(intensity) || 0.3, 0.15, 1);
    bombVignetteEl.style.opacity = String((0.25 + t * 0.65).toFixed(2));
    clearTimeout(bombPulseTimer);
    bombPulseTimer = setTimeout(() => {
      if (bombVignetteEl) bombVignetteEl.style.opacity = '0';
    }, Math.max(90, 210 - t * 110));
    if (t > 0.65) shake('micro');
  }

  function setHoldTension(active) {
    if (!holdVignetteEl) return;
    if (!isFull()) {
      holdVignetteEl.style.opacity = '0';
      return;
    }
    holdVignetteEl.style.transition = active ? 'opacity 1.15s linear' : 'opacity 0.18s ease-out';
    holdVignetteEl.style.opacity = active ? '1' : '0';
  }

  /* ------------------------------------------------------------------------
     EFEKTY DEDYKOWANE KATEGORIOM, ZDARZENIOM, KAROM I PODSUMOWANIU
     ------------------------------------------------------------------------ */

  function revealDeck(deckId, color, originEl) {
    const pos = getAnchorCenter(originEl);
    setMood(deckId, color);
    if (!isFull()) return;

    switch (deckId) {
      case 'chill':
        shockwave(pos.x, pos.y, '#2dd4bf', { endR: 220, duration: 0.65, lineWidth: 2, alpha: 0.55 });
        burst('#5eead4', 18, {
          x: pos.x, y: pos.y,
          shape: 'diamond',
          palette: ['#2dd4bf', '#5eead4', '#ccfbf1'],
          speedMin: 60, speedMax: 190, gravity: -35, drag: 0.97,
          decayMin: 0.7, decayMax: 1.2, sizeMin: 3, sizeMax: 5.5
        });
        break;

      case 'impreza':
        shockwave(pos.x, pos.y, '#c084fc', { endR: 260, duration: 0.52, lineWidth: 2.6, alpha: 0.65 });
        burst('#c084fc', 34, {
          x: pos.x, y: pos.y,
          shape: 'confetti',
          palette: ['#c084fc', '#38bdf8', '#f472b6', '#fbbf24', '#34d399'],
          speedMin: 130, speedMax: 360, biasY: -120, gravity: 430,
          decayMin: 0.65, decayMax: 1.15
        });
        break;

      case 'szczere':
        shockwave(pos.x, pos.y, '#60a5fa', { endR: 280, duration: 0.85, lineWidth: 1.8, alpha: 0.5, blur: 20 });
        burst('#93c5fd', 16, {
          x: pos.x, y: pos.y,
          shape: 'circle',
          palette: ['#60a5fa', '#93c5fd', '#e0f2fe'],
          speedMin: 35, speedMax: 130, gravity: -15, drag: 0.975,
          decayMin: 0.6, decayMax: 1.0, sizeMin: 2.5, sizeMax: 5.2, glow: 14
        });
        break;

      case 'pary': {
        const halfW = pos.rect ? pos.rect.width * 0.45 : 130;
        shockwave(pos.x - halfW * 0.5, pos.y, '#38bdf8', { endR: 180, duration: 0.55, lineWidth: 2, alpha: 0.58 });
        shockwave(pos.x + halfW * 0.5, pos.y, '#f472b6', { endR: 180, duration: 0.55, lineWidth: 2, alpha: 0.58 });
        burst('#38bdf8', 16, {
          x: pos.x - halfW, y: pos.y,
          shape: 'spark', palette: ['#38bdf8', '#7dd3fc', '#f472b6'],
          angleMin: -0.9, angleMax: 0.9, speedMin: 140, speedMax: 310, gravity: 120
        });
        burst('#f472b6', 16, {
          x: pos.x + halfW, y: pos.y,
          shape: 'spark', palette: ['#f472b6', '#fbcfe8', '#38bdf8'],
          angleMin: Math.PI - 0.9, angleMax: Math.PI + 0.9, speedMin: 140, speedMax: 310, gravity: 120
        });
        break;
      }

      case 'hardcore':
        shake('light');
        flash('rgba(251, 146, 60, 0.45)', 0.24, 260);
        shockwave(pos.x, pos.y, '#fb923c', { endR: 310, duration: 0.52, lineWidth: 3.4, alpha: 0.78 });
        burst('#fb923c', 36, {
          x: pos.x, y: pos.y,
          shape: 'spark',
          palette: ['#fb923c', '#f97316', '#fde047', '#ef4444'],
          speedMin: 150, speedMax: 420, biasY: -90, gravity: 320, glow: 12
        });
        break;

      case 'dorosli':
        shake('medium');
        flash('rgba(225, 29, 72, 0.58)', 0.34, 340);
        shockwave(pos.x, pos.y, '#fb7185', { endR: 350, duration: 0.58, lineWidth: 4, alpha: 0.85, blur: 22 });
        setTimeout(() => {
          shockwave(pos.x, pos.y, '#e11d48', { endR: 250, duration: 0.46, lineWidth: 2.2, alpha: 0.65 });
        }, 95);
        burst('#fb7185', 46, {
          x: pos.x, y: pos.y,
          shape: 'spark',
          palette: ['#fb7185', '#e11d48', '#fda4af', '#ffffff'],
          speedMin: 160, speedMax: 460, biasY: -70, gravity: 280, glow: 14
        });
        break;

      default:
        shockwave(pos.x, pos.y, color || '#e5e7eb', { endR: 220, duration: 0.5 });
    }
  }

  function revealEvent(eventType, color, originEl) {
    const pos = getAnchorCenter(originEl);
    setMood('event', color || '#fbbf24');
    if (!isFull()) return;

    const c = color || '#fbbf24';
    shockwave(pos.x, pos.y, c, { endR: 300, duration: 0.55, lineWidth: 3.2, alpha: 0.8 });

    if (eventType === 'DOUBLE') {
      doubleRain();
      flash('rgba(251, 191, 36, 0.42)', 0.25, 300);
    } else if (eventType === 'LOCK') {
      lockSnap(originEl);
    } else if (eventType === 'BOMB') {
      bombPulse(0.45);
      burst('#fb923c', 26, {
        x: pos.x, y: pos.y, shape: 'spark',
        palette: ['#fb923c', '#ef4444', '#fde047'], speedMin: 130, speedMax: 320
      });
    } else if (eventType === 'PAUSE') {
      flash('rgba(148, 163, 184, 0.35)', 0.22, 280);
      burst('#94a3b8', 22, {
        x: pos.x, y: pos.y, shape: 'diamond',
        palette: ['#cbd5e1', '#94a3b8', '#e2e8f0'], speedMin: 70, speedMax: 210, gravity: 60
      });
    } else {
      burst(c, 30, {
        x: pos.x, y: pos.y, shape: 'diamond',
        palette: [c, '#fde68a', '#ffffff'], speedMin: 120, speedMax: 340, gravity: 240
      });
    }
  }

  function lockSnap(sceneEl) {
    if (!isFull()) return;
    const pos = getAnchorCenter(sceneEl);
    shake('micro');
    flash('rgba(239, 68, 68, 0.42)', 0.22, 200);
    if (sceneEl) {
      sceneEl.classList.remove('fx-lock-slam');
      void sceneEl.offsetWidth;
      sceneEl.classList.add('fx-lock-slam');
    }
    const dx = pos.rect ? pos.rect.width * 0.46 : 140;
    const dy = pos.rect ? pos.rect.height * 0.46 : 180;
    const corners = [
      [pos.x - dx, pos.y - dy],
      [pos.x + dx, pos.y - dy],
      [pos.x - dx, pos.y + dy],
      [pos.x + dx, pos.y + dy]
    ];
    corners.forEach(([cx, cy]) => {
      burst('#f87171', 8, {
        x: cx, y: cy, shape: 'spark',
        palette: ['#ef4444', '#fca5a5', '#fde68a'],
        speedMin: 90, speedMax: 240, gravity: 300, decayMin: 1.5, decayMax: 2.2
      });
    });
  }

  function doubleRain() {
    if (!isFull()) return;
    const count = 42;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * vw,
        y: -15 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 45,
        vy: 140 + Math.random() * 210,
        gravity: 220,
        drag: 0.99,
        size: 3 + Math.random() * 3.5,
        w: 6,
        h: 6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        flutter: 26,
        life: 1,
        decay: 0.48 + Math.random() * 0.35,
        alpha: 0.95,
        glow: 10,
        shape: Math.random() < 0.5 ? 'diamond' : 'confetti',
        color: Math.random() < 0.6 ? '#fbbf24' : '#fde68a'
      });
    }
    ensureFgLoop();
  }

  function stealEffect(color) {
    if (!isFull()) return;
    const c = color || '#f472b6';
    for (let i = 0; i < 6; i++) {
      streaks.push({
        x1: vw * (0.2 + Math.random() * 0.25),
        y1: vh * (0.55 + Math.random() * 0.15),
        x2: vw * (0.65 + Math.random() * 0.2),
        y2: vh * (0.14 + Math.random() * 0.1),
        arc: 60 + Math.random() * 90,
        width: 2.2 + Math.random() * 2,
        color: i % 2 === 0 ? c : '#fde68a',
        duration: 0.42 + i * 0.05,
        t: 0
      });
    }
    ensureFgLoop();
  }

  function bombExplode(originEl) {
    const pos = getAnchorCenter(originEl);
    if (bombVignetteEl) bombVignetteEl.style.opacity = '0';
    if (!isFull()) {
      if (isReduced()) burst('#ef4444', 14, { x: pos.x, y: pos.y });
      return;
    }

    shake('heavy');
    flash('rgba(239, 68, 68, 0.78)', 0.52, 420);
    shockwave(pos.x, pos.y, '#ef4444', { endR: Math.max(vw, vh) * 0.65, duration: 0.62, lineWidth: 5, alpha: 0.95, blur: 26 });
    setTimeout(() => {
      shockwave(pos.x, pos.y, '#fb923c', { endR: Math.max(vw, vh) * 0.48, duration: 0.5, lineWidth: 3, alpha: 0.8 });
    }, 70);

    burst('#ef4444', 72, {
      x: pos.x, y: pos.y,
      shape: 'spark',
      palette: ['#ef4444', '#fb923c', '#fde047', '#ffffff'],
      speedMin: 180, speedMax: 640, biasY: -60, gravity: 460,
      decayMin: 0.75, decayMax: 1.45, sizeMin: 2.8, sizeMax: 6.5, glow: 16
    });
    burst('#fb923c', 26, {
      x: pos.x, y: pos.y,
      shape: 'circle',
      palette: ['#7f1d1d', '#991b1b', '#f97316'],
      speedMin: 60, speedMax: 240, gravity: 110,
      decayMin: 0.6, decayMax: 1.1, sizeMin: 5, sizeMax: 11, alpha: 0.65, glow: 0
    });
  }

  function cardOutcome(accepted, color, isBig, originEl) {
    if (isOff()) return;
    const pos = getAnchorCenter(originEl);
    if (accepted) {
      burst(color || '#10b981', isBig ? 34 : 20, {
        x: pos.x + 30,
        y: pos.y,
        shape: isBig ? 'confetti' : 'spark',
        palette: [color || '#10b981', '#ffffff', '#fde68a'],
        angleMin: -1.1,
        angleMax: 1.1,
        speedMin: 150,
        speedMax: isBig ? 430 : 320,
        biasX: 80,
        biasY: -60
      });
    } else if (isFull()) {
      burst('#94a3b8', 12, {
        x: pos.x - 30,
        y: pos.y,
        shape: 'circle',
        palette: ['#64748b', '#94a3b8', '#ef4444'],
        angleMin: Math.PI - 0.85,
        angleMax: Math.PI + 0.85,
        speedMin: 90,
        speedMax: 220,
        gravity: 260,
        alpha: 0.65
      });
    }
  }

  function penaltyReveal(tier, color) {
    const c = color || (tier === 'heavy' ? '#ef4444' : (tier === 'medium' ? '#fb923c' : '#fbbf24'));
    if (!isFull()) return;
    shake(tier === 'heavy' ? 'medium' : 'light');
    flash(c, tier === 'heavy' ? 0.34 : 0.22, 300);
    shockwave(vw * 0.5, vh * 0.48, c, { endR: 320, duration: 0.56, lineWidth: 3.2, alpha: 0.82 });
    burst(c, tier === 'heavy' ? 40 : 24, {
      x: vw * 0.5, y: vh * 0.48,
      shape: 'spark',
      palette: [c, '#fde68a', '#ffffff'],
      speedMin: 130, speedMax: 380, gravity: 320
    });
  }

  function breakTransition() {
    setMood('break', '#38bdf8');
    if (!isFull()) return;
    shockwave(vw * 0.5, vh * 0.45, '#38bdf8', { endR: 320, duration: 0.8, lineWidth: 2, alpha: 0.55 });
    burst('#38bdf8', 22, {
      x: vw * 0.5, y: vh * 0.45,
      shape: 'diamond',
      palette: ['#38bdf8', '#2dd4bf', '#e0f2fe'],
      speedMin: 50, speedMax: 180, gravity: -20, decayMin: 0.55, decayMax: 0.95
    });
  }

  function summaryCelebration() {
    setMood('summary', '#fbbf24');
    if (isOff()) return;

    const palette = ['#fbbf24', '#c084fc', '#38bdf8', '#fb7185', '#34d399', '#f472b6'];
    const fireWave = (delay) => {
      setTimeout(() => {
        if (isOff()) return;
        // Lewa armata konfetti
        burst('#fbbf24', isFull() ? 38 : 12, {
          x: vw * 0.08, y: vh * 0.88,
          shape: 'confetti', palette,
          angleMin: -1.35, angleMax: -0.45,
          speedMin: 340, speedMax: 680, gravity: 480,
          drag: 0.975, decayMin: 0.42, decayMax: 0.78
        });
        // Prawa armata konfetti
        burst('#c084fc', isFull() ? 38 : 12, {
          x: vw * 0.92, y: vh * 0.88,
          shape: 'confetti', palette,
          angleMin: -Math.PI + 0.45, angleMax: -Math.PI + 1.35,
          speedMin: 340, speedMax: 680, gravity: 480,
          drag: 0.975, decayMin: 0.42, decayMax: 0.78
        });
      }, delay);
    };

    fireWave(60);
    if (isFull()) {
      fireWave(420);
      shockwave(vw * 0.5, vh * 0.35, '#fbbf24', { endR: 380, duration: 0.75, lineWidth: 2.5, alpha: 0.65 });
    }
  }

  /* ------------------------------------------------------------------------
     BANERY COMBO, PŁYWAJĄCE DELTY, ODLOT KARTY, TAJNE ODKODOWANIE I KASKADA
     ------------------------------------------------------------------------ */

  function showStreakBanner(streak) {
    if (isOff() || !overlayRoot) return;
    const banner = document.createElement('div');
    banner.className = 'fx-streak-banner' + (streak >= 10 ? ' fx-streak-legend' : (streak >= 5 ? ' fx-streak-hot' : ''));
    const label = streak >= 10
      ? `🔥 NIE DO ZATRZYMANIA • SERIA x${streak}`
      : (streak >= 5 ? `🔥 ON FIRE • SERIA x${streak}` : `🔥 SERIA x${streak}!`);
    banner.textContent = label;
    overlayRoot.appendChild(banner);

    if (isFull()) {
      shockwave(vw * 0.5, vh * 0.24, '#fb923c', { endR: 220, duration: 0.55, lineWidth: 2.4, alpha: 0.7 });
      burst('#fb923c', streak >= 5 ? 28 : 16, {
        x: vw * 0.5, y: vh * 0.24,
        shape: 'spark', palette: ['#fb923c', '#fde047', '#ef4444'],
        speedMin: 120, speedMax: 300, gravity: 220
      });
    }

    setTimeout(() => {
      if (banner.parentNode) banner.parentNode.removeChild(banner);
    }, 1550);
  }

  function floatText(text, color, anchorEl) {
    if (isOff() || !overlayRoot) return;
    const pos = getAnchorCenter(anchorEl);
    const el = document.createElement('div');
    el.className = 'fx-float-delta';
    el.textContent = text;
    el.style.left = Math.round(pos.x) + 'px';
    el.style.top = Math.round(pos.y - 16) + 'px';
    if (color) el.style.color = color;
    overlayRoot.appendChild(el);

    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 950);
  }

  function animateCardExit(sceneEl, accepted, doneCallback) {
    const finish = typeof doneCallback === 'function' ? doneCallback : () => {};
    if (!sceneEl || isOff()) {
      finish();
      return;
    }

    const cls = accepted ? 'fx-exit-done' : 'fx-exit-skip';
    sceneEl.classList.remove('fx-exit-done', 'fx-exit-skip');
    void sceneEl.offsetWidth;
    sceneEl.classList.add(cls);

    const delay = isReduced() ? 160 : 280;
    setTimeout(() => {
      sceneEl.classList.remove(cls);
      finish();
    }, delay);
  }

  function secretUnlockEffect(containerEl) {
    if (!containerEl || isOff()) return;
    containerEl.classList.remove('fx-secret-decode');
    void containerEl.offsetWidth;
    containerEl.classList.add('fx-secret-decode');
    if (isFull()) {
      const pos = getAnchorCenter(containerEl);
      burst('#c084fc', 18, {
        x: pos.x, y: pos.y,
        shape: 'diamond', palette: ['#c084fc', '#e9d5ff', '#38bdf8'],
        speedMin: 70, speedMax: 210, gravity: 40, decayMin: 1.0, decayMax: 1.6
      });
    }
    setTimeout(() => containerEl.classList.remove('fx-secret-decode'), 520);
  }

  function cascadeReveal(elements, stepMs) {
    const list = Array.from(elements || []);
    if (list.length === 0) return;
    if (isOff()) {
      list.forEach(el => {
        el.style.animationDelay = '';
        el.classList.remove('fx-cascade-item');
      });
      return;
    }
    const step = isReduced() ? Math.min(35, stepMs || 65) : (stepMs || 75);
    list.forEach((el, idx) => {
      el.classList.remove('fx-cascade-item');
      el.style.animationDelay = (idx * step) + 'ms';
      void el.offsetWidth;
      el.classList.add('fx-cascade-item');
    });
  }

  /* ------------------------------------------------------------------------
     3D TILT + HOLOGRAFICZNY POŁYSK KARTY + SPOTLIGHT W MENU
     ------------------------------------------------------------------------ */

  function runTiltLoop() {
    if (!boundTilt || !isFull()) {
      tiltRaf = null;
      return;
    }

    tiltCurrentX = lerp(tiltCurrentX, tiltTargetX, 0.14);
    tiltCurrentY = lerp(tiltCurrentY, tiltTargetY, 0.14);
    foilCurrentX = lerp(foilCurrentX, foilTargetX, 0.16);
    foilCurrentY = lerp(foilCurrentY, foilTargetY, 0.16);

    boundTilt.style.transform = `rotateX(${tiltCurrentX.toFixed(2)}deg) rotateY(${tiltCurrentY.toFixed(2)}deg)`;
    if (boundScene) {
      boundScene.style.setProperty('--mx', foilCurrentX.toFixed(1) + '%');
      boundScene.style.setProperty('--my', foilCurrentY.toFixed(1) + '%');
      boundScene.style.setProperty('--foil-angle', (115 + tiltCurrentY * 3.5).toFixed(1) + 'deg');
      boundScene.style.setProperty('--foil-opacity', foilActive ? '1' : '0.32');
    }

    const stillMoving =
      Math.abs(tiltCurrentX - tiltTargetX) > 0.04 ||
      Math.abs(tiltCurrentY - tiltTargetY) > 0.04 ||
      Math.abs(foilCurrentX - foilTargetX) > 0.15 ||
      Math.abs(foilCurrentY - foilTargetY) > 0.15 ||
      foilActive;

    if (stillMoving) {
      tiltRaf = requestAnimationFrame(runTiltLoop);
    } else {
      tiltRaf = null;
    }
  }

  function resetCardTilt(immediate) {
    tiltTargetX = 0;
    tiltTargetY = 0;
    foilTargetX = 50;
    foilTargetY = 50;
    foilActive = false;
    if (immediate) {
      tiltCurrentX = 0;
      tiltCurrentY = 0;
      if (boundTilt) boundTilt.style.transform = 'rotateX(0deg) rotateY(0deg)';
      if (boundScene) boundScene.style.setProperty('--foil-opacity', '0');
      if (tiltRaf) {
        cancelAnimationFrame(tiltRaf);
        tiltRaf = null;
      }
    } else if (isFull() && !tiltRaf) {
      tiltRaf = requestAnimationFrame(runTiltLoop);
    }
  }

  function bindCardInteractive(sceneEl, tiltEl) {
    if (!sceneEl || !tiltEl || sceneEl.dataset.fxBound === '1') return;
    sceneEl.dataset.fxBound = '1';
    boundScene = sceneEl;
    boundTilt = tiltEl;

    sceneEl.addEventListener('pointermove', (e) => {
      if (!isFull() || e.pointerType === 'touch') return;
      const rect = sceneEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      tiltTargetX = -(ny - 0.5) * 11;
      tiltTargetY = (nx - 0.5) * 11;
      foilTargetX = nx * 100;
      foilTargetY = ny * 100;
      foilActive = true;
      if (!tiltRaf) tiltRaf = requestAnimationFrame(runTiltLoop);
    });

    sceneEl.addEventListener('pointerleave', () => {
      resetCardTilt(false);
    });
  }

  function attachGlobalListeners() {
    // Paralaksa tła + spotlight pod kursorem na kafelkach i panelach
    document.addEventListener('pointermove', (e) => {
      if (!isFull()) return;
      if (e.pointerType !== 'touch' && vw > 0 && vh > 0) {
        pointerNX = (e.clientX / vw) - 0.5;
        pointerNY = (e.clientY / vh) - 0.5;

        const spotTarget = e.target && e.target.closest
          ? e.target.closest('.deck-card, .choice-btn, .award-card, .preset-chip')
          : null;
        if (spotTarget) {
          const r = spotTarget.getBoundingClientRect();
          spotTarget.style.setProperty('--spot-x', (e.clientX - r.left).toFixed(1) + 'px');
          spotTarget.style.setProperty('--spot-y', (e.clientY - r.top).toFixed(1) + 'px');
        }
      }
    }, { passive: true });

    // Delikatny żyroskop na telefonach dla holograficznego połysku karty i paralaksy
    if (typeof global.DeviceOrientationEvent !== 'undefined') {
      global.addEventListener('deviceorientation', (e) => {
        if (!isFull() || e.gamma === null || e.beta === null) return;
        const gx = clamp(e.gamma / 35, -1, 1);
        const gy = clamp((e.beta - 45) / 35, -1, 1);
        pointerNX = gx * 0.45;
        pointerNY = gy * 0.35;
        if (boundScene && boundTilt && !foilActive) {
          tiltTargetX = -gy * 5.5;
          tiltTargetY = gx * 5.5;
          foilTargetX = 50 + gx * 35;
          foilTargetY = 50 + gy * 35;
          if (!tiltRaf) tiltRaf = requestAnimationFrame(runTiltLoop);
        }
      }, { passive: true });
    }

    global.addEventListener('resize', resizeCanvases, { passive: true });

    document.addEventListener('visibilitychange', () => {
      tabHidden = document.hidden;
      if (tabHidden) {
        stopBgLoop();
        if (fgRaf) {
          cancelAnimationFrame(fgRaf);
          fgRaf = null;
        }
      } else {
        if (isFull()) startBgLoop();
        if (particles.length > 0 || shockwaves.length > 0 || streaks.length > 0) ensureFgLoop();
      }
    });
  }

  function init() {
    applyModeClasses();
    if (initialized) return;
    initialized = true;

    ensureDOMLayers();
    resizeCanvases();
    attachGlobalListeners();

    if (isFull()) {
      startBgLoop();
    } else {
      drawStaticBackground();
    }
  }

  // Eksport i zgodność wsteczna
  global.spawnCardBurst = function (color, count) {
    burst(color, count);
  };

  global.KarciankaFX = {
    MODES,
    init,
    getMode,
    setMode,
    isFull,
    isReduced,
    isOff,
    setMood,
    bindCardInteractive,
    resetCardTilt,
    revealDeck,
    revealEvent,
    cardOutcome,
    animateCardExit,
    bombPulse,
    bombExplode,
    lockSnap,
    stealEffect,
    doubleRain,
    penaltyReveal,
    breakTransition,
    summaryCelebration,
    showStreakBanner,
    floatText,
    shake,
    flash,
    shockwave,
    burst,
    secretUnlockEffect,
    cascadeReveal,
    setHoldTension
  };
})(window);

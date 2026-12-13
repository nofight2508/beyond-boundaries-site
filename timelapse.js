// Seamless Looping Day -> Sunset -> Starry Night -> Dawn -> Day Time-Lapse Engine
// Built directly on the real CUHK Humanities Building photo + pixel-accurate sky mask + mapped windows

const CYCLE_SECONDS = 28; // Seamless 24-hour time-lapse loop duration (Day -> Sunset -> Starry Night -> Dawn -> Day)

// Exact normalized quad coordinates [[x1,y1],[x2,y2],[x3,y3],[x4,y4]] mapped to cuhk_hero.jpg
function buildRibbonWindows(x0, x1, yTop0, yTop1, yBot0, yBot1, count, gap = 0.003) {
  const arr = [];
  const step = (x1 - x0) / count;
  for (let i = 0; i < count; i++) {
    const a = x0 + i * step + gap * 0.5;
    const b = x0 + (i + 1) * step - gap * 0.5;
    const ta = (a - x0) / (x1 - x0);
    const tb = (b - x0) / (x1 - x0);
    const ytA = yTop0 + (yTop1 - yTop0) * ta;
    const ytB = yTop0 + (yTop1 - yTop0) * tb;
    const ybA = yBot0 + (yBot1 - yBot0) * ta;
    const ybB = yBot0 + (yBot1 - yBot0) * tb;
    arr.push([
      [a, ytA],
      [b, ytB],
      [b, ybB],
      [a, ybA]
    ]);
  }
  return arr;
}

const WINDOWS_DEF = [
  // Left Wing 3F
  { quad: [[0.002, 0.348], [0.023, 0.356], [0.023, 0.415], [0.002, 0.408]], hue: "warm" },
  { quad: [[0.034, 0.364], [0.093, 0.386], [0.093, 0.440], [0.034, 0.420]], hue: "warm" },
  { quad: [[0.106, 0.393], [0.158, 0.413], [0.158, 0.464], [0.106, 0.447]], hue: "soft" },
  // Left Wing 2F
  { quad: [[0.016, 0.564], [0.080, 0.576], [0.080, 0.627], [0.016, 0.616]], hue: "warm" },
  { quad: [[0.091, 0.580], [0.142, 0.590], [0.142, 0.638], [0.091, 0.629]], hue: "amber" },
  { quad: [[0.156, 0.594], [0.201, 0.602], [0.201, 0.648], [0.156, 0.641]], hue: "warm" },
  // Left Wing 1F
  { quad: [[0.012, 0.764], [0.074, 0.768], [0.074, 0.818], [0.012, 0.816]], hue: "soft" },
  { quad: [[0.088, 0.768], [0.132, 0.771], [0.132, 0.820], [0.088, 0.818]], hue: "warm" },
  // Middle Wing 8 office bays above "Innovate · Inspire"
  ...buildRibbonWindows(0.290, 0.513, 0.494, 0.566, 0.553, 0.621, 8, 0.004).map((quad, idx) => ({
    quad,
    hue: idx % 3 === 0 ? "soft" : idx % 2 === 0 ? "warm" : "amber"
  })),
  // Center Bridge windows
  { quad: [[0.575, 0.626], [0.591, 0.623], [0.591, 0.682], [0.575, 0.684]], hue: "warm" },
  { quad: [[0.596, 0.623], [0.605, 0.621], [0.605, 0.678], [0.596, 0.680]], hue: "soft" },
  // Right Wing 2F Ribbon (4 bays)
  { quad: [[0.607, 0.600], [0.628, 0.596], [0.628, 0.650], [0.607, 0.653]], hue: "warm" },
  { quad: [[0.637, 0.593], [0.667, 0.587], [0.667, 0.634], [0.637, 0.639]], hue: "amber" },
  { quad: [[0.672, 0.585], [0.703, 0.579], [0.703, 0.628], [0.672, 0.634]], hue: "warm" },
  { quad: [[0.708, 0.578], [0.741, 0.572], [0.741, 0.622], [0.708, 0.628]], hue: "soft" },
  // Right Wing Iconic Square Window
  { quad: [[0.804, 0.596], [0.818, 0.596], [0.818, 0.620], [0.804, 0.620]], hue: "warm" },
  // Ground-floor Glass Lobby Entrance (stays warmly lit at dusk/night)
  { quad: [[0.777, 0.785], [0.878, 0.783], [0.878, 0.865], [0.777, 0.867]], hue: "lobby", alwaysEvening: true }
];

// Real campus lampposts in the photo
const LAMPPOSTS = [
  { x: 0.157, y: 0.683, r: 0.055 },
  { x: 0.554, y: 0.744, r: 0.036 },
  { x: 0.714, y: 0.764, r: 0.030 }
];

const WINDOW_COLORS = {
  warm: [255, 214, 138],
  amber: [255, 188, 102],
  soft: [255, 234, 185],
  lobby: [255, 224, 162]
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function initHeroTimeLapse(canvas, { imgSrc, maskSrc, onPhaseUpdate } = {}) {
  if (!canvas) return null;
  const ctx = canvas.getContext("2d");

  const baseImg = new Image();
  const skyMaskImg = new Image();
  let loadedCount = 0;

  // Offscreen compositing buffers (at crisp internal resolution matching photo 1024x598)
  const W = 1024;
  const H = 598;
  canvas.width = W;
  canvas.height = H;

  const skyBuf = document.createElement("canvas");
  skyBuf.width = W;
  skyBuf.height = H;
  const skyCtx = skyBuf.getContext("2d");

  // Procedural starfield (230 twinkling stars in upper sky area)
  const stars = Array.from({ length: 230 }, (_, i) => {
    const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const s3 = Math.sin(i * 419.2 + 97.1) * 43758.5453;
    const rx = s1 - Math.floor(s1);
    const ry = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    return {
      x: rx * W,
      y: ry * (H * 0.56),
      size: 0.65 + Math.pow(r3, 2.4) * 1.9,
      phase: r3 * Math.PI * 2,
      speed: 1.2 + (i % 7) * 0.45,
      tint: i % 9 === 0 ? "#cfe4ff" : i % 11 === 0 ? "#ffe7c2" : "#ffffff"
    };
  });

  // Occasional subtle shooting star state
  let meteor = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.7 };
  let nextMeteorIn = 4.5;

  // Random autonomous window light states (each window switches ON/OFF organically!)
  const winStates = WINDOWS_DEF.map((w, idx) => ({
    ...w,
    isOn: w.alwaysEvening ? true : idx % 3 === 0,
    level: 0, // smooth 0..1 glow
    nextToggle: 0.6 + ((idx * 1.37) % 3.4),
    baseIntensity: w.alwaysEvening ? 0.88 : 0.65 + (idx % 4) * 0.1
  }));

  let running = true;
  let visible = true;
  let lastTime = performance.now();
  // Start in bright sunny CUHK day (t=0.08), smoothly gliding into Golden Sunset -> Starry Night -> Sunrise -> Day
  let elapsed = CYCLE_SECONDS * 0.08;

  // Pause rendering when scrolled offscreen or tab is hidden to keep 3D viewer & mobile battery silky smooth
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      if (visible) lastTime = performance.now();
    },
    { threshold: 0.01 }
  );
  io.observe(canvas);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) lastTime = performance.now();
  });

  function drawSkyLayer(nightAmt, sunsetAmt, dawnAmt, timeSec) {
    skyCtx.clearRect(0, 0, W, H);

    // 1. Sky gradient driven by time of day
    const grad = skyCtx.createLinearGradient(0, 0, 0, H * 0.62);

    // Blend top & horizon sky colors for Sunset, Night, and Dawn
    const warmAmt = Math.max(sunsetAmt, dawnAmt);

    if (nightAmt > 0.01 || warmAmt > 0.01) {
      // Top sky color
      const topR = Math.round(lerp(lerp(42, 62, warmAmt), 9, nightAmt));
      const topG = Math.round(lerp(lerp(116, 72, warmAmt), 16, nightAmt));
      const topB = Math.round(lerp(lerp(194, 134, warmAmt), 44, nightAmt));

      // Horizon sky color (golden-peach sunset vs rose-lavender dawn vs deep indigo night)
      const hWarmR = sunsetAmt >= dawnAmt ? 242 : 235;
      const hWarmG = sunsetAmt >= dawnAmt ? 132 : 148;
      const hWarmB = sunsetAmt >= dawnAmt ? 74 : 158;

      const botR = Math.round(lerp(lerp(130, hWarmR, warmAmt), 22, nightAmt));
      const botG = Math.round(lerp(lerp(182, hWarmG, warmAmt), 34, nightAmt));
      const botB = Math.round(lerp(lerp(228, hWarmB, warmAmt), 74, nightAmt));

      grad.addColorStop(0, `rgb(${topR},${topG},${topB})`);
      grad.addColorStop(0.55, `rgb(${Math.round((topR + botR) * 0.5)},${Math.round((topG + botG) * 0.5)},${Math.round((topB + botB) * 0.5)})`);
      grad.addColorStop(1, `rgb(${botR},${botG},${botB})`);

      skyCtx.fillStyle = grad;
      skyCtx.fillRect(0, 0, W, H * 0.66);

      // Soft warm horizon sun glow during Sunset / Sunrise
      if (warmAmt > 0.02) {
        const sunX = sunsetAmt >= dawnAmt ? W * 0.68 : W * 0.34;
        const sunY = H * 0.44;
        const sunGrad = skyCtx.createRadialGradient(sunX, sunY, 10, sunX, sunY, W * 0.48);
        sunGrad.addColorStop(0, `rgba(255, 198, 125, ${(warmAmt * 0.62).toFixed(3)})`);
        sunGrad.addColorStop(0.5, `rgba(235, 118, 86, ${(warmAmt * 0.28).toFixed(3)})`);
        sunGrad.addColorStop(1, "rgba(235, 118, 86, 0)");
        skyCtx.fillStyle = sunGrad;
        skyCtx.fillRect(0, 0, W, H * 0.66);
      }

      // 2. Twinkling Starry Night Sky (+ subtle Milky Way nebula band + shooting star)
      const starVis = smoothstep(0.32, 0.85, nightAmt);
      if (starVis > 0.01) {
        // Subtle diagonal Milky Way glow
        skyCtx.save();
        skyCtx.translate(W * 0.52, H * 0.22);
        skyCtx.rotate(-0.34);
        const mw = skyCtx.createRadialGradient(0, 0, 12, 0, 0, W * 0.46);
        mw.addColorStop(0, `rgba(150, 185, 255, ${(starVis * 0.13).toFixed(3)})`);
        mw.addColorStop(0.5, `rgba(110, 145, 220, ${(starVis * 0.06).toFixed(3)})`);
        mw.addColorStop(1, "rgba(110, 145, 220, 0)");
        skyCtx.scale(1.8, 0.42);
        skyCtx.fillStyle = mw;
        skyCtx.beginPath();
        skyCtx.arc(0, 0, W * 0.35, 0, Math.PI * 2);
        skyCtx.fill();
        skyCtx.restore();

        // Crisp twinkling stars
        for (const s of stars) {
          const twinkle = 0.52 + 0.48 * Math.sin(timeSec * s.speed + s.phase);
          const alpha = starVis * twinkle;
          skyCtx.globalAlpha = alpha;
          skyCtx.fillStyle = s.tint;
          skyCtx.beginPath();
          skyCtx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          skyCtx.fill();
          // Subtle 4-point sparkle on the brightest stars
          if (s.size > 1.85 && twinkle > 0.72) {
            skyCtx.fillRect(s.x - s.size * 2.1, s.y - 0.35, s.size * 4.2, 0.7);
            skyCtx.fillRect(s.x - 0.35, s.y - s.size * 2.1, 0.7, s.size * 4.2);
          }
        }
        skyCtx.globalAlpha = 1;

        // Shooting star streak
        if (meteor.active) {
          const p = meteor.life / meteor.maxLife;
          const mAlpha = starVis * Math.sin(p * Math.PI) * 0.9;
          const tailLen = 52;
          const mag = Math.hypot(meteor.vx, meteor.vy) || 1;
          const tx = meteor.x - (meteor.vx / mag) * tailLen;
          const ty = meteor.y - (meteor.vy / mag) * tailLen;
          const mg = skyCtx.createLinearGradient(meteor.x, meteor.y, tx, ty);
          mg.addColorStop(0, `rgba(255,255,255,${mAlpha.toFixed(3)})`);
          mg.addColorStop(1, "rgba(255,255,255,0)");
          skyCtx.strokeStyle = mg;
          skyCtx.lineWidth = 1.6;
          skyCtx.beginPath();
          skyCtx.moveTo(meteor.x, meteor.y);
          skyCtx.lineTo(tx, ty);
          skyCtx.stroke();
        }
      }

      // 3. Clip the entire sky + stars strictly to the pixel-accurate CUHK sky mask!
      skyCtx.globalCompositeOperation = "destination-in";
      skyCtx.drawImage(skyMaskImg, 0, 0, W, H);
      skyCtx.globalCompositeOperation = "source-over";
    }
  }

  function drawWindowLights(eveningFactor) {
    if (eveningFactor <= 0.02) return;

    ctx.save();
    for (const w of winStates) {
      const glow = w.level * eveningFactor * w.baseIntensity;
      if (glow <= 0.02) continue;

      const [r, g, b] = WINDOW_COLORS[w.hue] || WINDOW_COLORS.warm;

      // 1. Soft exterior bloom halo around the lit window
      const cx = (w.quad[0][0] + w.quad[1][0] + w.quad[2][0] + w.quad[3][0]) * 0.25 * W;
      const cy = (w.quad[0][1] + w.quad[1][1] + w.quad[2][1] + w.quad[3][1]) * 0.25 * H;
      const rad = w.alwaysEvening ? 72 : 28;
      const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      halo.addColorStop(0, `rgba(${r},${g},${b},${(glow * 0.42).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

      // 2. Crisp warm lit windowpane fill matching exact perspective quad
      ctx.globalCompositeOperation = "lighter";
      ctx.beginPath();
      ctx.moveTo(w.quad[0][0] * W, w.quad[0][1] * H);
      ctx.lineTo(w.quad[1][0] * W, w.quad[1][1] * H);
      ctx.lineTo(w.quad[2][0] * W, w.quad[2][1] * H);
      ctx.lineTo(w.quad[3][0] * W, w.quad[3][1] * H);
      ctx.closePath();

      const wGrad = ctx.createLinearGradient(
        w.quad[0][0] * W,
        w.quad[0][1] * H,
        w.quad[3][0] * W,
        w.quad[3][1] * H
      );
      wGrad.addColorStop(0, `rgba(${r},${g},${b},${(glow * 0.92).toFixed(3)})`);
      wGrad.addColorStop(1, `rgba(${Math.min(255, r)},${Math.max(0, g - 24)},${Math.max(0, b - 38)},${(glow * 0.72).toFixed(3)})`);
      ctx.fillStyle = wGrad;
      ctx.fill();
    }

    // 3. Campus Lampposts warm golden halos
    for (const lamp of LAMPPOSTS) {
      const lx = lamp.x * W;
      const ly = lamp.y * H;
      const lr = lamp.r * W;
      ctx.globalCompositeOperation = "screen";
      const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, lr);
      lg.addColorStop(0, `rgba(255, 240, 195, ${(eveningFactor * 0.95).toFixed(3)})`);
      lg.addColorStop(0.28, `rgba(255, 200, 115, ${(eveningFactor * 0.55).toFixed(3)})`);
      lg.addColorStop(1, "rgba(255, 175, 85, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (document.hidden || !visible) return;

    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    if (loadedCount < 2) return;

    elapsed = (elapsed + dt) % CYCLE_SECONDS;
    const t = elapsed / CYCLE_SECONDS; // 0..1 continuous seamless cycle

    // Phase envelopes (smooth periodic curves):
    // 0.00 - 0.22: Bright Sunny Day
    // 0.20 - 0.44: Golden Sunset
    // 0.36 - 0.82: Starry Night (peak 0.48 - 0.72)
    // 0.74 - 0.94: Rose Dawn / Sunrise
    // 0.92 - 1.00: Bright Sunny Day
    const sunsetAmt = smoothstep(0.18, 0.32, t) * (1 - smoothstep(0.35, 0.48, t));
    const nightAmt = smoothstep(0.33, 0.48, t) * (1 - smoothstep(0.73, 0.87, t));
    const dawnAmt = smoothstep(0.73, 0.84, t) * (1 - smoothstep(0.86, 0.97, t));
    const eveningFactor = smoothstep(0.27, 0.43, t) * (1 - smoothstep(0.76, 0.89, t));

    // Update random autonomous window light switching during dusk & night
    for (const w of winStates) {
      if (w.alwaysEvening) {
        w.isOn = true;
      } else if (eveningFactor > 0.14) {
        w.nextToggle -= dt;
        if (w.nextToggle <= 0) {
          // Natural probability: ~64% lit in early evening, tapering to ~38% late night
          const targetProb = t < 0.62 ? 0.64 : 0.38;
          w.isOn = Math.random() < targetProb;
          w.nextToggle = 0.9 + Math.random() * 2.9;
        }
      } else {
        w.isOn = false;
      }
      const targetLevel = w.isOn ? 1 : 0;
      w.level += (targetLevel - w.level) * Math.min(1, dt * 4.8);
    }

    // Update shooting star during starry night
    if (nightAmt > 0.62) {
      if (!meteor.active) {
        nextMeteorIn -= dt;
        if (nextMeteorIn <= 0) {
          meteor = {
            active: true,
            x: W * (0.26 + Math.random() * 0.46),
            y: H * (0.04 + Math.random() * 0.18),
            vx: 270 + Math.random() * 120,
            vy: 82 + Math.random() * 55,
            life: 0,
            maxLife: 0.68
          };
          nextMeteorIn = 3.2 + Math.random() * 3.8;
        }
      } else {
        meteor.x += meteor.vx * dt;
        meteor.y += meteor.vy * dt;
        meteor.life += dt;
        if (meteor.life >= meteor.maxLife) meteor.active = false;
      }
    } else {
      meteor.active = false;
    }

    // 1. Draw base CUHK Humanities Building photo
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(baseImg, 0, 0, W, H);

    // 2. Cross-browser GPU-fast color grading via multiply + atmospheric tint (100% consistent on Chrome & iOS Safari)
    // Day -> Warm Sunset -> Deep Moonlit Night -> Rose Dawn -> Day
    const warmR = sunsetAmt >= dawnAmt ? 255 : 248;
    const warmG = sunsetAmt >= dawnAmt ? 188 : 196;
    const warmB = sunsetAmt >= dawnAmt ? 142 : 212;
    const warmW = Math.max(sunsetAmt, dawnAmt);

    const mulR = Math.round(lerp(lerp(255, warmR, warmW * 0.72), 58, nightAmt));
    const mulG = Math.round(lerp(lerp(255, warmG, warmW * 0.72), 72, nightAmt));
    const mulB = Math.round(lerp(lerp(255, warmB, warmW * 0.72), 112, nightAmt));

    if (mulR < 254 || mulG < 254 || mulB < 254) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = `rgb(${mulR},${mulG},${mulB})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    if (sunsetAmt > 0.01) {
      ctx.fillStyle = `rgba(232, 108, 42, ${(sunsetAmt * 0.14).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (nightAmt > 0.01) {
      ctx.fillStyle = `rgba(10, 18, 44, ${(nightAmt * 0.18).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (dawnAmt > 0.01) {
      ctx.fillStyle = `rgba(220, 132, 158, ${(dawnAmt * 0.14).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 3. Composite pixel-masked dynamic sky + twinkling starry night strictly behind rooftops & trees
    const skyBlend = Math.max(nightAmt, sunsetAmt * 0.90, dawnAmt * 0.86);
    if (skyBlend > 0.01) {
      drawSkyLayer(nightAmt, sunsetAmt, dawnAmt, now / 1000);
      ctx.save();
      ctx.globalAlpha = clamp01(skyBlend * 1.15);
      ctx.drawImage(skyBuf, 0, 0, W, H);
      ctx.restore();
    }

    // 4. Render randomly switching warm interior building window lights + glowing campus lampposts
    drawWindowLights(eveningFactor);

    // Optional phase callback (Day / Sunset / Starry Night / Sunrise)
    if (onPhaseUpdate) {
      const label =
        nightAmt > 0.55 ? "Starry Night" :
        sunsetAmt > 0.35 ? "Sunset" :
        dawnAmt > 0.35 ? "Sunrise" : "Daylight";
      onPhaseUpdate(label, t);
    }
  }

  const onImgReady = () => {
    loadedCount++;
    if (loadedCount === 2) {
      lastTime = performance.now();
      requestAnimationFrame(frame);
    }
  };
  baseImg.onload = onImgReady;
  skyMaskImg.onload = onImgReady;
  baseImg.src = imgSrc;
  skyMaskImg.src = maskSrc;

  return {
    stop: () => { running = false; },
    setProgress: (frac) => { elapsed = (clamp01(frac) * CYCLE_SECONDS) % CYCLE_SECONDS; }
  };
}

// Seamless Looping Day -> Sunset -> Realistic Starry Night -> Dawn -> Day Time-Lapse Engine
// Built directly on the real CUHK Humanities Building photo + pixel-accurate sky mask + mapped windows

const CYCLE_SECONDS = 280; // Calm, realistic 24-hour time-lapse loop (1/10 speed of 28s)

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
  { x: 0.157, y: 0.683, r: 0.052 },
  { x: 0.554, y: 0.744, r: 0.034 },
  { x: 0.714, y: 0.764, r: 0.028 }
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

// Deterministic pseudo-random helper for realistic astronomical star placement
function hash01(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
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

  // Realistic astronomical starfield: 460 stars following a natural magnitude power law
  // - Most stars are tiny sub-pixel pinpoints (0.35-0.65px) with low opacity
  // - Only ~12 stars are 1st/2nd magnitude (0.95-1.25px) with delicate optical lens bloom (no fake '+' crosses)
  // - Slight clustering along a diagonal Milky Way dust band + atmospheric horizon extinction
  const STAR_PALETTE = [
    "214, 228, 255", // B/A blue-white
    "236, 242, 255", // A/F crisp white
    "248, 246, 240", // G natural white
    "255, 238, 214", // K warm ivory
    "255, 224, 190"  // subtle amber giant
  ];

  const stars = Array.from({ length: 460 }, (_, i) => {
    let rx = hash01(i * 1.13 + 11.7);
    let ry = hash01(i * 2.37 + 47.3);

    // ~28% of faint stars gently cluster along a realistic diagonal galactic band
    const inBand = i >= 330;
    if (inBand) {
      const u = hash01(i * 3.19 + 5.1); // 0..1 along diagonal
      const spread = (hash01(i * 4.71 + 9.2) + hash01(i * 5.83 + 19.4) - 1) * 0.14;
      rx = clamp01(0.18 + u * 0.78 + spread * 0.45);
      ry = clamp01(0.42 - u * 0.36 + spread);
    }

    const rMag = hash01(i * 6.41 + 83.9);
    const rCol = hash01(i * 7.93 + 29.1);
    const rPhase = hash01(i * 9.17 + 61.5);

    // Realistic magnitude tiers (power-law: lots of faint stars, very few bright ones)
    let radius;
    let baseAlpha;
    let hasHalo = false;

    if (!inBand && rMag > 0.972) {
      // ~10 brightest 1st-magnitude stars
      radius = 0.98 + (rMag - 0.972) * 9.5; // ~0.98 - 1.25px
      baseAlpha = 0.72 + (rMag - 0.972) * 8.0; // ~0.72 - 0.94
      hasHalo = true;
    } else if (!inBand && rMag > 0.87) {
      // Medium 2nd-3rd magnitude stars
      radius = 0.66 + (rMag - 0.87) * 2.4; // ~0.66 - 0.90px
      baseAlpha = 0.42 + (rMag - 0.87) * 2.4; // ~0.42 - 0.66
    } else {
      // Faint background field & Milky Way dust stars
      radius = 0.36 + Math.pow(rMag, 1.8) * 0.34; // ~0.36 - 0.70px
      baseAlpha = inBand ? 0.12 + rMag * 0.24 : 0.14 + rMag * 0.28;
    }

    const yPx = ry * (H * 0.56);
    // Natural Hong Kong / CUHK atmospheric horizon extinction:
    // stars near the zenith shine crisply, while stars low toward the horizon softly fade into haze
    const horizonFade = smoothstep(H * 0.55, H * 0.10, yPx);

    const colorIdx =
      rCol < 0.22 ? 0 :
      rCol < 0.58 ? 1 :
      rCol < 0.80 ? 2 :
      rCol < 0.93 ? 3 : 4;

    return {
      x: rx * W,
      y: yPx,
      radius,
      baseAlpha: baseAlpha * (0.28 + 0.72 * horizonFade),
      hasHalo,
      rgb: STAR_PALETTE[colorIdx],
      phase: rPhase * Math.PI * 2,
      // Subtle atmospheric scintillation (slower, natural, stronger lower in sky)
      speed: 0.7 + (i % 9) * 0.24,
      twinkleDepth: 0.14 + (1 - horizonFade) * 0.22
    };
  });

  // Rare, delicate realistic meteor
  let meteor = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.55 };
  let nextMeteorIn = 14 + Math.random() * 16;

  // Autonomous calm window light states (each window switches ON/OFF organically at night)
  const winStates = WINDOWS_DEF.map((w, idx) => ({
    ...w,
    isOn: w.alwaysEvening ? true : idx % 3 === 0 || idx % 5 === 0,
    level: 0,
    nextToggle: 4.0 + ((idx * 3.17) % 14.0),
    baseIntensity: w.alwaysEvening ? 0.86 : 0.62 + (idx % 4) * 0.09
  }));

  let running = true;
  let visible = true;
  let lastTime = performance.now();

  // Optional ?tl=0..1 URL param for quick phase inspection; default starts naturally in bright sunny CUHK day
  const urlTl = new URLSearchParams(window.location.search).get("tl");
  const startFrac = urlTl !== null && !Number.isNaN(parseFloat(urlTl)) ? clamp01(parseFloat(urlTl)) : 0.08;
  let elapsed = CYCLE_SECONDS * startFrac;

  // Pause rendering when scrolled offscreen or tab is hidden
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

    const warmAmt = Math.max(sunsetAmt, dawnAmt);
    if (nightAmt <= 0.01 && warmAmt <= 0.01) return;

    // 1. Photorealistic atmospheric sky gradient (deep navy zenith -> subtle humid Shatin horizon glow)
    const grad = skyCtx.createLinearGradient(0, 0, 0, H * 0.60);

    const topR = Math.round(lerp(lerp(44, 56, warmAmt), 7, nightAmt));
    const topG = Math.round(lerp(lerp(116, 68, warmAmt), 12, nightAmt));
    const topB = Math.round(lerp(lerp(192, 128, warmAmt), 28, nightAmt));

    const midR = Math.round(lerp(lerp(82, 128, warmAmt), 13, nightAmt));
    const midG = Math.round(lerp(lerp(148, 96, warmAmt), 22, nightAmt));
    const midB = Math.round(lerp(lerp(212, 134, warmAmt), 44, nightAmt));

    const hWarmR = sunsetAmt >= dawnAmt ? 236 : 226;
    const hWarmG = sunsetAmt >= dawnAmt ? 132 : 148;
    const hWarmB = sunsetAmt >= dawnAmt ? 78 : 162;

    const botR = Math.round(lerp(lerp(132, hWarmR, warmAmt), 25, nightAmt));
    const botG = Math.round(lerp(lerp(182, hWarmG, warmAmt), 37, nightAmt));
    const botB = Math.round(lerp(lerp(226, hWarmB, warmAmt), 60, nightAmt));

    grad.addColorStop(0, `rgb(${topR},${topG},${topB})`);
    grad.addColorStop(0.54, `rgb(${midR},${midG},${midB})`);
    grad.addColorStop(1, `rgb(${botR},${botG},${botB})`);

    skyCtx.fillStyle = grad;
    skyCtx.fillRect(0, 0, W, H * 0.66);

    // Subtle warm horizon sun glow during Sunset / Sunrise
    if (warmAmt > 0.02) {
      const sunX = sunsetAmt >= dawnAmt ? W * 0.68 : W * 0.34;
      const sunY = H * 0.46;
      const sunGrad = skyCtx.createRadialGradient(sunX, sunY, 10, sunX, sunY, W * 0.48);
      sunGrad.addColorStop(0, `rgba(255, 194, 124, ${(warmAmt * 0.56).toFixed(3)})`);
      sunGrad.addColorStop(0.5, `rgba(230, 118, 86, ${(warmAmt * 0.24).toFixed(3)})`);
      sunGrad.addColorStop(1, "rgba(230, 118, 86, 0)");
      skyCtx.fillStyle = sunGrad;
      skyCtx.fillRect(0, 0, W, H * 0.66);
    }

    // Subtle Hong Kong/Shatin horizon light-dome glow at night (makes skyline transition photographic)
    if (nightAmt > 0.08) {
      const dome = skyCtx.createLinearGradient(0, H * 0.28, 0, H * 0.62);
      dome.addColorStop(0, "rgba(42, 58, 88, 0)");
      dome.addColorStop(0.65, `rgba(48, 64, 92, ${(nightAmt * 0.16).toFixed(3)})`);
      dome.addColorStop(1, `rgba(74, 82, 98, ${(nightAmt * 0.28).toFixed(3)})`);
      skyCtx.fillStyle = dome;
      skyCtx.fillRect(0, H * 0.26, W, H * 0.40);
    }

    // 2. Photorealistic Astronomical Starfield + Ultra-subtle Milky Way Dust Haze
    const starVis = smoothstep(0.36, 0.88, nightAmt);
    if (starVis > 0.01) {
      // Very subtle diagonal galactic dust band (soft, realistic photographic long-exposure feel)
      skyCtx.save();
      skyCtx.translate(W * 0.56, H * 0.20);
      skyCtx.rotate(-0.36);
      const mw = skyCtx.createRadialGradient(0, 0, 8, 0, 0, W * 0.44);
      mw.addColorStop(0, `rgba(148, 174, 224, ${(starVis * 0.065).toFixed(3)})`);
      mw.addColorStop(0.45, `rgba(116, 142, 198, ${(starVis * 0.032).toFixed(3)})`);
      mw.addColorStop(1, "rgba(116, 142, 198, 0)");
      skyCtx.scale(2.1, 0.34);
      skyCtx.fillStyle = mw;
      skyCtx.beginPath();
      skyCtx.arc(0, 0, W * 0.34, 0, Math.PI * 2);
      skyCtx.fill();
      skyCtx.restore();

      // Natural magnitude-distributed pinpoint stars (slow subtle drift mimicking Earth's rotation)
      const driftX = (timeSec * 0.18) % W;
      for (const s of stars) {
        const twinkle = (1 - s.twinkleDepth) + s.twinkleDepth * (0.5 + 0.5 * Math.sin(timeSec * s.speed + s.phase));
        const alpha = starVis * s.baseAlpha * twinkle;
        if (alpha <= 0.015) continue;

        const sx = (s.x + driftX) % W;
        const sy = s.y;

        // Delicate optical bloom only on the ~10 brightest stars (no fake '+' crosses!)
        if (s.hasHalo) {
          const haloR = s.radius * 3.6;
          const hg = skyCtx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
          hg.addColorStop(0, `rgba(${s.rgb}, ${(alpha * 0.42).toFixed(3)})`);
          hg.addColorStop(0.45, `rgba(${s.rgb}, ${(alpha * 0.11).toFixed(3)})`);
          hg.addColorStop(1, `rgba(${s.rgb}, 0)`);
          skyCtx.fillStyle = hg;
          skyCtx.beginPath();
          skyCtx.arc(sx, sy, haloR, 0, Math.PI * 2);
          skyCtx.fill();
        }

        // Crisp photographic pinpoint core
        skyCtx.fillStyle = `rgba(${s.rgb}, ${alpha.toFixed(3)})`;
        skyCtx.beginPath();
        skyCtx.arc(sx, sy, s.radius, 0, Math.PI * 2);
        skyCtx.fill();
      }

      // Delicate, ultra-thin realistic meteor
      if (meteor.active) {
        const p = meteor.life / meteor.maxLife;
        const mAlpha = starVis * Math.sin(p * Math.PI) * 0.65;
        const tailLen = 38;
        const mag = Math.hypot(meteor.vx, meteor.vy) || 1;
        const tx = meteor.x - (meteor.vx / mag) * tailLen;
        const ty = meteor.y - (meteor.vy / mag) * tailLen;
        const mg = skyCtx.createLinearGradient(meteor.x, meteor.y, tx, ty);
        mg.addColorStop(0, `rgba(235, 244, 255, ${mAlpha.toFixed(3)})`);
        mg.addColorStop(1, "rgba(235, 244, 255, 0)");
        skyCtx.strokeStyle = mg;
        skyCtx.lineWidth = 0.9;
        skyCtx.beginPath();
        skyCtx.moveTo(meteor.x, meteor.y);
        skyCtx.lineTo(tx, ty);
        skyCtx.stroke();
      }
    }

    // 3. Clip the entire sky + stars strictly to the pixel-accurate CUHK sky mask
    skyCtx.globalCompositeOperation = "destination-in";
    skyCtx.drawImage(skyMaskImg, 0, 0, W, H);
    skyCtx.globalCompositeOperation = "source-over";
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
      const rad = w.alwaysEvening ? 68 : 26;
      const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      halo.addColorStop(0, `rgba(${r},${g},${b},${(glow * 0.36).toFixed(3)})`);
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
      wGrad.addColorStop(0, `rgba(${r},${g},${b},${(glow * 0.90).toFixed(3)})`);
      wGrad.addColorStop(1, `rgba(${Math.min(255, r)},${Math.max(0, g - 24)},${Math.max(0, b - 38)},${(glow * 0.70).toFixed(3)})`);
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
      lg.addColorStop(0, `rgba(255, 240, 195, ${(eveningFactor * 0.90).toFixed(3)})`);
      lg.addColorStop(0.28, `rgba(255, 200, 115, ${(eveningFactor * 0.48).toFixed(3)})`);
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
    const t = elapsed / CYCLE_SECONDS; // 0..1 continuous seamless 280s cycle

    // Phase envelopes (smooth periodic curves):
    // 0.00 - 0.22: Bright Sunny Day
    // 0.20 - 0.44: Golden Sunset
    // 0.36 - 0.82: Realistic Starry Night (peak 0.48 - 0.72)
    // 0.74 - 0.94: Rose Dawn / Sunrise
    // 0.92 - 1.00: Bright Sunny Day
    const sunsetAmt = smoothstep(0.18, 0.32, t) * (1 - smoothstep(0.35, 0.48, t));
    const nightAmt = smoothstep(0.33, 0.48, t) * (1 - smoothstep(0.73, 0.87, t));
    const dawnAmt = smoothstep(0.73, 0.84, t) * (1 - smoothstep(0.86, 0.97, t));
    const eveningFactor = smoothstep(0.27, 0.43, t) * (1 - smoothstep(0.76, 0.89, t));

    // Calm, natural autonomous window light switching during dusk & night
    for (const w of winStates) {
      if (w.alwaysEvening) {
        w.isOn = true;
      } else if (eveningFactor > 0.14) {
        w.nextToggle -= dt;
        if (w.nextToggle <= 0) {
          const targetProb = t < 0.62 ? 0.62 : 0.38;
          w.isOn = Math.random() < targetProb;
          w.nextToggle = 6.0 + Math.random() * 16.0;
        }
      } else {
        w.isOn = false;
      }
      const targetLevel = w.isOn ? 1 : 0;
      w.level += (targetLevel - w.level) * Math.min(1, dt * 2.2);
    }

    // Rare subtle meteor during deep starry night
    if (nightAmt > 0.70) {
      if (!meteor.active) {
        nextMeteorIn -= dt;
        if (nextMeteorIn <= 0) {
          meteor = {
            active: true,
            x: W * (0.26 + Math.random() * 0.46),
            y: H * (0.04 + Math.random() * 0.16),
            vx: 290 + Math.random() * 110,
            vy: 85 + Math.random() * 50,
            life: 0,
            maxLife: 0.55
          };
          nextMeteorIn = 20 + Math.random() * 18;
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

    // 2. Cross-browser GPU-fast color grading via multiply + atmospheric tint
    const warmR = sunsetAmt >= dawnAmt ? 255 : 248;
    const warmG = sunsetAmt >= dawnAmt ? 188 : 196;
    const warmB = sunsetAmt >= dawnAmt ? 142 : 212;
    const warmW = Math.max(sunsetAmt, dawnAmt);

    const mulR = Math.round(lerp(lerp(255, warmR, warmW * 0.72), 54, nightAmt));
    const mulG = Math.round(lerp(lerp(255, warmG, warmW * 0.72), 68, nightAmt));
    const mulB = Math.round(lerp(lerp(255, warmB, warmW * 0.72), 106, nightAmt));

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
      ctx.fillStyle = `rgba(10, 18, 42, ${(nightAmt * 0.18).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (dawnAmt > 0.01) {
      ctx.fillStyle = `rgba(220, 132, 158, ${(dawnAmt * 0.14).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 3. Composite pixel-masked dynamic sky + realistic starry night
    // Blend at ~0.88 max opacity so faint moonlit hints of the real CUHK clouds remain organically visible!
    const skyBlend = Math.max(nightAmt * 0.88, sunsetAmt * 0.86, dawnAmt * 0.82);
    if (skyBlend > 0.01) {
      drawSkyLayer(nightAmt, sunsetAmt, dawnAmt, now / 1000);
      ctx.save();
      ctx.globalAlpha = clamp01(skyBlend);
      ctx.drawImage(skyBuf, 0, 0, W, H);
      ctx.restore();
    }

    // 4. Render calmly switching warm interior building window lights + glowing campus lampposts
    drawWindowLights(eveningFactor);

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
      // Seed initial window states nicely if starting already in evening/night
      const initT = elapsed / CYCLE_SECONDS;
      const initEvening = smoothstep(0.27, 0.43, initT) * (1 - smoothstep(0.76, 0.89, initT));
      if (initEvening > 0.15) {
        for (const w of winStates) {
          w.level = w.isOn ? 1 : 0;
        }
      }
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

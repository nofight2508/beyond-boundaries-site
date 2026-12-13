// Seamless Looping Day -> Sunset -> Realistic Starry Night -> Dawn -> Day Time-Lapse Engine
// Built directly on the real CUHK Humanities Building photo + pixel-accurate sky mask + mapped windows
// Features: Tileable fBm drifting clouds (day/sunset/moonlit-night/dawn) + Earth-rotation polar starfield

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

function hash01(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function hash2D(ix, iy, seed) {
  const x = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Horizontally tileable smooth value noise for seamless photographic clouds
function periodicNoise(x, y, periodX, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  const x0 = ((ix % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;

  const a = hash2D(x0, iy, seed);
  const b = hash2D(x1, iy, seed);
  const c = hash2D(x0, iy + 1, seed);
  const d = hash2D(x1, iy + 1, seed);

  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

// Generate a seamlessly tileable fibrous fBm cloud alpha canvas once on startup (<12ms)
function buildCloudTexture(cw, ch, { baseFreqX, baseFreqY, seed, lowCut, highCut, softPower = 1.35 }) {
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const cctx = c.getContext("2d");
  const img = cctx.createImageData(cw, ch);
  const data = img.data;

  for (let y = 0; y < ch; y++) {
    const ny = y / ch;
    // Soft feather near very top and near roofline so clouds sit naturally in mid-upper sky
    const vEnv = smoothstep(0.02, 0.22, ny) * (1 - smoothstep(0.70, 0.98, ny));
    for (let x = 0; x < cw; x++) {
      const nx = x / cw;
      let val = 0;
      let amp = 0.52;
      let freqX = baseFreqX;
      let freqY = baseFreqY;
      let norm = 0;
      for (let oct = 0; oct < 5; oct++) {
        val += periodicNoise(nx * freqX, ny * freqY, freqX, seed + oct * 19.3) * amp;
        norm += amp;
        freqX *= 2;
        freqY *= 2;
        amp *= 0.5;
      }
      val /= norm;

      // Shape wispy cloud formations with realistic soft edges
      const shaped = smoothstep(lowCut, highCut, val) * vEnv;
      const alpha = Math.pow(shaped, softPower);
      // Slight self-shading: brighter top of clouds, slightly softer underside
      const shade = Math.round(lerp(222, 255, smoothstep(0.2, 0.8, 1 - ny * 0.5 + val * 0.35)));
      const idx = (y * cw + x) * 4;
      data[idx] = shade;
      data[idx + 1] = shade;
      data[idx + 2] = shade;
      data[idx + 3] = Math.round(clamp01(alpha) * 255);
    }
  }

  cctx.putImageData(img, 0, 0);
  return c;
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

  // Two parallax tileable photographic fBm cloud sheets (high wispy cirrus + fuller drifting cumulus)
  const CLOUD_W = 384;
  const CLOUD_H = 192;
  const cloudSheetFar = buildCloudTexture(CLOUD_W, CLOUD_H, {
    baseFreqX: 4,
    baseFreqY: 3,
    seed: 13.7,
    lowCut: 0.45,
    highCut: 0.78,
    softPower: 1.45
  });
  const cloudSheetNear = buildCloudTexture(CLOUD_W, CLOUD_H, {
    baseFreqX: 5,
    baseFreqY: 4,
    seed: 57.2,
    lowCut: 0.50,
    highCut: 0.82,
    softPower: 1.3
  });

  // Reusable small offscreen buffer for dynamic cloud tinting (Day / Sunset / Moonlit Night / Dawn)
  const cloudTintBuf = document.createElement("canvas");
  cloudTintBuf.width = CLOUD_W;
  cloudTintBuf.height = CLOUD_H;
  const cloudTintCtx = cloudTintBuf.getContext("2d");

  // Realistic Astronomical Starfield in Polar Coordinates around Virtual Celestial Pole
  // Simulates genuine Earth rotation: every star traces a smooth curved celestial arc across the CUHK sky!
  const POLE_X = W * 0.12;
  const POLE_Y = -H * 0.24;
  const MAX_STAR_R = Math.hypot(W - POLE_X, H * 0.64 - POLE_Y) * 1.04;
  const EARTH_ROT_RAD_PER_SEC = 0.0085; // Gentle, unmistakable celestial rotation (~0.5 deg/sec)

  const STAR_PALETTE = [
    "214, 228, 255", // B/A blue-white
    "236, 242, 255", // A/F crisp white
    "248, 246, 240", // G natural white
    "255, 238, 214", // K warm ivory
    "255, 224, 190"  // subtle amber giant
  ];

  const stars = Array.from({ length: 760 }, (_, i) => {
    // Uniform area distribution across full 2*PI disk around the Celestial Pole (zero edge seams!)
    const uR = hash01(i * 1.37 + 19.1);
    const theta0 = hash01(i * 2.71 + 43.7) * Math.PI * 2;
    const dist = Math.sqrt(uR) * MAX_STAR_R;

    const rMag = hash01(i * 6.41 + 83.9);
    const rCol = hash01(i * 7.93 + 29.1);
    const rPhase = hash01(i * 9.17 + 61.5);

    let radius;
    let baseAlpha;
    let hasHalo = false;

    if (rMag > 0.976) {
      // ~18 brightest 1st-magnitude stars across full celestial sphere
      radius = 0.98 + (rMag - 0.976) * 11.0; // ~0.98 - 1.24px
      baseAlpha = 0.74 + (rMag - 0.976) * 8.0;
      hasHalo = true;
    } else if (rMag > 0.88) {
      // Medium 2nd-3rd magnitude stars
      radius = 0.66 + (rMag - 0.88) * 2.4;
      baseAlpha = 0.42 + (rMag - 0.88) * 2.4;
    } else {
      // Faint natural field stars
      radius = 0.36 + Math.pow(rMag, 1.8) * 0.34;
      baseAlpha = 0.15 + rMag * 0.28;
    }

    const colorIdx =
      rCol < 0.22 ? 0 :
      rCol < 0.58 ? 1 :
      rCol < 0.80 ? 2 :
      rCol < 0.93 ? 3 : 4;

    return {
      dist,
      theta0,
      radius,
      baseAlpha,
      hasHalo,
      rgb: STAR_PALETTE[colorIdx],
      phase: rPhase * Math.PI * 2,
      speed: 0.7 + (i % 9) * 0.24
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
  let simTime = 0; // Continuous clock for clouds & Earth rotation (pauses smoothly when hidden)

  // Optional ?tl=0..1 URL param for quick phase inspection; default starts naturally in bright sunny CUHK day
  const urlTl = new URLSearchParams(window.location.search).get("tl");
  const startFrac = urlTl !== null && !Number.isNaN(parseFloat(urlTl)) ? clamp01(parseFloat(urlTl)) : 0.08;
  let elapsed = CYCLE_SECONDS * startFrac;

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

  function drawTintedClouds(sheet, driftPx, yOffset, drawH, rgbStr, opacity) {
    if (opacity <= 0.01) return;
    // Tint cloud mask cleanly in small offscreen canvas
    cloudTintCtx.clearRect(0, 0, CLOUD_W, CLOUD_H);
    cloudTintCtx.globalCompositeOperation = "source-over";
    cloudTintCtx.drawImage(sheet, 0, 0);
    cloudTintCtx.globalCompositeOperation = "source-in";
    cloudTintCtx.fillStyle = rgbStr;
    cloudTintCtx.fillRect(0, 0, CLOUD_W, CLOUD_H);
    cloudTintCtx.globalCompositeOperation = "source-over";

    // Tile seamlessly across the entire sky width W
    const tileW = W;
    const shift = ((driftPx % tileW) + tileW) % tileW;
    skyCtx.save();
    skyCtx.globalAlpha = clamp01(opacity);
    skyCtx.drawImage(cloudTintBuf, shift - tileW, yOffset, tileW, drawH);
    skyCtx.drawImage(cloudTintBuf, shift, yOffset, tileW, drawH);
    skyCtx.restore();
  }

  function drawSkyLayer(nightAmt, sunsetAmt, dawnAmt, timeSec) {
    skyCtx.clearRect(0, 0, W, H);

    const warmAmt = Math.max(sunsetAmt, dawnAmt);
    const skyColorBlend = Math.max(nightAmt * 0.88, sunsetAmt * 0.86, dawnAmt * 0.82);

    // 1. Dynamic atmospheric sky backdrop (sunset / starry night / dawn)
    if (skyColorBlend > 0.01) {
      skyCtx.save();
      skyCtx.globalAlpha = clamp01(skyColorBlend);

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

      // Soft warm horizon sun glow during Sunset / Sunrise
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

      // Subtle Shatin horizon light-dome glow at night
      if (nightAmt > 0.08) {
        const dome = skyCtx.createLinearGradient(0, H * 0.28, 0, H * 0.62);
        dome.addColorStop(0, "rgba(42, 58, 88, 0)");
        dome.addColorStop(0.65, `rgba(48, 64, 92, ${(nightAmt * 0.16).toFixed(3)})`);
        dome.addColorStop(1, `rgba(74, 82, 98, ${(nightAmt * 0.28).toFixed(3)})`);
        skyCtx.fillStyle = dome;
        skyCtx.fillRect(0, H * 0.26, W, H * 0.40);
      }
      skyCtx.restore();
    }

    // 2. Photorealistic Astronomical Starfield slowly rotating with Earth's rotation around Celestial Pole
    const starVis = smoothstep(0.36, 0.88, nightAmt);
    if (starVis > 0.01) {
      const rotAngle = timeSec * EARTH_ROT_RAD_PER_SEC;

      // Subtle Milky Way dust haze rotating gently with the celestial sphere
      skyCtx.save();
      skyCtx.translate(POLE_X, POLE_Y);
      skyCtx.rotate(rotAngle * 0.55);
      skyCtx.translate(W * 0.44, H * 0.44);
      skyCtx.rotate(-0.36);
      const mw = skyCtx.createRadialGradient(0, 0, 8, 0, 0, W * 0.44);
      mw.addColorStop(0, `rgba(148, 174, 224, ${(starVis * 0.06).toFixed(3)})`);
      mw.addColorStop(0.45, `rgba(116, 142, 198, ${(starVis * 0.028).toFixed(3)})`);
      mw.addColorStop(1, "rgba(116, 142, 198, 0)");
      skyCtx.scale(2.1, 0.34);
      skyCtx.fillStyle = mw;
      skyCtx.beginPath();
      skyCtx.arc(0, 0, W * 0.34, 0, Math.PI * 2);
      skyCtx.fill();
      skyCtx.restore();

      // Polar-rotated stars: smooth curved celestial arcs with real-time horizon extinction
      for (const s of stars) {
        const ang = s.theta0 + rotAngle;
        const sx = POLE_X + Math.cos(ang) * s.dist;
        const sy = POLE_Y + Math.sin(ang) * s.dist;

        // Skip off-sky stars for speed
        if (sx < -4 || sx > W + 4 || sy < -4 || sy > H * 0.60) continue;

        const horizonFade = smoothstep(H * 0.56, H * 0.10, sy);
        const twinkleDepth = 0.14 + (1 - horizonFade) * 0.22;
        const twinkle = (1 - twinkleDepth) + twinkleDepth * (0.5 + 0.5 * Math.sin(timeSec * s.speed + s.phase));
        const alpha = starVis * s.baseAlpha * (0.26 + 0.74 * horizonFade) * twinkle;
        if (alpha <= 0.015) continue;

        if (s.hasHalo) {
          const haloR = s.radius * 3.5;
          const hg = skyCtx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
          hg.addColorStop(0, `rgba(${s.rgb}, ${(alpha * 0.42).toFixed(3)})`);
          hg.addColorStop(0.45, `rgba(${s.rgb}, ${(alpha * 0.11).toFixed(3)})`);
          hg.addColorStop(1, `rgba(${s.rgb}, 0)`);
          skyCtx.fillStyle = hg;
          skyCtx.beginPath();
          skyCtx.arc(sx, sy, haloR, 0, Math.PI * 2);
          skyCtx.fill();
        }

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

    // 3. Natural Drifting Parallax Clouds (ALWAYS moving in Day, Sunset, Moonlit Night, & Dawn!)
    // Drawn AFTER stars so drifting night clouds realistically pass in front of the rotating starfield!
    const dayCloudW = clamp01(1 - nightAmt - warmAmt * 0.7);
    const cWarmR = sunsetAmt >= dawnAmt ? 255 : 246;
    const cWarmG = sunsetAmt >= dawnAmt ? 186 : 190;
    const cWarmB = sunsetAmt >= dawnAmt ? 136 : 204;

    const cloudR = Math.round(lerp(lerp(255, cWarmR, warmAmt), 34, nightAmt));
    const cloudG = Math.round(lerp(lerp(255, cWarmG, warmAmt), 46, nightAmt));
    const cloudB = Math.round(lerp(lerp(255, cWarmB, warmAmt), 70, nightAmt));
    const cloudRGB = `rgb(${cloudR},${cloudG},${cloudB})`;

    // Subtle silvery-blue edge tint for higher wispy layer
    const farR = Math.round(lerp(lerp(245, cWarmR, warmAmt), 48, nightAmt));
    const farG = Math.round(lerp(lerp(250, cWarmG, warmAmt), 62, nightAmt));
    const farB = Math.round(lerp(lerp(255, cWarmB, warmAmt), 90, nightAmt));
    const farRGB = `rgb(${farR},${farG},${farB})`;

    const farAlpha = 0.34 * dayCloudW + 0.44 * warmAmt + 0.34 * nightAmt;
    const nearAlpha = 0.44 * dayCloudW + 0.52 * warmAmt + 0.42 * nightAmt;

    drawTintedClouds(cloudSheetFar, timeSec * 5.6, -H * 0.02, H * 0.54, farRGB, farAlpha);
    drawTintedClouds(cloudSheetNear, timeSec * 10.4 + 260, H * 0.08, H * 0.56, cloudRGB, nearAlpha);

    // 4. Clip the entire sky + rotating stars + drifting clouds strictly behind CUHK rooftops & trees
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

    simTime += dt;
    elapsed = (elapsed + dt) % CYCLE_SECONDS;
    const t = elapsed / CYCLE_SECONDS; // 0..1 continuous seamless 280s cycle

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

    // 3. Always composite pixel-masked drifting clouds (+ sunset/night/dawn sky & Earth-rotation stars)
    drawSkyLayer(nightAmt, sunsetAmt, dawnAmt, simTime);
    ctx.drawImage(skyBuf, 0, 0, W, H);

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

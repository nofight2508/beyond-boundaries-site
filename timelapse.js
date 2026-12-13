// Seamless Looping 24-Hour Architectural Time-Lapse Engine (CUHK Humanities Building & Library)
// Features:
//  - Shadow-neutralized base plate + real-time directional solar relighting (Morning East -> Noon -> Afternoon/Sunset West -> Moonlit Night)
//  - Dynamically moving diagonal cast shadow sweeping across the Right Building (Library) facade & foreground courtyard
//  - Subtle drifting cloud shadows gliding across facades & lawn in sync with 3 volumetric fBm cloud layers
//  - Earth-rotation polar starfield + organic evening window lights fading down to ONE lone midnight room
//  - 140s seamless full-day cycle (2x speed)

const CYCLE_SECONDS = 140; // Full 24-hour time-lapse cycle (2x brisker cinematic flow)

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
  // Middle Wing 8 Humanities Building office bays above "Innovate · Inspire"
  // Bay 4 (idx === 4) is the lone midnight researcher room that stays lit late into the night!
  ...buildRibbonWindows(0.290, 0.513, 0.494, 0.566, 0.553, 0.621, 8, 0.004).map((quad, idx) => ({
    quad,
    hue: idx === 4 ? "warm" : idx % 3 === 0 ? "soft" : idx % 2 === 0 ? "warm" : "amber",
    loneSurvivor: idx === 4
  })),
  // Center Bridge windows
  { quad: [[0.575, 0.626], [0.591, 0.623], [0.591, 0.682], [0.575, 0.684]], hue: "warm" },
  { quad: [[0.596, 0.623], [0.605, 0.621], [0.605, 0.678], [0.596, 0.680]], hue: "soft" },
  // Right Wing 2F Ribbon
  { quad: [[0.607, 0.600], [0.628, 0.596], [0.628, 0.650], [0.607, 0.653]], hue: "warm" },
  { quad: [[0.637, 0.593], [0.667, 0.587], [0.667, 0.634], [0.637, 0.639]], hue: "amber" },
  { quad: [[0.672, 0.585], [0.703, 0.579], [0.703, 0.628], [0.672, 0.634]], hue: "warm" },
  { quad: [[0.708, 0.578], [0.741, 0.572], [0.741, 0.622], [0.708, 0.628]], hue: "soft" },
  // Right Wing Square Accent Window
  { quad: [[0.804, 0.596], [0.818, 0.596], [0.818, 0.620], [0.804, 0.620]], hue: "warm" },
  // Ground-floor Glass Lobby Entrance
  { quad: [[0.777, 0.785], [0.878, 0.783], [0.878, 0.865], [0.777, 0.867]], hue: "lobby", isLobby: true }
];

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

function buildCloudTexture(cw, ch, { baseFreqX, baseFreqY, seed, lowCut, highCut, softPower = 1.35, vTop = 0.02, vMidTop = 0.22, vMidBot = 0.72, vBot = 0.98 }) {
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const cctx = c.getContext("2d");
  const img = cctx.createImageData(cw, ch);
  const data = img.data;

  for (let y = 0; y < ch; y++) {
    const ny = y / ch;
    const vEnv = smoothstep(vTop, vMidTop, ny) * (1 - smoothstep(vMidBot, vBot, ny));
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

      const shaped = smoothstep(lowCut, highCut, val) * vEnv;
      const alpha = Math.pow(shaped, softPower);
      const lightShade = smoothstep(0.18, 0.85, (1 - ny * 0.62) + (val - 0.5) * 0.55);
      const shade = Math.round(lerp(205, 255, lightShade));
      const idx = (y * cw + x) * 4;
      data[idx] = shade;
      data[idx + 1] = shade;
      data[idx + 2] = Math.min(255, shade + 4);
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

  const W = 1024;
  const H = 598;
  canvas.width = W;
  canvas.height = H;

  const skyBuf = document.createElement("canvas");
  skyBuf.width = W;
  skyBuf.height = H;
  const skyCtx = skyBuf.getContext("2d");

  // Offscreen shadow & relighting buffer (composited strictly over buildings & ground, NEVER the sky)
  const lightBuf = document.createElement("canvas");
  lightBuf.width = W;
  lightBuf.height = H;
  const lightCtx = lightBuf.getContext("2d");

  // 3 parallax tileable volumetric fBm cloud decks
  const CLOUD_W = 384;
  const CLOUD_H = 192;
  const cloudSheetHigh = buildCloudTexture(CLOUD_W, CLOUD_H, {
    baseFreqX: 4, baseFreqY: 3, seed: 13.7, lowCut: 0.46, highCut: 0.78, softPower: 1.45,
    vTop: 0.0, vMidTop: 0.16, vMidBot: 0.68, vBot: 0.96
  });
  const cloudSheetMid = buildCloudTexture(CLOUD_W, CLOUD_H, {
    baseFreqX: 5, baseFreqY: 4, seed: 57.2, lowCut: 0.49, highCut: 0.80, softPower: 1.25,
    vTop: 0.08, vMidTop: 0.28, vMidBot: 0.78, vBot: 0.99
  });
  const cloudSheetLow = buildCloudTexture(CLOUD_W, CLOUD_H, {
    baseFreqX: 6, baseFreqY: 4, seed: 91.4, lowCut: 0.51, highCut: 0.81, softPower: 1.18,
    vTop: 0.22, vMidTop: 0.45, vMidBot: 0.88, vBot: 1.0
  });

  const cloudTintBuf = document.createElement("canvas");
  cloudTintBuf.width = CLOUD_W;
  cloudTintBuf.height = CLOUD_H;
  const cloudTintCtx = cloudTintBuf.getContext("2d");

  // Earth-rotation polar starfield (2x brisker angular velocity to match 140s cycle)
  const POLE_X = W * 0.12;
  const POLE_Y = -H * 0.24;
  const MAX_STAR_R = Math.hypot(W - POLE_X, H * 0.64 - POLE_Y) * 1.04;
  const EARTH_ROT_RAD_PER_SEC = 0.017;

  const STAR_PALETTE = [
    "214, 228, 255",
    "236, 242, 255",
    "248, 246, 240",
    "255, 238, 214",
    "255, 224, 190"
  ];

  const stars = Array.from({ length: 760 }, (_, i) => {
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
      radius = 0.98 + (rMag - 0.976) * 11.0;
      baseAlpha = 0.74 + (rMag - 0.976) * 8.0;
      hasHalo = true;
    } else if (rMag > 0.88) {
      radius = 0.66 + (rMag - 0.88) * 2.4;
      baseAlpha = 0.42 + (rMag - 0.88) * 2.4;
    } else {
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
      speed: 0.9 + (i % 9) * 0.32
    };
  });

  let meteor = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.52 };
  let nextMeteorIn = 8 + Math.random() * 10;

  // Autonomous window states: evening lights wind down late at night until ONLY ONE lone room remains lit
  const winStates = WINDOWS_DEF.map((w, idx) => {
    const orderJitter = hash01(idx * 5.73 + 17.2);
    const extinguishAt = w.loneSurvivor
      ? 0.99
      : w.isLobby
      ? 0.625
      : 0.555 + orderJitter * 0.080;

    return {
      ...w,
      isOn: w.loneSurvivor || w.isLobby ? true : idx % 3 === 0 || idx % 5 === 0,
      level: 0,
      nextToggle: 2.5 + ((idx * 1.9) % 7.5),
      extinguishAt,
      baseIntensity: w.loneSurvivor ? 0.94 : w.isLobby ? 0.84 : 0.64 + (idx % 4) * 0.09
    };
  });

  let running = true;
  let visible = true;
  let lastTime = performance.now();
  let simTime = 0;

  // Optional ?tl=0..1 URL param for phase inspection; default starts in sunny morning (t=0.96 -> 0.0)
  // so visitors immediately witness bright morning light across the Left Wing sweeping smoothly into Noon & Afternoon!
  const urlTl = new URLSearchParams(window.location.search).get("tl");
  const startFrac = urlTl !== null && !Number.isNaN(parseFloat(urlTl)) ? clamp01(parseFloat(urlTl)) : 0.94;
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
    cloudTintCtx.clearRect(0, 0, CLOUD_W, CLOUD_H);
    cloudTintCtx.globalCompositeOperation = "source-over";
    cloudTintCtx.drawImage(sheet, 0, 0);
    cloudTintCtx.globalCompositeOperation = "source-atop";
    cloudTintCtx.fillStyle = rgbStr;
    cloudTintCtx.fillRect(0, 0, CLOUD_W, CLOUD_H);
    cloudTintCtx.globalCompositeOperation = "multiply";
    cloudTintCtx.drawImage(sheet, 0, 0);
    cloudTintCtx.globalCompositeOperation = "source-over";

    const tileW = W;
    const shift = ((driftPx % tileW) + tileW) % tileW;
    skyCtx.save();
    skyCtx.globalAlpha = clamp01(opacity);
    skyCtx.drawImage(cloudTintBuf, shift - tileW, yOffset, tileW, drawH);
    skyCtx.drawImage(cloudTintBuf, shift, yOffset, tileW, drawH);
    skyCtx.restore();
  }

  // =========================================================================
  // REAL-TIME CONTINUOUS SUNRISE -> NOON -> SUNSET LIGHTING & MOVING SHADOWS
  // Shadow begins moving right as the morning sun rises and disappears at sunset!
  // =========================================================================
  function drawDynamicBuildingLighting(t, nightAmt, sunsetAmt, dawnAmt, timeSec) {
    // Map daytime cycle smoothly into continuous solar progress s in [0 .. 1]:
    //   s = 0.00 : Sunrise (t = 0.78) — Sun rises on RIGHT/EAST
    //   s = 0.50 : High Noon (t = 0.11) — Sun overhead
    //   s = 1.00 : Sunset (t = 0.44) — Sun sets on LEFT/WEST
    const wrappedDay = (t - 0.78 + 1.0) % 1.0;
    const s = clamp01(wrappedDay / 0.66);
    const isDaytimeSun = wrappedDay <= 0.68;

    // Continuous solar presence envelope: fades in at sunrise (0..0.08), stays active all day, fades out at sunset (0.92..1.0)
    const sunPresence = isDaytimeSun
      ? smoothstep(0.0, 0.09, s) * (1 - smoothstep(0.91, 1.0, s))
      : 0;

    // Morning phase (s: 0.0 -> 0.50, Sun on Right/East -> morning shadows cast LEFTWARD & recede toward noon)
    const morningProg = isDaytimeSun ? clamp01(s / 0.50) : 0; // 0 at sunrise -> 1 at noon
    const morningWeight = isDaytimeSun ? sunPresence * (1 - smoothstep(0.36, 0.52, s)) : 0;

    // Afternoon phase (s: 0.50 -> 1.0, Sun on Left/West -> afternoon shadows cast RIGHTWARD & lengthen until sunset)
    const afternoonProg = isDaytimeSun ? clamp01((s - 0.48) / 0.52) : 0; // 0 at noon -> 1 at sunset
    const afternoonWeight = isDaytimeSun ? sunPresence * smoothstep(0.46, 0.62, s) : 0;

    // ---- PASS A: Directional Facade Light/Dark + Continuous Moving Cast Shadows (multiplied onto buildings) ----
    lightCtx.clearRect(0, 0, W, H);
    lightCtx.fillStyle = "#ffffff";
    lightCtx.fillRect(0, 0, W, H);

    // 1. CONTINUOUS MOVING SHADOW ON THE RIGHT BUILDING (LIBRARY) WHITE FACADE — ACTIVE FROM SUNRISE TO SUNSET!
    if (sunPresence > 0.01) {
      lightCtx.save();
      // Clip strictly to the Right Library white facade & lower entrance walls (never leaking into sky!)
      lightCtx.beginPath();
      lightCtx.moveTo(W * 0.590, H * 0.430);
      lightCtx.lineTo(W * 0.905, H * 0.400);
      lightCtx.lineTo(W * 0.905, H * 0.875);
      lightCtx.lineTo(W * 0.590, H * 0.875);
      lightCtx.closePath();
      lightCtx.clip();

      // 1A. Morning (Sunrise -> Noon): Sun from RIGHT/EAST casts pine-tree & right-edge morning shadow LEFTWARD across Library wall,
      //     continuously retreating rightward as the sun climbs higher toward High Noon!
      if (morningWeight > 0.01) {
        const mReachTopX = lerp(W * 0.615, W * 0.895, smoothstep(0.0, 0.96, morningProg));
        const mReachBotX = lerp(W * 0.592, W * 0.870, smoothstep(0.0, 0.96, morningProg));
        const mTopY = lerp(H * 0.460, H * 0.690, morningProg);

        lightCtx.filter = "blur(6px)";
        lightCtx.fillStyle = `rgba(116, 136, 174, ${(morningWeight * 0.36).toFixed(3)})`;
        lightCtx.beginPath();
        lightCtx.moveTo(W * 0.920, mTopY);
        lightCtx.lineTo(mReachTopX, H * 0.640);
        lightCtx.lineTo(mReachBotX, H * 0.880);
        lightCtx.lineTo(W * 0.920, H * 0.880);
        lightCtx.closePath();
        lightCtx.fill();
        lightCtx.filter = "none";
      }

      // 1B. Continuous Overhang / Cornice Shadow beneath the upper Library fascia (shifts horizontally & vertically from Sunrise -> Noon -> Sunset!)
      const eaveShiftX = lerp(-W * 0.035, W * 0.045, s);
      const eaveDrop = lerp(H * 0.032, H * 0.014, Math.sin(s * Math.PI)); // Deeper at low morning/evening sun, tighter at noon
      const eaveAlpha = sunPresence * 0.24;
      const eaveGrad = lightCtx.createLinearGradient(0, H * 0.688, 0, H * 0.692 + eaveDrop);
      eaveGrad.addColorStop(0, `rgba(104, 120, 152, ${eaveAlpha.toFixed(3)})`);
      eaveGrad.addColorStop(1, "rgba(104, 120, 152, 0)");
      lightCtx.fillStyle = eaveGrad;
      lightCtx.fillRect(W * 0.595 + eaveShiftX, H * 0.688, W * 0.30, eaveDrop + 6);

      // 1C. Afternoon (Noon -> Sunset): Sun moves LEFT/WEST behind Humanities Building ->
      //     Crisp-soft diagonal shadow emerges from left edge and sweeps continuously RIGHTWARD & UPWARD across the white Library wall until Sunset!
      if (afternoonWeight > 0.01) {
        const aProg = smoothstep(0.0, 0.95, afternoonProg);
        const topX = lerp(W * 0.592, W * 0.775, aProg);
        const midX = lerp(W * 0.606, W * 0.825, aProg);
        const botX = lerp(W * 0.620, W * 0.895, aProg);
        const topY = lerp(H * 0.652, H * 0.545, aProg);

        lightCtx.filter = "blur(4px)";
        lightCtx.fillStyle = `rgba(100, 118, 156, ${(afternoonWeight * 0.46).toFixed(3)})`;
        lightCtx.beginPath();
        lightCtx.moveTo(W * 0.580, topY);
        lightCtx.lineTo(topX, topY);
        lightCtx.lineTo(midX, H * 0.715);
        lightCtx.lineTo(botX, H * 0.880);
        lightCtx.lineTo(W * 0.580, H * 0.880);
        lightCtx.closePath();
        lightCtx.fill();
        lightCtx.filter = "none";
      }

      lightCtx.restore();
    }

    // 2. CONTINUOUS FACADE SHADING: Morning cools Right Building while Left Wing glows; Afternoon cools Left Wing while Right Library glows!
    if (morningWeight > 0.01) {
      const mGrad = lightCtx.createLinearGradient(W * 0.52, 0, W * 0.94, 0);
      const a = morningWeight * 0.24;
      mGrad.addColorStop(0, "rgba(185, 200, 224, 0)");
      mGrad.addColorStop(0.24, `rgba(148, 168, 206, ${(a * 0.95).toFixed(3)})`);
      mGrad.addColorStop(1, `rgba(136, 158, 198, ${(a * 0.80).toFixed(3)})`);
      lightCtx.fillStyle = mGrad;
      lightCtx.fillRect(W * 0.52, H * 0.38, W * 0.48, H * 0.54);

      // Morning courtyard ground shadow stretching LEFTWARD from right trees/building, smoothly receding rightward toward noon!
      const mGroundLeft = lerp(W * 0.14, W * 0.86, smoothstep(0.0, 0.95, morningProg));
      lightCtx.save();
      lightCtx.filter = "blur(9px)";
      lightCtx.fillStyle = `rgba(110, 128, 164, ${(morningWeight * 0.36).toFixed(3)})`;
      lightCtx.beginPath();
      lightCtx.moveTo(W * 1.02, H * 0.835);
      lightCtx.lineTo(mGroundLeft + 65, H * 0.840);
      lightCtx.lineTo(mGroundLeft - 85, H * 1.02);
      lightCtx.lineTo(W * 1.02, H * 1.02);
      lightCtx.closePath();
      lightCtx.fill();
      lightCtx.filter = "none";
      lightCtx.restore();
    }

    if (afternoonWeight > 0.01) {
      // Progressive afternoon shade sweeping across Left Wing -> Middle Wing
      const shadeEdgeX = lerp(W * 0.24, W * 0.59, afternoonProg);
      const lGrad = lightCtx.createLinearGradient(0, 0, shadeEdgeX + 95, 0);
      const lAlpha = afternoonWeight * 0.38;
      lGrad.addColorStop(0, `rgba(118, 138, 176, ${(lAlpha * 1.05).toFixed(3)})`);
      lGrad.addColorStop(0.68, `rgba(130, 148, 184, ${(lAlpha * 0.85).toFixed(3)})`);
      lGrad.addColorStop(1, "rgba(130, 148, 184, 0)");
      lightCtx.fillStyle = lGrad;
      lightCtx.fillRect(0, H * 0.15, shadeEdgeX + 110, H * 0.78);

      // Afternoon courtyard ground shadow stretching RIGHTWARD from Left Humanities Building until sunset!
      const roadShadowX = lerp(W * 0.14, W * 0.98, afternoonProg);
      lightCtx.save();
      lightCtx.filter = "blur(9px)";
      lightCtx.fillStyle = `rgba(98, 114, 148, ${(afternoonWeight * 0.44).toFixed(3)})`;
      lightCtx.beginPath();
      lightCtx.moveTo(0, H * 0.835);
      lightCtx.lineTo(roadShadowX - 95, H * 0.840);
      lightCtx.lineTo(roadShadowX + 75, H * 1.02);
      lightCtx.lineTo(0, H * 1.02);
      lightCtx.closePath();
      lightCtx.fill();
      lightCtx.filter = "none";
      lightCtx.restore();
    }

    // 3. Subtle Drifting Cloud Shadows gliding gently across all buildings & courtyard lawn during sunny daytime!
    if (sunPresence > 0.15) {
      const cloudShadowAlpha = sunPresence * 0.11;
      for (let k = 0; k < 2; k++) {
        const bandW = W * (0.34 + k * 0.14);
        const cx = ((timeSec * (16.8 + k * 6.5) + k * 540) % (W + bandW * 1.4)) - bandW * 0.7;
        const cg = lightCtx.createLinearGradient(cx - bandW * 0.5, 0, cx + bandW * 0.5, H * 0.35);
        cg.addColorStop(0, "rgba(110, 132, 168, 0)");
        cg.addColorStop(0.5, `rgba(110, 132, 168, ${cloudShadowAlpha.toFixed(3)})`);
        cg.addColorStop(1, "rgba(110, 132, 168, 0)");
        lightCtx.fillStyle = cg;
        lightCtx.fillRect(0, H * 0.16, W, H * 0.84);
      }
    }

    // Apply global time-of-day multiply (Warm Sunset / Deep Moonlit Night / Rose Dawn)
    const warmR = sunsetAmt >= dawnAmt ? 255 : 250;
    const warmG = sunsetAmt >= dawnAmt ? 186 : 196;
    const warmB = sunsetAmt >= dawnAmt ? 138 : 212;
    const warmW = Math.max(sunsetAmt, dawnAmt);

    const mulR = Math.round(lerp(lerp(255, warmR, warmW * 0.68), 54, nightAmt));
    const mulG = Math.round(lerp(lerp(255, warmG, warmW * 0.68), 68, nightAmt));
    const mulB = Math.round(lerp(lerp(255, warmB, warmW * 0.68), 106, nightAmt));

    if (mulR < 254 || mulG < 254 || mulB < 254) {
      lightCtx.globalCompositeOperation = "multiply";
      lightCtx.fillStyle = `rgb(${mulR},${mulG},${mulB})`;
      lightCtx.fillRect(0, 0, W, H);
      lightCtx.globalCompositeOperation = "source-over";
    }

    // Composite directional shadow & time-of-day light map onto the base photograph
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(lightBuf, 0, 0, W, H);
    ctx.restore();

    // ---- PASS B: Directional Warm Sunlight Grazing Highlights ----
    if (dawnAmt > 0.02 || morningWeight > 0.02) {
      const mGlow = Math.max(dawnAmt * 0.85, morningWeight * 0.55);
      const sunL = ctx.createLinearGradient(0, H * 0.18, W * 0.64, H * 0.78);
      sunL.addColorStop(0, `rgba(255, 214, 168, ${(mGlow * 0.22).toFixed(3)})`);
      sunL.addColorStop(0.55, `rgba(255, 196, 154, ${(mGlow * 0.14).toFixed(3)})`);
      sunL.addColorStop(1, "rgba(255, 196, 154, 0)");
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = sunL;
      ctx.fillRect(0, H * 0.14, W * 0.68, H * 0.78);
      ctx.restore();
    }

    if (sunsetAmt > 0.02 || afternoonWeight > 0.15) {
      const gGlow = Math.max(sunsetAmt * 0.95, smoothstep(0.25, 0.85, afternoonProg) * 0.35);
      const sunR = ctx.createLinearGradient(W * 0.96, H * 0.36, W * 0.50, H * 0.82);
      sunR.addColorStop(0, `rgba(255, 178, 96, ${(gGlow * 0.24).toFixed(3)})`);
      sunR.addColorStop(0.6, `rgba(255, 146, 78, ${(gGlow * 0.12).toFixed(3)})`);
      sunR.addColorStop(1, "rgba(255, 146, 78, 0)");
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = sunR;
      ctx.fillRect(W * 0.48, H * 0.32, W * 0.52, H * 0.62);
      ctx.restore();
    }

    if (sunsetAmt > 0.01) {
      ctx.fillStyle = `rgba(232, 108, 42, ${(sunsetAmt * 0.10).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (nightAmt > 0.01) {
      ctx.fillStyle = `rgba(10, 18, 42, ${(nightAmt * 0.18).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (dawnAmt > 0.01) {
      ctx.fillStyle = `rgba(220, 138, 162, ${(dawnAmt * 0.11).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawSkyLayer(nightAmt, sunsetAmt, dawnAmt, timeSec) {
    skyCtx.clearRect(0, 0, W, H);

    const warmAmt = Math.max(sunsetAmt, dawnAmt);

    // 1. 100% Opaque Dynamic Atmospheric Sky Backdrop
    const grad = skyCtx.createLinearGradient(0, 0, 0, H * 0.62);

    const topR = Math.round(lerp(lerp(36, 56, warmAmt), 7, nightAmt));
    const topG = Math.round(lerp(lerp(106, 68, warmAmt), 12, nightAmt));
    const topB = Math.round(lerp(lerp(186, 128, warmAmt), 28, nightAmt));

    const midR = Math.round(lerp(lerp(76, 128, warmAmt), 13, nightAmt));
    const midG = Math.round(lerp(lerp(148, 96, warmAmt), 22, nightAmt));
    const midB = Math.round(lerp(lerp(214, 134, warmAmt), 44, nightAmt));

    const hWarmR = sunsetAmt >= dawnAmt ? 236 : 226;
    const hWarmG = sunsetAmt >= dawnAmt ? 132 : 148;
    const hWarmB = sunsetAmt >= dawnAmt ? 78 : 162;

    const botR = Math.round(lerp(lerp(146, hWarmR, warmAmt), 24, nightAmt));
    const botG = Math.round(lerp(lerp(194, hWarmG, warmAmt), 36, nightAmt));
    const botB = Math.round(lerp(lerp(232, hWarmB, warmAmt), 58, nightAmt));

    grad.addColorStop(0, `rgb(${topR},${topG},${topB})`);
    grad.addColorStop(0.52, `rgb(${midR},${midG},${midB})`);
    grad.addColorStop(1, `rgb(${botR},${botG},${botB})`);

    skyCtx.fillStyle = grad;
    skyCtx.fillRect(0, 0, W, H * 0.66);

    // Sun glow matches physical sun direction: RIGHT/EAST at Dawn, LEFT/WEST at Sunset!
    if (warmAmt > 0.02) {
      const sunX = sunsetAmt >= dawnAmt ? W * 0.24 : W * 0.78;
      const sunY = H * 0.44;
      const sunGrad = skyCtx.createRadialGradient(sunX, sunY, 10, sunX, sunY, W * 0.50);
      sunGrad.addColorStop(0, `rgba(255, 198, 128, ${(warmAmt * 0.58).toFixed(3)})`);
      sunGrad.addColorStop(0.5, `rgba(232, 120, 86, ${(warmAmt * 0.25).toFixed(3)})`);
      sunGrad.addColorStop(1, "rgba(232, 120, 86, 0)");
      skyCtx.fillStyle = sunGrad;
      skyCtx.fillRect(0, 0, W, H * 0.66);
    }

    if (nightAmt > 0.08) {
      const dome = skyCtx.createLinearGradient(0, H * 0.28, 0, H * 0.62);
      dome.addColorStop(0, "rgba(42, 58, 88, 0)");
      dome.addColorStop(0.65, `rgba(48, 64, 92, ${(nightAmt * 0.16).toFixed(3)})`);
      dome.addColorStop(1, `rgba(74, 82, 98, ${(nightAmt * 0.28).toFixed(3)})`);
      skyCtx.fillStyle = dome;
      skyCtx.fillRect(0, H * 0.26, W, H * 0.40);
    }

    // 2. Earth-Rotation Polar Starfield
    const starVis = smoothstep(0.36, 0.88, nightAmt);
    if (starVis > 0.01) {
      const rotAngle = timeSec * EARTH_ROT_RAD_PER_SEC;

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

      for (const s of stars) {
        const ang = s.theta0 + rotAngle;
        const sx = POLE_X + Math.cos(ang) * s.dist;
        const sy = POLE_Y + Math.sin(ang) * s.dist;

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

    // 3. Three Parallax Volumetric Drifting Cloud Layers (2x brisker drift to match 140s cycle)
    const dayCloudW = clamp01(1 - nightAmt - warmAmt * 0.7);
    const cWarmR = sunsetAmt >= dawnAmt ? 255 : 246;
    const cWarmG = sunsetAmt >= dawnAmt ? 186 : 190;
    const cWarmB = sunsetAmt >= dawnAmt ? 136 : 204;

    const hiR = Math.round(lerp(lerp(248, cWarmR, warmAmt), 46, nightAmt));
    const hiG = Math.round(lerp(lerp(251, cWarmG, warmAmt), 60, nightAmt));
    const hiB = Math.round(lerp(lerp(255, cWarmB, warmAmt), 88, nightAmt));

    const midCR = Math.round(lerp(lerp(255, cWarmR, warmAmt), 34, nightAmt));
    const midCG = Math.round(lerp(lerp(254, cWarmG, warmAmt), 46, nightAmt));
    const midCB = Math.round(lerp(lerp(252, cWarmB, warmAmt), 70, nightAmt));

    const lowCR = Math.round(lerp(lerp(252, cWarmR, warmAmt), 30, nightAmt));
    const lowCG = Math.round(lerp(lerp(250, cWarmG, warmAmt), 40, nightAmt));
    const lowCB = Math.round(lerp(lerp(248, cWarmB, warmAmt), 64, nightAmt));

    const hiAlpha = 0.42 * dayCloudW + 0.44 * warmAmt + 0.30 * nightAmt;
    const midAlpha = 0.62 * dayCloudW + 0.56 * warmAmt + 0.36 * nightAmt;
    const lowAlpha = 0.72 * dayCloudW + 0.58 * warmAmt + 0.38 * nightAmt;

    drawTintedClouds(cloudSheetHigh, timeSec * 9.6 + 80, -H * 0.02, H * 0.48, `rgb(${hiR},${hiG},${hiB})`, hiAlpha);
    drawTintedClouds(cloudSheetMid, timeSec * 16.8 + 340, H * 0.06, H * 0.52, `rgb(${midCR},${midCG},${midCB})`, midAlpha);
    drawTintedClouds(cloudSheetLow, timeSec * 24.4 + 610, H * 0.16, H * 0.48, `rgb(${lowCR},${lowCG},${lowCB})`, lowAlpha);

    // 4. Clip entire sky + rotating stars + all drifting clouds strictly behind CUHK rooftops & trees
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

      const cx = (w.quad[0][0] + w.quad[1][0] + w.quad[2][0] + w.quad[3][0]) * 0.25 * W;
      const cy = (w.quad[0][1] + w.quad[1][1] + w.quad[2][1] + w.quad[3][1]) * 0.25 * H;
      const rad = w.isLobby ? 68 : w.loneSurvivor ? 34 : 26;
      const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      halo.addColorStop(0, `rgba(${r},${g},${b},${(glow * 0.38).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();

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

  function updateWindowStateForTime(t, dt, eveningFactor, instant = false) {
    for (const w of winStates) {
      if (eveningFactor <= 0.12) {
        w.isOn = false;
      } else if (w.loneSurvivor) {
        w.isOn = true;
      } else if (t >= w.extinguishAt) {
        w.isOn = false;
      } else if (w.isLobby) {
        w.isOn = true;
      } else {
        w.nextToggle -= dt;
        if (w.nextToggle <= 0) {
          const targetProb = t < 0.50 ? 0.62 : 0.48;
          w.isOn = Math.random() < targetProb;
          w.nextToggle = 3.2 + Math.random() * 7.2;
        }
      }

      const targetLevel = w.isOn ? 1 : 0;
      if (instant) {
        w.level = targetLevel;
      } else {
        w.level += (targetLevel - w.level) * Math.min(1, dt * 3.6);
      }
    }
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
    const t = elapsed / CYCLE_SECONDS; // 0..1 continuous seamless 140s cycle

    const sunsetAmt = smoothstep(0.18, 0.32, t) * (1 - smoothstep(0.35, 0.48, t));
    const nightAmt = smoothstep(0.33, 0.48, t) * (1 - smoothstep(0.73, 0.87, t));
    const dawnAmt = smoothstep(0.73, 0.84, t) * (1 - smoothstep(0.86, 0.97, t));
    const eveningFactor = smoothstep(0.27, 0.43, t) * (1 - smoothstep(0.76, 0.89, t));

    updateWindowStateForTime(t, dt, eveningFactor, false);

    if (nightAmt > 0.70) {
      if (!meteor.active) {
        nextMeteorIn -= dt;
        if (nextMeteorIn <= 0) {
          meteor = {
            active: true,
            x: W * (0.26 + Math.random() * 0.46),
            y: H * (0.04 + Math.random() * 0.16),
            vx: 310 + Math.random() * 120,
            vy: 88 + Math.random() * 50,
            life: 0,
            maxLife: 0.50
          };
          nextMeteorIn = 11 + Math.random() * 10;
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

    // 1. Draw shadow-neutralized CUHK Humanities Building & Library base plate
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(baseImg, 0, 0, W, H);

    // 2. Apply real-time directional sunlight, moving Library diagonal cast shadow, courtyard shadow sweep, & drifting cloud shadows
    drawDynamicBuildingLighting(t, nightAmt, sunsetAmt, dawnAmt, simTime);

    // 3. Composite pixel-masked dynamic sky + 3 layers of drifting clouds + Earth-rotation stars strictly behind rooftops
    drawSkyLayer(nightAmt, sunsetAmt, dawnAmt, simTime);
    ctx.drawImage(skyBuf, 0, 0, W, H);

    // 4. Render building window lights + glowing campus lampposts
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
      updateWindowStateForTime(initT, 0, initEvening, true);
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

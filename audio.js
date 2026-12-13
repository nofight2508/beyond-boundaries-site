// Beyond Boundaries — Gentle Cheerful Ambient Music & Archaeological Trowel Foley SFX Engine
// Calibrated Web Audio API with DynamicsCompressor + bulletproof browser autoplay unlock

const SOUND_PREF_KEY = "bb_cuhk_sound_enabled_v1";

// Warm, cheerful G-Major acoustic museum progression (Gmaj7 -> Em9 -> Cmaj7 -> D6)
const PROGRESSION = [
  {
    pad: [196.0, 246.94, 293.66, 369.99],
    arp: [392.0, 493.88, 587.33, 739.99, 659.25, 587.33, 493.88, 587.33]
  },
  {
    pad: [164.81, 246.94, 293.66, 369.99],
    arp: [329.63, 493.88, 587.33, 659.25, 739.99, 659.25, 493.88, 392.0]
  },
  {
    pad: [130.81, 196.0, 246.94, 329.63],
    arp: [261.63, 392.0, 493.88, 659.25, 587.33, 523.25, 493.88, 392.0]
  },
  {
    pad: [146.83, 220.0, 293.66, 369.99],
    arp: [293.66, 440.0, 587.33, 739.99, 880.0, 739.99, 587.33, 493.88]
  }
];

const NOTE_ON_SVG = `
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13"></path>
    <circle cx="6" cy="18" r="3" fill="currentColor"></circle>
    <circle cx="18" cy="16" r="3" fill="currentColor"></circle>
  </svg>
`;

const NOTE_OFF_SVG = `
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13" opacity="0.55"></path>
    <circle cx="6" cy="18" r="3" fill="currentColor" opacity="0.55"></circle>
    <circle cx="18" cy="16" r="3" fill="currentColor" opacity="0.55"></circle>
    <line x1="3" y1="3" x2="21" y2="21" stroke-width="2.3"></line>
  </svg>
`;

export function initSiteAudio(toggleBtn) {
  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let musicGain = null;
  let sfxGain = null;
  let delayNode = null;
  let delayFeedback = null;
  let noiseBuffer = null;

  let enabled = localStorage.getItem(SOUND_PREF_KEY) !== "off";
  let schedulerTimer = null;
  let stepIndex = 0;
  let barIndex = 0;
  let musicActive = false;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    // Gentle mastering compressor keeps music & trowel SFX rich, warm, and clearly audible without clipping
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.2;
    compressor.connect(ctx.destination);

    masterGain = ctx.createGain();
    masterGain.gain.value = enabled ? 1.0 : 0.0;
    masterGain.connect(compressor);

    // Calibrated pleasant background music bus
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.56;
    musicGain.connect(masterGain);

    delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = 0.34;
    delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.28;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 2100;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(musicGain);

    // Crisp, clearly audible archaeological trowel SFX bus
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.88;
    sfxGain.connect(masterGain);

    // Pre-generate 0.5s gritty soil/gravel noise buffer
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.5);
    noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.996 * b0 + white * 0.035;
      b1 = 0.982 * b1 + white * 0.042;
      b2 = 0.945 * b2 + white * 0.062;
      const grain = Math.random() > 0.94 ? (Math.random() * 2 - 1) * 0.72 : 0;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 2.4 + white * 0.32 + grain));
    }

    return ctx;
  }

  function playPluckNote(freq, time, dur = 1.25, vol = 0.32) {
    if (!ctx || !musicGain) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "triangle";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2, time);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(4200, freq * 5.2), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(680, freq * 1.6), time + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.28;

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(env);
    env.connect(musicGain);
    env.connect(delayNode);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.06);
    osc2.stop(time + dur + 0.06);
  }

  function playWarmPad(freqs, time, barDur) {
    if (!ctx || !musicGain) return;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(980, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.11, time + 0.65);
    env.gain.setValueAtTime(0.11, time + barDur - 0.75);
    env.gain.exponentialRampToValueAtTime(0.0001, time + barDur);

    filter.connect(env);
    env.connect(musicGain);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + barDur + 0.08);
    }
  }

  function tickMusic() {
    if (!enabled || !ctx || document.hidden || ctx.state !== "running") return;

    const STEP_MS = 385;
    const barDurSec = (STEP_MS * 8) / 1000;
    const now = ctx.currentTime + 0.015;
    const chord = PROGRESSION[barIndex % PROGRESSION.length];

    if (stepIndex === 0) {
      playWarmPad(chord.pad, now, barDurSec);
    }

    if (!(stepIndex === 6 && barIndex % 2 === 1)) {
      const noteFreq = chord.arp[stepIndex % chord.arp.length];
      const accent = stepIndex === 0 || stepIndex === 3 ? 0.34 : 0.25;
      playPluckNote(noteFreq, now, 1.15, accent);
    }

    stepIndex++;
    if (stepIndex >= 8) {
      stepIndex = 0;
      barIndex = (barIndex + 1) % PROGRESSION.length;
    }
  }

  function startMusicLoop() {
    if (!enabled) return;
    if (!ensureContext()) return;

    if (ctx.state === "suspended") {
      ctx.resume().then(() => {
        if (enabled && ctx.state === "running") {
          ensureSchedulerRunning();
        }
      }).catch(() => {});
    } else {
      ensureSchedulerRunning();
    }
  }

  function ensureSchedulerRunning() {
    if (musicActive && schedulerTimer) return;
    musicActive = true;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(1.0, now + 0.35);
    tickMusic();
    schedulerTimer = setInterval(tickMusic, 385);
    updateToggleUI();
  }

  function stopMusicLoop() {
    musicActive = false;
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }

  // Crisp, unmistakable archaeological trowel digging/scraping soil & gravel SFX
  function playTrowelDigSound() {
    if (!enabled) return;
    if (!ensureContext()) return;

    const fire = () => {
      if (!ctx || ctx.state !== "running" || !enabled) return;
      const now = ctx.currentTime + 0.005;
      const jitter = 0.92 + Math.random() * 0.16;

      // Layer 1: Gritty soil & gravel scoop (bandpass sweep)
      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        src.playbackRate.value = jitter;

        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.Q.value = 1.4;
        bp.frequency.setValueAtTime(850 * jitter, now);
        bp.frequency.exponentialRampToValueAtTime(2600 * jitter, now + 0.055);
        bp.frequency.exponentialRampToValueAtTime(1200 * jitter, now + 0.16);

        const nEnv = ctx.createGain();
        nEnv.gain.setValueAtTime(0.001, now);
        nEnv.gain.linearRampToValueAtTime(0.95, now + 0.018);
        nEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.175);

        src.connect(bp);
        bp.connect(nEnv);
        nEnv.connect(sfxGain);
        src.start(now, Math.random() * 0.16, 0.19);
      }

      // Layer 2: Steel trowel metallic blade scrape / chink against pebble
      const metalOsc = ctx.createOscillator();
      metalOsc.type = "triangle";
      metalOsc.frequency.setValueAtTime(2850 * jitter, now);
      metalOsc.frequency.exponentialRampToValueAtTime(1550 * jitter, now + 0.055);

      const metalFilter = ctx.createBiquadFilter();
      metalFilter.type = "highpass";
      metalFilter.frequency.value = 1250;

      const metalEnv = ctx.createGain();
      metalEnv.gain.setValueAtTime(0.001, now);
      metalEnv.gain.linearRampToValueAtTime(0.42, now + 0.005);
      metalEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      metalOsc.connect(metalFilter);
      metalFilter.connect(metalEnv);
      metalEnv.connect(sfxGain);
      metalOsc.start(now);
      metalOsc.stop(now + 0.07);

      // Layer 3: Earthy tactile thud
      const thudOsc = ctx.createOscillator();
      thudOsc.type = "sine";
      thudOsc.frequency.setValueAtTime(165 * jitter, now);
      thudOsc.frequency.exponentialRampToValueAtTime(58, now + 0.065);

      const thudEnv = ctx.createGain();
      thudEnv.gain.setValueAtTime(0.001, now);
      thudEnv.gain.linearRampToValueAtTime(0.48, now + 0.008);
      thudEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      thudOsc.connect(thudEnv);
      thudEnv.connect(sfxGain);
      thudOsc.start(now);
      thudOsc.stop(now + 0.085);
    };

    if (ctx.state === "suspended") {
      ctx.resume().then(fire).catch(() => {});
    } else {
      fire();
    }
  }

  function updateToggleUI() {
    if (!toggleBtn) return;
    toggleBtn.innerHTML = enabled ? NOTE_ON_SVG : NOTE_OFF_SVG;
    toggleBtn.classList.toggle("sound-off", !enabled);
    toggleBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    toggleBtn.setAttribute(
      "title",
      enabled
        ? musicActive
          ? "Sound & Music: ON (Click to mute)"
          : "Sound & Music: Ready (Click to start)"
        : "Sound & Music: OFF (Click to enable)"
    );
    toggleBtn.setAttribute(
      "aria-label",
      enabled ? "Mute background music and sound effects" : "Enable background music and sound effects"
    );
  }

  function setEnabled(nextState) {
    enabled = Boolean(nextState);
    localStorage.setItem(SOUND_PREF_KEY, enabled ? "on" : "off");
    updateToggleUI();

    if (enabled) {
      startMusicLoop();
      playTrowelDigSound();
    } else {
      stopMusicLoop();
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(masterGain.gain.value, now);
        masterGain.gain.linearRampToValueAtTime(0.0, now + 0.22);
      }
    }
  }

  // Reliable gesture unlock: keeps listening until AudioContext is genuinely running!
  // Skip when the gesture is directly on toggleBtn so toggleBtn's click handler knows whether audio was already playing.
  const unlockIfNeeded = (e) => {
    if (!enabled) return;
    if (e && toggleBtn && toggleBtn.contains(e.target)) return;
    if (!ctx || ctx.state !== "running" || !musicActive) {
      startMusicLoop();
    }
  };
  document.addEventListener("pointerdown", unlockIfNeeded, { capture: true });
  document.addEventListener("keydown", unlockIfNeeded, { capture: true });

  // Play crisp trowel dig sound whenever user clicks any button across the site!
  document.addEventListener("click", (e) => {
    if (!enabled) return;
    if (toggleBtn && toggleBtn.contains(e.target)) return;
    const btn = e.target.closest(
      "button, .cat-nav-btn, .cat-btn-21, .btn, .stage-btn, .seg-btn, .dig-circle-btn, .auth-circle-btn, .hotspot-pin, .hotspot-list-btn, .page-top-btn"
    );
    if (btn) {
      unlockIfNeeded();
      playTrowelDigSound();
    }
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      // Crucial UX fix: if sound is ON in prefs but browser autoplay blocked it until this click,
      // START playing immediately on first click instead of silently turning it OFF!
      if (enabled && (!ctx || ctx.state !== "running" || !musicActive)) {
        startMusicLoop();
        playTrowelDigSound();
        return;
      }
      setEnabled(!enabled);
    });
  }

  updateToggleUI();

  // Attempt immediate start if browser allows autoplay
  if (enabled) {
    try {
      if (ensureContext() && ctx.state === "running") {
        ensureSchedulerRunning();
      }
    } catch {
      // Wait for first click/tap
    }
  }

  return {
    playDig: playTrowelDigSound,
    setEnabled,
    isEnabled: () => enabled,
    getState: () => ({ enabled, running: ctx?.state === "running", musicActive })
  };
}

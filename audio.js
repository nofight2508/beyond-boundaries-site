// Beyond Boundaries — Gentle Cheerful Ambient Music & Archaeological Trowel Foley SFX Engine
// Pure Web Audio API (zero external dependencies, silky smooth on desktop & mobile)

const SOUND_PREF_KEY = "bb_cuhk_sound_enabled_v1";

// Warm, cheerful G-Major pentatonic/acoustic museum progression (Gmaj7 -> Em9 -> Cmaj7 -> D6)
const PROGRESSION = [
  {
    pad: [196.0, 246.94, 293.66, 369.99], // G3 B3 D4 F#4 (Gmaj7)
    arp: [392.0, 493.88, 587.33, 739.99, 659.25, 587.33, 493.88, 587.33] // G4 B4 D5 F#5 E5 D5 B4 D5
  },
  {
    pad: [164.81, 246.94, 293.66, 369.99], // E3 B3 D4 F#4 (Em9)
    arp: [329.63, 493.88, 587.33, 659.25, 739.99, 659.25, 493.88, 392.0] // E4 B4 D5 E5 F#5 E5 B4 G4
  },
  {
    pad: [130.81, 196.0, 246.94, 329.63], // C3 G3 B3 E4 (Cmaj7)
    arp: [261.63, 392.0, 493.88, 659.25, 587.33, 523.25, 493.88, 392.0] // C4 G4 B4 E5 D5 C5 B4 G4
  },
  {
    pad: [146.83, 220.0, 293.66, 369.99], // D3 A3 D4 F#4 (D6/add9)
    arp: [293.66, 440.0, 587.33, 739.99, 880.0, 739.99, 587.33, 493.88] // D4 A4 D5 F#5 A5 F#5 D5 B4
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

    masterGain = ctx.createGain();
    masterGain.gain.value = enabled ? 1.0 : 0.0;
    masterGain.connect(ctx.destination);

    // Gentle music bus with subtle dreamy acoustic echo
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.22;
    musicGain.connect(masterGain);

    delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = 0.36;
    delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.26;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 1800;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(musicGain);

    // Tactile SFX bus
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.34;
    sfxGain.connect(masterGain);

    // Pre-generate 0.5s pink-ish gritty soil noise buffer for trowel scooping foley
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.5);
    noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      // Add subtle granular sand crackles
      const grain = Math.random() > 0.96 ? (Math.random() * 2 - 1) * 0.55 : 0;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 2.2 + white * 0.25 + grain));
    }

    return ctx;
  }

  // Play one warm felt-piano / acoustic kalimba melody note
  function playPluckNote(freq, time, dur = 1.15, vol = 0.14) {
    if (!ctx || !musicGain) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "triangle";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2, time); // Gentle airy octave shimmer

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(3400, freq * 4.5), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(550, freq * 1.4), time + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.22;

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(env);
    env.connect(musicGain);
    env.connect(delayNode);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.05);
    osc2.stop(time + dur + 0.05);
  }

  // Play soft warm breathing pad chord at start of each bar
  function playWarmPad(freqs, time, barDur) {
    if (!ctx || !musicGain) return;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(860, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.042, time + 0.75);
    env.gain.setValueAtTime(0.042, time + barDur - 0.85);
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

  function startMusicLoop() {
    if (musicActive || !enabled) return;
    if (!ensureContext()) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    musicActive = true;

    const STEP_MS = 390; // Cheerful, relaxed ~77 BPM eighth-note pulse
    const barDurSec = (STEP_MS * 8) / 1000;

    const tick = () => {
      if (!enabled || !ctx || document.hidden) return;
      if (ctx.state === "suspended") return;

      const now = ctx.currentTime + 0.02;
      const chord = PROGRESSION[barIndex % PROGRESSION.length];

      // Start warm pad chord on beat 1 of each bar
      if (stepIndex === 0) {
        playWarmPad(chord.pad, now, barDurSec);
      }

      // Play cheerful gentle plucked arpeggio note (occasional airy rest on beat 7 for musicality)
      if (!(stepIndex === 6 && barIndex % 2 === 1)) {
        const noteFreq = chord.arp[stepIndex % chord.arp.length];
        const accent = stepIndex === 0 || stepIndex === 3 ? 0.145 : 0.105;
        playPluckNote(noteFreq, now, 1.05, accent);
      }

      stepIndex++;
      if (stepIndex >= 8) {
        stepIndex = 0;
        barIndex = (barIndex + 1) % PROGRESSION.length;
      }
    };

    tick();
    schedulerTimer = setInterval(tick, STEP_MS);
  }

  function stopMusicLoop() {
    musicActive = false;
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }

  // Synthesize crisp archaeological trowel digging / scooping earth & gravel foley ("鐵鏟鏟東西")
  function playTrowelDigSound() {
    if (!enabled) return;
    if (!ensureContext()) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16; // Organic pitch variation every click

    // Layer 1: Gritty soil & gravel scoop (filtered noise sweeping up then settling)
    if (noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.playbackRate.value = jitter;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 1.6;
      bp.frequency.setValueAtTime(780 * jitter, now);
      bp.frequency.exponentialRampToValueAtTime(2450 * jitter, now + 0.055);
      bp.frequency.exponentialRampToValueAtTime(1150 * jitter, now + 0.15);

      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(0.001, now);
      nEnv.gain.linearRampToValueAtTime(0.65, now + 0.022);
      nEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.155);

      src.connect(bp);
      bp.connect(nEnv);
      nEnv.connect(sfxGain);
      src.start(now, Math.random() * 0.18, 0.17);
    }

    // Layer 2: Crisp steel trowel blade metallic scrape / pebble chink
    const metalOsc = ctx.createOscillator();
    metalOsc.type = "triangle";
    metalOsc.frequency.setValueAtTime(2750 * jitter, now);
    metalOsc.frequency.exponentialRampToValueAtTime(1620 * jitter, now + 0.048);

    const metalFilter = ctx.createBiquadFilter();
    metalFilter.type = "highpass";
    metalFilter.frequency.value = 1350;

    const metalEnv = ctx.createGain();
    metalEnv.gain.setValueAtTime(0.001, now);
    metalEnv.gain.linearRampToValueAtTime(0.24, now + 0.006);
    metalEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.052);

    metalOsc.connect(metalFilter);
    metalFilter.connect(metalEnv);
    metalEnv.connect(sfxGain);
    metalOsc.start(now);
    metalOsc.stop(now + 0.06);

    // Layer 3: Subtle earthy thud as trowel bites into soil
    const thudOsc = ctx.createOscillator();
    thudOsc.type = "sine";
    thudOsc.frequency.setValueAtTime(155 * jitter, now);
    thudOsc.frequency.exponentialRampToValueAtTime(62, now + 0.055);

    const thudEnv = ctx.createGain();
    thudEnv.gain.setValueAtTime(0.001, now);
    thudEnv.gain.linearRampToValueAtTime(0.32, now + 0.008);
    thudEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.062);

    thudOsc.connect(thudEnv);
    thudEnv.connect(sfxGain);
    thudOsc.start(now);
    thudOsc.stop(now + 0.07);
  }

  function updateToggleUI() {
    if (!toggleBtn) return;
    toggleBtn.innerHTML = enabled ? NOTE_ON_SVG : NOTE_OFF_SVG;
    toggleBtn.classList.toggle("sound-off", !enabled);
    toggleBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    toggleBtn.setAttribute("title", enabled ? "Sound & Music: ON (Click to mute)" : "Sound & Music: OFF (Click to enable)");
    toggleBtn.setAttribute("aria-label", enabled ? "Mute background music and sound effects" : "Enable background music and sound effects");
  }

  function setEnabled(nextState) {
    enabled = Boolean(nextState);
    localStorage.setItem(SOUND_PREF_KEY, enabled ? "on" : "off");
    updateToggleUI();

    if (enabled) {
      if (ensureContext()) {
        ctx.resume().catch(() => {});
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(masterGain.gain.value, now);
        masterGain.gain.linearRampToValueAtTime(1.0, now + 0.45);
        startMusicLoop();
        playTrowelDigSound();
      }
    } else {
      stopMusicLoop();
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(masterGain.gain.value, now);
        masterGain.gain.linearRampToValueAtTime(0.0, now + 0.25);
      }
    }
  }

  // First user gesture unlocks Web Audio smoothly if enabled
  const unlockOnGesture = () => {
    if (!enabled) return;
    if (ensureContext()) {
      ctx.resume().then(() => {
        if (enabled && !musicActive) startMusicLoop();
      }).catch(() => {});
    }
  };
  document.addEventListener("pointerdown", unlockOnGesture, { once: true, capture: true });
  document.addEventListener("keydown", unlockOnGesture, { once: true, capture: true });

  // Global delegated trowel dig sound effect on clicking any button across the site!
  document.addEventListener("click", (e) => {
    if (!enabled) return;
    if (toggleBtn && toggleBtn.contains(e.target)) return; // Handled directly by toggleBtn
    const btn = e.target.closest(
      "button, .cat-nav-btn, .cat-btn-21, .btn, .stage-btn, .seg-btn, .dig-circle-btn, .auth-circle-btn, .hotspot-pin, .hotspot-list-btn, .page-top-btn"
    );
    if (btn) {
      playTrowelDigSound();
    }
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      setEnabled(!enabled);
    });
  }

  updateToggleUI();

  // Attempt immediate gentle start if browser allows autoplay
  if (enabled) {
    try {
      if (ensureContext() && ctx.state === "running") {
        startMusicLoop();
      }
    } catch {
      // Browser waits for first gesture
    }
  }

  return {
    playDig: playTrowelDigSound,
    setEnabled,
    isEnabled: () => enabled
  };
}

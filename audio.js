// Beyond Boundaries — Ultra-Soft Solo Concert Harp Ambient Music & Realistic Sand-Excavation Foley SFX
// Pure Web Audio API (zero external dependencies, whisper-soft museum gallery ambience)

const SOUND_PREF_KEY = "bb_cuhk_sound_enabled_v1";

// Dreamy, ultra-soft solo concert harp flowing arpeggios in D Major (Dmaj9 -> Bm11 -> Gmaj9 -> Aadd9)
const HARP_SCORE = [
  // Bar 1: Dmaj9 (flowing upward & drifting down)
  [
    { notes: [146.83, 220.0], vel: 0.24, dur: 4.0 },   // D3 + A3
    { notes: [293.66], vel: 0.19, dur: 3.4 },          // D4
    { notes: [329.63], vel: 0.19, dur: 3.4 },          // E4
    { notes: [369.99], vel: 0.21, dur: 3.6 },          // F#4
    { notes: [440.0], vel: 0.22, dur: 3.8 },           // A4
    { notes: [587.33], vel: 0.21, dur: 4.0 },          // D5
    { notes: [440.0], vel: 0.16, dur: 3.2 },           // A4
    { notes: [369.99], vel: 0.15, dur: 3.2 }           // F#4
  ],
  // Bar 2: Bm11
  [
    { notes: [123.47, 246.94], vel: 0.23, dur: 4.0 },  // B2 + B3
    { notes: [293.66], vel: 0.18, dur: 3.4 },          // D4
    { notes: [369.99], vel: 0.19, dur: 3.4 },          // F#4
    { notes: [440.0], vel: 0.21, dur: 3.6 },           // A4
    { notes: [493.88], vel: 0.20, dur: 3.8 },          // B4
    { notes: [659.25], vel: 0.20, dur: 4.0 },          // E5
    { notes: [587.33], vel: 0.16, dur: 3.3 },          // D5
    { notes: [], vel: 0, dur: 0 }                      // Gentle airy breath
  ],
  // Bar 3: Gmaj9
  [
    { notes: [196.0, 293.66], vel: 0.23, dur: 4.0 },   // G3 + D4
    { notes: [369.99], vel: 0.18, dur: 3.4 },          // F#4
    { notes: [440.0], vel: 0.20, dur: 3.5 },           // A4
    { notes: [493.88], vel: 0.21, dur: 3.6 },          // B4
    { notes: [587.33], vel: 0.22, dur: 3.9 },          // D5
    { notes: [739.99], vel: 0.19, dur: 4.0 },          // F#5
    { notes: [587.33], vel: 0.16, dur: 3.3 },          // D5
    { notes: [493.88], vel: 0.15, dur: 3.2 }           // B4
  ],
  // Bar 4: Aadd9 (delicate luminous cadence)
  [
    { notes: [110.0, 220.0], vel: 0.23, dur: 4.2 },   // A2 + A3
    { notes: [329.63], vel: 0.18, dur: 3.5 },          // E4
    { notes: [369.99], vel: 0.19, dur: 3.5 },          // F#4
    { notes: [440.0], vel: 0.20, dur: 3.7 },           // A4
    { notes: [493.88], vel: 0.21, dur: 3.9 },          // B4
    { notes: [659.25], vel: 0.19, dur: 4.1 },          // E5
    { notes: [440.0], vel: 0.15, dur: 3.4 },           // A4
    { notes: [], vel: 0, dur: 0 }                      // Peaceful pause before loop
  ]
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
  let roomSend = null;
  let fingerPluckBuffer = null;
  let sandBuffer = null;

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

    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 20;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.22;
    compressor.connect(ctx.destination);

    masterGain = ctx.createGain();
    masterGain.gain.value = enabled ? 1.0 : 0.0;
    masterGain.connect(compressor);

    // Whisper-soft Solo Concert Harp bus (halved again from 0.27 -> 0.135)
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.135;
    musicGain.connect(masterGain);

    // Airy, velvety harp shimmer reverb (soft dual-tap acoustic hall reflections)
    roomSend = ctx.createGain();
    roomSend.gain.value = 0.42;

    const d1 = ctx.createDelay(1.0);
    d1.delayTime.value = 0.31;
    const d2 = ctx.createDelay(1.0);
    d2.delayTime.value = 0.49;
    const fb1 = ctx.createGain();
    fb1.gain.value = 0.34;
    const fb2 = ctx.createGain();
    fb2.gain.value = 0.28;
    const hallLP = ctx.createBiquadFilter();
    hallLP.type = "lowpass";
    hallLP.frequency.value = 1400;

    roomSend.connect(d1);
    roomSend.connect(d2);
    d1.connect(hallLP);
    d2.connect(hallLP);
    hallLP.connect(fb1);
    fb1.connect(d1);
    hallLP.connect(fb2);
    fb2.connect(d2);
    hallLP.connect(musicGain);

    // Natural sand-excavation SFX bus
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.72;
    sfxGain.connect(masterGain);

    const sr = ctx.sampleRate;

    // Ultra-soft 14ms fingertip nylon-string brush buffer
    fingerPluckBuffer = ctx.createBuffer(1, Math.floor(sr * 0.014), sr);
    const fData = fingerPluckBuffer.getChannelData(0);
    for (let i = 0; i < fData.length; i++) {
      const env = Math.sin((i / fData.length) * Math.PI);
      fData[i] = (Math.random() * 2 - 1) * env;
    }

    // 0.7s fine dry archaeological sand & tiny quartz-grain noise buffer
    const sandLen = Math.floor(sr * 0.7);
    sandBuffer = ctx.createBuffer(1, sandLen, sr);
    const sData = sandBuffer.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < sandLen; i++) {
      const w = Math.random() * 2 - 1;
      const hp = w - prev * 0.62;
      prev = w;
      const microGrain = Math.random() > 0.91 ? (Math.random() * 2 - 1) * 0.65 : 0;
      sData[i] = Math.max(-1, Math.min(1, hp * 0.62 + w * 0.28 + microGrain));
    }

    return ctx;
  }

  // Synthesize a whisper-soft, liquid acoustic Concert Harp string pluck
  function playSoftHarpString(freq, time, dur = 3.6, vel = 0.20) {
    if (!ctx || !musicGain) return;

    // Warm wooden harp soundboard filter (round, silky, never bright or harsh)
    const soundboard = ctx.createBiquadFilter();
    soundboard.type = "lowpass";
    soundboard.Q.value = 0.5;
    soundboard.frequency.setValueAtTime(Math.min(1850, freq * 3.1), time);
    soundboard.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.12), time + dur * 0.7);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    // Silky smooth finger-plucked harp bloom (14ms soft attack -> long singing decay)
    env.gain.linearRampToValueAtTime(vel, time + 0.014);
    env.gain.exponentialRampToValueAtTime(vel * 0.38, time + 0.48);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    soundboard.connect(env);
    env.connect(musicGain);
    env.connect(roomSend);

    // Pure liquid harp fundamental (sine)
    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, time);
    const g1 = ctx.createGain();
    g1.gain.value = 0.80;

    // Delicate 2nd harmonic (characteristic nylon/gut harp sweetness, fades gently)
    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, time);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.22, time);
    g2.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.42);

    // Whisper-subtle 3rd harmonic on initial pluck only
    const osc3 = ctx.createOscillator();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(freq * 3, time);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.045, time);
    g3.gain.exponentialRampToValueAtTime(0.0005, time + 0.22);

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(soundboard);
    g2.connect(soundboard);
    g3.connect(soundboard);

    // Delicate soft fingertip brush on nylon string
    if (fingerPluckBuffer) {
      const fSrc = ctx.createBufferSource();
      fSrc.buffer = fingerPluckBuffer;
      const fFilt = ctx.createBiquadFilter();
      fFilt.type = "bandpass";
      fFilt.frequency.value = Math.min(1600, freq * 2.2);
      fFilt.Q.value = 1.2;
      const fGain = ctx.createGain();
      fGain.gain.value = vel * 0.09;
      fSrc.connect(fFilt);
      fFilt.connect(fGain);
      fGain.connect(musicGain);
      fSrc.start(time);
    }

    const stopAt = time + dur + 0.08;
    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  function tickMusic() {
    if (!enabled || !ctx || document.hidden || ctx.state !== "running") return;

    const bar = HARP_SCORE[barIndex % HARP_SCORE.length];
    const step = bar[stepIndex % bar.length];
    const now = ctx.currentTime + 0.02;

    if (step && step.notes.length) {
      const humanVel = step.vel * (0.93 + Math.random() * 0.14);
      step.notes.forEach((freq, idx) => {
        // Gentle harp string roll (32ms silky sweep across bass + mid strings)
        const rollOffset = idx * 0.032;
        playSoftHarpString(freq, now + rollOffset, step.dur, humanVel);
      });
    }

    stepIndex++;
    if (stepIndex >= 8) {
      stepIndex = 0;
      barIndex = (barIndex + 1) % HARP_SCORE.length;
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
    masterGain.gain.linearRampToValueAtTime(1.0, now + 0.45);
    tickMusic();
    schedulerTimer = setInterval(tickMusic, 470); // Flowing, peaceful concert harp tempo
    updateToggleUI();
  }

  function stopMusicLoop() {
    musicActive = false;
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }

  // Organic 3-Stage Sand Excavation / Scooping Sand Foley ("鏟沙發掘嘅聲音")
  function playSandDigSound() {
    if (!enabled) return;
    if (!ensureContext()) return;

    const fire = () => {
      if (!ctx || ctx.state !== "running" || !enabled || !sandBuffer) return;
      const now = ctx.currentTime + 0.004;
      const jitter = 0.90 + Math.random() * 0.20;

      // Stage 1: Trowel blade slicing into dry fine sand
      const s1 = ctx.createBufferSource();
      s1.buffer = sandBuffer;
      s1.playbackRate.value = 0.95 * jitter;

      const bp1 = ctx.createBiquadFilter();
      bp1.type = "bandpass";
      bp1.Q.value = 0.95;
      bp1.frequency.setValueAtTime(1450 * jitter, now);
      bp1.frequency.exponentialRampToValueAtTime(3400 * jitter, now + 0.085);
      bp1.frequency.exponentialRampToValueAtTime(2100 * jitter, now + 0.17);

      const e1 = ctx.createGain();
      e1.gain.setValueAtTime(0.001, now);
      e1.gain.linearRampToValueAtTime(0.68, now + 0.032);
      e1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      s1.connect(bp1);
      bp1.connect(e1);
      e1.connect(sfxGain);
      s1.start(now, Math.random() * 0.25, 0.20);

      // Stage 2: Lifting & sifting sand grains spilling off the blade
      const s2 = ctx.createBufferSource();
      s2.buffer = sandBuffer;
      s2.playbackRate.value = 1.18 * jitter;

      const bp2 = ctx.createBiquadFilter();
      bp2.type = "bandpass";
      bp2.Q.value = 1.15;
      bp2.frequency.setValueAtTime(3600 * jitter, now + 0.05);
      bp2.frequency.exponentialRampToValueAtTime(5200 * jitter, now + 0.14);
      bp2.frequency.exponentialRampToValueAtTime(2800 * jitter, now + 0.27);

      const e2 = ctx.createGain();
      e2.gain.setValueAtTime(0.0001, now);
      e2.gain.setValueAtTime(0.001, now + 0.048);
      e2.gain.linearRampToValueAtTime(0.56, now + 0.105);
      e2.gain.exponentialRampToValueAtTime(0.001, now + 0.285);

      s2.connect(bp2);
      bp2.connect(e2);
      e2.connect(sfxGain);
      s2.start(now + 0.045, Math.random() * 0.28, 0.26);

      // Stage 3: Soft low sand-bed rustle
      const s3 = ctx.createBufferSource();
      s3.buffer = sandBuffer;
      s3.playbackRate.value = 0.55 * jitter;

      const lp3 = ctx.createBiquadFilter();
      lp3.type = "lowpass";
      lp3.frequency.setValueAtTime(520, now);

      const e3 = ctx.createGain();
      e3.gain.setValueAtTime(0.001, now);
      e3.gain.linearRampToValueAtTime(0.34, now + 0.024);
      e3.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      s3.connect(lp3);
      lp3.connect(e3);
      e3.connect(sfxGain);
      s3.start(now, Math.random() * 0.2, 0.13);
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
          ? "Sound & Harp Music: ON (Click to mute)"
          : "Sound & Harp Music: Ready (Click to start)"
        : "Sound & Harp Music: OFF (Click to enable)"
    );
    toggleBtn.setAttribute(
      "aria-label",
      enabled ? "Mute background harp music and sound effects" : "Enable background harp music and sound effects"
    );
  }

  function setEnabled(nextState) {
    enabled = Boolean(nextState);
    localStorage.setItem(SOUND_PREF_KEY, enabled ? "on" : "off");
    updateToggleUI();

    if (enabled) {
      startMusicLoop();
      playSandDigSound();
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

  const unlockIfNeeded = (e) => {
    if (!enabled) return;
    if (e && toggleBtn && toggleBtn.contains(e.target)) return;
    if (!ctx || ctx.state !== "running" || !musicActive) {
      startMusicLoop();
    }
  };
  document.addEventListener("pointerdown", unlockIfNeeded, { capture: true });
  document.addEventListener("keydown", unlockIfNeeded, { capture: true });

  document.addEventListener("click", (e) => {
    if (!enabled) return;
    if (toggleBtn && toggleBtn.contains(e.target)) return;
    const btn = e.target.closest(
      "button, .cat-nav-btn, .cat-btn-21, .btn, .stage-btn, .seg-btn, .dig-circle-btn, .auth-circle-btn, .hotspot-pin, .hotspot-list-btn, .page-top-btn"
    );
    if (btn) {
      unlockIfNeeded(e);
      playSandDigSound();
    }
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      if (enabled && (!ctx || ctx.state !== "running" || !musicActive)) {
        startMusicLoop();
        playSandDigSound();
        return;
      }
      setEnabled(!enabled);
    });
  }

  updateToggleUI();

  if (enabled) {
    try {
      if (ensureContext() && ctx.state === "running") {
        ensureSchedulerRunning();
      }
    } catch {
      // Wait for first gesture
    }
  }

  return {
    playDig: playSandDigSound,
    setEnabled,
    isEnabled: () => enabled,
    getState: () => ({ enabled, running: ctx?.state === "running", musicActive })
  };
}

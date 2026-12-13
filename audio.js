// Beyond Boundaries — Soft Solo Felt Piano Ambient Music & Realistic Sand-Excavation Foley SFX
// Pure Web Audio API (zero external dependencies, calibrated for warm museum listening)

const SOUND_PREF_KEY = "bb_cuhk_sound_enabled_v1";

// Gentle, warm solo piano piece in F Major (Fmaj7 -> Dm9 -> Bbmaj7 -> C6add9)
// Each bar has 8 eighth-note steps (~68 BPM, soft lyrical left-hand arpeggio + right-hand melody)
const PIANO_SCORE = [
  // Bar 1: Fmaj7
  [
    { notes: [174.61, 261.63, 440.0], vel: 0.28, dur: 3.2 }, // F3 C4 A4
    { notes: [329.63], vel: 0.18, dur: 2.1 },                // E4
    { notes: [349.23, 523.25], vel: 0.24, dur: 2.6 },        // F4 C5
    { notes: [440.0], vel: 0.17, dur: 2.0 },                 // A4
    { notes: [261.63, 587.33], vel: 0.25, dur: 2.8 },        // C4 D5
    { notes: [523.25], vel: 0.20, dur: 2.2 },                // C5
    { notes: [440.0], vel: 0.16, dur: 2.1 },                 // A4
    { notes: [329.63], vel: 0.15, dur: 2.0 }                 // E4
  ],
  // Bar 2: Dm9
  [
    { notes: [146.83, 220.0, 392.0], vel: 0.27, dur: 3.2 },  // D3 A3 G4
    { notes: [293.66], vel: 0.17, dur: 2.1 },                // D4
    { notes: [329.63, 440.0], vel: 0.23, dur: 2.5 },         // E4 A4
    { notes: [349.23], vel: 0.17, dur: 2.0 },                // F4
    { notes: [220.0, 523.25], vel: 0.24, dur: 2.8 },         // A3 C5
    { notes: [440.0], vel: 0.19, dur: 2.2 },                 // A4
    { notes: [392.0], vel: 0.16, dur: 2.1 },                 // G4
    { notes: [349.23], vel: 0.15, dur: 2.0 }                 // F4
  ],
  // Bar 3: Bbmaj7
  [
    { notes: [116.54, 233.08, 440.0], vel: 0.27, dur: 3.2 }, // Bb2 Bb3 A4
    { notes: [293.66], vel: 0.18, dur: 2.1 },                // D4
    { notes: [349.23, 523.25], vel: 0.24, dur: 2.6 },        // F4 C5
    { notes: [440.0], vel: 0.17, dur: 2.0 },                 // A4
    { notes: [293.66, 659.25], vel: 0.23, dur: 2.8 },        // D4 E5
    { notes: [587.33], vel: 0.19, dur: 2.2 },                // D5
    { notes: [523.25], vel: 0.16, dur: 2.1 },                // C5
    { notes: [440.0], vel: 0.15, dur: 2.0 }                  // A4
  ],
  // Bar 4: C6add9 -> gentle resolution
  [
    { notes: [130.81, 261.63, 392.0], vel: 0.27, dur: 3.3 }, // C3 C4 G4
    { notes: [329.63], vel: 0.17, dur: 2.1 },                // E4
    { notes: [392.0, 440.0], vel: 0.22, dur: 2.5 },          // G4 A4
    { notes: [523.25], vel: 0.21, dur: 2.4 },                // C5
    { notes: [261.63, 587.33], vel: 0.23, dur: 2.8 },        // C4 D5
    { notes: [523.25], vel: 0.18, dur: 2.2 },                // C5
    { notes: [392.0], vel: 0.15, dur: 2.2 },                 // G4
    { notes: [], vel: 0, dur: 0 }                            // Gentle breath before next phrase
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
  let feltHammerBuffer = null;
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

    // Soft Felt Piano bus — reduced by half to a calm, intimate 0.27 level
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.27;
    musicGain.connect(masterGain);

    // Subtle warm piano hall reflections (dual-tap soft reverb echo)
    roomSend = ctx.createGain();
    roomSend.gain.value = 0.30;

    const d1 = ctx.createDelay(1.0);
    d1.delayTime.value = 0.24;
    const d2 = ctx.createDelay(1.0);
    d2.delayTime.value = 0.39;
    const fb1 = ctx.createGain();
    fb1.gain.value = 0.26;
    const fb2 = ctx.createGain();
    fb2.gain.value = 0.22;
    const hallLP = ctx.createBiquadFilter();
    hallLP.type = "lowpass";
    hallLP.frequency.value = 1550;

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

    // Tiny 35ms soft felt-hammer thump buffer for authentic acoustic felt piano attack
    feltHammerBuffer = ctx.createBuffer(1, Math.floor(sr * 0.035), sr);
    const fData = feltHammerBuffer.getChannelData(0);
    for (let i = 0; i < fData.length; i++) {
      const env = Math.sin((i / fData.length) * Math.PI);
      fData[i] = (Math.random() * 2 - 1) * env;
    }

    // 0.7s fine dry archaeological sand & tiny quartz-grain noise buffer (zero metallic beep!)
    const sandLen = Math.floor(sr * 0.7);
    sandBuffer = ctx.createBuffer(1, sandLen, sr);
    const sData = sandBuffer.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < sandLen; i++) {
      const w = Math.random() * 2 - 1;
      // High-frequency crisp sand friction + occasional micro-grain sparkle
      const hp = w - prev * 0.62;
      prev = w;
      const microGrain = Math.random() > 0.91 ? (Math.random() * 2 - 1) * 0.65 : 0;
      sData[i] = Math.max(-1, Math.min(1, hp * 0.62 + w * 0.28 + microGrain));
    }

    return ctx;
  }

  // Synthesize a single warm, intimate acoustic Felt Piano note with unison string warmth
  function playFeltPianoNote(freq, time, dur = 2.4, vel = 0.24) {
    if (!ctx || !musicGain) return;

    // Gentle felt-piano lowpass filter that closes warmly as the string rings out
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = "lowpass";
    bodyFilter.Q.value = 0.6;
    const brightPeak = Math.min(2400, freq * 4.4);
    bodyFilter.frequency.setValueAtTime(brightPeak, time);
    bodyFilter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.35), time + dur * 0.75);

    const noteEnv = ctx.createGain();
    noteEnv.gain.setValueAtTime(0.0001, time);
    // Soft felt hammer strike (8ms gentle bloom -> singing piano decay)
    noteEnv.gain.linearRampToValueAtTime(vel, time + 0.009);
    noteEnv.gain.exponentialRampToValueAtTime(vel * 0.42, time + 0.35);
    noteEnv.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    bodyFilter.connect(noteEnv);
    noteEnv.connect(musicGain);
    noteEnv.connect(roomSend);

    // Unison piano strings: dual slightly detuned fundamentals for lush acoustic resonance
    const oscA = ctx.createOscillator();
    oscA.type = "triangle";
    oscA.frequency.setValueAtTime(freq, time);

    const oscB = ctx.createOscillator();
    oscB.type = "sine";
    oscB.frequency.setValueAtTime(freq * 1.0012, time); // Natural piano string beating

    // Warm 2nd harmonic (decays faster than fundamental, key to piano realism)
    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, time);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.24, time);
    g2.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.55);

    // Subtle 3rd harmonic for crispness on attack only
    const osc3 = ctx.createOscillator();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(freq * 3, time);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.07, time);
    g3.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    const gA = ctx.createGain();
    gA.gain.value = 0.58;
    const gB = ctx.createGain();
    gB.gain.value = 0.48;

    oscA.connect(gA);
    oscB.connect(gB);
    osc2.connect(g2);
    osc3.connect(g3);
    gA.connect(bodyFilter);
    gB.connect(bodyFilter);
    g2.connect(bodyFilter);
    g3.connect(bodyFilter);

    // Tiny muffled felt-hammer impact noise
    if (feltHammerBuffer) {
      const hSrc = ctx.createBufferSource();
      hSrc.buffer = feltHammerBuffer;
      const hFilt = ctx.createBiquadFilter();
      hFilt.type = "lowpass";
      hFilt.frequency.value = 440;
      const hGain = ctx.createGain();
      hGain.gain.value = vel * 0.16;
      hSrc.connect(hFilt);
      hFilt.connect(hGain);
      hGain.connect(musicGain);
      hSrc.start(time);
    }

    const stopAt = time + dur + 0.08;
    oscA.start(time);
    oscB.start(time);
    osc2.start(time);
    osc3.start(time);
    oscA.stop(stopAt);
    oscB.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  function tickMusic() {
    if (!enabled || !ctx || document.hidden || ctx.state !== "running") return;

    const bar = PIANO_SCORE[barIndex % PIANO_SCORE.length];
    const step = bar[stepIndex % bar.length];
    const now = ctx.currentTime + 0.02;

    if (step && step.notes.length) {
      // Gentle human piano roll (12ms arpeggiation on chords + subtle velocity breath)
      const humanVel = step.vel * (0.94 + Math.random() * 0.12);
      step.notes.forEach((freq, idx) => {
        const rollOffset = idx * 0.016;
        const voiceScale = idx === 0 && step.notes.length > 1 ? 0.88 : 1.0;
        playFeltPianoNote(freq, now + rollOffset, step.dur, humanVel * voiceScale);
      });
    }

    stepIndex++;
    if (stepIndex >= 8) {
      stepIndex = 0;
      barIndex = (barIndex + 1) % PIANO_SCORE.length;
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
    masterGain.gain.linearRampToValueAtTime(1.0, now + 0.4);
    tickMusic();
    schedulerTimer = setInterval(tickMusic, 445); // Calm ~67 BPM soft solo piano
    updateToggleUI();
  }

  function stopMusicLoop() {
    musicActive = false;
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }

  // Organic 3-Stage Sand Excavation / Scooping Sand Foley ("鏟沙發掘嘅聲音" — shhh-kshhh-sss!)
  function playSandDigSound() {
    if (!enabled) return;
    if (!ensureContext()) return;

    const fire = () => {
      if (!ctx || ctx.state !== "running" || !enabled || !sandBuffer) return;
      const now = ctx.currentTime + 0.004;
      const jitter = 0.90 + Math.random() * 0.20;

      // Stage 1: Trowel blade slicing into dry fine sand ("shhh-ksh")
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

      // Stage 2: Lifting & sifting sand grains spilling off the blade ("kshhhh-sss")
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

      // Stage 3: Soft low sand-bed rustle (subtle tactile ground body, zero synthetic tone)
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
          ? "Sound & Piano Music: ON (Click to mute)"
          : "Sound & Piano Music: Ready (Click to start)"
        : "Sound & Piano Music: OFF (Click to enable)"
    );
    toggleBtn.setAttribute(
      "aria-label",
      enabled ? "Mute background piano music and sound effects" : "Enable background piano music and sound effects"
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

  // Play crisp sand-digging foley whenever the user clicks any button across the site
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

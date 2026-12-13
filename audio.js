// Beyond Boundaries — Real Sampled Acoustic Concert Harp & Granular Sand-Digging Audio Engine
// Uses Web Audio API AudioBuffers for sample-accurate gapless looping & instant zero-latency SFX

const SOUND_PREF_KEY = "bb_cuhk_sound_enabled_v1";
const HARP_URL = "assets/audio/harp_ambient.m4a";
const DIG_URLS = [
  "assets/audio/dig_sand_1.m4a",
  "assets/audio/dig_sand_2.m4a",
  "assets/audio/dig_sand_3.m4a"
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

  let harpBuffer = null;
  let harpSource = null;
  let digBuffers = [];
  let loadingPromise = null;
  let lastDigIdx = -1;

  let enabled = localStorage.getItem(SOUND_PREF_KEY) !== "off";
  let musicActive = false;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = enabled ? 1.0 : 0.0;
    masterGain.connect(ctx.destination);

    // Whisper-soft real Concert Harp volume (gentle museum ambience)
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.24;
    musicGain.connect(masterGain);

    // Half-volume realistic granular sand-digging foley
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.34;
    sfxGain.connect(masterGain);

    return ctx;
  }

  async function loadAudioAssets() {
    if (loadingPromise) return loadingPromise;
    const ac = ensureContext();
    if (!ac) return;

    const decode = async (url) => {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${url}`);
      const arr = await resp.arrayBuffer();
      return await ac.decodeAudioData(arr);
    };

    loadingPromise = Promise.all([
      decode(HARP_URL).then((buf) => { harpBuffer = buf; }).catch(() => {}),
      Promise.all(DIG_URLS.map((u) => decode(u).catch(() => null))).then((list) => {
        digBuffers = list.filter(Boolean);
      })
    ]);
    return loadingPromise;
  }

  function startHarpNode() {
    if (!ctx || !harpBuffer || !enabled || harpSource) return;
    if (ctx.state !== "running") return;

    const src = ctx.createBufferSource();
    src.buffer = harpBuffer;
    src.loop = true;
    src.connect(musicGain);
    src.start(0);
    harpSource = src;
    musicActive = true;

    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(1.0, now + 0.75);
    updateToggleUI();
  }

  function stopHarpNode() {
    musicActive = false;
    if (harpSource) {
      try {
        harpSource.stop();
        harpSource.disconnect();
      } catch {
        // Already stopped
      }
      harpSource = null;
    }
  }

  async function startMusic() {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac) return;

    if (ac.state === "suspended") {
      try {
        await ac.resume();
      } catch {
        return;
      }
    }

    await loadAudioAssets();
    if (enabled && ac.state === "running") {
      startHarpNode();
    }
  }

  function playSandDigSound() {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac) return;

    const trigger = () => {
      if (!enabled || !ac || ac.state !== "running" || !digBuffers.length) return;
      // Rotate naturally across the 3 realistic sand-digging foley recordings
      let idx = Math.floor(Math.random() * digBuffers.length);
      if (digBuffers.length > 1 && idx === lastDigIdx) {
        idx = (idx + 1) % digBuffers.length;
      }
      lastDigIdx = idx;

      const src = ac.createBufferSource();
      src.buffer = digBuffers[idx];
      src.playbackRate.value = 0.94 + Math.random() * 0.12;
      src.connect(sfxGain);
      src.start(ac.currentTime + 0.003);
    };

    const ready = ac.state === "suspended" ? ac.resume().catch(() => {}) : Promise.resolve();
    ready.then(() => {
      if (digBuffers.length) {
        trigger();
      } else {
        loadAudioAssets().then(trigger);
      }
    });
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
          ? "Sound & Concert Harp: ON (Click to mute)"
          : "Sound & Concert Harp: Ready (Click to start)"
        : "Sound & Concert Harp: OFF (Click to enable)"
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
      startMusic();
      playSandDigSound();
    } else {
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(masterGain.gain.value, now);
        masterGain.gain.linearRampToValueAtTime(0.0, now + 0.25);
        setTimeout(() => {
          if (!enabled) stopHarpNode();
        }, 280);
      } else {
        stopHarpNode();
      }
    }
  }

  const unlockIfNeeded = (e) => {
    if (!enabled) return;
    if (e && toggleBtn && toggleBtn.contains(e.target)) return;
    if (!ctx || ctx.state !== "running" || !musicActive) {
      startMusic();
    }
  };
  document.addEventListener("pointerdown", unlockIfNeeded, { capture: true });
  document.addEventListener("keydown", unlockIfNeeded, { capture: true });

  // Pause harp cleanly when user switches away from the browser tab; resume smoothly on return
  document.addEventListener("visibilitychange", () => {
    if (!ctx || !masterGain || !enabled) return;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(masterGain.gain.value, now);
    masterGain.gain.linearRampToValueAtTime(document.hidden ? 0.0 : 1.0, now + 0.25);
  });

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
        startMusic();
        playSandDigSound();
        return;
      }
      setEnabled(!enabled);
    });
  }

  updateToggleUI();

  // Pre-fetch audio buffers silently in background so first click plays with 0ms delay!
  if (enabled) {
    loadAudioAssets().then(() => {
      if (enabled && ctx && ctx.state === "running") {
        startHarpNode();
      }
    });
  }

  return {
    playDig: playSandDigSound,
    setEnabled,
    isEnabled: () => enabled
  };
}

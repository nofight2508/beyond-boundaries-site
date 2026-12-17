import { CATEGORIES, SPECIMENS, STUDENT_PORTFOLIOS, TEAM_DATA, PARTNER_LOGOS } from "./data.js?v=7";
import { initHeroTimeLapse } from "./timelapse.js?v=12";
import { getSupabase } from "./supabase-client.js?v=1";

const DIG_STRATA_PULSE_SVG = `<svg class="dig-svg ico-strata-pulse" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle class="sp-ring sp-ring-1" cx="16" cy="11.6" r="4.8" stroke="var(--beacon-ring, #b5492e)" stroke-width="1.4"/><circle class="sp-ring sp-ring-2" cx="16" cy="11.6" r="4.8" stroke="var(--beacon-halo, #d68524)" stroke-width="1.2"/><circle class="sp-halo" cx="16" cy="11.6" r="6.8" fill="var(--beacon-halo, #d68524)" opacity="0.52"/><g class="sp-core"><path d="M12.6 5.8C8.5 5.8 8.2 11.6 11.3 12.3M19.4 5.8C23.5 5.8 23.8 11.6 20.7 12.3" stroke="var(--beacon-core, #9e4b35)" stroke-width="1.6" stroke-linecap="round"/><path d="M11.8 3.2H20.2M13.1 3.2L13.6 6.2C10.5 7.5 10.1 11.8 11.9 15.0C12.9 16.5 14.3 17.2 16 17.2C17.7 17.2 19.1 16.5 20.1 15.0C21.9 11.8 21.5 7.5 18.4 6.2L18.9 3.2" stroke="var(--beacon-core, #9e4b35)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="11.8" r="2.5" fill="var(--beacon-core, #9e4b35)"/><circle cx="16" cy="11.8" r="1.2" fill="#ffffff" opacity="0.92"/></g><path class="strata-top" d="M5.2 20.4c3.2-1.7 6.9-2.1 10.8-.9 3.8 1.2 7.4.8 10.8-.9" stroke="var(--strata-1, #9e4b35)" stroke-width="2.1" stroke-linecap="round"/><path class="strata-mid" d="M5.2 23.9c3.4-1.3 7.1-1.5 10.8-.3 3.7 1.2 7.3 1 10.8-.6" stroke="var(--strata-2, #b5823c)" stroke-width="2.1" stroke-linecap="round"/><path class="strata-bot" d="M6.8 27.1c3.1-.9 6.2-1 9.2-.2 3 .8 6.1.7 9.2-.3" stroke="var(--strata-3, #857451)" stroke-width="2" stroke-linecap="round"/></svg>`;

const USER_MINIMAL_SVG = `<svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="7.6" r="4.2"></circle><path d="M4.2 20.5c0-4.2 3.4-7 7.8-7s7.8 2.8 7.8 7"></path></svg>`;

const HEART_OUTLINE_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`;

const HEART_FILLED_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`;

// =========================================================================
// Supabase Auth Session, Cloud Favourites & Local Classroom Keys
// =========================================================================
const CUSTOM_HS_KEY = "bb_cuhk_hotspots_v2";
const DELETED_HS_KEY = "bb_cuhk_deleted_hotspots_v2";
const PROF_NOTES_KEY = "bb_cuhk_prof_notes_v2";
const SPECIMEN_EDITS_KEY = "bb_cuhk_specimen_edits_v1";
const MESSAGES_KEY = "bb_cuhk_messages_v2";
const ETHICS_CONSENT_PREFIX = "bb_cuhk_ethics_v1:";
const PROFESSOR_PASSWORD = "chris";

let currentUser = null;
let cloudFavorites = [];

function mapSupabaseUser(sbUser) {
  if (!sbUser) return null;
  const meta = sbUser.user_metadata || {};
  const givenName = String(meta.given_name || "").trim();
  const surname = String(meta.surname || "").trim();
  const fullName = String(meta.full_name || [givenName, surname].filter(Boolean).join(" ") || "").trim();
  return {
    id: sbUser.id,
    email: sbUser.email || "",
    givenName,
    surname,
    name: fullName || sbUser.email || "CUHK Student",
    ethicsAccepted: Boolean(meta.ethics_accepted)
  };
}

function getEthicsConsentKey(user) {
  const ident = (user?.id || user?.email || "").trim().toLowerCase();
  return ident ? `${ETHICS_CONSENT_PREFIX}${ident}` : "";
}

function hasAcceptedHumanEthics() {
  const user = getCurrentUser();
  if (!user) return false;
  if (user.ethicsAccepted) return true;
  const key = getEthicsConsentKey(user);
  try {
    return Boolean(key && localStorage.getItem(key) === "1");
  } catch {
    return false;
  }
}

function recordHumanEthicsAccepted(user = getCurrentUser()) {
  if (!user) return;
  user.ethicsAccepted = true;
  const key = getEthicsConsentKey(user);
  if (key) {
    try {
      localStorage.setItem(key, "1");
    } catch {
      // ignore storage errors
    }
  }
  // Best-effort sync to Supabase user metadata so consent persists across devices
  getSupabase()
    .then((sb) =>
      sb.auth.updateUser({
        data: {
          ethics_accepted: true,
          ethics_accepted_at: new Date().toISOString()
        }
      })
    )
    .catch(() => {});
}

function getCurrentUser() {
  return currentUser;
}

function extractLatinWords(str) {
  if (!str) return [];
  return String(str)
    .trim()
    .split(/[\s\-_.'’]+/)
    .map((part) => part.replace(/[^A-Za-z]/g, ""))
    .filter(Boolean);
}

function getUserInitials(user) {
  if (!user) return "";
  const givenWords = extractLatinWords(user.givenName || "");
  const surnameWords = extractLatinWords(user.surname || "");

  // Rule:
  // - If given name has 2+ words (e.g. "Chun Fai" + "Loo"), show first letter of each of the 2 given-name words ("CF"), excluding surname.
  // - If given name has 1 word (e.g. "Alex" + "Wong"), show first letter of given name + first letter of surname ("AW").
  if (givenWords.length >= 2) {
    return (givenWords[0][0] + givenWords[1][0]).toUpperCase();
  }
  if (givenWords.length === 1) {
    if (surnameWords.length >= 1) {
      return (givenWords[0][0] + surnameWords[0][0]).toUpperCase();
    }
    return givenWords[0].slice(0, 2).toUpperCase();
  }

  // Fallback for legacy single-field full name (Western order: "Alex Wong" -> "AW", "Chun Fai Loo" -> "CF")
  const nameWords = extractLatinWords(user.name || "");
  if (nameWords.length >= 2) {
    return (nameWords[0][0] + nameWords[1][0]).toUpperCase();
  }
  if (nameWords.length === 1) {
    return nameWords[0].slice(0, 2).toUpperCase();
  }

  // Last fallback: email prefix
  const emailPrefix = String(user.email || "").split("@")[0];
  const emailWords = extractLatinWords(emailPrefix);
  if (emailWords.length >= 2) {
    return (emailWords[0][0] + emailWords[1][0]).toUpperCase();
  }
  if (emailWords.length === 1) {
    return emailWords[0].slice(0, 2).toUpperCase();
  }
  return "ME";
}

async function syncFavoritesFromCloud(userId) {
  if (!userId) {
    cloudFavorites = [];
    renderAuthUI();
    updateSpecimenFavoriteBtn();
    return;
  }
  try {
    const sb = await getSupabase();
    const { data, error } = await sb
      .from("student_favorites")
      .select("specimen_id")
      .order("created_at", { ascending: false });
    if (!error && Array.isArray(data)) {
      cloudFavorites = data.map((row) => row.specimen_id);
      renderAuthUI();
      updateSpecimenFavoriteBtn();
      if (document.getElementById("favorites-modal")?.classList.contains("open")) {
        renderFavoritesModalList();
      }
      // Refresh visible category heart buttons
      document.querySelectorAll("[data-fav-specimen]").forEach((cb) => {
        const spId = cb.getAttribute("data-fav-specimen");
        const fav = cloudFavorites.includes(spId);
        cb.classList.toggle("is-fav", fav);
        cb.setAttribute("aria-pressed", fav ? "true" : "false");
        cb.innerHTML = fav ? HEART_FILLED_SVG : HEART_OUTLINE_SVG;
      });
    }
  } catch (err) {
    console.warn("Cloud favourites sync skipped:", err);
  }
}

function applyAuthUser(user, triggerRoute = true) {
  const prevId = currentUser?.id || null;
  currentUser = user;
  if (!user) {
    cloudFavorites = [];
  }
  renderAuthUI();
  updateSpecimenFavoriteBtn();
  if (triggerRoute && prevId !== (user?.id || null)) {
    handleRoute();
  }
  if (user?.id && prevId !== user.id) {
    syncFavoritesFromCloud(user.id);
  }
}

async function initSupabaseAuth() {
  try {
    const sb = await getSupabase();
    const { data } = await sb.auth.getSession();
    const initialUser = mapSupabaseUser(data?.session?.user);
    if (initialUser) {
      applyAuthUser(initialUser, true);
    }

    sb.auth.onAuthStateChange((event, session) => {
      const nextUser = mapSupabaseUser(session?.user);
      if (event === "PASSWORD_RECOVERY") {
        applyAuthUser(nextUser, false);
        openAuthModal("recovery");
        return;
      }
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        applyAuthUser(nextUser, true);
        if (pendingAfterAuth && nextUser) {
          const cb = pendingAfterAuth;
          pendingAfterAuth = null;
          cb();
        }
      } else if (event === "SIGNED_OUT") {
        applyAuthUser(null, true);
      }
    });
  } catch (err) {
    console.warn("Supabase auth init delayed:", err);
  }
}

function getUserFavorites() {
  if (!currentUser) return [];
  return cloudFavorites;
}

function isSpecimenFavorited(specimenId) {
  return cloudFavorites.includes(specimenId);
}

function toggleSpecimenFavorite(specimenId) {
  const user = getCurrentUser();
  if (!user || !user.id || !specimenId) return false;
  const idx = cloudFavorites.indexOf(specimenId);
  let nowFav;
  if (idx >= 0) {
    cloudFavorites = cloudFavorites.filter((id) => id !== specimenId);
    nowFav = false;
  } else {
    cloudFavorites = [specimenId, ...cloudFavorites];
    nowFav = true;
  }
  renderAuthUI();
  updateSpecimenFavoriteBtn();
  if (document.getElementById("favorites-modal")?.classList.contains("open")) {
    renderFavoritesModalList();
  }

  // Persist asynchronously to Supabase Postgres (RLS protected per user_id)
  (async () => {
    try {
      const sb = await getSupabase();
      if (nowFav) {
        await sb.from("student_favorites").insert({ user_id: user.id, specimen_id: specimenId });
      } else {
        await sb.from("student_favorites").delete().eq("user_id", user.id).eq("specimen_id", specimenId);
      }
    } catch (err) {
      console.error("Failed to sync favourite to cloud:", err);
    }
  })();

  return nowFav;
}

function updateSpecimenFavoriteBtn() {
  const btn = document.getElementById("btn-fav-specimen");
  if (!btn) return;
  const user = getCurrentUser();
  if (!user || !activeSpecimen) {
    btn.style.display = "none";
    return;
  }
  const fav = isSpecimenFavorited(activeSpecimen.id);
  btn.style.display = "inline-flex";
  btn.classList.toggle("is-fav", fav);
  btn.setAttribute("aria-pressed", fav ? "true" : "false");
  btn.setAttribute("title", fav ? "Remove from My Favourites" : "Add to My Favourites");
  btn.innerHTML = `${fav ? HEART_FILLED_SVG : HEART_OUTLINE_SVG}<span>${fav ? "Saved" : "Favourite"}</span>`;
}

function getCustomHotspots(specimenId) {
  const all = JSON.parse(localStorage.getItem(CUSTOM_HS_KEY) || "{}");
  return all[specimenId] || [];
}

function saveCustomHotspot(specimenId, hotspot) {
  const all = JSON.parse(localStorage.getItem(CUSTOM_HS_KEY) || "{}");
  if (!all[specimenId]) all[specimenId] = [];
  all[specimenId].push(hotspot);
  localStorage.setItem(CUSTOM_HS_KEY, JSON.stringify(all));
}

function getDeletedHotspotIds(specimenId) {
  const all = JSON.parse(localStorage.getItem(DELETED_HS_KEY) || "{}");
  return all[specimenId] || [];
}

function getActiveBaseHotspots(specimen) {
  const deleted = new Set(getDeletedHotspotIds(specimen.id));
  return (specimen.hotspots || []).filter((h) => !deleted.has(h.id));
}

function deleteHotspotById(specimenId, hotspotId) {
  // Remove if it's a custom hotspot
  const customAll = JSON.parse(localStorage.getItem(CUSTOM_HS_KEY) || "{}");
  if (customAll[specimenId]) {
    customAll[specimenId] = customAll[specimenId].filter((h) => h.id !== hotspotId);
    localStorage.setItem(CUSTOM_HS_KEY, JSON.stringify(customAll));
  }
  // Also record in deleted list in case it's a built-in hotspot
  const delAll = JSON.parse(localStorage.getItem(DELETED_HS_KEY) || "{}");
  if (!delAll[specimenId]) delAll[specimenId] = [];
  if (!delAll[specimenId].includes(hotspotId)) {
    delAll[specimenId].push(hotspotId);
    localStorage.setItem(DELETED_HS_KEY, JSON.stringify(delAll));
  }
}

function getProfessorNote(specimen) {
  const saved = JSON.parse(localStorage.getItem(PROF_NOTES_KEY) || "{}");
  return saved[specimen.id] !== undefined ? saved[specimen.id] : specimen.professorDefaultNote || "";
}

function saveProfessorNote(specimenId, text) {
  const saved = JSON.parse(localStorage.getItem(PROF_NOTES_KEY) || "{}");
  saved[specimenId] = text;
  localStorage.setItem(PROF_NOTES_KEY, JSON.stringify(saved));
}

function formatRichInline(raw) {
  if (!raw) return "";
  // Allow safe <em>...</em> or *...* for italicizing Latin species names
  const withPlaceholders = String(raw)
    .replace(/<em>(.*?)<\/em>/gi, "\u0000EM_START\u0000$1\u0000EM_END\u0000")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\u0000EM_START\u0000(.*?)\u0000EM_END\u0000/g, "<em>$1</em>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return withPlaceholders;
}

function htmlToEditableText(str) {
  if (!str) return "";
  return String(str).replace(/<em>(.*?)<\/em>/gi, "*$1*");
}

function getAllSpecimenOverrides() {
  try {
    return JSON.parse(localStorage.getItem(SPECIMEN_EDITS_KEY) || "{}");
  } catch {
    return {};
  }
}

function getSpecimenData(baseSp) {
  if (!baseSp) return null;
  const overrides = getAllSpecimenOverrides()[baseSp.id];
  if (!overrides) return baseSp;
  return {
    ...baseSp,
    ...overrides,
    titleHtml: formatRichInline(overrides.title !== undefined ? overrides.title : baseSp.titleHtml || baseSp.title),
    summaryHtml: formatRichInline(overrides.summary !== undefined ? overrides.summary : baseSp.summaryHtml || baseSp.summary),
    speciesHtml: overrides.species ? formatRichInline(overrides.species) : ""
  };
}

function saveSpecimenOverride(specimenId, fields) {
  const all = getAllSpecimenOverrides();
  all[specimenId] = fields;
  localStorage.setItem(SPECIMEN_EDITS_KEY, JSON.stringify(all));
}

function resetSpecimenOverride(specimenId) {
  const all = getAllSpecimenOverrides();
  delete all[specimenId];
  localStorage.setItem(SPECIMEN_EDITS_KEY, JSON.stringify(all));
}

// =========================================================================
// App State & Three.js Viewer
// =========================================================================
let activeSpecimen = null;
let loadedSpecimenId = null;
let profUnlocked = false;
let currentPopupHotspot = null;
let pendingHotspotPick = null;
let authMode = "signin";
let pendingAfterAuth = null;

let viewer = null;
let viewerPromise = null;

async function ensureViewer() {
  if (viewer) return viewer;
  if (!viewerPromise) {
    viewerPromise = import("./viewer.js?v=13").then(({ ArchaeologyViewer }) => {
      viewer = new ArchaeologyViewer({
        canvasWrap: document.getElementById("three-canvas-wrap"),
        hotspotLayer: document.getElementById("hotspot-layer"),
        onHotspotSelect: (hs) => showHotspotPopup(hs),
        onHotspotHover: (hs) => showHotspotPopup(hs),
        onNewHotspotPicked: (pick) => {
          pendingHotspotPick = pick;
          openHotspotModal();
        },
        onMeasureUpdate: (info) => updateCaliperReadout(info),
        onModelLoaded: ({ size, unit, autoBrightness }) => {
          updateRulerDimensions(size, unit);
          if (viewer && viewer.autoBrightnessEnabled && typeof autoBrightness === "number") {
            syncBrightnessUI(autoBrightness, true);
          }
        },
        onAutoSpinChange: (spinning) => syncAutoSpinButton(spinning)
      });
      return viewer;
    }).catch((err) => {
      viewerPromise = null;
      throw err;
    });
  }
  return viewerPromise;
}

function syncAutoSpinButton(spinning) {
  const btn = document.getElementById("btn-auto-spin");
  if (!btn) return;
  btn.classList.toggle("active", Boolean(spinning));
  btn.textContent = spinning ? "Spin: ON" : "Spin: OFF";
}

// =========================================================================
// Hybrid Router: Continuous Flow (Home -> Digital Archives -> Team -> Contact)
// + Dedicated Sub-Views for Individual Categories & 3D Specimen Lab
// =========================================================================
let isFlowMode = true;

function highlightTopNav(topCatKey) {
  document.querySelectorAll(".cat-nav-btn").forEach((a) => {
    a.classList.toggle("active", a.getAttribute("data-topcat") === topCatKey);
  });
}

function showContinuousFlow(targetSectionId = null, navKey = "home", smooth = true) {
  const wasFlow = isFlowMode;
  isFlowMode = true;

  // Render all flow sections so continuous scrolling always has fresh content
  renderCategoryCards("models-hub-grid", "", true);
  renderPortfolios("models-portfolio-grid");
  renderTeamPage();

  document.querySelectorAll(".view-panel").forEach((el) => {
    el.classList.toggle("active", el.classList.contains("flow-section"));
  });
  highlightTopNav(navKey);

  requestAnimationFrame(() => {
    if (!targetSectionId || targetSectionId === "view-home") {
      window.scrollTo({ top: 0, behavior: smooth && wasFlow ? "smooth" : "instant" });
    } else {
      const target = document.getElementById(targetSectionId);
      if (target) {
        target.scrollIntoView({ behavior: smooth && wasFlow ? "smooth" : "instant", block: "start" });
      }
    }
  });
}

function setActiveSubView(viewId, topCatKey) {
  isFlowMode = false;
  document.querySelectorAll(".view-panel").forEach((el) => {
    el.classList.toggle("active", el.id === viewId);
  });
  highlightTopNav(topCatKey);

  if (window.innerWidth <= 820) {
    requestAnimationFrame(() => {
      const panel = document.getElementById(viewId);
      const target = panel?.querySelector(".clm-area") || panel;
      if (target) {
        const stickyLogoH = 58;
        const targetTop = Math.max(0, target.getBoundingClientRect().top + window.scrollY - stickyLogoH - 6);
        window.scrollTo({ top: targetTop, behavior: "instant" });
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    });
  } else if (viewId === "view-category") {
    requestAnimationFrame(() => {
      const grid =
        document.querySelector("#cat-content-area .specimen-grid") ||
        document.getElementById("cat-content-area");
      if (grid) {
        // Position the 4-column specimen grid cleanly right below the compact sticky header
        const compactHeaderOffset = 142;
        const targetTop = Math.max(44, grid.getBoundingClientRect().top + window.scrollY - compactHeaderOffset);
        window.scrollTo({ top: targetTop, behavior: "instant" });
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    });
  } else {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

function handleRoute() {
  const hash = window.location.hash || "#/";
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);

  if (parts[0] !== "compare") {
    disposeCompareViewers();
  }

  if (parts.length === 0) {
    showContinuousFlow("view-home", "home", true);
    renderCompareTray();
    return;
  }

  if (parts[0] === "models") {
    showContinuousFlow("view-models", "models", true);
    renderCompareTray();
    return;
  }

  if (parts[0] === "compare") {
    setActiveSubView("view-compare", "models");
    openComparePage();
    renderCompareTray();
    return;
  }

  if (parts[0] === "portfolios") {
    showContinuousFlow("section-student-portfolios", "models", true);
    renderCompareTray();
    return;
  }

  if (parts[0] === "team") {
    showContinuousFlow("view-team", "team", true);
    renderCompareTray();
    return;
  }

  if (parts[0] === "contact") {
    showContinuousFlow("view-contact", "contact", true);
    renderCompareTray();
    return;
  }

  if (parts[0] === "category" && parts[1]) {
    renderCategoryPage(parts[1]);
    setActiveSubView("view-category", "models");
    renderCompareTray();
    return;
  }

  if (parts[0] === "specimen" && parts[1]) {
    const baseSp = SPECIMENS.find((s) => s.id === parts[1]);
    if (!baseSp) {
      window.location.hash = "#/models";
      return;
    }
    setActiveSubView("view-specimen", "models");
    openSpecimenPage(getSpecimenData(baseSp));
    renderCompareTray();
    return;
  }

  showContinuousFlow("view-home", "home", true);
  renderCompareTray();
}

window.addEventListener("hashchange", handleRoute);

// Ensure clicking a nav button scrolls smoothly even if the hash is already active
function bindNavSmoothScroll() {
  const routeMap = {
    "#/": ["view-home", "home"],
    "#/models": ["view-models", "models"],
    "#/portfolios": ["section-student-portfolios", "models"],
    "#/team": ["view-team", "team"],
    "#/contact": ["view-contact", "contact"]
  };
  document.querySelectorAll(".cat-nav-btn, .footer-nav-list a, .brand-link").forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (routeMap[href] && window.location.hash === href) {
        e.preventDefault();
        const [secId, key] = routeMap[href];
        showContinuousFlow(secId, key, true);
      }
    });
  });
}

// =========================================================================
// 4-Column 21_21 Category Buttons Renderer (Digital Archives Hub & Sub-Nav)
// =========================================================================
function renderCategoryCards(targetId, activeSlug = "", withImages = false) {
  const container = document.getElementById(targetId);
  if (!container) return;
  container.innerHTML = CATEGORIES.map((cat, idx) => {
    const isActive = cat.slug === activeSlug;
    if (withImages && cat.image) {
      return `
        <div class="cat-bar-21-cell">
          <a href="#/category/${cat.slug}" class="cat-btn-21 has-image reveal-stagger ${isActive ? "active" : ""}" style="animation-delay:${idx * 65}ms;">
            <span class="cat-btn-21-img-wrap">
              <img src="${cat.image}" alt="${cat.name}" class="cat-btn-21-img" />
            </span>
            <span class="cat-btn-21-label">
              <span class="cat-btn-21-title">${cat.name}</span>
            </span>
          </a>
        </div>
      `;
    }
    return `
      <div class="cat-bar-21-cell">
        <a href="#/category/${cat.slug}" class="cat-btn-21 ${isActive ? "active" : ""}">
          <span class="cat-btn-21-title">${cat.name}</span>
        </a>
      </div>
    `;
  }).join("");

  if (withImages) {
    container.querySelectorAll(".cat-btn-21.has-image").forEach((card) => attachCardTilt(card));
  }
}

function renderPartnerMarquee() {
  const track = document.getElementById("partner-marquee-track");
  // Repeat 4 logos 4x inside each group (16 logos per half = 32 logos total)
  // so even ultra-wide displays stay 100% filled with ZERO seam or gap!
  const repeated = [...PARTNER_LOGOS, ...PARTNER_LOGOS, ...PARTNER_LOGOS, ...PARTNER_LOGOS];
  const buildGroup = () => `
    <div class="marquee-group">
      ${repeated
        .map(
          (logo) => `
        <div class="partner-logo-only" title="${logo.name}">
          <img src="${logo.src}" alt="${logo.name}" />
        </div>
      `
        )
        .join("")}
    </div>
  `;
  track.innerHTML = buildGroup() + buildGroup();
}

// =========================================================================
// Dedicated Category Pages (Scalable Catalogue + Human Bones Student Gate)
// =========================================================================
function renderCategoryPage(slug) {
  const cat = CATEGORIES.find((c) => c.slug === slug) || CATEGORIES[0];
  document.getElementById("cat-breadcrumb").innerHTML = `
    <a href="#/">Information</a> <span>&gt;</span>
    <a href="#/models">Digital Archives</a> <span>&gt;</span>
    <span>${cat.name}</span>
  `;

  renderCategoryCards("cat-subnav", cat.slug);

  document.getElementById("cat-title").textContent = cat.name.toUpperCase();
  const catDescEl = document.getElementById("cat-desc");
  const hideRestrictedDesc = Boolean(cat.restricted && getCurrentUser());
  catDescEl.textContent = hideRestrictedDesc ? "" : cat.description;
  catDescEl.style.display = hideRestrictedDesc ? "none" : "";

  const contentArea = document.getElementById("cat-content-area");

  if (cat.restricted && !getCurrentUser()) {
    contentArea.innerHTML = buildStudentGateHTML(
      "Human Bones Collection — Registered Student Access Required",
      "In accordance with bioarchaeological ethics and university teaching protocols, the Human Bones 3D osteological collection is restricted to registered students. Please sign in or create a student account using your email and password to browse this category."
    );
    bindInlineGateButtons(contentArea);
    return;
  }

  if (cat.restricted && !hasAcceptedHumanEthics()) {
    contentArea.innerHTML = buildEthicsConsentGateHTML(
      "Human Bones Collection — Teaching Ethics & Terms of Use"
    );
    bindEthicsConsentGate(contentArea, () => renderCategoryPage(slug));
    return;
  }

  const items = SPECIMENS.filter((s) => s.categorySlug === cat.slug).map((s) => getSpecimenData(s));
  const sites = [...new Set(items.map((i) => i.site))];

  contentArea.innerHTML = `
    <div class="catalogue-toolbar">
      <div class="catalogue-search">
        <input type="search" id="cat-search-input" class="arch-input" style="min-width:240px;" placeholder="Search specimen, sample no., site..." />
        <select id="cat-site-filter" class="arch-select">
          <option value="all">All Sites (${sites.length})</option>
          ${sites.map((st) => `<option value="${st}">${st}</option>`).join("")}
        </select>
      </div>
      <div style="font-size:12px; color:var(--ink-gray);" id="cat-count-label">
        Showing ${items.length} of ${items.length} 3D model${items.length === 1 ? "" : "s"}
      </div>
    </div>
    <div class="specimen-grid" id="cat-specimen-grid"></div>
  `;

  const renderGrid = () => {
    const q = (document.getElementById("cat-search-input").value || "").trim().toLowerCase();
    const siteVal = document.getElementById("cat-site-filter").value;
    const filtered = items.filter((sp) => {
      const matchSite = siteVal === "all" || sp.site === siteVal;
      const hay = `${sp.title} ${sp.sampleNo} ${sp.site} ${sp.period} ${sp.material} ${sp.scannedBy}`.toLowerCase();
      return matchSite && (!q || hay.includes(q));
    });

    document.getElementById("cat-count-label").textContent = `Showing ${filtered.length} of ${items.length} 3D model${items.length === 1 ? "" : "s"}`;

    const grid = document.getElementById("cat-specimen-grid");
    if (!filtered.length) {
      grid.innerHTML = `<p style="color:var(--ink-gray); font-size:14px;">No specimens match your current filter.</p>`;
      return;
    }

    grid.innerHTML = filtered
      .map((sp) => {
        const dimText =
          sp.unit === "m"
            ? `${sp.dimsMeters.x.toFixed(1)} × ${sp.dimsMeters.y.toFixed(1)} m`
            : `${(sp.dimsMeters.x * 100).toFixed(1)} × ${(sp.dimsMeters.y * 100).toFixed(1)} cm`;
        const signedIn = Boolean(getCurrentUser());
        const fav = signedIn && isSpecimenFavorited(sp.id);
        const compared = isSpecimenCompared(sp.id);
      return `
        <article class="specimen-card dig-card" data-go-specimen="${sp.id}" aria-expanded="false">
          <div class="specimen-card-visual">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:11px; font-weight:600;">
              <span style="color:var(--key-blue);">${sp.sampleNo}</span>
              <div style="display:flex; align-items:center; gap:5px;">
                <span style="color:var(--ink-gray);">3D GLB · ${dimText}</span>
                <button type="button" class="card-compare-btn ${compared ? "is-compared" : ""}" data-compare-specimen="${sp.id}" aria-pressed="${compared ? "true" : "false"}" title="${compared ? "Remove from 3D comparison" : "Add to 3D comparison (up to 3)"}">${compared ? "✓ Compare" : "+ Compare"}</button>
                ${
                  signedIn
                    ? `<button type="button" class="card-fav-btn ${fav ? "is-fav" : ""}" data-fav-specimen="${sp.id}" aria-pressed="${fav ? "true" : "false"}" title="${fav ? "Remove from My Favourites" : "Add to My Favourites"}" aria-label="${fav ? "Remove from favourites" : "Add to favourites"}">${fav ? HEART_FILLED_SVG : HEART_OUTLINE_SVG}</button>`
                    : ""
                }
              </div>
            </div>
            <div class="specimen-thumb-wrap">
              <img src="${sp.thumbnail}" alt="${sp.title}" class="specimen-thumb-img" />
            </div>
            <div style="font-size:11px; color:var(--ink-gray); text-align:center;">${sp.site} · ${sp.period}</div>
          </div>
          <div class="specimen-card-body">
            <div class="dig-head">
              <div class="dig-head-text">
                <h3 style="margin:0 0 4px;">${sp.titleHtml || sp.title}</h3>
                <div class="card-affil" style="margin-bottom:0;">${sp.element || sp.material} · ${sp.site}</div>
              </div>
              <button type="button" class="dig-circle-btn" aria-label="Dig to reveal specimen details" title="Hover to dig & read details">${DIG_STRATA_PULSE_SVG}</button>
            </div>
            <div class="dig-body">
              <div class="dig-body-inner">
                <p style="margin:0 0 12px;">${sp.summaryHtml || sp.summary}</p>
                <div class="specimen-card-meta">
                  <span>${sp.element || sp.material}</span>
                  <span style="color:var(--key-blue); font-weight:600;">Inspect 3D &gt;&gt;</span>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
      })
      .join("");

    grid.querySelectorAll("[data-go-specimen]").forEach((card, idx) => {
      card.classList.add("reveal-stagger");
      card.style.animationDelay = `${idx * 65}ms`;
      attachCardTilt(card);
      card.addEventListener("click", (e) => {
        if (e.target.closest(".dig-circle-btn") || e.target.closest(".card-fav-btn") || e.target.closest(".card-compare-btn")) return;
        window.location.hash = `#/specimen/${card.getAttribute("data-go-specimen")}`;
      });
    });
    grid.querySelectorAll("[data-compare-specimen]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        const id = btn.getAttribute("data-compare-specimen");
        toggleCompareSpecimen(id);
        syncCompareCardButtons();
      });
    });
    grid.querySelectorAll("[data-fav-specimen]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        const id = btn.getAttribute("data-fav-specimen");
        const nowFav = toggleSpecimenFavorite(id);
        btn.classList.toggle("is-fav", nowFav);
        btn.setAttribute("aria-pressed", nowFav ? "true" : "false");
        btn.setAttribute("title", nowFav ? "Remove from My Favourites" : "Add to My Favourites");
        btn.innerHTML = nowFav ? HEART_FILLED_SVG : HEART_OUTLINE_SVG;
      });
    });
    bindDigCards(grid);
    rebuildCompareRowSlots(grid);
    renderCompareTray();
  };

  document.getElementById("cat-search-input").addEventListener("input", renderGrid);
  document.getElementById("cat-site-filter").addEventListener("change", renderGrid);
  renderGrid();
}

function buildStudentGateHTML(title, body) {
  return `
    <div class="restricted-gate">
      <span class="restricted-badge">Registered Students Only</span>
      <h3>${title}</h3>
      <p>${body}</p>
      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        <button class="btn btn-primary" data-gate-signin>Student Sign In</button>
        <button class="btn" data-gate-register>Register Student Account</button>
      </div>
    </div>
  `;
}

function buildEthicsConsentGateHTML(title) {
  return `
    <div class="restricted-gate ethics-gate">
      <span class="restricted-badge">Bioarchaeological Ethics &amp; Terms of Use</span>
      <h3>${title}</h3>
      <p>Before viewing human osteological 3D specimens for the first time, please review and agree to the CUHK Anthropology teaching ethics protocol:</p>
      <ul class="ethics-terms-list">
        <li><strong>Classroom Learning Only:</strong> All human osteological 3D models are provided strictly for registered CUHK coursework and educational study.</li>
        <li><strong>No Screenshots or Redistribution:</strong> Taking screenshots, screen recordings, or sharing images of human remains outside class is strictly prohibited.</li>
        <li><strong>No File Extraction or Downloading:</strong> Attempting to extract, scrape, or download 3D model files or textures from this archive is strictly prohibited.</li>
      </ul>
      <div class="ethics-consent-box">
        <label class="ethics-check-label">
          <input type="checkbox" data-ethics-checkbox />
          <span>I have read and agree to abide by the <strong>Teaching Ethics &amp; Terms of Use</strong> above (for classroom learning only; no screenshots, redistribution, or file extraction).</span>
        </label>
      </div>
      <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
        <button type="button" class="btn btn-primary" data-ethics-accept disabled>Agree &amp; Enter Human Bones Collection</button>
      </div>
    </div>
  `;
}

function bindEthicsConsentGate(container, onAccepted) {
  const cb = container.querySelector("[data-ethics-checkbox]");
  const btn = container.querySelector("[data-ethics-accept]");
  if (!cb || !btn) return;
  cb.addEventListener("change", () => {
    btn.disabled = !cb.checked;
  });
  btn.addEventListener("click", () => {
    if (!cb.checked) return;
    recordHumanEthicsAccepted();
    onAccepted?.();
  });
}

function bindInlineGateButtons(container) {
  container.querySelector("[data-gate-signin]")?.addEventListener("click", () => openAuthModal("signin"));
  container.querySelector("[data-gate-register]")?.addEventListener("click", () => openAuthModal("register"));
}

// =========================================================================
// Specimen 3D Teaching Lab Page
// =========================================================================
function renderSpecimenMetadataUI(sp) {
  document.getElementById("spec-breadcrumb").innerHTML = `
    <a href="#/">Home</a> <span>&gt;</span>
    <a href="#/models">Digital Archives</a> <span>&gt;</span>
    <a href="#/category/${sp.categorySlug}">${sp.category}</a> <span>&gt;</span>
    <span>${sp.sampleNo}</span>
  `;
  document.getElementById("stage-sample-id").textContent = `${sp.category} · ${sp.sampleNo}`;
  document.getElementById("stage-title").innerHTML = sp.titleHtml || sp.title;
  document.getElementById("side-category").textContent = `${sp.category} · ${sp.sampleNo}`;
  document.getElementById("side-title").innerHTML = sp.titleHtml || sp.title;
  document.getElementById("side-summary").innerHTML = sp.summaryHtml || sp.summary;

  if (sp.speciesHtml) {
    document.getElementById("side-meta-table").innerHTML = `
      <tr><th>Sample no</th><td>${sp.sampleNo}</td></tr>
      <tr><th>Site</th><td>${sp.site}</td></tr>
      <tr><th>Period</th><td>${sp.period}</td></tr>
      <tr><th>Species</th><td>${sp.speciesHtml}</td></tr>
      <tr><th>Element</th><td>${sp.element || sp.objectType}</td></tr>
      ${sp.material ? `<tr><th>Material</th><td>${sp.material}</td></tr>` : ""}
      <tr><th>Scanned By</th><td>${sp.scannedBy}</td></tr>
    `;
  } else {
    document.getElementById("side-meta-table").innerHTML = `
      <tr><th>Sample No.</th><td>${sp.sampleNo}</td></tr>
      <tr><th>Site</th><td>${sp.site}</td></tr>
      <tr><th>Period</th><td>${sp.period}</td></tr>
      <tr><th>Type</th><td>${sp.element || sp.objectType}</td></tr>
      <tr><th>Material</th><td>${sp.material}</td></tr>
      <tr><th>Scanned By</th><td>${sp.scannedBy}</td></tr>
    `;
  }
}

async function openSpecimenPage(sp) {
  activeSpecimen = sp;
  renderSpecimenMetadataUI(sp);

  const gateWrap = document.getElementById("specimen-gate-container");
  const workspace = document.getElementById("specimen-workspace");

  if (sp.restricted && !getCurrentUser()) {
    workspace.style.display = "none";
    gateWrap.style.display = "block";
    gateWrap.innerHTML = buildStudentGateHTML(
      `${sp.title} — Restricted Access`,
      "This Human Bones specimen is restricted to registered students. Sign in or register an account to inspect the 3D osteological model."
    );
    bindInlineGateButtons(gateWrap);
    return;
  }

  if (sp.restricted && !hasAcceptedHumanEthics()) {
    workspace.style.display = "none";
    gateWrap.style.display = "block";
    gateWrap.innerHTML = buildEthicsConsentGateHTML(
      `${sp.title} — Teaching Ethics & Terms of Use`
    );
    bindEthicsConsentGate(gateWrap, () => openSpecimenPage(sp));
    return;
  }

  gateWrap.style.display = "none";
  workspace.style.display = "grid";

  updateSpecimenFavoriteBtn();
  updateSpecimenCompareBtn();
  renderProfessorNotesBox();
  hideHotspotPopup();

  const loadingEl = document.getElementById("viewer-loading");
  document.getElementById("viewer-loading-text").textContent = `Loading ${sp.title}...`;
  loadingEl.classList.remove("hidden");

  try {
    await ensureViewer();
  } catch (err) {
    console.error("3D engine load error:", err);
    document.getElementById("viewer-loading-text").textContent = "Failed to load 3D engine. Please refresh and try again.";
    return;
  }

  applyDefaultViewerSettings(sp);
  setInteractionMode("orbit");
  requestAnimationFrame(() => viewer.resize());

  if (loadedSpecimenId === sp.id) {
    renderSidebarHotspots();
    loadingEl.classList.add("hidden");
    return;
  }

  try {
    const customHs = getCustomHotspots(sp.id);
    const activeBaseSp = { ...sp, hotspots: getActiveBaseHotspots(sp) };
    await viewer.loadSpecimen(activeBaseSp, customHs);
    loadedSpecimenId = sp.id;
    viewer.resize();
    renderSidebarHotspots();
  } catch (err) {
    document.getElementById("viewer-loading-text").textContent = "Failed to load 3D model.";
    return;
  }
  loadingEl.classList.add("hidden");
}

function syncBrightnessUI(brightnessRatio, isAuto) {
  const pct = Math.round(brightnessRatio * 100);
  const bSlider = document.getElementById("brightness-slider");
  const bVal = document.getElementById("brightness-val");
  const autoBtn = document.getElementById("btn-auto-brightness");
  if (bSlider) bSlider.value = String(pct);
  if (bVal) bVal.textContent = `${pct}%`;
  if (autoBtn) {
    autoBtn.classList.toggle("active", Boolean(isAuto));
    autoBtn.setAttribute("aria-pressed", isAuto ? "true" : "false");
  }
}

function applyDefaultViewerSettings(sp = activeSpecimen) {
  if (!viewer) return;
  // Default for every 3D model: Textured, Auto Brightness ON, all other toggles OFF
  // Archaeological Features/Sites default to "studio" lighting; other categories default to "all-lit"
  viewer.setSurfaceMode("textured");
  document.querySelectorAll("[data-surface]").forEach((b) => {
    b.classList.toggle("active", b.getAttribute("data-surface") === "textured");
  });

  const defaultLight = sp && sp.categorySlug === "features" ? "studio" : "all-lit";
  viewer.setLightingPreset(defaultLight);
  syncLightingButtons(defaultLight);

  const initialBrightness = viewer.setAutoBrightness(true);
  syncBrightnessUI(initialBrightness, true);

  viewer.setRulerVisible(false);
  const rulerBtn = document.getElementById("btn-toggle-ruler");
  if (rulerBtn) {
    rulerBtn.classList.remove("active");
    rulerBtn.textContent = "Ruler: OFF";
  }
  const rulerReadout = document.getElementById("ruler-readout");
  if (rulerReadout) rulerReadout.classList.remove("visible");

  viewer.setHotspotsVisible(false);
  const hsBtn = document.getElementById("btn-toggle-hotspots");
  if (hsBtn) {
    hsBtn.classList.remove("active");
    hsBtn.textContent = "Annotations: OFF";
  }

  viewer.clearMeasure();
  viewer.setPanMode(false);
  syncPanButton(false);
  viewer.setAutoSpin(true);
  syncAutoSpinButton(true);
  const shell = document.getElementById("viewer-stage-shell");
  if (shell) shell.classList.remove("dark-stage");
  const themeBtn = document.getElementById("btn-stage-theme");
  if (themeBtn) themeBtn.classList.remove("active");
}

// =========================================================================
// Teaching Notes (Password-Protected & Editable + Professor-Only Add Hotspot)
// =========================================================================
function renderProfessorNotesBox() {
  const box = document.getElementById("prof-notes-box");
  if (!activeSpecimen) return;

  if (!profUnlocked) {
    box.innerHTML = `
      <div class="prof-notes-head">
        <span>Teaching Notes</span>
        <span style="color:var(--notice-orange);">Locked</span>
      </div>
      <p style="font-size:12px; color:var(--ink-gray); margin:0 0 10px;">
        Enter the professor password to edit teaching notes, model details, and 3D annotations.
      </p>
      <form id="prof-unlock-form" style="display:flex; gap:6px; flex-wrap:wrap;">
        <input type="password" id="prof-pass-input" class="arch-input" style="flex:1; min-width:130px; padding:6px 9px; font-size:12px;" placeholder="Professor password" required />
        <button type="submit" class="btn btn-primary btn-sm">Unlock</button>
      </form>
      <div id="prof-pass-error" style="color:#cc0000; font-size:12px; margin-top:4px; display:none;">
        Incorrect password.
      </div>
    `;

    document.getElementById("prof-unlock-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (document.getElementById("prof-pass-input").value.trim() === PROFESSOR_PASSWORD) {
        profUnlocked = true;
        renderProfessorNotesBox();
        renderSidebarHotspots();
        updatePopupDeleteButton();
      } else {
        document.getElementById("prof-pass-error").style.display = "block";
      }
    });
  } else {
    const isAddingHs = viewer?.interactionMode === "add-hotspot";
    box.innerHTML = `
      <div class="prof-notes-head">
        <span style="color:var(--key-blue);">Teaching Notes</span>
        <button type="button" class="btn btn-gray btn-sm" id="btn-lock-prof" style="padding:3px 8px; font-size:11px;">Lock</button>
      </div>
      <div class="prof-notes-editor-wrap">
        <textarea id="prof-notes-textarea" class="prof-notes-textarea" placeholder="Type lecture talking points, discussion questions, or lab notes..."></textarea>
        <button type="button" class="prof-notes-resize-handle" id="prof-notes-resize-handle" aria-label="Drag to resize teaching notes" title="Drag down to expand notes">
          <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
            <line x1="15" y1="5.5" x2="5.5" y2="15"></line>
            <line x1="15" y1="10.2" x2="10.2" y2="15"></line>
          </svg>
        </button>
      </div>
      <div class="prof-notes-actions" style="flex-wrap:wrap;">
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn ${isAddingHs ? "btn-primary" : ""} btn-sm" id="btn-add-hotspot" title="Click on the 3D surface to add a custom annotation">+ Annotation</button>
          <button type="button" class="btn btn-sm" id="btn-edit-model-info" title="Edit all metadata and description for this 3D model">Edit Model Info</button>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-save-prof-notes">Save Notes</button>
      </div>
      <div style="font-size:11px; color:var(--ink-gray); margin-top:6px;" id="prof-save-status">Saved locally per model</div>
    `;
    const ta = document.getElementById("prof-notes-textarea");
    ta.value = getProfessorNote(activeSpecimen);
    const savedNotesH = Number(localStorage.getItem("bb_cuhk_notes_height_v1") || 0);
    if (savedNotesH >= 115 && savedNotesH <= 640) {
      ta.style.height = `${savedNotesH}px`;
    }

    const resizeHandle = document.getElementById("prof-notes-resize-handle");
    if (resizeHandle) {
      let dragging = false;
      let startY = 0;
      let startH = 0;

      const applyResize = (clientY) => {
        const nextH = Math.max(115, Math.min(640, Math.round(startH + (clientY - startY))));
        ta.style.height = `${nextH}px`;
      };

      const stopResize = () => {
        if (!dragging) return;
        dragging = false;
        resizeHandle.classList.remove("is-dragging");
        const finalH = Math.round(ta.getBoundingClientRect().height);
        if (finalH >= 115) {
          localStorage.setItem("bb_cuhk_notes_height_v1", String(finalH));
        }
      };

      resizeHandle.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        dragging = true;
        startY = e.clientY;
        startH = ta.getBoundingClientRect().height;
        resizeHandle.classList.add("is-dragging");
        try {
          resizeHandle.setPointerCapture(e.pointerId);
        } catch {
          // Fallback to window listeners below
        }
      });

      resizeHandle.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        e.preventDefault();
        applyResize(e.clientY);
      });

      resizeHandle.addEventListener("pointerup", stopResize);
      resizeHandle.addEventListener("pointercancel", stopResize);

      // Extra iOS Safari touch-scroll lock while dragging handle
      resizeHandle.addEventListener(
        "touchmove",
        (e) => {
          if (dragging) e.preventDefault();
        },
        { passive: false }
      );
    }

    document.getElementById("btn-edit-model-info").addEventListener("click", openEditModelModal);

    document.getElementById("btn-add-hotspot").addEventListener("click", () => {
      const hsToggleBtn = document.getElementById("btn-toggle-hotspots");
      if (viewer.interactionMode === "add-hotspot") {
        setInteractionMode("orbit");
      } else {
        if (!viewer.hotspotsVisible) {
          viewer.setHotspotsVisible(true);
          hsToggleBtn.classList.add("active");
          hsToggleBtn.textContent = "Annotations: ON";
        }
        setInteractionMode("add-hotspot");
      }
    });

    document.getElementById("btn-save-prof-notes").addEventListener("click", () => {
      saveProfessorNote(activeSpecimen.id, ta.value);
      const st = document.getElementById("prof-save-status");
      st.style.color = "var(--key-blue)";
      st.textContent = "Saved ✓";
      setTimeout(() => {
        if (st) {
          st.style.color = "var(--ink-gray)";
          st.textContent = "Saved locally per model";
        }
      }, 2200);
    });

    document.getElementById("btn-lock-prof").addEventListener("click", () => {
      profUnlocked = false;
      if (viewer.interactionMode === "add-hotspot") {
        setInteractionMode("orbit");
      }
      renderProfessorNotesBox();
      renderSidebarHotspots();
      updatePopupDeleteButton();
    });
  }
}

// =========================================================================
// Hotspots, Ruler, Brightness & Classroom Controls
// =========================================================================
function renderSidebarHotspots() {
  const list = document.getElementById("side-hotspot-list");
  if (!viewer || !viewer.hotspots.length) {
    list.innerHTML = `<div style="font-size:12px; color:var(--ink-gray);">No annotations on this specimen.</div>`;
    return;
  }
  list.innerHTML = viewer.hotspots
    .map(
      (hs) => `
    <div class="hotspot-list-btn" data-hs-id="${hs.id}" role="button" tabindex="0">
      <span class="hs-num">${hs.index}</span>
      <span>
        <span class="hs-info-title">${hs.label}</span>
        <span class="hs-info-tag">${hs.tag}${hs.isCustom ? " · Custom" : ""}</span>
      </span>
      ${profUnlocked ? `<button type="button" class="hs-inline-del" data-del-hs="${hs.id}" title="Delete annotation">Delete</button>` : ""}
    </div>
  `
    )
    .join("");

  list.querySelectorAll("[data-hs-id]").forEach((row) => {
    const id = row.getAttribute("data-hs-id");
    row.addEventListener("mouseenter", () => {
      const hs = viewer.hotspots.find((h) => h.id === id);
      if (hs) showHotspotPopup(hs);
    });
    row.addEventListener("click", () => viewer.focusHotspot(id));
  });

  list.querySelectorAll("[data-del-hs]").forEach((delBtn) => {
    delBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      handleDeleteHotspot(delBtn.getAttribute("data-del-hs"));
    });
  });
}

function updatePopupDeleteButton() {
  const foot = document.getElementById("hotspot-popup-foot");
  if (!foot) return;
  foot.style.display = profUnlocked && currentPopupHotspot ? "flex" : "none";
}

function handleDeleteHotspot(hotspotId) {
  if (!profUnlocked || !activeSpecimen || !hotspotId) return;
  deleteHotspotById(activeSpecimen.id, hotspotId);
  viewer._resolveHotspots(getActiveBaseHotspots(activeSpecimen), getCustomHotspots(activeSpecimen.id));
  hideHotspotPopup();
  renderSidebarHotspots();
}

function showHotspotPopup(hs) {
  currentPopupHotspot = hs;
  document.getElementById("popup-tag").textContent = `${hs.tag} · Point #${hs.index}`;
  document.getElementById("popup-title").textContent = hs.label;
  document.getElementById("popup-desc").textContent = hs.description;
  updatePopupDeleteButton();
  document.getElementById("hotspot-popup").classList.add("visible");

  document.querySelectorAll(".hotspot-list-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-hs-id") === hs.id);
  });
}

function hideHotspotPopup() {
  currentPopupHotspot = null;
  document.getElementById("hotspot-popup").classList.remove("visible");
  updatePopupDeleteButton();
  if (viewer) viewer.clearActiveHotspot();
  document.querySelectorAll(".hotspot-list-btn").forEach((b) => b.classList.remove("active"));
}

function updateRulerDimensions(size, unit) {
  const dimsEl = document.getElementById("ruler-dims-line");
  if (unit === "m") {
    dimsEl.textContent = `Scale Bar (m) · ${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)} m`;
  } else {
    dimsEl.textContent = `Scale Bar (cm) · ${(size.x * 100).toFixed(1)} × ${(size.y * 100).toFixed(1)} × ${(size.z * 100).toFixed(1)} cm`;
  }
}

function updateCaliperReadout(info) {
  const line = document.getElementById("caliper-line");
  if (info.status === "cleared") {
    line.style.display = "none";
    line.textContent = "";
  } else if (info.status === "first-point") {
    line.style.display = "block";
    line.textContent = "Caliper: Point 1 placed — click Point 2...";
  } else if (info.status === "measured") {
    line.style.display = "block";
    if (info.unit === "m") {
      line.textContent = `Distance: ${info.distMeters.toFixed(3)} m (${(info.distMeters * 100).toFixed(1)} cm)`;
    } else {
      line.textContent = `Distance: ${(info.distMeters * 100).toFixed(2)} cm (${(info.distMeters * 1000).toFixed(1)} mm)`;
    }
  }
}

function syncPanButton(isPan) {
  const btn = document.getElementById("btn-pan-mode");
  if (!btn) return;
  btn.classList.toggle("active", Boolean(isPan));
  btn.textContent = isPan ? "Pan: ON" : "Pan: OFF";
}

function setInteractionMode(mode) {
  if (!viewer) return;
  viewer.setInteractionMode(mode);
  if (mode !== "orbit" && viewer.panMode) {
    viewer.setPanMode(false);
    syncPanButton(false);
  }
  const banner = document.getElementById("stage-mode-banner");
  const bannerText = document.getElementById("stage-mode-text");
  document.getElementById("btn-measure-tool").classList.toggle("active", mode === "measure");
  const addHsBtn = document.getElementById("btn-add-hotspot");
  if (addHsBtn) {
    addHsBtn.classList.toggle("btn-primary", mode === "add-hotspot");
    addHsBtn.textContent = mode === "add-hotspot" ? "Click Model Surface..." : "+ Add Annotation";
  }

  if (mode === "measure") {
    bannerText.textContent = "Caliper Mode: Click two points on the 3D model to measure distance.";
    banner.classList.add("visible");
  } else if (mode === "add-hotspot") {
    bannerText.textContent = "Add Annotation Mode (Professor): Click directly on the 3D surface to place a pin.";
    banner.classList.add("visible");
  } else {
    banner.classList.remove("visible");
  }
}

function syncLightingButtons(activePreset) {
  document.querySelectorAll("[data-light]").forEach((b) => {
    b.classList.toggle("active", b.getAttribute("data-light") === activePreset);
  });
  const allLitBtn = document.getElementById("btn-all-lit");
  const isAllLit = activePreset === "all-lit";
  if (allLitBtn) {
    allLitBtn.classList.toggle("active", isAllLit);
    allLitBtn.textContent = isAllLit ? "All-Lit: ON" : "All-Lit: OFF";
  }
}

function bindStageControls() {
  // Requirement #1: 360° All-Around Even Lighting Toggle
  document.getElementById("btn-all-lit").addEventListener("click", () => {
    const next = !viewer.allLit;
    viewer.setAllLit(next);
    syncLightingButtons(viewer.lightPreset);
  });

  // Dynamic Effect #4: Auto-Spin Turntable & Quick Camera Views
  document.getElementById("btn-auto-spin")?.addEventListener("click", () => {
    if (!viewer) return;
    const next = !viewer.autoSpin;
    if (next && viewer.panMode) {
      viewer.setPanMode(false);
      syncPanButton(false);
    }
    viewer.setAutoSpin(next);
    syncAutoSpinButton(next);
  });

  document.getElementById("btn-pan-mode")?.addEventListener("click", () => {
    if (!viewer) return;
    const next = !viewer.panMode;
    if (next && viewer.interactionMode !== "orbit") {
      setInteractionMode("orbit");
    }
    viewer.setPanMode(next);
    syncPanButton(next);
    const banner = document.getElementById("stage-mode-banner");
    const bannerText = document.getElementById("stage-mode-text");
    if (next) {
      bannerText.textContent = "Pan Mode: Drag to slide across zoomed-in edges (or double-tap any edge to focus).";
      banner.classList.add("visible");
    } else if (viewer.interactionMode === "orbit") {
      banner.classList.remove("visible");
    }
  });

  document.querySelectorAll("[data-cam]").forEach((btn) => {
    btn.addEventListener("click", () => {
      viewer.setAutoSpin(false);
      syncAutoSpinButton(false);
      viewer.setCameraPreset(btn.getAttribute("data-cam"));
    });
  });

  const rulerBtn = document.getElementById("btn-toggle-ruler");
  const rulerReadout = document.getElementById("ruler-readout");
  rulerBtn.addEventListener("click", () => {
    const next = !viewer.rulerVisible;
    viewer.setRulerVisible(next);
    rulerBtn.classList.toggle("active", next);
    rulerBtn.textContent = next ? "Ruler: ON" : "Ruler: OFF";
    rulerReadout.classList.toggle("visible", next);
  });

  document.getElementById("btn-measure-tool").addEventListener("click", () => {
    if (viewer.interactionMode === "measure") {
      viewer.clearMeasure();
      setInteractionMode("orbit");
    } else {
      viewer.clearMeasure();
      setInteractionMode("measure");
      rulerReadout.classList.add("visible");
    }
  });

  const hsBtn = document.getElementById("btn-toggle-hotspots");
  hsBtn.addEventListener("click", () => {
    const next = !viewer.hotspotsVisible;
    viewer.setHotspotsVisible(next);
    hsBtn.classList.toggle("active", next);
    hsBtn.textContent = next ? "Annotations: ON" : "Annotations: OFF";
    if (!next) hideHotspotPopup();
  });

  document.getElementById("btn-cancel-mode").addEventListener("click", () => {
    if (viewer?.panMode) {
      viewer.setPanMode(false);
      syncPanButton(false);
    }
    setInteractionMode("orbit");
  });

  const shell = document.getElementById("viewer-stage-shell");
  document.getElementById("btn-stage-theme").addEventListener("click", (e) => {
    const isDark = shell.classList.toggle("dark-stage");
    e.currentTarget.classList.toggle("active", isDark);
  });

  document.getElementById("btn-reset-view").addEventListener("click", () => {
    viewer.resetView();
    hideHotspotPopup();
  });

  const fsBtn = document.getElementById("btn-fullscreen");
  fsBtn.addEventListener("click", async () => {
    if (!document.fullscreenElement) await shell.requestFullscreen?.();
    else await document.exitFullscreen?.();
  });
  document.addEventListener("fullscreenchange", () => {
    const isFs = Boolean(document.fullscreenElement);
    fsBtn.textContent = isFs ? "Exit Fullscreen" : "Fullscreen";
    fsBtn.classList.toggle("active", isFs);
    setTimeout(() => viewer.resize(), 80);
  });

  document.getElementById("popup-close").addEventListener("click", hideHotspotPopup);
  document.getElementById("btn-delete-hotspot").addEventListener("click", () => {
    if (currentPopupHotspot) handleDeleteHotspot(currentPopupHotspot.id);
  });

  document.querySelectorAll("[data-surface]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-surface]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      viewer.setSurfaceMode(btn.getAttribute("data-surface"));
    });
  });

  document.querySelectorAll("[data-light]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.getAttribute("data-light");
      viewer.setLightingPreset(preset);
      syncLightingButtons(preset);
    });
  });

  document.getElementById("btn-auto-brightness")?.addEventListener("click", () => {
    const nextAuto = !viewer.autoBrightnessEnabled;
    const applied = viewer.setAutoBrightness(nextAuto);
    syncBrightnessUI(applied, nextAuto);
  });

  document.getElementById("brightness-slider").addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    viewer.setAutoBrightness(false);
    viewer.setBrightness(pct / 100);
    syncBrightnessUI(pct / 100, false);
  });

  document.getElementById("light-angle-slider").addEventListener("input", (e) => {
    const deg = Number(e.target.value);
    document.getElementById("light-angle-val").textContent = `${deg}°`;
    viewer.setLightAzimuth(deg);
  });

  document.getElementById("btn-fav-specimen")?.addEventListener("click", () => {
    if (activeSpecimen && getCurrentUser()) {
      toggleSpecimenFavorite(activeSpecimen.id);
    }
  });

  document.getElementById("page-top-btn").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// =========================================================================
// Custom Hotspot Modal
// =========================================================================
function openHotspotModal() {
  document.getElementById("hotspot-form").reset();
  const m = document.getElementById("hotspot-modal");
  m.classList.add("open");
  m.setAttribute("aria-hidden", "false");
}

function closeHotspotModal() {
  const m = document.getElementById("hotspot-modal");
  m.classList.remove("open");
  m.setAttribute("aria-hidden", "true");
  pendingHotspotPick = null;
}

document.getElementById("close-hotspot-modal").addEventListener("click", closeHotspotModal);
document.getElementById("cancel-hotspot-btn").addEventListener("click", closeHotspotModal);
document.getElementById("hotspot-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!pendingHotspotPick || !activeSpecimen) return;
  const newHs = {
    id: `custom-${Date.now()}`,
    label: document.getElementById("hs-title").value.trim(),
    tag: document.getElementById("hs-tag").value,
    description: document.getElementById("hs-desc").value.trim(),
    position: pendingHotspotPick.position,
    cameraOffset: pendingHotspotPick.cameraOffset
  };
  saveCustomHotspot(activeSpecimen.id, newHs);
  viewer._resolveHotspots(getActiveBaseHotspots(activeSpecimen), getCustomHotspots(activeSpecimen.id));
  renderSidebarHotspots();
  closeHotspotModal();
  setInteractionMode("orbit");
  viewer.focusHotspot(newHs.id);
});

// =========================================================================
// Edit 3D Model Information Modal (Professor-Only)
// =========================================================================
function openEditModelModal() {
  if (!profUnlocked || !activeSpecimen) return;
  const sp = activeSpecimen;
  document.getElementById("em-title").value = htmlToEditableText(sp.titleHtml || sp.title);
  document.getElementById("em-sample-no").value = sp.sampleNo || "";
  document.getElementById("em-site").value = sp.site || "";
  document.getElementById("em-period").value = sp.period || "";
  document.getElementById("em-species").value = htmlToEditableText(sp.speciesHtml || sp.species || "");
  document.getElementById("em-element").value = sp.element || sp.objectType || "";
  document.getElementById("em-material").value = sp.material || "";
  document.getElementById("em-scanned-by").value = sp.scannedBy || "";
  document.getElementById("em-summary").value = htmlToEditableText(sp.summaryHtml || sp.summary);

  const m = document.getElementById("edit-model-modal");
  m.classList.add("open");
  m.setAttribute("aria-hidden", "false");
}

function closeEditModelModal() {
  const m = document.getElementById("edit-model-modal");
  m.classList.remove("open");
  m.setAttribute("aria-hidden", "true");
}

document.getElementById("close-edit-model-modal").addEventListener("click", closeEditModelModal);
document.getElementById("cancel-edit-model-btn").addEventListener("click", closeEditModelModal);

document.getElementById("edit-model-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!profUnlocked || !activeSpecimen) return;
  const rawTitle = document.getElementById("em-title").value.trim();
  const rawSpecies = document.getElementById("em-species").value.trim();
  const rawElement = document.getElementById("em-element").value.trim();
  const rawSummary = document.getElementById("em-summary").value.trim();

  const updatedFields = {
    title: rawTitle.replace(/\*/g, ""),
    titleHtml: formatRichInline(rawTitle),
    sampleNo: document.getElementById("em-sample-no").value.trim(),
    site: document.getElementById("em-site").value.trim(),
    period: document.getElementById("em-period").value.trim(),
    species: rawSpecies,
    speciesHtml: rawSpecies ? formatRichInline(rawSpecies) : "",
    element: rawElement,
    objectType: rawElement,
    material: document.getElementById("em-material").value.trim(),
    scannedBy: document.getElementById("em-scanned-by").value.trim(),
    summary: rawSummary.replace(/\*/g, ""),
    summaryHtml: formatRichInline(rawSummary)
  };

  saveSpecimenOverride(activeSpecimen.id, updatedFields);
  const baseSp = SPECIMENS.find((s) => s.id === activeSpecimen.id);
  activeSpecimen = getSpecimenData(baseSp);
  renderSpecimenMetadataUI(activeSpecimen);
  closeEditModelModal();

  const st = document.getElementById("prof-save-status");
  if (st) {
    st.style.color = "var(--key-blue)";
    st.textContent = "Model info updated ✓";
    setTimeout(() => {
      st.style.color = "var(--ink-gray)";
      st.textContent = "Saved locally per model";
    }, 2400);
  }
});

document.getElementById("btn-reset-model-info").addEventListener("click", () => {
  if (!profUnlocked || !activeSpecimen) return;
  resetSpecimenOverride(activeSpecimen.id);
  const baseSp = SPECIMENS.find((s) => s.id === activeSpecimen.id);
  activeSpecimen = getSpecimenData(baseSp);
  renderSpecimenMetadataUI(activeSpecimen);
  closeEditModelModal();
});

// =========================================================================
// Student Portfolios & The Team Pages
// =========================================================================
function renderPortfolios(targetId = "portfolio-grid") {
  const user = getCurrentUser();
  const grid = document.getElementById(targetId);
  if (!grid) return;
  grid.innerHTML = STUDENT_PORTFOLIOS.map((p) => {
    const linkedSp = SPECIMENS.find((s) => s.id === p.specimenId);
    return `
    <article class="portfolio-card dig-card" aria-expanded="false">
      ${linkedSp && linkedSp.thumbnail ? `<div class="portfolio-thumb-wrap"><img src="${linkedSp.thumbnail}" alt="${linkedSp.title}" /></div>` : ""}
      <div class="dig-head">
        <div class="dig-head-text">
          <div class="card-role">${p.student} · ${p.year}</div>
          <h3 style="margin:2px 0 4px;">${p.title}</h3>
          <div class="card-affil" style="margin-bottom:0;">${p.method}</div>
        </div>
        <button type="button" class="dig-circle-btn" aria-label="Dig to reveal portfolio details" title="Hover to dig & read details">${DIG_STRATA_PULSE_SVG}</button>
      </div>
      <div class="dig-body">
        <div class="dig-body-inner">
          <p>${p.excerpt}</p>
          <div class="metric-chips" style="margin-bottom:14px;">
            ${p.metrics.map((m) => `<span class="metric-chip">${m}</span>`).join("")}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" data-view-dossier="${p.id}">
              ${user ? "Full Dossier" : "Student Login"}
            </button>
            <a href="#/specimen/${p.specimenId}" class="btn btn-sm">3D Model</a>
          </div>
        </div>
      </div>
    </article>
  `;
  }).join("");

  grid.querySelectorAll(".portfolio-card").forEach((card, idx) => {
    card.classList.add("reveal-stagger");
    card.style.animationDelay = `${idx * 75}ms`;
    attachCardTilt(card);
  });
  bindDigCards(grid);

  grid.querySelectorAll("[data-view-dossier]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-view-dossier");
      if (!getCurrentUser()) {
        pendingAfterAuth = () => openPortfolioModal(id);
        openAuthModal("signin");
      } else {
        openPortfolioModal(id);
      }
    });
  });
}

function openPortfolioModal(id) {
  const p = STUDENT_PORTFOLIOS.find((x) => x.id === id);
  if (!p) return;
  document.getElementById("pm-category").textContent = `${p.category} · Student Portfolio`;
  document.getElementById("pm-title").textContent = p.title;
  document.getElementById("pm-meta").textContent = `${p.student} · ${p.programme} · ${p.method}`;
  document.getElementById("pm-chips").innerHTML = p.metrics.map((m) => `<span class="metric-chip">${m}</span>`).join("");
  document.getElementById("pm-body").innerHTML = p.fullReport;

  document.getElementById("pm-open-3d-btn").onclick = () => {
    closePortfolioModal();
    window.location.hash = `#/specimen/${p.specimenId}`;
  };
  const m = document.getElementById("portfolio-modal");
  m.classList.add("open");
  m.setAttribute("aria-hidden", "false");
}

function closePortfolioModal() {
  const m = document.getElementById("portfolio-modal");
  m.classList.remove("open");
  m.setAttribute("aria-hidden", "true");
}

document.getElementById("close-portfolio-modal").addEventListener("click", closePortfolioModal);
document.getElementById("pm-close-btn").addEventListener("click", closePortfolioModal);

function renderTeamPage() {
  const leadEl = document.getElementById("team-lead-grid");
  if (leadEl && TEAM_DATA.lead) {
    leadEl.innerHTML = TEAM_DATA.lead
      .map(
        (p) => `
      <article class="team-card dig-card" aria-expanded="false">
        <div class="dig-head">
          <div class="dig-head-text">
            <div class="card-role">${p.role}</div>
            <h3 style="margin:2px 0 4px;">${p.name}</h3>
            <div class="card-affil" style="margin-bottom:0;">${p.affiliation}</div>
          </div>
          <button type="button" class="dig-circle-btn" aria-label="Dig to reveal biography" title="Hover to dig & read details">${DIG_STRATA_PULSE_SVG}</button>
        </div>
        <div class="dig-body">
          <div class="dig-body-inner">
            <p>${p.bio}</p>
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; border-top:1px solid var(--border-light); padding-top:12px; margin-top:12px;">
              <span style="font-size:12px; color:var(--ink-gray);">Research: ${p.focus}</span>
              ${p.specimenId ? `<a href="#/specimen/${p.specimenId}" class="btn btn-sm">Inspect 3D Model &gt;&gt;</a>` : ""}
            </div>
          </div>
        </div>
      </article>
    `
      )
      .join("");
  }

  document.getElementById("team-faculty-grid").innerHTML = TEAM_DATA.faculty
    .map(
      (f) => `
    <article class="team-card">
      <div>
        ${f.role ? `<div class="card-role">${f.role}</div>` : ""}
        <h3>${f.name}</h3>
        ${f.affiliation ? `<div class="card-affil" style="margin-bottom:${f.bio ? "10px" : "0"};">${f.affiliation}</div>` : ""}
        ${f.bio ? `<p>${f.bio}</p>` : ""}
      </div>
      ${
        f.focus
          ? `<div style="font-size:12px; color:var(--ink-gray); border-top:1px solid var(--border-light); padding-top:10px;">Focus: ${f.focus}</div>`
          : ""
      }
    </article>
  `
    )
    .join("");

  document.getElementById("team-students-grid").innerHTML = TEAM_DATA.students
    .map(
      (s) => `
    <article class="team-card dig-card" aria-expanded="false">
      <div class="dig-head">
        <div class="dig-head-text">
          <div class="card-role">${s.role}</div>
          <h3 style="margin:2px 0 4px;">${s.name}</h3>
          <div class="card-affil" style="margin-bottom:0;">${s.affiliation}</div>
        </div>
        <button type="button" class="dig-circle-btn" aria-label="Dig to reveal student contribution" title="Hover to dig & read details">${DIG_STRATA_PULSE_SVG}</button>
      </div>
      <div class="dig-body">
        <div class="dig-body-inner">
          <p>${s.contribution}</p>
          <div style="border-top:1px solid var(--border-light); padding-top:12px; margin-top:12px;">
            <a href="#/specimen/${s.specimenId}" class="btn btn-sm">Inspect 3D Model &gt;&gt;</a>
          </div>
        </div>
      </div>
    </article>
  `
    )
    .join("");

  bindDigCards(document.getElementById("view-team"));
}

// =========================================================================
// Student Auth Modal
// =========================================================================
function renderFavoritesModalList() {
  const listEl = document.getElementById("fav-modal-list");
  const subEl = document.getElementById("fav-modal-subtitle");
  const user = getCurrentUser();
  if (!listEl || !user) return;

  const favIds = getUserFavorites();
  if (subEl) {
    subEl.textContent = `${user.email} · ${favIds.length} saved 3D ${favIds.length === 1 ? "model" : "models"}`;
  }

  const items = favIds
    .map((id) => SPECIMENS.find((s) => s.id === id))
    .filter(Boolean)
    .map((s) => getSpecimenData(s));

  if (!items.length) {
    listEl.innerHTML = `
      <div class="fav-empty">
        <div style="margin-bottom:10px;">No favourite 3D models saved yet.<br />Open any collection or 3D model and click the heart icon to build your quick-access study list.</div>
        <button type="button" class="btn btn-primary btn-sm" id="fav-browse-archives">Browse Digital Archives &rarr;</button>
      </div>
    `;
    document.getElementById("fav-browse-archives")?.addEventListener("click", () => {
      closeFavoritesModal();
      window.location.hash = "#/models";
    });
    return;
  }

  listEl.innerHTML = items
    .map(
      (sp) => `
    <div class="fav-item">
      <div class="fav-item-thumb">
        <img src="${sp.thumbnail}" alt="${sp.title}" />
      </div>
      <div class="fav-item-body">
        <div class="fav-item-meta">${sp.category} · ${sp.sampleNo} · ${sp.site}</div>
        <h4 class="fav-item-title">${sp.titleHtml || sp.title}</h4>
        <p class="fav-item-desc">${sp.summaryHtml || sp.summary}</p>
        <div class="fav-item-actions">
          <a href="#/specimen/${sp.id}" class="btn btn-primary btn-sm" data-fav-jump="${sp.id}">Inspect 3D Model &rarr;</a>
          <button type="button" class="btn btn-gray btn-sm" data-fav-remove="${sp.id}" style="display:inline-flex; align-items:center; gap:5px;">
            ${HEART_FILLED_SVG} Remove
          </button>
        </div>
      </div>
    </div>
  `
    )
    .join("");

  listEl.querySelectorAll("[data-fav-jump]").forEach((a) => {
    a.addEventListener("click", () => {
      closeFavoritesModal();
    });
  });

  listEl.querySelectorAll("[data-fav-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleSpecimenFavorite(btn.getAttribute("data-fav-remove"));
      // Also sync visible category cards if currently on a category page
      document.querySelectorAll(`[data-fav-specimen="${btn.getAttribute("data-fav-remove")}"]`).forEach((cb) => {
        cb.classList.remove("is-fav");
        cb.setAttribute("aria-pressed", "false");
        cb.innerHTML = HEART_OUTLINE_SVG;
      });
    });
  });
}

function openFavoritesModal() {
  if (!getCurrentUser()) return;
  renderFavoritesModalList();
  const m = document.getElementById("favorites-modal");
  m.classList.add("open");
  m.setAttribute("aria-hidden", "false");
}

function closeFavoritesModal() {
  const m = document.getElementById("favorites-modal");
  if (!m) return;
  m.classList.remove("open");
  m.setAttribute("aria-hidden", "true");
}

document.getElementById("close-favorites-modal")?.addEventListener("click", closeFavoritesModal);
document.getElementById("fav-close-btn")?.addEventListener("click", closeFavoritesModal);
document.getElementById("favorites-modal")?.addEventListener("click", (e) => {
  if (e.target.id === "favorites-modal") closeFavoritesModal();
});

function closeAccountPopover() {
  const pop = document.getElementById("account-popover");
  const btn = document.getElementById("account-menu-btn");
  if (pop) pop.classList.remove("open");
  if (btn) btn.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", (e) => {
  if (!e.target.closest?.(".auth-popover-anchor")) {
    closeAccountPopover();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeAccountPopover();
});

function renderAuthUI() {
  const bar = document.getElementById("auth-bar");
  const user = getCurrentUser();
  if (user) {
    const favCount = getUserFavorites().length;
    const initials = getUserInitials(user);
    const displayName = user.name || [user.givenName, user.surname].filter(Boolean).join(" ") || user.email;
    bar.innerHTML = `
      <div class="auth-popover-anchor">
        <button type="button" class="auth-circle-btn is-signed-in" id="account-menu-btn" title="${displayName} (${user.email})" aria-label="Account menu for ${displayName}" aria-expanded="false">
          <span class="auth-initials">${initials}</span>
        </button>
        <div class="account-popover" id="account-popover" role="dialog" aria-label="Signed in account">
          <div class="account-popover-kicker">Signed In · CUHK Student</div>
          <div class="account-popover-name">${displayName}</div>
          <div class="account-popover-email">${user.email}</div>
          <button type="button" class="btn btn-sm account-popover-signout" id="signout-btn">Sign Out</button>
        </div>
      </div>
      <button type="button" class="fav-header-btn ${favCount > 0 ? "has-favs" : ""}" id="open-favorites-btn" title="My Favourites (${favCount})" aria-label="Open My Favourites">
        ${favCount > 0 ? HEART_FILLED_SVG : HEART_OUTLINE_SVG}
        ${favCount > 0 ? `<span class="fav-count-badge">${favCount}</span>` : ""}
      </button>
    `;
    const menuBtn = document.getElementById("account-menu-btn");
    const pop = document.getElementById("account-popover");
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !pop.classList.contains("open");
      pop.classList.toggle("open", willOpen);
      menuBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
    document.getElementById("signout-btn").addEventListener("click", async () => {
      closeAccountPopover();
      try {
        const sb = await getSupabase();
        await sb.auth.signOut();
      } catch (err) {
        console.error("Sign out error:", err);
      }
      applyAuthUser(null, true);
    });
    document.getElementById("open-favorites-btn").addEventListener("click", () => {
      closeAccountPopover();
      openFavoritesModal();
    });
  } else {
    bar.innerHTML = `<button class="auth-circle-btn" id="open-auth-btn" title="Student Sign In" aria-label="Student Sign In">${USER_MINIMAL_SVG}</button>`;
    document.getElementById("open-auth-btn").addEventListener("click", () => openAuthModal("signin"));
  }
}

function openAuthModal(mode = "signin") {
  authMode = mode;
  updateAuthModalTabs();
  const errEl = document.getElementById("auth-error");
  const okEl = document.getElementById("auth-success");
  if (errEl) errEl.style.display = "none";
  if (okEl) okEl.style.display = "none";
  const m = document.getElementById("auth-modal");
  m.classList.add("open");
  m.setAttribute("aria-hidden", "false");
}

function closeAuthModal() {
  const m = document.getElementById("auth-modal");
  m.classList.remove("open");
  m.setAttribute("aria-hidden", "true");
  pendingAfterAuth = null;
}

function updateAuthModalTabs() {
  const isReg = authMode === "register";
  const isForgot = authMode === "forgot";
  const isRecovery = authMode === "recovery";
  const isSignIn = authMode === "signin";

  const tabsEl = document.getElementById("auth-tabs");
  if (tabsEl) tabsEl.style.display = isForgot || isRecovery ? "none" : "flex";
  document.getElementById("tab-signin")?.classList.toggle("active", isSignIn);
  document.getElementById("tab-register")?.classList.toggle("active", isReg);

  document.getElementById("auth-name-wrap").style.display = isReg ? "flex" : "none";
  document.getElementById("auth-email-wrap").style.display = isRecovery ? "none" : "flex";
  document.getElementById("auth-password-wrap").style.display = isForgot ? "none" : "flex";
  document.getElementById("auth-confirm-wrap").style.display = isRecovery ? "flex" : "none";
  const ethicsWrap = document.getElementById("auth-ethics-wrap");
  const ethicsCheck = document.getElementById("auth-ethics-check");
  if (ethicsWrap) ethicsWrap.style.display = isReg ? "block" : "none";
  if (ethicsCheck) {
    ethicsCheck.required = isReg;
    if (!isReg) ethicsCheck.checked = false;
  }

  const demoHintEl = document.getElementById("demo-hint");
  if (demoHintEl) demoHintEl.style.display = isSignIn ? "flex" : "none";

  const noteEl = document.getElementById("auth-whitelist-note");
  if (noteEl) {
    if (isForgot) {
      noteEl.style.display = "flex";
      noteEl.innerHTML = "<span>Enter your enrolled CUHK email and we will send you a password reset link.</span>";
    } else if (isRecovery) {
      noteEl.style.display = "flex";
      noteEl.innerHTML = "<span>Choose a new password (minimum 6 characters) for your student account.</span>";
    } else if (isReg) {
      noteEl.style.display = "flex";
      noteEl.innerHTML = "<span>Enrolled students only — registration is restricted to emails on the course whitelist.</span>";
    } else {
      noteEl.style.display = "none";
    }
  }

  const givenEl = document.getElementById("auth-given-name");
  const surnameEl = document.getElementById("auth-surname");
  const emailEl = document.getElementById("auth-email");
  const passEl = document.getElementById("auth-password");
  const confirmEl = document.getElementById("auth-password-confirm");
  const passLbl = document.getElementById("auth-password-label");
  if (givenEl) givenEl.required = isReg;
  if (surnameEl) surnameEl.required = isReg;
  if (emailEl) emailEl.required = !isRecovery;
  if (passEl) passEl.required = !isForgot;
  if (confirmEl) confirmEl.required = isRecovery;
  if (passLbl) passLbl.textContent = isRecovery ? "New Password *" : "Password *";

  const submitBtn = document.getElementById("auth-submit-btn");
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = isReg
      ? "Create Student Account"
      : isForgot
      ? "Send Reset Link"
      : isRecovery
      ? "Update Password"
      : "Sign In";
  }

  const forgotBtn = document.getElementById("btn-forgot-password");
  const backBtn = document.getElementById("btn-back-signin");
  if (forgotBtn) forgotBtn.style.display = isSignIn ? "inline-block" : "none";
  if (backBtn) backBtn.style.display = isForgot ? "inline-block" : "none";

  const errEl = document.getElementById("auth-error");
  const okEl = document.getElementById("auth-success");
  if (errEl) errEl.style.display = "none";
  if (okEl) okEl.style.display = "none";
}

document.getElementById("tab-signin").addEventListener("click", () => {
  authMode = "signin";
  updateAuthModalTabs();
});
document.getElementById("tab-register").addEventListener("click", () => {
  authMode = "register";
  updateAuthModalTabs();
});
document.getElementById("btn-forgot-password")?.addEventListener("click", () => {
  authMode = "forgot";
  updateAuthModalTabs();
});
document.getElementById("btn-back-signin")?.addEventListener("click", () => {
  authMode = "signin";
  updateAuthModalTabs();
});
document.getElementById("close-auth-modal").addEventListener("click", closeAuthModal);
document.getElementById("btn-fill-demo")?.addEventListener("click", () => {
  const emailEl = document.getElementById("auth-email");
  const passEl = document.getElementById("auth-password");
  if (emailEl) emailEl.value = "student@link.cuhk.edu.hk";
  if (passEl) passEl.value = "cuhk2026";
});

document.getElementById("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = (document.getElementById("auth-email")?.value || "").trim().toLowerCase();
  const password = document.getElementById("auth-password")?.value || "";
  const confirmPassword = document.getElementById("auth-password-confirm")?.value || "";
  const givenName = (document.getElementById("auth-given-name")?.value || "").trim();
  const surname = (document.getElementById("auth-surname")?.value || "").trim();
  const fullName = [givenName, surname].filter(Boolean).join(" ");
  const errEl = document.getElementById("auth-error");
  const okEl = document.getElementById("auth-success");
  const submitBtn = document.getElementById("auth-submit-btn");

  errEl.style.display = "none";
  if (okEl) okEl.style.display = "none";

  const origText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = "Please wait...";

  try {
    const sb = await getSupabase();

    if (authMode === "register") {
      const ethicsCheck = document.getElementById("auth-ethics-check");
      if (ethicsCheck && !ethicsCheck.checked) {
        errEl.textContent = "Please agree to the Teaching Ethics & Terms of Use before creating your student account.";
        errEl.style.display = "block";
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
        return;
      }

      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            given_name: givenName,
            surname,
            full_name: fullName || email.split("@")[0],
            ethics_accepted: true,
            ethics_accepted_at: new Date().toISOString()
          }
        }
      });

      if (error) {
        const msg = String(error.message || "");
        if (
          msg.includes("COURSE_WHITELIST_REQUIRED") ||
          msg.toLowerCase().includes("database error saving new user")
        ) {
          errEl.textContent =
            "This email is not on the enrolled course whitelist. Please register with your enrolled CUHK email or contact your professor.";
        } else {
          errEl.textContent = msg || "Registration failed. Please try again.";
        }
        errEl.style.display = "block";
        return;
      }

      if (data?.session?.user) {
        const cb = pendingAfterAuth;
        closeAuthModal();
        applyAuthUser(mapSupabaseUser(data.session.user), true);
        cb?.();
      } else {
        okEl.textContent =
          "Account created! Please check your CUHK email inbox and click the verification link, then sign in.";
        okEl.style.display = "block";
        document.getElementById("auth-password").value = "";
      }
    } else if (authMode === "forgot") {
      const { error } = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/`
      });
      if (error) {
        errEl.textContent = error.message || "Could not send password reset email.";
        errEl.style.display = "block";
        return;
      }
      okEl.textContent =
        "Password reset link sent! Please check your email inbox and open the link to set a new password.";
      okEl.style.display = "block";
    } else if (authMode === "recovery") {
      if (password !== confirmPassword) {
        errEl.textContent = "Passwords do not match. Please re-enter.";
        errEl.style.display = "block";
        return;
      }
      const { data, error } = await sb.auth.updateUser({ password });
      if (error) {
        errEl.textContent = error.message || "Could not update password.";
        errEl.style.display = "block";
        return;
      }
      okEl.textContent = "Password updated successfully! You are now signed in.";
      okEl.style.display = "block";
      if (data?.user) applyAuthUser(mapSupabaseUser(data.user), true);
      setTimeout(() => closeAuthModal(), 1400);
    } else {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        const msg = String(error.message || "");
        if (msg.toLowerCase().includes("email not confirmed")) {
          errEl.textContent = "Please verify your email address first using the link sent to your CUHK inbox.";
        } else {
          errEl.textContent = "Invalid email or password. Please try again or use Forgot password.";
        }
        errEl.style.display = "block";
        return;
      }
      const cb = pendingAfterAuth;
      closeAuthModal();
      applyAuthUser(mapSupabaseUser(data.user), true);
      cb?.();
    }
  } catch (err) {
    errEl.textContent = "Network error connecting to authentication service. Please try again.";
    errEl.style.display = "block";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = origText;
  }
});

// =========================================================================
// Contact Form (Cloudflare Pages Function /api/contact -> Resend Email)
// =========================================================================
document.getElementById("contact-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const status = document.getElementById("contact-status");

  const entry = {
    name: document.getElementById("contact-name").value.trim(),
    email: document.getElementById("contact-email").value.trim(),
    role: document.getElementById("contact-role").value,
    topic: document.getElementById("contact-topic").value,
    message: document.getElementById("contact-message").value.trim()
  };

  const origText = submitBtn ? submitBtn.textContent : "Send Message";
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
  }
  status.className = "form-status";
  status.textContent = "";

  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Unable to send message right now.");
    }
    status.className = "form-status success";
    status.textContent = `Thank you, ${entry.name}. Your message ("${entry.topic}") has been sent successfully.`;
    form.reset();
  } catch (err) {
    status.className = "form-status error";
    status.style.color = "#b42318";
    status.textContent = err.message || "Could not send message. Please try again.";
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  }
});

// =========================================================================
// Dynamic Effects: 3D Card Tilt, Shrinking Header, Scroll Progress, Theme Sync
// =========================================================================
function attachCardTilt(card) {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  card.addEventListener("pointermove", (e) => {
    const rect = card.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -7;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 7;
    card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
  });
  card.addEventListener("pointerleave", () => {
    card.style.transform = "";
  });
}

function initScrollEffects() {
  const header = document.querySelector(".site-header");
  const brandLink = document.querySelector(".brand-link");
  const headerRight = document.querySelector(".header-right");
  const catNavBar = document.querySelector(".category-nav-bar");
  const bar = document.getElementById("scroll-progress-bar");
  const heroImg = document.querySelector(".home-hero-bg-img");

  const syncMobileHeaderHeight = () => {
    if (window.innerWidth > 820) return;
    if ((window.scrollY || 0) > 8) return;
    const h =
      (brandLink?.offsetHeight || 0) +
      (headerRight?.offsetHeight || 0) +
      (catNavBar?.offsetHeight || 0);
    if (h > 120) {
      document.documentElement.style.setProperty("--mobile-header-h", `${h}px`);
    }
  };
  syncMobileHeaderHeight();
  window.addEventListener("resize", syncMobileHeaderHeight, { passive: true });
  window.addEventListener("load", syncMobileHeaderHeight, { once: true });
  brandLink?.querySelectorAll("img").forEach((img) => {
    if (!img.complete) img.addEventListener("load", syncMobileHeaderHeight, { once: true });
  });

  const onScroll = () => {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle("scrolled", y > 36);
    if (brandLink) brandLink.classList.toggle("mobile-scrolled", y > 40);
    if (bar) {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      bar.style.width = `${Math.min(100, (y / maxScroll) * 100).toFixed(1)}%`;
    }
    if (heroImg && y < 500) {
      heroImg.style.objectPosition = `center ${50 + y * 0.04}%`;
    }

    // Live scroll-spy for the continuous flow sections
    if (isFlowMode) {
      const sections = [
        { id: "view-contact", key: "contact" },
        { id: "view-team", key: "team" },
        { id: "view-models", key: "models" },
        { id: "view-home", key: "home" }
      ];
      const probeY = y + 240;
      let currentKey = "home";
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.offsetTop <= probeY) {
          currentKey = s.key;
          break;
        }
      }
      highlightTopNav(currentKey);
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function initThemeState() {
  const params = new URLSearchParams(window.location.search);
  const queryTheme = params.get("theme");
  const activeTheme = queryTheme || document.documentElement.getAttribute("data-theme") || "s2o";
  document.documentElement.setAttribute("data-theme", activeTheme);
}

function initGlobalSearch() {
  const input = document.getElementById("site-search-input");
  const dropdown = document.getElementById("site-search-dropdown");
  const wrap = document.getElementById("site-search-wrap");
  if (!input || !dropdown || !wrap) return;

  const buildSearchIndex = () => {
    const entries = [];
    // 1. All 3D Specimens (with live professor overrides!)
    SPECIMENS.forEach((base) => {
      const sp = getSpecimenData(base);
      entries.push({
        type: "3D Model",
        title: sp.titleHtml || sp.title,
        subtitle: `${sp.category} · ${sp.sampleNo} · ${sp.site}`,
        thumb: sp.thumbnail,
        hash: `#/specimen/${sp.id}`,
        haystack: `${sp.title} ${sp.sampleNo} ${sp.site} ${sp.period} ${sp.category} ${sp.material} ${sp.species || ""} ${sp.element || ""} ${sp.scannedBy} ${sp.summary}`.toLowerCase()
      });
    });
    // 2. All 4 Categories
    CATEGORIES.forEach((c) => {
      entries.push({
        type: "Category",
        title: c.name,
        subtitle: c.description,
        thumb: c.image,
        hash: `#/category/${c.slug}`,
        haystack: `${c.name} ${c.subtitle} ${c.description} digital archives 3d models`.toLowerCase()
      });
    });
    // 3. Student Portfolios
    STUDENT_PORTFOLIOS.forEach((p) => {
      const sp = SPECIMENS.find((s) => s.id === p.specimenId);
      entries.push({
        type: "Portfolio",
        title: p.title,
        subtitle: `${p.student} · ${p.category}`,
        thumb: sp?.thumbnail || "",
        hash: `#/models`,
        haystack: `${p.title} ${p.student} ${p.method} ${p.excerpt} ${p.category} portfolio`.toLowerCase()
      });
    });
    // 4. The Team (Lead, Collaborators, Students)
    [...(TEAM_DATA.lead || []), ...(TEAM_DATA.faculty || []), ...(TEAM_DATA.students || [])].forEach((m) => {
      entries.push({
        type: "Team",
        title: m.name,
        subtitle: m.role || m.affiliation || "The Team",
        thumb: "",
        hash: `#/team`,
        haystack: `${m.name} ${m.role || ""} ${m.affiliation || ""} ${m.bio || ""} ${m.focus || ""} ${m.contribution || ""} team professor`.toLowerCase()
      });
    });
    // 5. Contact & Home quick matches
    entries.push({
      type: "Page",
      title: "Contact the Professor",
      subtitle: "Department of Anthropology, CUHK · Inquiries & Access",
      thumb: "",
      hash: `#/contact`,
      haystack: "contact email professor inquiry anthropology cuhk message".toLowerCase()
    });
    return entries;
  };

  const renderResults = (query) => {
    const q = query.trim().toLowerCase();
    if (!q) {
      dropdown.classList.remove("open");
      dropdown.innerHTML = "";
      return;
    }
    const terms = q.split(/\s+/).filter(Boolean);
    const matches = buildSearchIndex()
      .filter((item) => terms.every((t) => item.haystack.includes(t)))
      .slice(0, 8);

    if (!matches.length) {
      dropdown.innerHTML = `<div class="search-empty">No results for "${query.replace(/</g, "&lt;")}"</div>`;
      dropdown.classList.add("open");
      return;
    }

    dropdown.innerHTML = matches
      .map(
        (m) => `
      <a href="${m.hash}" class="search-result-item" role="option">
        ${m.thumb ? `<img src="${m.thumb}" alt="" class="search-result-thumb" />` : ""}
        <div class="search-result-body">
          <div class="search-result-title">${m.title}</div>
          <div class="search-result-sub">${m.subtitle}</div>
        </div>
        <span class="search-result-type">${m.type}</span>
      </a>
    `
      )
      .join("");

    dropdown.querySelectorAll(".search-result-item").forEach((a) => {
      a.addEventListener("click", () => {
        dropdown.classList.remove("open");
        input.blur();
      });
    });
    dropdown.classList.add("open");
  };

  input.addEventListener("input", () => renderResults(input.value));
  input.addEventListener("focus", () => {
    if (input.value.trim()) renderResults(input.value);
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      dropdown.classList.remove("open");
      input.blur();
    } else if (e.key === "Enter") {
      const first = dropdown.querySelector(".search-result-item");
      if (first) {
        e.preventDefault();
        window.location.hash = first.getAttribute("href");
        dropdown.classList.remove("open");
        input.blur();
      }
    }
  });

  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) {
      dropdown.classList.remove("open");
    }
  });
}

function bindDigCards(root = document) {
  if (!root) return;
  root.querySelectorAll(".dig-card").forEach((card) => {
    if (card.dataset.digBound === "1") return;
    card.dataset.digBound = "1";
    const btn = card.querySelector(".dig-circle-btn");
    if (!btn) return;

    let closeTimer = null;
    let pinnedByTap = false;

    const openDig = () => {
      clearTimeout(closeTimer);
      card.classList.add("is-dug");
      card.setAttribute("aria-expanded", "true");
    };

    const closeDig = () => {
      clearTimeout(closeTimer);
      pinnedByTap = false;
      card.classList.remove("is-dug");
      card.setAttribute("aria-expanded", "false");
    };

    // Only touching the circular DIG button reveals the detailed content
    btn.addEventListener("mouseenter", openDig);

    // Keep open smoothly while reading or clicking links inside the revealed panel
    card.addEventListener("mouseenter", () => {
      if (card.classList.contains("is-dug")) clearTimeout(closeTimer);
    });

    card.addEventListener("mouseleave", () => {
      if (!pinnedByTap && card.classList.contains("is-dug")) {
        clearTimeout(closeTimer);
        closeTimer = setTimeout(closeDig, 180);
      }
    });

    // Touch / keyboard toggle on the DIG button
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (card.classList.contains("is-dug") && pinnedByTap) {
        closeDig();
      } else {
        pinnedByTap = true;
        openDig();
      }
    });

    document.addEventListener("click", (e) => {
      if (pinnedByTap && !card.contains(e.target)) {
        closeDig();
      }
    });
  });
}

function initHomeIntroReveal() {
  const stage = document.getElementById("home-hero-stage");
  const content = document.getElementById("home-hero-content");
  const card = document.getElementById("home-intro-card");
  if (!stage || !content || !card) return;
  const headingZone = card.querySelector(".home-intro-heading-zone") || card;

  let restCardRect = null;
  let closeTimer = null;
  let pinnedByTap = false;

  const openCard = () => {
    clearTimeout(closeTimer);
    if (!content.classList.contains("is-expanded")) {
      restCardRect = card.getBoundingClientRect();
      content.classList.add("is-expanded");
      card.setAttribute("aria-expanded", "true");
    }
  };

  const closeCard = () => {
    clearTimeout(closeTimer);
    pinnedByTap = false;
    content.classList.remove("is-expanded");
    card.setAttribute("aria-expanded", "false");
    restCardRect = null;
  };

  const inRect = (x, y, rect, pad = 12) =>
    !!rect &&
    x >= rect.left - pad &&
    x <= rect.right + pad &&
    y >= rect.top - pad &&
    y <= rect.bottom + pad;

  // Trigger automatically whenever mouse hovers over the heading card!
  headingZone.addEventListener("mouseenter", () => {
    openCard();
  });
  card.addEventListener("mouseenter", () => {
    openCard();
  });

  // While expanded, keep open smoothly if pointer stays on the original heading spot OR moves into the revealed card (zero jitter)
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || pinnedByTap) return;
    if (!content.classList.contains("is-expanded")) return;
    const liveCardRect = card.getBoundingClientRect();
    const insideCard = inRect(e.clientX, e.clientY, liveCardRect, 14);
    const insideRestCard = inRect(e.clientX, e.clientY, restCardRect, 14);
    if (insideCard || insideRestCard) {
      clearTimeout(closeTimer);
    } else {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(closeCard, 160);
    }
  });

  stage.addEventListener("mouseleave", () => {
    if (!pinnedByTap) {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(closeCard, 120);
    }
  });

  // Touch / click fallback for mobile & keyboard users
  headingZone.addEventListener("click", (e) => {
    e.stopPropagation();
    if (content.classList.contains("is-expanded") && pinnedByTap) {
      closeCard();
    } else {
      pinnedByTap = true;
      openCard();
    }
  });

  document.addEventListener("click", (e) => {
    if (pinnedByTap && !card.contains(e.target)) {
      closeCard();
    }
  });

  // Mobile: automatically reveal THE PROJECT details as soon as the user scrolls slightly upward
  const onMobileScrollReveal = () => {
    if (window.innerWidth > 820) return;
    const y = window.scrollY || 0;
    if (y > 14) {
      openCard();
    } else if (y <= 6 && !pinnedByTap) {
      closeCard();
    }
  };
  window.addEventListener("scroll", onMobileScrollReveal, { passive: true });
  onMobileScrollReveal();
}

function initTrowelDigCursor() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  let releaseTimer = null;

  const triggerDig = (e) => {
    const target = e.target.closest(
      "button, a, [role='button'], .cat-nav-btn, .cat-btn-21, .btn, .stage-btn, .seg-btn, .dig-circle-btn, .auth-circle-btn, .specimen-card, .hotspot-pin, .hotspot-list-btn, .page-top-btn"
    );
    if (!target) return;

    clearTimeout(releaseTimer);
    document.documentElement.classList.add("trowel-digging");

    // Spawn 4 subtle playful sand/earth specks flying from the trowel tip!
    const colors = ["#b89862", "#857451", "#d9c195", "#a34f38"];
    const vectors = [
      [-11, -13],
      [9, -15],
      [-6, -20],
      [14, -9]
    ];
    vectors.forEach(([vx, vy], i) => {
      const speck = document.createElement("span");
      speck.className = "trowel-scoop-speck";
      speck.style.left = `${e.clientX + (i % 2 ? 2 : -2)}px`;
      speck.style.top = `${e.clientY + 2}px`;
      speck.style.background = colors[i % colors.length];
      speck.style.setProperty("--dx", `${vx + (Math.random() - 0.5) * 6}px`);
      speck.style.setProperty("--dy", `${vy + (Math.random() - 0.5) * 5}px`);
      document.body.appendChild(speck);
      setTimeout(() => speck.remove(), 340);
    });

    releaseTimer = setTimeout(() => {
      document.documentElement.classList.remove("trowel-digging");
    }, 230);
  };

  document.addEventListener("pointerdown", triggerDig, { passive: true });
}

// =========================================================================
// Apple-Style Side-by-Side 3D Specimen Compare Engine (Up to 3 Models)
// =========================================================================
const COMPARE_STORAGE_KEY = "bb_cuhk_compare_v1";
const COMPARE_MAX_SLOTS = 3;
let compareViewers = [null, null, null];
let compareSurfaceMode = "textured";
let compareSpinAll = false;
let compareSyncRotate = true;
let compareSyncResize = true;
let compareAnnotationsOn = false;
let compareBrightnessAuto = true;
let compareBrightnessVal = 1.3;
let compareViewerModPromise = null;

function canAccessSpecimenForCompare(sp) {
  if (!sp) return false;
  if (!sp.restricted) return true;
  return Boolean(getCurrentUser() && hasAcceptedHumanEthics());
}

function getAvailableCompareSpecimens() {
  return SPECIMENS.filter((sp) => canAccessSpecimenForCompare(sp)).map((sp) => getSpecimenData(sp));
}

function getCompareSlots() {
  let raw = ["", "", ""];
  try {
    const saved = JSON.parse(sessionStorage.getItem(COMPARE_STORAGE_KEY) || "null");
    if (Array.isArray(saved)) {
      raw = [saved[0] || "", saved[1] || "", saved[2] || ""];
    }
  } catch {}
  const allowedIds = new Set(getAvailableCompareSpecimens().map((s) => s.id));
  return raw.map((id) => (id && allowedIds.has(id) ? id : ""));
}

function setCompareSlots(slots) {
  const clean = [slots[0] || "", slots[1] || "", slots[2] || ""];
  try {
    sessionStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(clean));
  } catch {}
  renderCompareTray();
  syncCompareCardButtons();
  updateSpecimenCompareBtn();
}

function isSpecimenCompared(id) {
  return Boolean(id) && getCompareSlots().includes(id);
}

function toggleCompareSpecimen(id) {
  if (!id) return false;
  const sp = SPECIMENS.find((s) => s.id === id);
  if (!canAccessSpecimenForCompare(sp)) {
    alert("Sign in and agree to the Teaching Ethics & Terms of Use to compare Human Bones specimens.");
    return false;
  }
  const slots = getCompareSlots();
  const idx = slots.indexOf(id);
  if (idx !== -1) {
    slots[idx] = "";
    // Compact remaining slots left
    const compacted = slots.filter(Boolean);
    while (compacted.length < COMPARE_MAX_SLOTS) compacted.push("");
    setCompareSlots(compacted);
    return false;
  }
  const emptyIdx = slots.indexOf("");
  if (emptyIdx === -1) {
    alert("You can compare up to 3 specimens at a time. Remove one from the Compare bar to add another.");
    return false;
  }
  slots[emptyIdx] = id;
  setCompareSlots(slots);
  return true;
}

function syncCompareCardButtons() {
  document.querySelectorAll("[data-compare-specimen]").forEach((btn) => {
    const id = btn.getAttribute("data-compare-specimen");
    const active = isSpecimenCompared(id);
    btn.classList.toggle("is-compared", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    btn.textContent = active ? "✓ Compare" : "+ Compare";
    btn.title = active ? "Remove from 3D comparison" : "Add to 3D comparison (up to 3)";
  });
}

function updateSpecimenCompareBtn() {
  const btn = document.getElementById("btn-compare-specimen");
  if (!btn || !activeSpecimen) return;
  const active = isSpecimenCompared(activeSpecimen.id);
  btn.classList.toggle("is-compared", active);
  btn.setAttribute("aria-pressed", active ? "true" : "false");
  btn.textContent = active ? "✓ In Compare" : "Compare";
}

let activeElasticCompareSlot = 0;
let lastElasticSwitchMs = 0;
let elasticScrollRaf = null;
let elasticScrollBound = false;

function getGridColumnCount(grid) {
  if (window.innerWidth <= 820) return 1;
  if (window.innerWidth <= 1024) return 2;
  if (!grid) return 4;
  const tpl = (window.getComputedStyle(grid).gridTemplateColumns || "").trim();
  const repeatMatch = tpl.match(/^repeat\(\s*(\d+)/i);
  if (repeatMatch) return Math.max(1, parseInt(repeatMatch[1], 10));
  const pxCols = tpl.split(/\s+/).filter((tok) => /^\d+(\.\d+)?px$/i.test(tok)).length;
  return pxCols > 0 ? pxCols : 4;
}

function rebuildCompareRowSlots(grid) {
  if (!grid) return;
  // Remove any existing row slots first
  grid.querySelectorAll(".compare-row-slot").forEach((el) => el.remove());

  const cards = Array.from(grid.querySelectorAll(":scope > .specimen-card"));
  if (!cards.length) return;

  const cols = getGridColumnCount(grid);
  const numRows = Math.ceil(cards.length / cols);

  const makeSlot = (slotIndex) => {
    const slot = document.createElement("div");
    slot.className = "compare-row-slot";
    slot.setAttribute("data-row-slot", String(slotIndex));
    slot.innerHTML = `<div class="compare-row-slot-inner"><div class="compare-elastic-bar"></div></div>`;
    return slot;
  };

  // Insert slot 0 before Row 1, slot 1..numRows-1 between rows, and slot numRows after last row
  for (let r = 0; r < numRows; r++) {
    const firstCardOfRow = cards[r * cols];
    if (firstCardOfRow) {
      grid.insertBefore(makeSlot(r), firstCardOfRow);
    }
  }
  grid.appendChild(makeSlot(numRows));

  activeElasticCompareSlot = 0;
  bindElasticCompareScroll();
}

function computeTargetElasticSlot(grid, totalSlots) {
  if (!grid || totalSlots <= 1) return 0;
  const maxSlot = totalSlots - 1;
  const rect = grid.getBoundingClientRect();
  const scrollY = window.scrollY;
  const winH = window.innerHeight;
  const docH = document.documentElement.scrollHeight;
  const maxScroll = Math.max(1, docH - winH);

  // Only jump below the final row when genuinely near the bottom of the page
  if (scrollY >= maxScroll - 45) {
    return maxSlot;
  }

  // Sit cleanly above Row 1 until the user starts scrolling into the specimen rows
  if (rect.top >= 200) {
    return 0;
  }

  // Map scroll progress through the remaining scrollable distance across slots 0 .. maxSlot
  const gridStartScroll = Math.max(0, scrollY + rect.top - 200);
  const remainingScroll = Math.max(80, (maxScroll - 45) - gridStartScroll);
  const progress = Math.max(0, Math.min(1, (scrollY - gridStartScroll) / remainingScroll));
  return Math.min(maxSlot, Math.max(0, Math.round(progress * maxSlot)));
}

function updateElasticCompareSlotPosition(force = false) {
  const grid = document.getElementById("cat-specimen-grid");
  const isOnCategoryPage = (window.location.hash || "").startsWith("#/category/");
  const selectedIds = getCompareSlots().filter(Boolean);
  if (!grid || !isOnCategoryPage) return;

  const slots = Array.from(grid.querySelectorAll(":scope > .compare-row-slot"));
  if (!slots.length) return;

  if (selectedIds.length === 0) {
    slots.forEach((s) => s.classList.remove("is-open"));
    return;
  }

  const now = performance.now();
  const target = computeTargetElasticSlot(grid, slots.length);
  if (!force && target === activeElasticCompareSlot) return;
  if (!force && now - lastElasticSwitchMs < 260) return;

  activeElasticCompareSlot = target;
  lastElasticSwitchMs = now;
  slots.forEach((s, idx) => {
    s.classList.toggle("is-open", idx === activeElasticCompareSlot);
  });
}

function bindElasticCompareScroll() {
  if (elasticScrollBound) return;
  elasticScrollBound = true;

  window.addEventListener(
    "scroll",
    () => {
      if (elasticScrollRaf !== null) return;
      elasticScrollRaf = requestAnimationFrame(() => {
        elasticScrollRaf = null;
        updateElasticCompareSlotPosition(false);
      });
    },
    { passive: true }
  );

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const grid = document.getElementById("cat-specimen-grid");
      if (grid && (window.location.hash || "").startsWith("#/category/")) {
        rebuildCompareRowSlots(grid);
        renderCompareTray();
      }
    }, 180);
  });
}

function renderCompareTray() {
  const tray = document.getElementById("compare-tray");
  if (tray) tray.style.display = "none";

  const hash = window.location.hash || "";
  const isOnCategoryPage = hash.startsWith("#/category/");
  const selectedIds = getCompareSlots().filter(Boolean);
  const grid = document.getElementById("cat-specimen-grid");
  if (!grid || !isOnCategoryPage) return;

  const slots = Array.from(grid.querySelectorAll(":scope > .compare-row-slot"));
  if (!slots.length) return;

  if (selectedIds.length === 0) {
    slots.forEach((s) => s.classList.remove("is-open"));
    return;
  }

  const chipsHTML = selectedIds
    .map((id) => {
      const sp = getSpecimenData(SPECIMENS.find((s) => s.id === id));
      if (!sp) return "";
      return `
        <div class="compare-tray-chip" title="${sp.title}">
          <img src="${sp.thumbnail}" alt="" />
          <span>${sp.title}</span>
          <button type="button" data-tray-remove="${sp.id}" aria-label="Remove ${sp.title}">&times;</button>
        </div>
      `;
    })
    .join("");

  const barHTML = `
    <div class="compare-elastic-left">
      <span class="compare-elastic-label">Compare Queue</span>
      <div class="compare-tray-items">${chipsHTML}</div>
    </div>
    <div class="compare-tray-actions">
      <button type="button" class="btn btn-primary btn-sm" data-inline-open-compare>Compare (${selectedIds.length}/3)</button>
      <button type="button" class="btn btn-gray btn-sm" data-inline-clear-compare>Clear</button>
    </div>
  `;

  slots.forEach((slot) => {
    const bar = slot.querySelector(".compare-elastic-bar");
    if (!bar) return;
    bar.innerHTML = barHTML;
    bar.querySelectorAll("[data-tray-remove]").forEach((b) => {
      b.addEventListener("click", () => {
        toggleCompareSpecimen(b.getAttribute("data-tray-remove"));
      });
    });
    bar.querySelector("[data-inline-open-compare]")?.addEventListener("click", () => {
      window.location.hash = "#/compare";
    });
    bar.querySelector("[data-inline-clear-compare]")?.addEventListener("click", () => {
      setCompareSlots(["", "", ""]);
    });
  });

  updateElasticCompareSlotPosition(true);
}

function disposeCompareViewerSlot(slotIdx) {
  if (compareViewers[slotIdx]) {
    try {
      compareViewers[slotIdx].dispose();
    } catch {}
    compareViewers[slotIdx] = null;
  }
}

function disposeCompareViewers() {
  for (let i = 0; i < COMPARE_MAX_SLOTS; i++) {
    disposeCompareViewerSlot(i);
  }
}

async function getViewerClass() {
  if (!compareViewerModPromise) {
    compareViewerModPromise = import("./viewer.js?v=13");
  }
  const mod = await compareViewerModPromise;
  return mod.ArchaeologyViewer;
}

function formatSpecimenDims(sp) {
  if (!sp?.dimsMeters) return "—";
  const { x, y, z } = sp.dimsMeters;
  if (sp.unit === "m") {
    return `${x.toFixed(2)} × ${y.toFixed(2)} × ${z.toFixed(2)} m`;
  }
  return `${(x * 100).toFixed(1)} × ${(y * 100).toFixed(1)} × ${(z * 100).toFixed(1)} cm`;
}

function getSpecimenMaxDimMeters(sp) {
  if (!sp?.dimsMeters) return 0;
  return Math.max(sp.dimsMeters.x || 0, sp.dimsMeters.y || 0, sp.dimsMeters.z || 0);
}

function buildCompareSelectOptions(selectedId, available) {
  const grouped = new Map();
  available.forEach((sp) => {
    if (!grouped.has(sp.category)) grouped.set(sp.category, []);
    grouped.get(sp.category).push(sp);
  });

  let html = `<option value="">— Select a 3D Specimen —</option>`;
  grouped.forEach((list, catName) => {
    html += `<optgroup label="${catName}">`;
    list.forEach((sp) => {
      const sel = sp.id === selectedId ? "selected" : "";
      html += `<option value="${sp.id}" ${sel}>${sp.title} (${sp.sampleNo})</option>`;
    });
    html += `</optgroup>`;
  });
  return html;
}

function renderCompareSpecsTable(slotSpecs) {
  const wrap = document.getElementById("compare-specs-wrap");
  if (!wrap) return;
  const activeCount = slotSpecs.filter(Boolean).length;
  if (activeCount === 0) {
    wrap.innerHTML = `<p style="padding:20px; text-align:center; color:var(--ink-gray); font-size:13.5px; margin:0;">Choose up to 3 specimens from the dropdowns above to compare their archaeological specifications side by side.</p>`;
    return;
  }

  const maxMeters = Math.max(0.01, ...slotSpecs.map((sp) => getSpecimenMaxDimMeters(sp)));
  const rows = [
    { label: "Sample No.", render: (sp) => `<strong>${sp.sampleNo}</strong>` },
    { label: "Category", render: (sp) => sp.category },
    { label: "Element / Type", render: (sp) => sp.element || sp.objectType || "—" },
    {
      label: "Dimensions (W×H×D)",
      render: (sp) => {
        const pct = Math.max(8, Math.round((getSpecimenMaxDimMeters(sp) / maxMeters) * 100));
        return `
          <div>${formatSpecimenDims(sp)}</div>
          <div class="compare-scale-bar-track" title="Relative largest dimension compared across selected specimens">
            <div class="compare-scale-bar-fill" style="width:${pct}%;"></div>
          </div>
        `;
      }
    },
    { label: "Archaeological Site", render: (sp) => sp.site || "—" },
    { label: "Period", render: (sp) => sp.period || "—" },
    { label: "Material", render: (sp) => sp.material || "—" },
    { label: "Scanned By", render: (sp) => sp.scannedBy || "—" },
    { label: "Notes & Summary", render: (sp) => sp.summaryHtml || sp.summary || "—" }
  ];

  wrap.innerHTML = `
    <table class="compare-specs-table">
      <tbody>
        ${rows
          .map(
            (row) => `
          <tr>
            <th>${row.label}</th>
            ${slotSpecs
              .map((sp) => `<td>${sp ? row.render(sp) : `<span style="color:var(--ink-gray);">—</span>`}</td>`)
              .join("")}
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function showCompareSlotHotspotTip(slotIdx, hs) {
  const tip = document.getElementById(`cmp-hotspot-tip-${slotIdx}`);
  if (!tip || !hs) return;
  tip.innerHTML = `
    <div class="compare-hotspot-tip-head">
      <strong>#${hs.index} ${hs.label}</strong>
      <button type="button" class="compare-hotspot-tip-close" aria-label="Close">&times;</button>
    </div>
    <div>${hs.description || ""}</div>
  `;
  tip.classList.add("visible");
  tip.querySelector(".compare-hotspot-tip-close")?.addEventListener("click", () => {
    tip.classList.remove("visible");
  });
}

async function mountCompareSlotViewer(slotIdx, sp) {
  disposeCompareViewerSlot(slotIdx);
  const host = document.getElementById(`cmp-canvas-host-${slotIdx}`);
  const hsLayer = document.getElementById(`cmp-hotspot-layer-${slotIdx}`);
  const loadEl = document.getElementById(`cmp-loading-${slotIdx}`);
  if (!host || !sp) return;

  host.innerHTML = "";
  if (loadEl) loadEl.classList.remove("hidden");

  try {
    const ArchaeologyViewer = await getViewerClass();
    // Guard against slot changing while async import was in flight
    if (getCompareSlots()[slotIdx] !== sp.id) return;

    const v = new ArchaeologyViewer({
      canvasWrap: host,
      hotspotLayer: hsLayer,
      initialAutoSpin: compareSpinAll,
      onHotspotSelect: (hs) => showCompareSlotHotspotTip(slotIdx, hs),
      onHotspotHover: (hs) => showCompareSlotHotspotTip(slotIdx, hs),
      onCameraOrbit: (delta) => {
        if (!compareSyncRotate && !compareSyncResize) return;
        compareViewers.forEach((other, oIdx) => {
          if (other && oIdx !== slotIdx) {
            other.applySyncedOrbit({
              ...delta,
              syncRotate: compareSyncRotate,
              syncResize: compareSyncResize
            });
          }
        });
      }
    });
    compareViewers[slotIdx] = v;

    const effectiveSp = { ...sp, hotspots: getActiveBaseHotspots(sp) };
    await v.loadSpecimen(effectiveSp, getCustomHotspots(sp.id));
    if (v._disposed) return;

    const isSiteModel = sp.categorySlug === "features" || sp.unit === "m";
    v.setLightingPreset(isSiteModel ? "studio" : "all-lit");
    v.setSurfaceMode(compareSurfaceMode);
    if (compareBrightnessAuto) {
      v.setAutoBrightness(true);
    } else {
      v.setAutoBrightness(false);
      v.setBrightness(compareBrightnessVal);
    }
    v.setAutoSpin(compareSpinAll);
    v.setHotspotsVisible(compareAnnotationsOn);
    v.resize();
    if (loadEl) loadEl.classList.add("hidden");
  } catch (err) {
    console.error(`Compare viewer slot ${slotIdx} error:`, err);
    if (loadEl) {
      loadEl.innerHTML = `<span>Unable to load 3D model</span>`;
    }
  }
}

function exitCompareToArchives() {
  setCompareSlots(["", "", ""]);
  disposeCompareViewers();
  window.location.hash = "#/models";
}

function openComparePage() {
  const available = getAvailableCompareSpecimens();
  let slots = getCompareSlots().filter(Boolean);

  // If user arrives directly at #/compare with 0 selected models, pre-populate an engaging 2- or 3-model comparison
  if (slots.length === 0 && available.length >= 2) {
    const humanDefaults = ["human_cuhk_mandible", "human_sdl24_mandible", "human_sdl25_mandible"].filter((id) =>
      available.some((s) => s.id === id)
    );
    if (humanDefaults.length >= 2) {
      slots = humanDefaults.slice(0, 3);
    } else {
      const publicDefaults = ["faunal_cu542", "faunal_cu227_dolphin", "jar"].filter((id) =>
        available.some((s) => s.id === id)
      );
      slots = publicDefaults.length >= 2 ? publicDefaults.slice(0, 3) : available.slice(0, 2).map((s) => s.id);
    }
    const padded = [slots[0] || "", slots[1] || "", slots[2] || ""];
    setCompareSlots(padded);
  }

  const grid = document.getElementById("compare-columns-grid");
  if (!grid) return;

  disposeCompareViewers();

  const activeSpecs = slots.map((id) => available.find((s) => s.id === id)).filter(Boolean);
  if (activeSpecs.length === 0) {
    exitCompareToArchives();
    return;
  }

  // Dynamic 1 / 2 / 3 column grid — never show an empty placeholder box!
  grid.classList.remove("cols-1", "cols-2", "cols-3");
  grid.classList.add(`cols-${Math.min(3, Math.max(1, activeSpecs.length))}`);

  const addBtn = document.getElementById("btn-cmp-add-slot");
  if (addBtn) {
    if (activeSpecs.length < COMPARE_MAX_SLOTS && available.length > activeSpecs.length) {
      addBtn.style.display = "inline-flex";
      addBtn.textContent = activeSpecs.length === 1 ? "+ Add 2nd Model" : "+ Add 3rd Model";
    } else {
      addBtn.style.display = "none";
    }
  }

  grid.innerHTML = activeSpecs
    .map((sp, idx) => {
      return `
        <div class="compare-col" data-compare-slot="${idx}">
          <div class="compare-col-head">
            <div class="compare-col-label-row">
              <span class="compare-slot-badge">Model ${idx + 1}</span>
              <button type="button" class="compare-slot-clear" data-clear-slot="${idx}">Remove &times;</button>
            </div>
            <select class="compare-select" data-slot-select="${idx}" aria-label="Select 3D specimen for comparison slot ${idx + 1}">
              ${buildCompareSelectOptions(sp.id, available)}
            </select>
          </div>
          <div class="compare-stage-box">
            <div class="compare-canvas-host" id="cmp-canvas-host-${idx}"></div>
            <div class="compare-hotspot-layer" id="cmp-hotspot-layer-${idx}"></div>
            <div class="compare-hotspot-tip" id="cmp-hotspot-tip-${idx}"></div>
            <div class="compare-stage-loading" id="cmp-loading-${idx}">
              <div class="spinner"></div>
              <span>Loading 3D model...</span>
            </div>
          </div>
          <div class="compare-col-foot">
            <button type="button" class="stage-btn" data-reset-slot="${idx}">Reset View</button>
            <a href="#/specimen/${sp.id}" class="compare-open-link">Open Full 3D Lab &rarr;</a>
          </div>
        </div>
      `;
    })
    .join("");

  renderCompareSpecsTable(activeSpecs);

  // Bind per-slot dropdowns, remove buttons, and reset buttons
  grid.querySelectorAll("[data-slot-select]").forEach((sel) => {
    sel.addEventListener("change", () => {
      const idx = Number(sel.getAttribute("data-slot-select"));
      const next = getCompareSlots().filter(Boolean);
      if (!sel.value) {
        next.splice(idx, 1);
      } else {
        next[idx] = sel.value;
      }
      if (next.length === 0) {
        exitCompareToArchives();
        return;
      }
      setCompareSlots([next[0] || "", next[1] || "", next[2] || ""]);
      openComparePage();
    });
  });

  grid.querySelectorAll("[data-clear-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-clear-slot"));
      const next = getCompareSlots().filter(Boolean);
      next.splice(idx, 1);
      if (next.length === 0) {
        exitCompareToArchives();
        return;
      }
      setCompareSlots([next[0] || "", next[1] || "", next[2] || ""]);
      openComparePage();
    });
  });

  grid.querySelectorAll("[data-reset-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-reset-slot"));
      compareViewers[idx]?.resetView();
    });
  });

  // Mount live 3D viewers for active models
  activeSpecs.forEach((sp, idx) => {
    mountCompareSlotViewer(idx, sp);
  });
}

function bindCompareControls() {
  document.getElementById("btn-compare-specimen")?.addEventListener("click", () => {
    if (!activeSpecimen) return;
    toggleCompareSpecimen(activeSpecimen.id);
  });

  document.getElementById("btn-tray-open-compare")?.addEventListener("click", () => {
    window.location.hash = "#/compare";
  });

  document.getElementById("btn-tray-clear")?.addEventListener("click", () => {
    setCompareSlots(["", "", ""]);
  });

  document.querySelectorAll("[data-cmp-surface]").forEach((btn) => {
    btn.addEventListener("click", () => {
      compareSurfaceMode = btn.getAttribute("data-cmp-surface") || "textured";
      document.querySelectorAll("[data-cmp-surface]").forEach((b) => b.classList.toggle("active", b === btn));
      compareViewers.forEach((v) => v?.setSurfaceMode(compareSurfaceMode));
    });
  });

  // Global Brightness Slider + Auto
  const cmpSlider = document.getElementById("cmp-brightness-slider");
  const cmpVal = document.getElementById("cmp-brightness-val");
  const cmpAutoBtn = document.getElementById("btn-cmp-auto-brightness");

  cmpSlider?.addEventListener("input", () => {
    const pct = Number(cmpSlider.value) || 130;
    compareBrightnessAuto = false;
    compareBrightnessVal = pct / 100;
    if (cmpVal) cmpVal.textContent = `${pct}%`;
    cmpAutoBtn?.classList.remove("active");
    compareViewers.forEach((v) => {
      if (!v) return;
      v.setAutoBrightness(false);
      v.setBrightness(compareBrightnessVal);
    });
  });

  cmpAutoBtn?.addEventListener("click", () => {
    compareBrightnessAuto = true;
    cmpAutoBtn.classList.add("active");
    let firstPct = 130;
    compareViewers.forEach((v, i) => {
      if (!v) return;
      const b = v.setAutoBrightness(true);
      if (i === 0 && typeof b === "number") firstPct = Math.round(b * 100);
    });
    if (cmpSlider) cmpSlider.value = String(firstPct);
    if (cmpVal) cmpVal.textContent = `${firstPct}%`;
  });

  // Sync Manual Rotation Toggle (drag 1 model -> all models rotate together!)
  const syncBtn = document.getElementById("btn-cmp-sync-rotate");
  syncBtn?.addEventListener("click", () => {
    compareSyncRotate = !compareSyncRotate;
    syncBtn.classList.toggle("active", compareSyncRotate);
    syncBtn.textContent = `Sync Rotate: ${compareSyncRotate ? "ON" : "OFF"}`;
  });

  // Sync Manual Resize / Zoom Toggle (scroll/pinch 1 model -> all models zoom together!)
  const syncResizeBtn = document.getElementById("btn-cmp-sync-resize");
  syncResizeBtn?.addEventListener("click", () => {
    compareSyncResize = !compareSyncResize;
    syncResizeBtn.classList.toggle("active", compareSyncResize);
    syncResizeBtn.textContent = `Sync Resize: ${compareSyncResize ? "ON" : "OFF"}`;
  });

  // Spin All Turntable Toggle
  const spinBtn = document.getElementById("btn-cmp-spin-all");
  spinBtn?.addEventListener("click", () => {
    compareSpinAll = !compareSpinAll;
    spinBtn.classList.toggle("active", compareSpinAll);
    spinBtn.textContent = `Spin All: ${compareSpinAll ? "ON" : "OFF"}`;
    compareViewers.forEach((v) => v?.setAutoSpin(compareSpinAll));
  });

  // Annotations Toggle across all compared models
  const annBtn = document.getElementById("btn-cmp-annotations");
  annBtn?.addEventListener("click", () => {
    compareAnnotationsOn = !compareAnnotationsOn;
    annBtn.classList.toggle("active", compareAnnotationsOn);
    annBtn.textContent = `Annotations: ${compareAnnotationsOn ? "ON" : "OFF"}`;
    compareViewers.forEach((v, idx) => {
      v?.setHotspotsVisible(compareAnnotationsOn);
      if (!compareAnnotationsOn) {
        document.getElementById(`cmp-hotspot-tip-${idx}`)?.classList.remove("visible");
      }
    });
  });

  // + Add 2nd / 3rd Model button
  document.getElementById("btn-cmp-add-slot")?.addEventListener("click", () => {
    const available = getAvailableCompareSpecimens();
    const current = getCompareSlots().filter(Boolean);
    if (current.length >= COMPARE_MAX_SLOTS) return;
    const nextSp = available.find((s) => !current.includes(s.id));
    if (!nextSp) return;
    current.push(nextSp.id);
    setCompareSlots([current[0] || "", current[1] || "", current[2] || ""]);
    openComparePage();
  });

  document.getElementById("btn-cmp-reset-all")?.addEventListener("click", () => {
    compareViewers.forEach((v) => v?.resetView());
  });

  document.getElementById("btn-cmp-clear-all")?.addEventListener("click", () => {
    exitCompareToArchives();
  });
}

// =========================================================================
// Boot
// =========================================================================
initThemeState();
initScrollEffects();
initGlobalSearch();
initHomeIntroReveal();
bindDigCards(document);
initTrowelDigCursor();
bindNavSmoothScroll();
bindCompareControls();
renderAuthUI();
renderPartnerMarquee();
bindStageControls();
handleRoute();
initSupabaseAuth();
initHeroTimeLapse(document.getElementById("home-hero-timelapse"), {
  imgSrc: "assets/images/cuhk_hero_neutral.png",
  maskSrc: "assets/images/cuhk_sky_mask.png?v=3"
});

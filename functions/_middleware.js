/**
 * Cloudflare Pages Server-Side Password Gate for Beyond Boundaries (CUHK)
 *
 * - Default password: "cuhk" (override anytime via Cloudflare Pages env var SITE_PASSWORD)
 * - Set env var SITE_LOCK_DISABLED="true" in Cloudflare Pages to open the site publicly without code changes
 * - Visit /__lock anytime to clear the preview cookie and test the password screen again
 */

const COOKIE_NAME = "bb_preview_auth";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days
const PUBLIC_LOGO_PATHS = new Set([
  "/assets/logos/beyond_boundaries.png",
  "/favicon.ico"
]);

async function computeToken(password, salt) {
  const data = new TextEncoder().encode(`bb-cuhk-gate-v1:${password}:${salt}`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getCookieValue(cookieHeader, name) {
  if (!cookieHeader) return "";
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return "";
}

function sanitizeNextPath(raw) {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/";
  }
  if (raw.startsWith("/__unlock") || raw.startsWith("/__lock")) {
    return "/";
  }
  return raw;
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderGatePage({ nextPath = "/", errorMsg = "" }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Preview Access — Beyond Boundaries (CUHK)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-page: #f6f3ec;
      --bg-card: #ffffff;
      --ink-black: #1e1a16;
      --ink-gray: #6f665a;
      --border-light: #e5ded2;
      --border-rule: #d5cbba;
      --ochre: #b5823c;
      --terracotta: #9e4b35;
      --terracotta-dark: #7d3826;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background:
        radial-gradient(circle at 18% 18%, rgba(181, 130, 60, 0.08), transparent 46%),
        radial-gradient(circle at 82% 84%, rgba(158, 75, 53, 0.07), transparent 48%),
        var(--bg-page);
      color: var(--ink-black);
      font-family: 'Noto Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .gate-card {
      width: 100%;
      max-width: 440px;
      background: var(--bg-card);
      border: 1px solid var(--border-light);
      border-top: 3px solid var(--ochre);
      border-radius: 10px;
      padding: 36px 32px 32px;
      box-shadow: 0 18px 46px rgba(36, 28, 19, 0.08);
      text-align: center;
    }
    .gate-logo {
      max-width: 290px;
      width: 100%;
      height: auto;
      margin: 0 auto 18px;
      display: block;
    }
    .gate-kicker {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--terracotta);
      margin-bottom: 8px;
    }
    .gate-title {
      margin: 0 0 8px;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.01em;
    }
    .gate-desc {
      margin: 0 0 24px;
      font-size: 13.5px;
      color: var(--ink-gray);
      line-height: 1.65;
    }
    .gate-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
      text-align: left;
    }
    .gate-label {
      font-size: 11.5px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--ink-gray);
      margin-bottom: -4px;
    }
    .gate-input {
      width: 100%;
      padding: 12px 14px;
      border-radius: 6px;
      border: 1.5px solid var(--border-rule);
      background: #faf8f4;
      color: var(--ink-black);
      font-family: inherit;
      font-size: 15px;
      outline: none;
      transition: border-color 0.2s ease, background-color 0.2s ease;
    }
    .gate-input:focus {
      border-color: var(--terracotta);
      background: #ffffff;
    }
    .gate-btn {
      width: 100%;
      margin-top: 4px;
      padding: 12px 18px;
      border-radius: 6px;
      border: 1.5px solid var(--terracotta);
      background: var(--terracotta);
      color: #ffffff;
      font-family: inherit;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.04em;
      cursor: pointer;
      transition: background-color 0.22s ease, transform 0.18s ease;
    }
    .gate-btn:hover {
      background: var(--terracotta-dark);
      border-color: var(--terracotta-dark);
    }
    .gate-btn:active {
      transform: translateY(1px);
    }
    .gate-error {
      background: rgba(158, 75, 53, 0.09);
      border: 1px solid rgba(158, 75, 53, 0.28);
      color: var(--terracotta-dark);
      font-size: 13px;
      font-weight: 500;
      padding: 10px 12px;
      border-radius: 6px;
      text-align: center;
    }
    .gate-foot {
      margin-top: 22px;
      padding-top: 16px;
      border-top: 1px solid var(--border-light);
      font-size: 11.5px;
      color: var(--ink-gray);
    }
  </style>
</head>
<body>
  <main class="gate-card">
    <img class="gate-logo" src="/assets/logos/beyond_boundaries.png" alt="Beyond Boundaries — Expanding Archaeological Learning Through Technology" />
    <div class="gate-kicker">Private Preview · CUHK Anthropology</div>
    <h1 class="gate-title">Enter Access Password</h1>
    <p class="gate-desc">
      This archaeological 3D teaching archive is currently restricted to invited faculty and students.
    </p>
    <form class="gate-form" method="POST" action="/__unlock">
      <input type="hidden" name="next" value="${escapeAttr(nextPath)}" />
      ${errorMsg ? `<div class="gate-error" role="alert">${escapeAttr(errorMsg)}</div>` : ""}
      <label class="gate-label" for="gate-password">Password</label>
      <input
        id="gate-password"
        class="gate-input"
        type="password"
        name="password"
        placeholder="Enter preview password"
        autocomplete="current-password"
        required
        autofocus
      />
      <button class="gate-btn" type="submit">Unlock Archive</button>
    </form>
    <div class="gate-foot">
      Department of Anthropology · The Chinese University of Hong Kong
    </div>
  </main>
</body>
</html>`;
}

export async function onRequest(context) {
  const { request, env, next } = context;

  // One-click public switch via Cloudflare Pages Environment Variable
  if (String(env.SITE_LOCK_DISABLED || "").toLowerCase() === "true") {
    return next();
  }

  const url = new URL(request.url);
  const expectedPassword = env.SITE_PASSWORD || "cuhk";
  const secretSalt = env.SITE_LOCK_SALT || "beyond-boundaries-cuhk-2026";
  const expectedToken = await computeToken(expectedPassword, secretSalt);
  const secureFlag = url.protocol === "https:" ? "; Secure" : "";

  // Allow locking / clearing cookie for testing
  if (url.pathname === "/__lock") {
    return new Response(null, {
      status: 303,
      headers: {
        Location: "/",
        "Set-Cookie": `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`,
        "Cache-Control": "no-store"
      }
    });
  }

  // Handle password submission
  if (url.pathname === "/__unlock" && request.method === "POST") {
    let submittedPassword = "";
    let nextPath = "/";
    try {
      const formData = await request.formData();
      submittedPassword = String(formData.get("password") || "").trim();
      nextPath = sanitizeNextPath(String(formData.get("next") || "/"));
    } catch {
      submittedPassword = "";
    }

    if (constantTimeEqual(submittedPassword, expectedPassword)) {
      return new Response(null, {
        status: 303,
        headers: {
          Location: nextPath,
          "Set-Cookie": `${COOKIE_NAME}=${expectedToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}${secureFlag}`,
          "Cache-Control": "no-store"
        }
      });
    }

    return new Response(
      renderGatePage({
        nextPath,
        errorMsg: "Incorrect password. Please try again."
      }),
      {
        status: 401,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow"
        }
      }
    );
  }

  // Allow ONLY the lock-screen logo image to load before unlock
  if (request.method === "GET" && PUBLIC_LOGO_PATHS.has(url.pathname)) {
    return next();
  }

  // Verify signed session cookie
  const cookieToken = getCookieValue(request.headers.get("Cookie"), COOKIE_NAME);
  if (cookieToken && constantTimeEqual(cookieToken, expectedToken)) {
    return next();
  }

  // Block non-HTML assets cleanly with 401 if unauthenticated
  const accept = request.headers.get("Accept") || "";
  if (url.pathname.startsWith("/assets/") && !accept.includes("text/html")) {
    return new Response("Unauthorized", {
      status: 401,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  }

  // Serve the branded Beyond Boundaries password gate
  const nextPath = sanitizeNextPath(url.pathname + url.search);
  return new Response(renderGatePage({ nextPath }), {
    status: 401,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

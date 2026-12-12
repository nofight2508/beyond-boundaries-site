// Cloudflare Pages Functions — Server-Side Site Password Gate
// Protects all HTML, JS, images, and 3D .glb files before any asset is served.
// You can change the password anytime in Cloudflare Pages -> Settings -> Environment Variables (SITE_PASSWORD).

const COOKIE_NAME = "bb_preview_auth";
const DEFAULT_PASSWORD = "beyond2026";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

async function computeToken(password) {
  const data = new TextEncoder().encode(`beyond-boundaries-cuhk::${password}`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}

function renderPasswordPage(errorMsg = "", redirectTo = "/") {
  const safeRedirect = redirectTo.replace(/"/g, "&quot;");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Private Preview — Beyond Boundaries (CUHK)</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: #f3f3f3;
      color: #000;
      font-family: "Noto Sans", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      background: #ffffff;
      border: 1px solid #dddddd;
      border-top: 4px solid #857451;
      border-radius: 5px;
      max-width: 420px;
      width: 100%;
      padding: 36px 32px;
      text-align: center;
    }
    .kicker {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #857451;
      margin-bottom: 8px;
    }
    h1 {
      font-size: 22px;
      font-weight: 500;
      margin: 0 0 8px;
    }
    p {
      font-size: 13px;
      line-height: 1.7;
      color: #666666;
      margin: 0 0 22px;
    }
    input[type="password"] {
      width: 100%;
      padding: 11px 14px;
      font-size: 16px;
      border: 1px solid #cccccc;
      border-radius: 5px;
      margin-bottom: 12px;
      outline: none;
    }
    input[type="password"]:focus {
      border-color: #857451;
    }
    button {
      width: 100%;
      padding: 11px 16px;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      background: #857451;
      color: #ffffff;
      border: 2px solid #857451;
      border-radius: 5px;
      cursor: pointer;
    }
    button:hover {
      background: #695a3d;
      border-color: #695a3d;
    }
    .err {
      color: #c0392b;
      font-size: 13px;
      margin-bottom: 12px;
    }
    .foot {
      margin-top: 20px;
      font-size: 11px;
      color: #888888;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="kicker">Beyond Boundaries · CUHK</div>
    <h1>Private Preview Access</h1>
    <p>This 3D archaeological teaching archive is currently restricted to invited viewers. Enter the preview password to continue.</p>
    ${errorMsg ? `<div class="err">${errorMsg}</div>` : ""}
    <form method="POST" action="/__bb_auth">
      <input type="hidden" name="redirect" value="${safeRedirect}" />
      <input type="password" name="password" placeholder="Enter preview password" required autofocus />
      <button type="submit">Enter Website</button>
    </form>
    <div class="foot">Department of Anthropology · The Chinese University of Hong Kong</div>
  </div>
</body>
</html>`;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const sitePassword = (env && env.SITE_PASSWORD) || DEFAULT_PASSWORD;
  const expectedToken = await computeToken(sitePassword);

  // Handle login POST
  if (url.pathname === "/__bb_auth" && request.method === "POST") {
    const form = await request.formData();
    const entered = String(form.get("password") || "");
    const redirectRaw = String(form.get("redirect") || "/");
    const safeRedirect = redirectRaw.startsWith("/") && !redirectRaw.startsWith("//") ? redirectRaw : "/";

    if (entered === sitePassword) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: safeRedirect,
          "Set-Cookie": `${COOKIE_NAME}=${expectedToken}; Path=/; Max-Age=${MAX_AGE_SECONDS}; HttpOnly; Secure; SameSite=Lax`,
          "X-Robots-Tag": "noindex, nofollow"
        }
      });
    }

    return new Response(renderPasswordPage("Incorrect password. Please try again.", safeRedirect), {
      status: 401,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  }

  // Allow robots.txt so crawlers see Disallow: /
  if (url.pathname === "/robots.txt") {
    return next();
  }

  // Verify signed session cookie before serving ANY page or 3D .glb asset
  const cookieToken = getCookie(request, COOKIE_NAME);
  if (cookieToken === expectedToken) {
    const res = await next();
    const headers = new Headers(res.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers
    });
  }

  // Block unauthenticated requests
  const accept = request.headers.get("Accept") || "";
  if (accept.includes("text/html") || url.pathname === "/" || url.pathname.endsWith(".html")) {
    return new Response(renderPasswordPage("", url.pathname + url.search), {
      status: 401,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  }

  return new Response("Unauthorized", {
    status: 401,
    headers: {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

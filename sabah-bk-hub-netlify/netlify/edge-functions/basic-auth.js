// Optional password gate. Off by default: it only asks for a password when the
// environment variable HUB_ACCESS is set in Netlify (Site configuration, Environment variables).
// Format: user:password   or several separated by spaces, e.g.  clubA:pass1 clubB:pass2
// The password never goes in the repo. Remove a club by deleting its pair and redeploying.
export default async (request, context) => {
  const raw = (typeof Netlify !== "undefined" && Netlify.env && Netlify.env.get("HUB_ACCESS")) || "";
  if (!raw.trim()) return context.next();
  const ok = raw.trim().split(/\s+/).filter(Boolean);
  const h = request.headers.get("authorization") || "";
  if (h.startsWith("Basic ")) {
    let given = "";
    try { given = atob(h.slice(6)); } catch (e) { given = ""; }
    for (const pair of ok) { if (pair.length === given.length && timingSafe(pair, given)) return context.next(); }
  }
  return new Response("Password required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Hub", charset="UTF-8"', "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
};
function timingSafe(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
export const config = { path: "/*" };

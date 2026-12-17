// Cloudflare Worker : SB STORE – Gestion, licences par clé (KV) + app servie seulement aux clés valides.
// Liaisons requises : KV "LICENSES" (namespace SB_LICENSES) et secret "ADMIN_CODE".
import APP from './app.html';
import LOCK from './lock.html';
import ADMIN from './admin.html';

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json;charset=utf-8", "cache-control": "no-store" } });
const H = h => new Response(h, { headers: { "content-type": "text/html;charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
const norm = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const fmtKey = n => n.match(/.{4}/g).join("-");
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => ALPHA[x % 32]).join("");
function eq(a, b) { a = String(a || ""); b = String(b || ""); let r = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return r === 0; }
const meta = l => ({ client: l.client, active: l.active, created: l.created, days: l.days, expires: l.expires, last: l.last, devs: l.devices.length, max: l.max });
const save = (env, l) => env.LICENSES.put("lic:" + l.id, JSON.stringify(l), { metadata: meta(l) });
const state = l => !l.active ? "revoked" : (l.expires && Date.now() > l.expires ? "expired" : "active");

async function verify(req, env) {
  const b = await req.json().catch(() => ({}));
  const id = norm(b.key), dev = String(b.device || "").slice(0, 64);
  if (id.length !== 16 || !dev) return J({ error: "Clé invalide." }, 400);
  const raw = await env.LICENSES.get("lic:" + id);
  if (!raw) return J({ error: "Clé invalide." }, 403);
  const l = JSON.parse(raw), s = state(l);
  if (s === "revoked") return J({ error: "Cette clé a été révoquée." }, 403);
  if (s === "expired") return J({ error: "Cette clé a expiré." }, 403);
  const now = Date.now(); let dirty = false;
  if (!l.devices.find(x => x.id === dev)) {
    if (l.devices.length >= l.max) return J({ error: "Limite d’appareils atteinte pour cette clé." }, 403);
    l.devices.push({ id: dev, first: now }); dirty = true;
    if (l.days && !l.expires) l.expires = now + l.days * 86400000;
  }
  if (!l.last || now - l.last > 600000) { l.last = now; dirty = true; }
  if (dirty) await save(env, l);
  return J({ html: APP, expires: l.expires });
}

async function admin(req, env, p) {
  if (!env.ADMIN_CODE || !eq(req.headers.get("x-admin"), env.ADMIN_CODE)) return J({ error: "Code admin incorrect." }, 401);
  if (p === "/api/admin/list") {
    let out = [], cursor;
    do {
      const r = await env.LICENSES.list({ prefix: "lic:", cursor });
      out = out.concat(r.keys.map(k => Object.assign({ id: k.name.slice(4) }, k.metadata)));
      cursor = r.list_complete ? undefined : r.cursor;
    } while (cursor);
    out.sort((a, b) => (b.created || 0) - (a.created || 0));
    return J({ items: out.map(o => Object.assign(o, { key: fmtKey(o.id), state: state(o) })) });
  }
  const b = await req.json().catch(() => ({}));
  if (p === "/api/admin/create") {
    const client = String(b.client || "").trim().slice(0, 80);
    if (!client) return J({ error: "Entrez le nom du client." }, 400);
    const d = parseInt(b.days, 10), m = parseInt(b.max, 10);
    const l = { id: newKey(), client, active: true, created: Date.now(), days: d > 0 ? d : null, expires: null, max: Math.min(Math.max(m || 1, 1), 50), devices: [], last: null };
    await save(env, l);
    return J({ key: fmtKey(l.id) });
  }
  const id = norm(b.id), raw = await env.LICENSES.get("lic:" + id);
  if (!raw) return J({ error: "Clé introuvable." }, 404);
  const l = JSON.parse(raw);
  if (p === "/api/admin/toggle") { l.active = !l.active; await save(env, l); }
  else if (p === "/api/admin/reset") { l.devices = []; await save(env, l); }
  else if (p === "/api/admin/delete") { await env.LICENSES.delete("lic:" + id); }
  else return J({ error: "Action inconnue." }, 404);
  return J({ ok: true });
}

export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname.replace(/\/+$/, "") || "/";
    try {
      if (req.method === "GET" && (p === "/" || p === "/index.html")) return H(LOCK);
      if (req.method === "GET" && (p === "/admin" || p === "/admin.html")) return H(ADMIN);
      if (req.method === "POST" && p === "/api/verify") return await verify(req, env);
      if (p.startsWith("/api/admin/")) return await admin(req, env, p);
      return new Response("Page introuvable. Adresses valides : / (application) et /admin (licences).", { status: 404, headers: { "content-type": "text/plain;charset=utf-8" } });
    } catch (e) { return J({ error: "Erreur serveur." }, 500); }
  }
};

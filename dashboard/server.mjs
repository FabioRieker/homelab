// Dashboard API: combines Uptime Kuma, Proxmox, Beszel, Jellyfin and the weather. No dependencies.
import http from "node:http"; import https from "node:https"; import fs from "node:fs"; import path from "node:path";
const E = process.env, DIST = path.resolve("dist"), PREFS = "/data/prefs.json";
const CA = E.PVE_CA ? fs.readFileSync(E.PVE_CA) : undefined;
const J = { "Content-Type": "application/json" };
const get = async (url, o = {}) => { const r = await fetch(url, { signal: AbortSignal.timeout(8000), ...o }); if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`); return r; };
const json = (url, o) => get(url, o).then((r) => r.json());

const cache = new Map(); // keeps each answer for a few seconds and merges concurrent requests
function cached(key, secs, fn) {
  const c = cache.get(key);
  if (c && c.until > Date.now()) return c.p;
  const p = fn().catch((e) => { cache.delete(key); throw e; });
  cache.set(key, { p, until: Date.now() + secs * 1000 });
  return p;
}

// Proxmox: the certificate is verified against its own CA
const pve = (p, method = "GET", body = "", id = E.PVE_ID, secret = E.PVE_SECRET) => new Promise((ok, no) => {
  const r = https.request({ host: E.PVE_HOST, port: 8006, servername: E.PVE_NODE, ca: CA, method, path: "/api2/json" + p, timeout: 8000,
    headers: { Authorization: `PVEAPIToken=${id}=${secret}`, ...(body && { "Content-Type": "application/x-www-form-urlencoded", "Content-Length": body.length }) } }, (x) => {
    let d = ""; x.on("data", (c) => d += c); x.on("end", () => { if (x.statusCode !== 200) return no(new Error(`proxmox ${x.statusCode}`)); try { ok(JSON.parse(d).data); } catch (e) { no(e); } });
  });
  r.on("timeout", () => r.destroy(new Error("proxmox timeout"))); r.on("error", no); r.end(body);
});

async function checks() {
  const K = "http://uptime-kuma:3001/api/status-page/";
  const [p, h] = await Promise.all([json(K + "homelab"), json(K + "heartbeat/homelab")]), r = {};
  for (const m of p.publicGroupList.flatMap((g) => g.monitorList)) { const b = h.heartbeatList[m.id]?.at(-1); if (b) r[m.name] = b.status !== 0; }
  return r;
}
const NAMES = { "docker-host": "Docker", "VPN-Bastion": "Bastion", "ops-runner": "Automation", jellyfin: "Jellyfin" };
async function totals() {
  const d = await pve("/cluster/resources"), n = d.find((x) => x.type === "node");
  const on = d.filter((x) => ["lxc", "qemu"].includes(x.type) && x.status === "running");
  const top = (f, all) => { const r = on.map((x) => [NAMES[x.name] || x.name, f(x)]).sort((a, b) => b[1] - a[1]).slice(0, 3); return [...r, ["Other", Math.max(0, all - r.reduce((a, x) => a + x[1], 0))]]; };
  const disks = [["Proxmox", "local"], ["Machines", "local-lvm"], ["Media and backups", "tank"]].map(([t, s]) => { const x = d.find((y) => y.type === "storage" && y.storage === s); return [t, x.disk, x.maxdisk]; });
  return { cpu: { v: n.cpu, threads: n.maxcpu, top: top((x) => x.cpu * x.maxcpu / n.maxcpu, n.cpu) }, mem: { used: n.mem, total: n.maxmem, top: top((x) => x.mem, n.mem) }, disks };
}
async function backup() {
  const [tasks, jobs] = await Promise.all([pve(`/nodes/${E.PVE_NODE}/tasks?typefilter=vzdump&limit=100`), pve("/cluster/backup")]);
  const job = jobs.find((j) => j.id === "daily"), last = tasks.find((t) => t.id === "" && t.user === "root@pam"); // the daily job covers several machines, so its id is empty
  return { last: last && { start: last.starttime, end: last.endtime, ok: /^(OK|WARNINGS)/.test(last.status || "") }, next: job?.["next-run"], enabled: !!job?.enabled, count: job?.vmid?.split(",").length || 0 };
}
const bToken = () => cached("btoken", 3600, () => json("http://beszel:8090/api/collections/users/auth-with-password", { method: "POST", headers: J, body: JSON.stringify({ identity: E.BESZEL_USER, password: E.BESZEL_PASSWORD }) }).then((r) => r.token));
async function beszel(p) {
  const go = async () => json("http://beszel:8090/api/collections/" + p, { headers: { Authorization: await bToken() } });
  try { return await go(); } catch { cache.delete("btoken"); return go(); }
}
async function machines() {
  const sys = (await beszel("systems/records?perPage=50")).items, px = sys.find((s) => s.name === "proxmox");
  if (!px) throw new Error("beszel has no systems");
  const st = (await beszel("system_stats/records?perPage=1&sort=-created&filter=" + encodeURIComponent(`system='${px.id}' && type='1m'`))).items[0];
  if (!st || Date.now() - Date.parse(st.created) > 10 * 60e3) throw new Error("beszel has no recent data");
  const t = st.stats.t || {}, max = (re) => { const v = Object.entries(t).filter(([k]) => re.test(k)).map((x) => x[1]); return v.length ? Math.max(...v) : null; };
  return {
    hosts: Object.fromEntries(sys.map((s) => [s.name, { id: s.id, up: s.status === "up", cpu: s.info.cpu, mem: s.info.mp, disk: s.info.dp }])),
    temps: [["CPU", max(/^k10temp_tctl/), 85], ["GPU", max(/GeForce/), 83], ["NVMe drives", max(/^nvme/), 70], ["SATA drives", max(/^drivetemp/), 50]],
    zfs: st.stats.z?.tank?.h || null,
  };
}
const JF = E.JELLYFIN_URL, jh = { headers: { Authorization: `MediaBrowser Token="${E.JELLYFIN_KEY}"` } };
async function jellyfin() {
  if (!E.JELLYFIN_KEY) return { configured: false };
  const [s, c, l] = await Promise.all([json(JF + "/Sessions?activeWithinSeconds=300", jh), json(JF + "/Items/Counts", jh),
    json(JF + "/Items?recursive=true&includeItemTypes=Movie,Series&sortBy=DateCreated&sortOrder=Descending&limit=10&imageTypeLimit=1", jh)]);
  return {
    configured: true, movies: c.MovieCount, series: c.SeriesCount, episodes: c.EpisodeCount,
    playing: s.filter((x) => x.NowPlayingItem).map((x) => ({ user: x.UserName, device: x.DeviceName, title: x.NowPlayingItem.SeriesName ? `${x.NowPlayingItem.SeriesName}: ${x.NowPlayingItem.Name}` : x.NowPlayingItem.Name, paused: !!x.PlayState?.IsPaused, pct: x.NowPlayingItem.RunTimeTicks ? 100 * (x.PlayState?.PositionTicks || 0) / x.NowPlayingItem.RunTimeTicks : 0 })),
    latest: l.Items.map((i) => ({ id: i.Id, title: i.Name, year: i.ProductionYear, img: !!i.ImageTags?.Primary })),
  };
}
const weather = (c) => json(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&timezone=auto`)
  .then((w) => ({ city: c.name, now: w.current.temperature_2m, code: w.current.weather_code, max: w.daily.temperature_2m_max[0], min: w.daily.temperature_2m_min[0], rain: w.daily.precipitation_probability_max[0] }));

const DEF = { city: null, engine: "google", favorites: [{ name: "YouTube", url: "https://www.youtube.com" }, { name: "Gmail", url: "https://mail.google.com" }, { name: "GitHub", url: "https://github.com" }] };
const prefs = () => { try { return { ...DEF, ...JSON.parse(fs.readFileSync(PREFS)) }; } catch { return DEF; } };
function savePrefs(b) {
  const s = (v, n) => String(v ?? "").trim().slice(0, n), c = b.city;
  const p = {
    city: c && Number.isFinite(c.lat) && Number.isFinite(c.lon) ? { name: s(c.name, 60), lat: c.lat, lon: c.lon } : null,
    engine: b.engine === "duckduckgo" ? "duckduckgo" : "google",
    favorites: (Array.isArray(b.favorites) ? b.favorites : []).slice(0, 24).map((f) => ({ name: s(f.name, 30), url: s(f.url, 500) })).filter((f) => f.name && /^https?:\/\//i.test(f.url) && URL.canParse(f.url)),
  };
  fs.writeFileSync(PREFS + ".tmp", JSON.stringify(p)); fs.renameSync(PREFS + ".tmp", PREFS); return p;
}
const power = !!(E.PVE_POWER_ID && E.PVE_POWER_SECRET); // needs a separate token that can only power the node off

const body = async (q) => { let d = ""; for await (const c of q) { d += c; if (d.length > 50000) throw new Error("too large"); } return JSON.parse(d); };
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const part = (key, secs, fn) => cached(key, secs, fn).catch((e) => { console.error(key, e.message); return null; });

http.createServer(async (q, r) => {
  const ip = q.socket.remoteAddress.replace("::ffff:", ""), u = new URL(q.url, "http://x"), p = u.pathname;
  const send = (d, code = 200) => { r.writeHead(code, { ...J, "Cache-Control": "no-store" }); r.end(JSON.stringify(d)); };
  r.setHeader("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' data:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'");
  try {
    if (E.TRUSTED !== "*" && ip !== E.TRUSTED) return send({ error: "only through Traefik" }, 403);
    if (q.method !== "GET") { // same origin only: other sites cannot trigger it
      if (q.headers["sec-fetch-site"] !== "same-origin" || !q.headers["content-type"]?.startsWith("application/json")) return send({ error: "origin" }, 403);
      const b = await body(q);
      if (q.method === "PUT" && p === "/api/prefs") return send(savePrefs(b));
      if (q.method === "POST" && p === "/api/power" && b.confirm === "POWER OFF") {
        if (!power) return send({ error: "Power off is not configured" }, 403);
        console.log("power off requested by", q.headers["x-authentik-username"]);
        await pve(`/nodes/${E.PVE_NODE}/status`, "POST", "command=shutdown", E.PVE_POWER_ID, E.PVE_POWER_SECRET); return send({ ok: true });
      }
      return send({ error: "not found" }, 404);
    }
    if (p === "/api/state") {
      const [c, t, b, m] = await Promise.all([part("checks", 15, checks), part("totals", 15, totals), part("backup", 60, backup), part("machines", 30, machines)]);
      return send({ checks: c, totals: t, backup: b, machines: m, power });
    }
    if (p === "/api/prefs") return send(prefs());
    if (p === "/api/jellyfin") return send(await part("jellyfin", 20, jellyfin));
    if (p === "/api/weather") { const c = prefs().city; return send(c && await part(`w${c.lat},${c.lon}`, 900, () => weather(c))); }
    if (p === "/api/cities") {
      const n = (u.searchParams.get("q") || "").trim().slice(0, 60); if (n.length < 2) return send([]);
      const d = await json("https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name=" + encodeURIComponent(n));
      return send((d.results || []).map((x) => ({ name: x.name, where: [x.admin1, x.country].filter(Boolean).join(", "), lat: x.latitude, lon: x.longitude })));
    }
    const im = /^\/api\/poster\/([0-9a-f]{32})$/.exec(p);
    if (im) {
      const x = await get(`${JF}/Items/${im[1]}/Images/Primary?maxWidth=260&quality=85`, jh), t = x.headers.get("content-type") || "";
      if (!/^image\/(jpeg|png|webp)/.test(t)) return send({ error: "image" }, 502);
      r.writeHead(200, { "Content-Type": t, "Cache-Control": "private, max-age=86400" }); return r.end(Buffer.from(await x.arrayBuffer()));
    }
    if (p.startsWith("/api/")) return send({ error: "not found" }, 404);
    let f = path.join(DIST, path.normalize(decodeURIComponent(p)));
    if (!f.startsWith(DIST + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, "index.html");
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": f.includes("/assets/") ? "public, max-age=31536000, immutable" : "no-cache" });
    fs.createReadStream(f).pipe(r);
  } catch (e) { console.error(q.method, p, e.message); if (!r.headersSent) send({ error: "unavailable" }, 502); else r.end(); }
}).listen(8080, () => console.log("dashboard on 8080, power off", power ? "enabled" : "disabled"));

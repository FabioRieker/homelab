import { createContext, useContext, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Navigate, Route } from "react-router-dom";
import { IonAlert, IonApp, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonLabel, IonModal, IonPage, IonRouterOutlet, IonSegment, IonSegmentButton, IonTabBar, IonTabButton, IonTabs, IonTitle, IonToolbar, setupIonicReact } from "@ionic/react";
import { IonReactRouter } from "@ionic/react-router";
import { closeOutline, filmOutline, gameControllerOutline, mapOutline, optionsOutline, searchOutline, speedometerOutline, trashOutline } from "ionicons/icons";
import "@ionic/react/css/core.css"; import "@ionic/react/css/normalize.css"; import "@ionic/react/css/structure.css"; import "@ionic/react/css/typography.css"; import "@ionic/react/css/palettes/dark.always.css";
import "./style.css";
import { LINES, api, beszelUrl, num, size, sky, usePoll } from "./data.js";
setupIonicReact({ mode: "ios" });
const Ctx = createContext();
const SETUP = (t) => `https://auth.example.com/if/flow/default-authenticator-${t}-setup/`;

function Clock() {
  const [t, set] = useState(new Date());
  useEffect(() => { const i = setInterval(() => set(new Date()), 5000); return () => clearInterval(i); }, []);
  return <><span className="date">{t.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</span><time className="clock">{t.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</time></>;
}
function Head({ title }) {
  const { state, weather, prefs, edit } = useContext(Ctx), c = state?.checks;
  const down = c ? Object.keys(c).filter((n) => !c[n]) : [];
  const text = state === undefined ? "Checking status…" : !c ? "Status is unavailable" : !down.length ? "Good service on all lines" : `No service: ${down.slice(0, 3).join(", ")}${down.length > 3 ? ` and ${down.length - 3} more` : ""}`;
  const s = weather && sky(weather.code);
  return <header className="page-head">
    <div><h1>{title}</h1><p className="status" role="status" data-light={state === undefined ? "" : c && !down.length ? "ok" : "bad"}>{text}</p></div>
    <div className="side">
      {weather ? <button className="weather" onClick={edit} aria-label="Change city"><span className="sky" aria-hidden="true">{s[2]}</span><span><b>{num(weather.now)}° {weather.city}</b><small>{s[1]}, {num(weather.min)}° to {num(weather.max)}°{weather.rain >= 20 && `, rain ${weather.rain}%`}</small></span></button>
        : prefs && !prefs.city && <button className="weather" onClick={edit}><b>Choose your city</b></button>}
      <Clock />
    </div>
  </header>;
}
const Page = ({ title, children }) => <IonPage><IonContent><main>{<Head title={title} />}{children}</main></IonContent></IonPage>;
const Bar = ({ v, high = 85 }) => <div className={"bar" + (v > high ? " high" : "")}><i style={{ width: `${Math.min(100, v)}%` }} /></div>;
function Meter({ name, v, text, rows }) {
  return <section className="card meter"><div className="meter-head"><h2>{name}</h2><b>{num(v * 100)}%</b><span>{text}</span></div><Bar v={v * 100} /><dl>{rows.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl></section>;
}
function Search() {
  const { prefs, edit } = useContext(Ctx), [q, set] = useState("");
  const go = (e) => { e.preventDefault(); const t = q.trim(); if (t) location.href = (prefs?.engine === "duckduckgo" ? "https://duckduckgo.com/?q=" : "https://www.google.com/search?q=") + encodeURIComponent(t); };
  return <section className="search">
    <form onSubmit={go} role="search"><IonIcon icon={searchOutline} aria-hidden="true" /><input type="search" value={q} onChange={(e) => set(e.target.value)} placeholder="Search the web" aria-label="Search the web" enterKeyHint="search" /></form>
    <nav aria-label="Favourites">{prefs?.favorites.map((f) => <a key={f.url} href={f.url}>{f.name}</a>)}<button onClick={edit} aria-label="Edit favourites and city"><IonIcon icon={optionsOutline} /></button></nav>
  </section>;
}
function Backup({ b }) {
  if (!b) return <section className="card"><h2>Backups</h2><p className="note">Unavailable.</p></section>;
  const day = (s) => { const d = new Date(s * 1000), n = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return `${({ "-1": "yesterday", 0: "today", 1: "tomorrow" })[n] || d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })} at ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`; };
  const old = b.last && Date.now() / 1000 - b.last.start > 36 * 3600, ok = b.last?.ok && !old && b.enabled;
  return <section className="card"><h2>Backups</h2>
    <p className="light" data-light={ok ? "ok" : "bad"}>{!b.enabled ? "Disabled" : !b.last ? "None yet" : !b.last.ok ? "The last one failed" : old ? "The last one is too old" : "Up to date"}</p>
    <dl>{b.last && <div><dt>Last</dt><dd>{day(b.last.start)}</dd></div>}{b.next && <div><dt>Next</dt><dd>{day(b.next)}</dd></div>}<div><dt>Machines</dt><dd>{b.count}</dd></div></dl></section>;
}
function Temps({ m }) {
  return <section className="card"><h2>Temperatures</h2>{!m ? <p className="note">Unavailable.</p> : <>
    <dl className="temps">{m.temps.filter((t) => t[1] !== null).map(([k, v, max]) => <div key={k}><dt>{k}</dt><dd>{num(v)} °C</dd><Bar v={v / max * 100} high={100} /></div>)}</dl>
    {m.zfs && m.zfs !== "ONLINE" && <p className="light" data-light="bad">Check the data drives: {m.zfs}</p>}</>}</section>;
}
function Jelly() {
  const [j] = usePoll("jellyfin", 30);
  if (j === undefined) return <section className="card wide jelly"><h2>Jellyfin</h2></section>;
  return <section className="card wide jelly"><h2>Jellyfin</h2>
    {!j ? <p className="note">Not responding.</p> : !j.configured ? <p className="note">Add a Jellyfin API key to see your library here.</p> : <>
      <p className="note">{num(j.movies)} movies, {num(j.series)} series and {num(j.episodes)} episodes</p>
      {j.playing.map((p, i) => <div className="playing" key={i}><b>{p.title}</b><span>{p.user} on {p.device}{p.paused && " (paused)"}</span><Bar v={p.pct} high={101} /></div>)}
      {!j.playing.length && <p className="note">Nobody is watching right now.</p>}
      {j.latest.length > 0 && <><h3>Recently added</h3><ul className="posters">{j.latest.map((x) => <li key={x.id}><a href={`https://jellyfin.example.com/web/#/details?id=${x.id}`}>{x.img ? <img src={`/api/poster/${x.id}`} alt="" loading="lazy" /> : <span className="no-poster"><IonIcon icon={filmOutline} /></span>}<b>{x.title}</b><small>{x.year}</small></a></li>)}</ul></>}</>}
  </section>;
}
function Play({ on }) {
  const [ask, setAsk] = useState(false), [msg, setMsg] = useState("");
  const off = () => { setMsg("Powering off…"); api("power", "POST", { confirm: "POWER OFF" }).then(() => setMsg("The server is powering off. Wait until it stops, turn it on and choose Windows."), (e) => setMsg("Could not power off: " + e.message)); };
  return <section className="card play"><h2>Gaming mode</h2><p className="note">{msg || (on ? "Stops every machine in order, then the server. Services and VPN are down until it is turned on again." : "Locked until two-factor login is enabled and a power token is configured.")}</p>
    {on ? <IonButton expand="block" disabled={!!msg} onClick={() => setAsk(true)}><IonIcon slot="start" icon={gameControllerOutline} />Power off to play</IonButton>
      : <div className="steps"><a href={SETUP("totp")} target="_blank" rel="noreferrer">1. Enable 2FA</a><a href={SETUP("static")} target="_blank" rel="noreferrer">2. Recovery codes</a></div>}
    <IonAlert isOpen={ask} onDidDismiss={() => setAsk(false)} header="Power off the server?" message="To turn it on again you need to press its power button." buttons={[{ text: "Cancel", role: "cancel" }, { text: "Power off", role: "destructive", handler: off }]} /></section>;
}
function Dashboard() {
  const { state } = useContext(Ctx), t = state?.totals, pc = (v) => `${num(v * 100, 1)}%`, sum = (i) => t.disks.reduce((a, d) => a + d[i], 0);
  return <Page title="Homelab"><Search />
    <div className="grid">
      {t ? <><Meter name="CPU" v={t.cpu.v} text={`${t.cpu.threads} threads`} rows={t.cpu.top.map(([k, v]) => [k, pc(v)])} />
        <Meter name="Memory" v={t.mem.used / t.mem.total} text={`${size(t.mem.used)} of ${size(t.mem.total)}`} rows={t.mem.top.map(([k, v]) => [k, size(v)])} />
        <Meter name="Disk" v={sum(1) / sum(2)} text={`${size(sum(1))} of ${size(sum(2))}`} rows={t.disks.map(([k, a, b]) => [k, `${size(a)} of ${size(b)}`])} /></>
        : <section className="card wide empty"><p className="note">{state === undefined ? "Reading usage…" : "Proxmox usage is unavailable."}</p></section>}
      {state !== undefined && <><Temps m={state?.machines} /><Backup b={state?.backup} /><Play on={!!state?.power} /></>}
      <Jelly />
    </div></Page>;
}
function Stop({ s }) {
  const { state } = useContext(Ctx), c = state?.checks, h = s.host && state?.machines?.hosts[s.host];
  const r = s.check.map((n) => c?.[n]).filter((x) => x !== undefined), light = s.name === "Uptime Kuma" ? (state === undefined ? "" : c ? "ok" : "bad") : !r.length ? "" : r.every(Boolean) ? "ok" : "bad";
  const href = s.href || (h ? beszelUrl(h.id) : "https://beszel.example.com");
  return <li data-light={light}><a className="stop" href={href}><span className="icon"><img src={`/icons/${s.icon}.svg`} alt="" /></span><span className="text"><b>{s.name}</b><small>{s.text}</small>{light === "bad" && <small className="down">No service</small>}</span>
    {h && <span className="figures">{[["CPU", h.cpu], ["Memory", h.mem], ["Disk", h.disk]].map(([k, v]) => <span key={k}><b>{num(v)}%</b><small>{k}</small><Bar v={v} /></span>)}</span>}</a></li>;
}
const Services = () => <Page title="Services">{LINES.map((l) => <section className="line" key={l.name} style={{ "--line": l.color, "--n": l.stops.length }}><h2>{l.name}</h2><ul>{l.stops.map((s) => <Stop key={s.name} s={s} />)}</ul></section>)}</Page>;

function Settings({ open, close }) {
  const { prefs, save } = useContext(Ctx), [p, set] = useState(null), [q, setQ] = useState(""), [found, setFound] = useState([]), [name, setName] = useState(""), [url, setUrl] = useState(""), [err, setErr] = useState("");
  useEffect(() => { if (open) { set(prefs); setQ(""); setFound([]); setErr(""); } }, [open]);
  useEffect(() => { if (q.trim().length < 2) { setFound([]); return; } let on = true; const t = setTimeout(() => api("cities?q=" + encodeURIComponent(q)).then((r) => on && setFound(r), () => on && setErr("City search is unavailable.")), 350); return () => { on = false; clearTimeout(t); }; }, [q]);
  const add = (e) => { e.preventDefault(); const u = /^https?:\/\//i.test(url.trim()) ? url.trim() : "https://" + url.trim(); if (!name.trim() || !URL.canParse(u) || !new URL(u).hostname.includes(".")) return setErr("Enter a name and an address, for example bbc.com."); set({ ...p, favorites: [...p.favorites.filter((f) => f.url !== u), { name: name.trim(), url: u }] }); setName(""); setUrl(""); setErr(""); };
  return <IonModal isOpen={open} onDidDismiss={close}>
    <IonHeader><IonToolbar><IonButtons slot="start"><IonButton onClick={close} aria-label="Close without saving"><IonIcon icon={closeOutline} /></IonButton></IonButtons><IonTitle>Customise</IonTitle><IonButtons slot="end"><IonButton strong disabled={!p} onClick={() => save(p).then(close, () => setErr("Could not save."))}>Save</IonButton></IonButtons></IonToolbar></IonHeader>
    <IonContent>{p && <div className="settings">
      {err && <p className="light" data-light="bad" role="alert">{err}</p>}
      <h2>City</h2><IonInput label="Search city" labelPlacement="stacked" value={q} placeholder={p.city?.name || "For example, London"} onIonInput={(e) => setQ(e.detail.value || "")} />
      {found.map((c) => <button className="row" key={`${c.lat},${c.lon}`} onClick={() => { set({ ...p, city: c }); setQ(""); }}><b>{c.name}</b><small>{c.where}</small></button>)}
      {p.city && <p className="note">Selected: {p.city.name}</p>}
      <h2>Search engine</h2><IonSegment value={p.engine} onIonChange={(e) => set({ ...p, engine: e.detail.value })}><IonSegmentButton value="google"><IonLabel>Google</IonLabel></IonSegmentButton><IonSegmentButton value="duckduckgo"><IonLabel>DuckDuckGo</IonLabel></IonSegmentButton></IonSegment>
      <h2>Favourites</h2>{p.favorites.map((f) => <div className="row" key={f.url}><b>{f.name}</b><small>{f.url}</small><button onClick={() => set({ ...p, favorites: p.favorites.filter((x) => x !== f) })} aria-label={`Remove ${f.name}`}><IonIcon icon={trashOutline} /></button></div>)}
      <form onSubmit={add}><IonInput label="Name" labelPlacement="stacked" value={name} onIonInput={(e) => setName(e.detail.value || "")} /><IonInput label="Address" labelPlacement="stacked" inputmode="url" autocapitalize="off" value={url} onIonInput={(e) => setUrl(e.detail.value || "")} /><button className="add">Add favourite</button></form>
    </div>}</IonContent></IonModal>;
}
function App() {
  const [state] = usePoll("state", 30), [weather, reWeather] = usePoll("weather", 900), [prefs, setPrefs] = useState(), [open, setOpen] = useState(false);
  const [wide, setWide] = useState(matchMedia("(min-width: 768px)").matches);
  useEffect(() => { api("prefs").then(setPrefs, () => {}); const m = matchMedia("(min-width: 768px)"), f = () => setWide(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  const save = (p) => api("prefs", "PUT", p).then((r) => { setPrefs(r); reWeather(); });
  return <Ctx.Provider value={{ state, weather, prefs, save, edit: () => prefs && setOpen(true) }}><IonApp><IonReactRouter>
    <IonTabs key={wide ? "wide" : "mobile"}>
      <IonRouterOutlet animated={false}><Route path="/overview" element={<Dashboard />} /><Route path="/services" element={<Services />} /><Route path="/" element={<Navigate to="/overview" replace />} /></IonRouterOutlet>
      <IonTabBar slot={wide ? "top" : "bottom"}><IonTabButton tab="overview" href="/overview" layout={wide ? "icon-start" : "icon-top"}><IonIcon icon={speedometerOutline} /><IonLabel>Overview</IonLabel></IonTabButton><IonTabButton tab="services" href="/services" layout={wide ? "icon-start" : "icon-top"}><IonIcon icon={mapOutline} /><IonLabel>Services</IonLabel></IonTabButton></IonTabBar>
    </IonTabs></IonReactRouter><Settings open={open} close={() => setOpen(false)} /></IonApp></Ctx.Provider>;
}
createRoot(document.getElementById("root")).render(<App />);

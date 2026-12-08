import { useCallback, useEffect, useState } from "react";
const D = "example.com";
// check: Uptime Kuma monitors. host: Beszel system. Add new services here.
export const LINES = [
  { name: "For you", color: "var(--coral)", stops: [
    { name: "Vaultwarden", text: "Passwords", icon: "vaultwarden-light", href: `https://vault.${D}`, check: ["Vaultwarden"] },
    { name: "Jellyfin", text: "Movies and series", icon: "jellyfin", href: "https://jellyfin.example.com", check: ["Jellyfin"] },
    { name: "Alerts", text: "Messages from the homelab", icon: "ntfy", href: "https://ntfy.example.com/alerts", check: ["ntfy", "ntfy (public)"] },
    { name: "Authentik", text: "Account and login", icon: "authentik", href: `https://auth.${D}`, check: ["Authentik"] }] },
  { name: "Health", color: "var(--mint)", stops: [
    { name: "Server", text: "The physical machine", icon: "proxmox-light", host: "proxmox", check: ["Proxmox SSH (22)"] },
    { name: "Docker", text: "Where the services run", icon: "docker", host: "docker-host", check: ["DNS AdGuard (53)"] },
    { name: "Bastion", text: "Remote access", icon: "tailscale-light", host: "bastion", check: ["Bastion"] },
    { name: "Uptime Kuma", text: "Availability", icon: "uptime-kuma", href: `https://status.${D}`, check: [] },
    { name: "Beszel", text: "Usage history", icon: "beszel", href: `https://beszel.${D}`, check: ["Beszel"] }] },
  { name: "Engine room", color: "var(--amber)", stops: [
    { name: "Proxmox", text: "Virtual machines", icon: "proxmox-light", href: "https://pve.example.com:8006", check: ["Proxmox web (8006)"] },
    { name: "OPNsense", text: "Firewall", icon: "opnsense", href: "https://opnsense.example.com", check: ["OPNsense web (443)", "DNS Unbound (53)"] },
    { name: "AdGuard", text: "DNS and filters", icon: "adguard-home", href: `https://adguard.${D}`, check: ["AdGuard", "DNS AdGuard (53)"] },
    { name: "Traefik", text: "Routing", icon: "traefik", href: `https://traefik.${D}/dashboard/`, check: ["Traefik"] },
    { name: "Dockge", text: "Containers", icon: "dockge", href: `https://dockge.${D}`, check: ["Dockge"] },
    { name: "Semaphore", text: "Maintenance", icon: "semaphore", href: `https://semaphore.${D}`, check: ["Semaphore"] }] },
];
export const beszelUrl = (id) => `https://beszel.${D}/system/${id}`;
export async function api(path, method = "GET", body) {
  const r = await fetch("/api/" + path, { method, redirect: "manual", ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
  if (r.type === "opaqueredirect") { location.reload(); throw new Error("session"); } // the Authentik session expired
  const d = await r.json(); if (!r.ok) throw new Error(d.error || r.status); return d;
}
// data: undefined = loading, null = unavailable
export function usePoll(path, secs) {
  const [data, set] = useState();
  const load = useCallback(() => api(path).then(set, () => set(null)), [path]);
  useEffect(() => {
    load(); const t = setInterval(() => document.hidden || load(), secs * 1000), v = () => document.hidden || load();
    document.addEventListener("visibilitychange", v); return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); };
  }, [load, secs]);
  return [data, load];
}
export const num = (v, d = 0) => v.toLocaleString("en", { maximumFractionDigits: d });
export const size = (b) => b >= 2 ** 40 ? `${num(b / 2 ** 40, 1)} TB` : `${num(b / 2 ** 30, b < 10 * 2 ** 30 ? 1 : 0)} GB`;
const W = [[0, "Clear", "☀️"], [2, "Partly cloudy", "⛅"], [3, "Cloudy", "☁️"], [48, "Fog", "🌫️"], [57, "Drizzle", "🌦️"], [67, "Rain", "🌧️"], [77, "Snow", "🌨️"], [82, "Showers", "🌧️"], [86, "Snow", "🌨️"], [99, "Thunderstorm", "⛈️"]];
export const sky = (c) => W.find((x) => c <= x[0]) || W[3];

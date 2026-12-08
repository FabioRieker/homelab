# Network

The firewall is a virtual machine and every other network hangs from it. Except for management, each VLAN starts closed and only gets the access listed here.

| VLAN | Purpose | Can reach |
|---|---|---|
| 10 Management | Automation and administration | Everything, for administration |
| 20 Docker | Services | Internet, DNS and the endpoints it monitors |
| 30 Kubernetes | K3s nodes | Internet and DNS |
| 40 DMZ | VPN bastion | Internet and the published entry points |
| 50 IoT | Reserved for smart devices | DNS |

## Remote access

```mermaid
sequenceDiagram
  participant P as Phone
  participant B as Bastion (DMZ)
  participant F as Firewall
  participant T as Traefik
  participant A as Authentik
  P->>B: Tailscale tunnel
  B->>F: HTTPS request
  F->>T: Allowed for this port only
  T->>A: Is this user signed in?
  A-->>T: Yes, password and 2FA
  T-->>P: Dashboard
```

The Internet provider uses CGNAT, so the home has no public address of its own. Tailscale solves it without opening ports on the router. Certificates use the DNS challenge for the same reason.

## DNS

AdGuard answers the internal networks over encrypted upstreams, with the firewall's resolver as backup. Internal names resolve only inside the network and through the VPN.

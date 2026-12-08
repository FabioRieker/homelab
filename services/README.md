# Services

Each folder is one Docker Compose stack. They run in a dedicated virtual machine, on their own VLAN.

```mermaid
flowchart LR
  user([VPN or management network]) --> traefik[Traefik<br>HTTPS, headers, rate limit]
  traefik -->|1. who are you?| authentik[Authentik<br>password and 2FA]
  traefik -->|2. allowed| apps[Dashboards and tools]
  traefik -.->|access log| crowdsec[CrowdSec]
  authentik -.->|login log| crowdsec
  crowdsec -->|alert| ntfy[ntfy] --> phone([Phone])
```

| Stack | Purpose |
|---|---|
| [`traefik`](traefik/compose.yaml) | Reverse proxy and certificates |
| [`authentik`](authentik/compose.yaml) | Single sign-on, defined [as code](authentik/blueprints/homelab.yaml) |
| [`vaultwarden`](vaultwarden/compose.yaml) | Password manager |
| [`adguard`](adguard/compose.yaml) | Internal DNS |
| [`crowdsec`](crowdsec/compose.yaml) | Attack detection |
| [`beszel`](beszel/compose.yaml) | Metrics and history |
| [`uptime-kuma`](uptime-kuma/compose.yaml) | Availability checks |
| [`ntfy`](ntfy/compose.yaml) | Push notifications |
| [`dockge`](dockge/compose.yaml) | Container management |
| [`semaphore`](semaphore/compose.yaml) | Ansible from a web page |

## Rules every stack follows

- **Separate networks.** Each stack has its own, and the monitoring tools share one. Traefik connects them to users.
- **Pinned version.** Nothing updates by surprise.
- **Few privileges.** `no-new-privileges` by default, and no direct Docker socket unless the tool manages containers.
- **No secrets in the file.** They live in an ignored `.env`.

These files come from the running server, with example domains, addresses and DNS provider.

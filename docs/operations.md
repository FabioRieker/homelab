# Operations

## Monitoring

```mermaid
flowchart LR
  kuma[Uptime Kuma<br>24 checks] --> ntfy
  beszel[Beszel<br>CPU, memory, disk] --> ntfy
  crowdsec[CrowdSec<br>suspicious logins] --> ntfy
  ntfy[ntfy] --> phone([Phone])
```

Checks and alert rules are scripted, so they can be created again from zero.

## Backups

- Daily snapshots of the running machines at 04:00, kept for 7 days and 4 weeks.
- Stored on a ZFS mirror, separate from the disk that runs the machines.
- The dashboard turns red if the last one failed or is too old.
- The automation API token can create copies, but cannot delete the daily ones.

## Maintenance

Semaphore runs three Ansible playbooks from a web page:

| Playbook | What it does |
|---|---|
| Check | Uptime, memory, disk, pending updates and unhealthy containers |
| Update | System packages and Docker |
| Clean up | Unused container images |

## Power

The same computer also runs Windows for gaming. The dashboard shuts everything down in order, and every service starts by itself when the server boots again.

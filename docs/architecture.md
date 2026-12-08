# Architecture

| Component | Details |
|---|---|
| CPU and memory | AMD Ryzen 7 5800X, 32 GB |
| GPU | NVIDIA RTX 3070, used by Jellyfin for transcoding |
| Storage | 2 TB NVMe for machines, ZFS mirror for media and backups |
| Hypervisor | Proxmox VE 9 |
| Firewall | OPNsense, as a virtual machine |
| Remote access | Tailscale, through a bastion in the DMZ |

## Kubernetes nodes

| Node | Role | CPU | Memory | Disk |
|---|---|---|---|---|
| `k3s-server` | Control plane | 2 | 4 GB | 40 GB |
| `k3s-agent-1` | Worker | 2 | 3 GB | 40 GB |
| `k3s-agent-2` | Worker | 2 | 3 GB | 40 GB |

## Decisions

**A virtual machine for Docker.** It has its own kernel, so a container escape does not reach the host.

**Single sign-on, with exceptions.** Proxmox, the firewall and the password manager keep their own login, so they still work if single sign-on is down.

**Media stays on the home network.** The TV can reach Jellyfin directly, and a firewall stops Jellyfin from opening connections to anything else at home.

**One control plane node.** All nodes share one physical server, so three would use more memory without surviving a hardware failure.

**Core services stay on Docker.** Passwords and single sign-on must not depend on a cluster I experiment with.

**Local Terraform state.** One person works on this, and the state is included in the daily VM backups. A team would need a remote backend with locking.

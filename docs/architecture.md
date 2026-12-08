# Architecture

| Component | Details |
|---|---|
| Server | 16 threads, 32 GB of RAM, NVMe for VMs, ZFS mirror for data |
| Hypervisor | Proxmox VE 9 |
| Firewall | OPNsense, as a virtual machine |
| Remote access | Tailscale, through a bastion in the DMZ |

## Cluster

| Node | Role | CPU | Memory | Disk |
|---|---|---|---|---|
| `k3s-server` | Control plane | 2 | 4 GB | 40 GB |
| `k3s-agent-1` | Worker | 2 | 3 GB | 40 GB |
| `k3s-agent-2` | Worker | 2 | 3 GB | 40 GB |

## Decisions

**Virtual machines instead of containers for the nodes.** Each node has its own kernel, so a container escape does not reach the host.

**One control plane node.** All nodes share one physical server, so three would use more memory without surviving a hardware failure.

**Core services stay on Docker.** Passwords and single sign-on must not depend on a cluster I experiment with.

**Local Terraform state.** One person works on this, and the state is included in the daily VM backups. A team would need a remote backend with locking.

<p align="center"><img src="docs/img/banner.svg" alt="Homelab: a small private cloud, built and run as code" width="100%"></p>

<p align="center">
  <img alt="Proxmox VE 9" src="https://img.shields.io/badge/Proxmox_VE-9-E57000?logo=proxmox&logoColor=white">
  <img alt="Terraform" src="https://img.shields.io/badge/Terraform-1.17-844FBA?logo=terraform&logoColor=white">
  <img alt="Conventional Commits" src="https://img.shields.io/badge/Conventional_Commits-1.0.0-4fd1b3">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-6db3ff">
</p>

I run a small private cloud on a single server at home. This repository holds the Kubernetes part of it and my notes as I learn each tool.

## Architecture

```mermaid
flowchart LR
  me([Laptop and phone]) -->|Tailscale VPN| fw
  subgraph server[One physical server, Proxmox VE]
    fw{{OPNsense firewall}}
    fw --> mgmt[Management VLAN<br>Terraform and Ansible]
    fw --> docker[Docker VLAN<br>Traefik, Authentik, monitoring]
    fw --> k8s[Kubernetes VLAN<br>1 server and 2 agents]
    fw --> dmz[DMZ VLAN<br>VPN bastion]
  end
  k8s -->|Internet only| net((Internet))
```

Every network is closed by default. The Kubernetes nodes can reach DNS and the Internet, and nothing else in the house. More in [Architecture](docs/architecture.md) and [Security](SECURITY.md).

## Roadmap

| Stage | Tools | Status |
|---|---|---|
| 1. Virtual machines | [Terraform](terraform/README.md), [Proxmox](proxmox/README.md) | In progress |
| 2. Kubernetes cluster | Ansible, K3s | Planned |
| 3. GitOps | Argo CD | Planned |
| 4. First application | Helm, Traefik, cert-manager | Planned |
| 5. Observability | Prometheus, Grafana | Planned |
| 6. Application delivery | GitHub Actions, Trivy, GHCR | Planned |

## Pipeline

Every pull request goes through the same checks:

| Check | Tool |
|---|---|
| Branch names and commit messages | Conventional Commits |
| Formatting, validation, linting | Terraform, TFLint, ShellCheck, actionlint |
| Leaked secrets, full history | gitleaks |
| Insecure configuration | Trivy, CodeQL |

Actions are pinned to a commit and run with read-only permissions by default. GitHub has no access to the server: changes are applied from inside the network.

## Repository

| Path | Contents |
|---|---|
| [`terraform/`](terraform/README.md) | The cluster's virtual machines |
| [`proxmox/`](proxmox/README.md) | VM template and least-privilege API token |
| [`docs/`](docs/architecture.md) | Architecture and [lessons](docs/lessons/01-terraform.md) |
| [`.github/`](.github/workflows/ci.yml) | Pipeline and branch rules |

See [CONTRIBUTING](CONTRIBUTING.md) for the Git workflow.

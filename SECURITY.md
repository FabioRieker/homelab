# Security

| Layer | Measure |
|---|---|
| Access | Private services are only reachable through a VPN |
| Identity | Single sign-on with two-factor login for the dashboards |
| Network | [One VLAN per purpose](docs/network.md), with only the access it needs |
| Detection | CrowdSec on the firewall blocks attackers; on the services it sends alerts |
| Containers | [Separate networks, pinned versions, few privileges](services/README.md) |
| Proxmox | Terraform's token can only manage its own VM pool, on one VLAN |
| Secrets | Kept outside the repository; gitleaks runs before each commit and in CI |
| Supply chain | Actions pinned by commit, downloads verified by checksum, provider lock file |
| CI | No self-hosted runner: a public pull request can never run code in my network |

Addresses and domains in this repository are examples.

To report a problem, use **Security → Report a vulnerability** on GitHub.

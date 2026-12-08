# Security

| Layer | Measure |
|---|---|
| Access | Private services are only reachable through a VPN |
| Network | One VLAN per purpose, closed by default |
| Proxmox | Terraform's token can only manage its own VM pool, on one VLAN |
| Secrets | Kept outside the repository; gitleaks runs before each commit and in CI |
| Supply chain | Actions pinned by commit, downloads verified by checksum, provider lock file |
| CI | No self-hosted runner: a public pull request can never run code in my network |

Addresses and domains in this repository are examples.

To report a problem, use **Security → Report a vulnerability** on GitHub.

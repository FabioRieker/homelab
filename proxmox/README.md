# Proxmox

Two scripts prepare the host for Terraform. Run them once, as root, on the Proxmox host. Both take the network bridge and the VLAN:

```bash
./create-template.sh vmbr1 30
./terraform-token.sh vmbr1 30
```

| Script | What it does |
|---|---|
| `create-template.sh` | Downloads the official Debian 13 cloud image, verifies its checksum and turns it into a template |
| `terraform-token.sh` | Creates the API token Terraform uses |

## What the token can do

| Resource | Permission |
|---|---|
| `k3s` pool | Create, change and destroy VMs |
| Template `9000` | Clone only |
| `local-lvm` storage | Allocate disks |
| One VLAN | Attach VMs |

Tested: reading another VM, editing the template and moving a node to a different VLAN all return `403`.

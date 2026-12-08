# Terraform

Creates the virtual machines of the Kubernetes cluster by cloning a Debian 13 template.

```mermaid
flowchart LR
  code[.tf files] --> plan[terraform plan]
  vars[terraform.tfvars<br>private] --> plan
  state[(State)] <--> plan
  plan -->|apply| api[Proxmox API]
  api --> s[k3s-server] & a1[k3s-agent-1] & a2[k3s-agent-2]
```

| File | Purpose |
|---|---|
| `versions.tf` | Terraform and provider versions |
| `variables.tf` | Inputs and their validation |
| `main.tf` | The virtual machines |
| `outputs.tf` | Names and addresses for the next stage |
| `terraform.tfvars.example` | Template for your own values |

## Usage

Prepare the [Proxmox host](../proxmox/README.md) first.

```bash
cp terraform.tfvars.example terraform.tfvars   # fill in your network
export PROXMOX_VE_API_TOKEN='terraform@pve!k3s=...'
terraform init
terraform plan
terraform apply
```

To add a node, add a line to `nodes` in `terraform.tfvars` and apply again.

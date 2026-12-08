# Terraform version and providers (the plugins that talk to each platform).
terraform {
  required_version = ">= 1.9"

  required_providers {
    proxmox = {
      source  = "bpg/proxmox"
      version = "~> 0.125.1" # accepts 0.125.x, never 0.126
    }
  }
}

# The token is NOT here: the provider reads it from PROXMOX_VE_API_TOKEN.
provider "proxmox" {
  endpoint = var.proxmox_endpoint
}

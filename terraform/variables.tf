# Variables keep the code (public) apart from the network details (private, in terraform.tfvars).

variable "proxmox_endpoint" {
  description = "Proxmox API URL"
  type        = string
}

variable "proxmox_node" {
  description = "Proxmox node name"
  type        = string
}

variable "ssh_public_key" {
  description = "Public key allowed to log in to the nodes"
  type        = string
}

variable "network" {
  description = "Cluster network"
  type = object({
    bridge  = string
    vlan    = number
    gateway = string
    dns     = list(string)
  })
}

variable "nodes" {
  description = "Cluster nodes: one entry is one VM"
  type = map(object({
    vm_id  = number
    role   = string
    ip     = string
    cores  = number
    memory = number # MB
    disk   = number # GB
  }))

  validation {
    condition     = length([for n in var.nodes : n if n.role == "server"]) == 1
    error_message = "Exactly one node must have role = \"server\"."
  }
}

# One resource block and for_each create every VM in var.nodes.
resource "proxmox_virtual_environment_vm" "node" {
  for_each = var.nodes

  name        = each.key
  vm_id       = each.value.vm_id
  node_name   = var.proxmox_node
  pool_id     = "k3s" # the API token only works inside this pool
  description = "Managed by Terraform. Do not edit by hand."
  tags        = ["k3s", each.value.role, "terraform"]

  on_boot         = true
  stop_on_destroy = true

  clone {
    vm_id = 9000 # Debian 13 template
    full  = true # full copy, independent from the template
  }

  cpu {
    cores = each.value.cores
    type  = "host"
  }

  memory {
    dedicated = each.value.memory
  }

  disk {
    datastore_id = "local-lvm"
    interface    = "scsi0"
    size         = each.value.disk
    discard      = "on"
    iothread     = true
    ssd          = true
  }

  network_device {
    bridge  = var.network.bridge
    vlan_id = var.network.vlan
  }

  agent {
    enabled = false # the Debian cloud image does not ship the agent
  }

  # cloud-init configures the VM on first boot
  initialization {
    datastore_id = "local-lvm"

    dns {
      servers = var.network.dns
    }

    ip_config {
      ipv4 {
        address = "${each.value.ip}/24"
        gateway = var.network.gateway
      }
    }

    user_account {
      username = "debian"
      keys     = [var.ssh_public_key]
    }
  }
}

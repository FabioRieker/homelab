# Printed after apply. Ansible will use it as its inventory source.
output "nodes" {
  description = "Cluster nodes"
  value       = { for name, n in var.nodes : name => { ip = n.ip, role = n.role } }
}

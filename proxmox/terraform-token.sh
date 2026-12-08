#!/bin/bash
# Least-privilege API token for Terraform. Run on the Proxmox host.
# Usage: terraform-token.sh <bridge> <vlan>   (prints the token ONLY when it is created)
set -euo pipefail
BRIDGE=$1 VLAN=$2 U=terraform@pve T='terraform@pve!k3s'
has() { grep -q "\"$2\"" <<<"$1"; }
role() { has "$(pveum role list --output-format json)" "$1" || pveum role add "$1" --privs "$2"; }
role TfVM       "VM.Allocate VM.Audit VM.PowerMgmt VM.Config.CDROM VM.Config.CPU VM.Config.Cloudinit VM.Config.Disk VM.Config.HWType VM.Config.Memory VM.Config.Network VM.Config.Options Pool.Audit"
role TfTemplate "VM.Audit VM.Clone"
role TfStorage  "Datastore.Audit Datastore.AllocateSpace"
role TfNetwork  "SDN.Use"
has "$(pveum pool list --output-format json)" k3s || pveum pool add k3s --comment "Machines managed by Terraform"
has "$(pveum user list --output-format json)" "$U" || pveum user add $U --comment "Terraform, k3s pool only"
has "$(pveum user token list $U --output-format json)" k3s ||
  pveum user token add $U k3s --privsep 1 --output-format json | python3 -c "import json,sys;d=json.load(sys.stdin);print(\"PROXMOX_VE_API_TOKEN='%s=%s'\" % (d['full-tokenid'], d['value']))"
acl() { pveum acl modify "$1" --roles "$2" --users $U --tokens "$T"; }
acl /pool/k3s TfVM                                     # create and destroy VMs, only inside this pool
acl /vms/9000 TfTemplate                               # clone the template, never change it
acl /storage/local-lvm TfStorage                       # allocate disks
acl "/sdn/zones/localnetwork/$BRIDGE/$VLAN" TfNetwork  # attach VMs to this VLAN only

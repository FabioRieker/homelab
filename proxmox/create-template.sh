#!/bin/bash
# Creates the Debian 13 template that Terraform clones. Run ONCE on the Proxmox host.
# Usage: create-template.sh <bridge> <vlan>
set -euo pipefail
BRIDGE=$1 VLAN=$2 ID=9000
qm status $ID >/dev/null 2>&1 && { echo "Template $ID already exists"; exit 0; }
D=$(mktemp -d /var/tmp/tpl.XXXX); trap 'rm -rf "$D"' EXIT; cd "$D"
URL=https://cloud.debian.org/images/cloud/trixie/latest IMG=debian-13-genericcloud-amd64.qcow2
curl -fsSLO $URL/$IMG; curl -fsSLO $URL/SHA512SUMS
grep " $IMG\$" SHA512SUMS | sha512sum -c -          # stops here if the image does not match its checksum
qm create $ID --name debian-13-template --ostype l26 --machine q35 --cpu host --cores 2 --memory 2048 --balloon 0 \
  --scsihw virtio-scsi-single --net0 virtio,bridge="$BRIDGE",tag="$VLAN" --serial0 socket --vga serial0
qm set $ID --scsi0 local-lvm:0,import-from="$D/$IMG",discard=on,ssd=1,iothread=1 --boot order=scsi0
qm template $ID

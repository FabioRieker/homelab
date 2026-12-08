# Lesson 1: Terraform

**Goal:** create three virtual machines from code, then change and rebuild them.

## The idea

Clicking through the Proxmox web leaves no record of what was done. With Terraform I describe the result I want, and it works out the steps. This is called *declarative* infrastructure.

| Concept | Meaning |
|---|---|
| Provider | Plugin that translates code into API calls (here, Proxmox) |
| Resource | Something Terraform manages (here, a VM) |
| Variable | A value kept outside the code |
| State | Terraform's record of what it created |
| Plan | Preview of the changes |
| Apply | Makes them real |

## Practice

1. `terraform init` downloads the provider.
2. `terraform plan` shows `3 to add`. Nothing has changed yet.
3. `terraform apply` creates the machines.
4. `terraform plan` again shows `No changes`. Running it twice is safe: this is *idempotency*.
5. Delete `k3s-agent-2` in the Proxmox web and run `plan`. Terraform notices the difference, called *drift*.
6. `terraform apply` brings it back.

## Questions to answer without notes

- What is the difference between `plan` and `apply`?
- What happens if the state file is lost?
- Why is `terraform.tfvars` not in Git?
- Why `for_each` instead of three copies of the same block?
- Why does the token only have access to one pool?

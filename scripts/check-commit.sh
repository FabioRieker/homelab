#!/bin/bash
# Checks one commit subject (or PR title) against Conventional Commits.
set -euo pipefail
subject=$1
re='^(feat|fix|docs|ci|chore|refactor|test|build|perf|revert)(\([a-z0-9-]+\))?!?: [a-z0-9].{2,}$'
[[ $subject =~ ^Merge\  ]] && exit 0
if [[ ! $subject =~ $re ]] || ((${#subject} > 72)); then
  echo "Invalid commit message: $subject"
  echo "Expected: type(scope): short description   e.g. feat(terraform): add k3s nodes"
  exit 1
fi

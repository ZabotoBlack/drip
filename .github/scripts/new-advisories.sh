#!/usr/bin/env bash
# Fails if the shipped dependencies have advisories that the base branch does not have.
set -euo pipefail

base=$1
tmp=$(mktemp -d)

advisories() {
  # pnpm audit exits with 1 if it finds something
  (cd "$1" && pnpm audit --prod --json || true) |
    jq -er '.advisories | [.[] | "\(.github_advisory_id) \(.severity) \(.module_name)"] | unique | .[]'
}

mkdir "$tmp/base"
for file in package.json pnpm-lock.yaml .npmrc; do
  git show "$base:$file" > "$tmp/base/$file"
done

advisories "$tmp/base" > "$tmp/base.txt"
advisories . > "$tmp/head.txt"
echo "Known advisories on $base: $(wc -l < "$tmp/base.txt")"

new=$(comm -13 "$tmp/base.txt" "$tmp/head.txt")
if [[ -n "$new" ]]; then
  echo "New advisories:"
  echo "$new"
  exit 1
fi
echo "No new advisories"

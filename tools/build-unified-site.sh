#!/usr/bin/env bash
# Three independent Jekyll indexes, one static deployment.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
out="${1:-$root/_site}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"
if [[ -n "$(ls -A "$out")" ]]; then
  echo "Choose an empty output directory: $out" >&2
  exit 1
fi
for area in blog art; do
  [[ -f "$root/_sites/$area/_config.yml" ]] || {
    echo "Missing $area source. Run tools/import-sections.sh first." >&2
    exit 1
  }
done
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
cat > "$stage/site-url.yml" <<'YAML'
url: https://alexb1200.github.io
YAML
export JEKYLL_ENV=production
bundle exec jekyll build --source "$root" --destination "$out" --config "$root/_config.yml,$stage/site-url.yml" --baseurl ""
for area in blog art; do
  mkdir -p "$stage/$area"
  cp -a "$root/_sites/$area/." "$stage/$area/"
  # One source of the visual theme and shared chrome. Preserve each section's
  # content, layouts, navigation entries, settings, and search index.
  for file in _sass/skins/_copper.scss _sass/skins/highlight/_copper.scss _sass/custom.scss _includes/header.html _includes/search-providers/default/search.html; do
    cp "$root/$file" "$stage/$area/$file"
  done
  bundle exec jekyll build --source "$stage/$area" --destination "$out/$area" --config "$stage/$area/_config.yml,$stage/site-url.yml" --baseurl "/$area"
done
touch "$out/.nojekyll"
node "$root/tools/check-unified-site.cjs" "$out"

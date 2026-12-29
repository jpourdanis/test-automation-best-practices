#!/usr/bin/env bash
# Builds the Allure report and its history for GitHub Pages.
#
# Replaces simple-elf/allure-report-action, which built a Docker image from a
# public registry on every run; when that registry rate-limited the pull, the
# report job failed and blocked the production deploy. Allure comes from npm
# here and uses the runner's Java. The folder layout is the same as before.
#
# Usage: build-allure-report.sh <gh-pages dir> <results dir> <output dir>
set -euo pipefail

pages=$1
results=$2
out=$3
run=${GITHUB_RUN_NUMBER:?}
keep=20
repo=${GITHUB_REPOSITORY:?}
url="https://${GITHUB_REPOSITORY_OWNER:?}.github.io/${repo##*/}"

mkdir -p "$pages" "$results" "$out"
# Carry the published reports over, but not the checkout's own git directory.
cp -r "$pages/." "$out"
rm -rf "$out/.git"

# Keep the newest reports only, leaving room for this one.
find "$out" -mindepth 1 -maxdepth 1 -type d -name '[0-9]*' -printf '%f\n' |
  sort -rn | tail -n +"$keep" |
  while read -r old; do rm -rf "${out:?}/$old"; done

# Trend graphs come from the previous run's history.
if [ -d "$pages/last-history" ]; then
  mkdir -p "$results/history"
  cp -r "$pages/last-history/." "$results/history"
fi

cat >"$results/executor.json" <<JSON
{"name":"GitHub Actions","type":"github","reportName":"Allure Report with history",
"url":"$url",
"reportUrl":"$url/$run",
"buildUrl":"${GITHUB_SERVER_URL:?}/$repo/actions/runs/${GITHUB_RUN_ID:?}",
"buildName":"GitHub Actions Run #$GITHUB_RUN_ID","buildOrder":"$run"}
JSON

report=$(mktemp -d)
npx --yes -p allure-commandline@2.44.0 allure generate --clean "$results" -o "$report"

mkdir -p "$out/$run" "$out/last-history"
cp -r "$report/." "$out/$run"
cp -r "$report/history/." "$out/last-history"

printf '<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0; URL=%s/%s/index.html">\n' "$url" "$run" >"$out/index.html"
printf '<meta http-equiv="Pragma" content="no-cache"><meta http-equiv="Expires" content="0">\n' >>"$out/index.html"

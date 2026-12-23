#!/bin/bash
# Makes the site's Inter files from Google's (Inter v20: latin, latin-ext and latin italic; they are in git, before 2026-12-23), with fonttools (brew install fonttools):
#   bash scripts/fonts.sh <folder with inter-v20-latin.woff2, inter-v20-latin-ext.woff2, inter-italic-v20-latin.woff2>
# Two things are left out, and neither shows: the weights the site never sets, and, from the file every page waits for, the
# characters few pages have. Those are in inter-v20-more.woff2, which a browser fetches only for a page that has one
# (unicode-range in src/styles.css). A browser keeps a font for a year, so one that changes takes another name.
set -euo pipefail
from=$1; to=$(cd "$(dirname "$0")/../src/static/fonts" && pwd)
weights() { fonttools varLib.instancer "$from/$1.woff2" "wght=$2" -q -o "$3"; }
weights inter-v20-latin 400:800 "$to/inter-v20-more.woff2"
weights inter-v20-latin-ext 400:800 "$to/inter-v20-ext.woff2"
weights inter-italic-v20-latin 400:600 "$to/inter-v20-italic.woff2"
pyftsubset "$to/inter-v20-more.woff2" --flavor=woff2 --output-file="$to/inter-v20-basic.woff2" \
  --unicodes='U+0020-007E,U+00A0,U+00B0,U+00B2,U+00B3,U+00B6,U+00B7,U+00B9,U+00C0-00FF,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026' \
  --layout-features='kern,liga,calt,ccmp,locl,mark,mkmk,tnum,lnum,pnum'
ls -l "$to"/*.woff2

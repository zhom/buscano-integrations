#!/bin/sh
# Writes the package for WordPress.org: dist/buscano-badge.<version>.zip with the folder buscano-badge/ in it.
set -eu
cd "$(dirname "$0")"
version=$(sed -n 's/^ \* Version: *//p' buscano-badge/buscano-badge.php)
grep -q "^Stable tag: $version\$" buscano-badge/readme.txt || { echo "readme.txt has another version than $version" >&2; exit 1; }
grep -q "^const VERSION       = '$version';" buscano-badge/buscano-badge.php || { echo "VERSION is not $version" >&2; exit 1; }
mkdir -p dist
rm -f "dist/buscano-badge.$version.zip"
zip -qrX "dist/buscano-badge.$version.zip" buscano-badge -x '*.DS_Store'
echo "$PWD/dist/buscano-badge.$version.zip"

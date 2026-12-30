#!/usr/bin/env bash
# Packs the addon into DecoCraft-v$1.mcaddon, which Minecraft opens, and decocraft-v$1.zip for servers.
set -euo pipefail
VERSION="${1:-dev}"

# The game version the packs need, for servers to check before installing (Amethyst's releases carry the same file)
jq -n --arg minecraft "$(jq -r '.header.min_engine_version' behaviour_pack/manifest.json)" --arg version "$VERSION" \
  --arg api "$(jq -r '.dependencies["@minecraft/server"]' package.json)" \
  '{minecraft: $minecraft, decocraft: $version, script_api: {"@minecraft/server": $api}}' > target.json

# Only what the game loads: no TypeScript sources or Blockbench models
SKIP=(-x 'behaviour_pack/scripts-dev/*' 'behaviour_pack/blockbench/*' 'behaviour_pack/trading-dev/*' '*.DS_Store')
rm -f "DecoCraft-v$VERSION.mcaddon" "decocraft-v$VERSION.zip"
zip -qr "DecoCraft-v$VERSION.mcaddon" behaviour_pack resource_pack "${SKIP[@]}"
zip -qr "decocraft-v$VERSION.zip" target.json behaviour_pack resource_pack "${SKIP[@]}"
ls -lh "DecoCraft-v$VERSION.mcaddon" "decocraft-v$VERSION.zip"

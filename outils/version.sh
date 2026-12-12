#!/bin/sh
# Donne un nouveau numéro de version à l'application (à lancer avant chaque publication) :
# les liens CSS/JS changent et version.json prévient les téléphones qu'il faut se mettre à jour.
cd "$(dirname "$0")/.." || exit 1
v=$(date -u +%Y%m%d%H%M%S)
sed -i "s/?v=[0-9]\+/?v=$v/g" index.html
printf '{"v":"%s"}\n' "$v" > version.json
echo "Version $v"

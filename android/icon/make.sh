#!/bin/sh
# Значок: Барон и ладья: fg.svg (передний план) и store.svg (512 для магазина)
set -e; cd "$(dirname "$0")"
for x in mdpi:108 hdpi:162 xhdpi:216 xxhdpi:324 xxxhdpi:432; do d=../res/mipmap-${x%:*}; mkdir -p $d; rsvg-convert -w ${x#*:} -h ${x#*:} fg.svg -o $d/icon_fg.png; done
rsvg-convert -w 512 -h 512 store.svg -o store-512.png

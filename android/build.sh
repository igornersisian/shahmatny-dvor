#!/bin/sh
# Собирает установочный файл: android/build.sh КОД ВЕРСИЯ ПАПКА_КЛЮЧА КУДА.apk
# Оплата: PAY_API=https://адрес-сервера PAY_PUB=открытый_ключ PAY_SITE=https://страница-с-офертой (если она отдельно). DEMO=1 собирает пробную оплату без сервера и денег, такую в магазин отдавать нельзя.
# Без них вся игра бесплатная. Сборка с рекламой идёт через gradle/, см. gradle/ПРОЧТИ.txt.
# Нужны пакеты Ubuntu aapt, android-framework-res, apksigner, zipalign, dalvik-exchange и android.jar (LIB): org.robolectric:android-all 15 с Maven Central.
set -e
CODE=$1 VER=$2 KEY=$3 OUT=$4; cd "$(dirname "$0")"; LIB=${LIB:-/home/user/apk/lib/a.jar}; B=${B:-/tmp/apkbuild}
case "$B" in /tmp/*) rm -rf "$B";; *) echo "B только внутри /tmp"; exit 1;; esac
mkdir -p "$B/assets/www/licenses" "$B/cls" "$(dirname "$OUT")"
for f in ../app/js/*.js; do node --check "$f"; done
cp -r ../app/. "$B/assets/www/"; cp ../tools/pub/*.txt "$B/assets/www/licenses/"
sed -i '/<meta name="claude:search"/d' "$B/assets/www/index.html"
cp -r res "$B/res"; [ -z "$PAY_API" ] || [ -z "$DEMO" ] || { echo "либо сервер, либо проба"; exit 1; }
if [ -n "$PAY_API" ]; then case "$PAY_API" in https://*) ;; *) echo "PAY_API только https"; exit 1;; esac; [ -n "$PAY_PUB" ] || { echo "нужен PAY_PUB"; exit 1; }
  H=${PAY_API#https://}; H=${H%%/*}; printf "globalThis.D.PAY = { api: '%s', site: '%s', pub: '%s' };\n" "$PAY_API" "${PAY_SITE:-$PAY_API}" "$PAY_PUB" > "$B/assets/www/js/paycfg.js"; sed -i "s|translatable=\"false\"></string>|translatable=\"false\">$H</string>|" "$B/res/values/values.xml"; fi
if [ -n "$DEMO" ]; then cp demo-shop.js "$B/assets/www/js/"; sed -i 's|<script src="js/paycfg.js"></script>|&\n<script src="js/demo-shop.js"></script>|' "$B/assets/www/index.html"; fi
aapt2 compile --dir "$B/res" -o "$B/res.zip"
aapt2 link -o "$B/a.apk" -I "${RES:-/usr/share/android-framework-res/framework-res.apk}" --manifest AndroidManifest.xml --min-sdk-version 26 --target-sdk-version 35 --version-code "$CODE" --version-name "$VER" --java "$B/gen" -A "$B/assets" "$B/res.zip"
javac -nowarn --release 8 -encoding UTF-8 -cp "$LIB" -d "$B/cls" $(find src noads "$B/gen" -name '*.java') 2>&1 | { grep -v "^warning\|^Note\|^Picked\|^[0-9]* warn" || true; }
dalvik-exchange --dex --min-sdk-version=26 --output="$B/classes.dex" "$B/cls"
(cd "$B" && zip -q -X a.apk classes.dex)
zipalign -f -p 4 "$B/a.apk" "$B/z.apk"
apksigner sign --ks "$KEY/shahmatny-dvor.p12" --ks-type PKCS12 --ks-pass "file:$KEY/password.txt" --ks-key-alias dvor --min-sdk-version 26 --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out "$OUT" "$B/z.apk"
rm -f "$OUT.idsig"; apksigner verify --min-sdk-version 26 "$OUT" && ls -la "$OUT"

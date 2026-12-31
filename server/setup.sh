#!/bin/bash
# Сервер оплаты «Шахматного двора» на своей машине, рядом с чужими сайтами. Запускать от root.
#   setup.sh look АДРЕС        только смотрит: что за машина, что занято, что будет сделано
#   setup.sh install АДРЕС     ставит или обновляет; чужие сайты проверяет до и после, при любой беде всё возвращает
#   setup.sh passwords test    ввести пробные пароли Робокассы (вводит хозяин магазина сам, на экране их не видно)
#   setup.sh passwords real    ввести боевые пароли; пробные покупки уезжают в архив
#   setup.sh auto on|off       Робокасса разрешила автосписания или нет
#   setup.sh refund КОД        деньги вернули в кабинете Робокассы: закрыть доступ по коду покупки
#   setup.sh status            жив ли, что отвечает снаружи
#   setup.sh remove            убрать; база и ключ остаются в архиве
# CHECK="адрес1 адрес2"  чужие сайты этой машины, которые надо проверить до и после (адреса из настроек веб-сервера берутся сами)
# DNS_OK=1               адрес точно ведёт на эту машину, хотя снаружи у неё другой номер
set -uo pipefail
APP=/opt/dvor-pay CONF=/etc/dvor-pay DATA=/var/lib/dvor-pay UNIT=/etc/systemd/system/dvor-pay.service USR=dvorpay MARK=$APP/.dvor-pay
HERE=$(cd "$(dirname "$(readlink -f "$0")")" && pwd); PAGES=${PAGES:-https://igornersisian.github.io/shahmatny-dvor/oplata}; NODE_URL=${NODE_URL:-https://nodejs.org/dist/latest-v24.x}
say() { printf '%s\n' "$*"; }; die() { printf '\nСТОП: %s\nНичего чужого не изменено.\n' "$*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die "нужен root (sudo)"
CMD=${1:-help}; DOM=${2:-}

probe() { curl -sk -o /dev/null -m 10 --noproxy "$1" --resolve "$1:443:127.0.0.1" -w '%{http_code}' "https://$1/" 2>/dev/null || true; }
port_of() { sed -n 's/^PORT=//p' "$CONF/port.env" 2>/dev/null; }
health() { local i; for i in $(seq 1 20); do curl -s -m 2 --noproxy 127.0.0.1 "http://127.0.0.1:$1/health" 2>/dev/null | grep -q '^ok' && return 0; sleep 0.5; done; return 1; }

# ---------- что стоит на 443 ----------
WEB='' WPID='' CADDYFILE='' WUSER=''
find_web() {
  local l; l=$(ss -H -ltnp 'sport = :443' 2>/dev/null | head -1)
  if [ -z "$l" ]; then WEB=none; return; fi
  WEB=$(sed -n 's/.*users:(("\([^"]*\)".*/\1/p' <<<"$l"); WPID=$(sed -n 's/.*pid=\([0-9]*\).*/\1/p' <<<"$l"); WUSER=$(ps -o user= -p "${WPID:-0}" 2>/dev/null | tr -d ' ')
  if [ "$WEB" = caddy ]; then
    if [ -n "$WPID" ] && ! [ "$(readlink "/proc/$WPID/ns/mnt")" = "$(readlink /proc/self/ns/mnt)" ] && grep -qE 'docker|containerd|kubepods' "/proc/$WPID/cgroup" 2>/dev/null; then WEB=caddy-в-контейнере; return; fi
    local a; a=$(tr '\0' '\n' < "/proc/$WPID/cmdline"); CADDYFILE=$(grep -A1 -xE -- '--config|-config' <<<"$a" | tail -1); [ -n "$CADDYFILE" ] || CADDYFILE=$(sed -n 's/^--config=//p' <<<"$a"); CADDYFILE=${CADDYFILE:-/etc/caddy/Caddyfile}
    grep -qx -- '--resume' <<<"$a" && WEB=caddy-без-файла
    [[ $CADDYFILE == *.json ]] && WEB=caddy-на-json
  elif [ "$WEB" = nginx ]; then WPID=$(cat /run/nginx.pid 2>/dev/null || echo "$WPID"); grep -qE 'docker|containerd|kubepods' "/proc/$WPID/cgroup" 2>/dev/null && WEB=nginx-в-контейнере
  fi
}
hosts() { # чужие адреса, которые обслуживает веб-сервер
  { case $WEB in
      caddy) cat "$CADDYFILE" "$(dirname "$CADDYFILE")"/*/* 2>/dev/null | grep -E '^[^[:space:]#({][^{]*\{[[:space:]]*$' | sed 's/{.*//' | tr ', ' '\n\n';;
      nginx) nginx -T 2>/dev/null | sed -n 's/^[[:space:]]*server_name[[:space:]]\+\(.*\);.*/\1/p' | tr ' ' '\n';;
    esac; tr ' ' '\n' <<<"${CHECK:-}"; } | sed 's|^https\?://||; s|[:/].*||' | grep -E '^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$' | grep -vxF "$DOM" | sort -u | head -60
}
snap() { local h; for h in $(hosts); do say "$h $(probe "$h")"; done; }

# ---------- осмотр ----------
look() {
  local bad=0 no; no() { say "  НЕТ  $*"; bad=1; }; yes() { say "  ок   $*"; }
  [[ $DOM =~ ^[a-z0-9-]+(\.[a-z0-9-]+)+$ ]] || die "напиши адрес, например: $0 look pay.example.ru"
  say "Машина: $(. /etc/os-release 2>/dev/null; echo "${PRETTY_NAME:-?}"), $(uname -m), памяти свободно $(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo) МБ, места на диске $(df -Pm /opt 2>/dev/null | awk 'NR==2{print $4}') МБ"
  case $(uname -m) in x86_64|aarch64) yes "процессор подходит";; *) no "для $(uname -m) нет готового Node";; esac
  command -v systemctl >/dev/null && [ -d /etc/systemd/system ] && yes "systemd есть" || no "нет systemd"
  for c in curl ss openssl tar sha256sum runuser useradd; do command -v $c >/dev/null || no "нет программы $c"; done
  [ "$(df -Pm /opt | awk 'NR==2{print $4}')" -ge 500 ] || no "мало места: нужно 500 МБ"
  [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -ge 120 ] || no "мало свободной памяти: нужно 120 МБ"
  if [ -f "$MARK" ]; then yes "наш сервер уже стоит, это будет обновление"; else for p in $APP $CONF $DATA $UNIT; do [ -e "$p" ] && no "занято чужим: $p"; done; getent passwd $USR >/dev/null && no "уже есть пользователь $USR"; fi
  PORT=$(port_of); if [ -z "$PORT" ]; then for PORT in $(seq 8787 8799) ''; do [ -n "$PORT" ] || break; [ -z "$(ss -H -ltn "sport = :$PORT")" ] && break; done; fi; [ -n "$PORT" ] && yes "внутренний порт $PORT" || no "порты 8787-8799 заняты"
  local ip me; ip=$(getent ahostsv4 "$DOM" | awk '{print $1}' | sort -u | head -1); me=$(ip -4 -o addr 2>/dev/null | awk '{sub("/.*","",$4);print $4}')
  if [ -z "$ip" ]; then no "адрес $DOM никуда не ведёт: нужна запись DNS"; elif grep -qxF "$ip" <<<"$me" || [ "${DNS_OK:-}" = 1 ]; then yes "$DOM ведёт на эту машину ($ip)"; else no "$DOM ведёт на $ip, а у этой машины: $(tr '\n' ' ' <<<"$me"). Если это она же, запусти с DNS_OK=1"; fi
  find_web; say "  На 443 отвечает: $WEB${CADDYFILE:+, настройки $CADDYFILE}"
  case $WEB in
    caddy) [ -f "$CADDYFILE" ] || no "не нашёл файл настроек Caddy"; if [ -f "$CADDYFILE" ]; then runuser -u "$WUSER" -- caddy validate --adapter caddyfile --config "$CADDYFILE" >/dev/null 2>&1 && yes "настройки Caddy сейчас исправны" || no "настройки Caddy и без нас с ошибкой"; fi;;
    nginx) nginx -t >/dev/null 2>&1 && yes "настройки nginx сейчас исправны" || no "настройки nginx и без нас с ошибкой"; nginx -T 2>/dev/null | grep -qE '^[[:space:]]*include[[:space:]]+/etc/nginx/conf\.d/\*\.conf;' || no "nginx не читает /etc/nginx/conf.d"; CERT=$(cert_for) && yes "сертификат есть: $CERT" || { command -v certbot >/dev/null && ls /etc/letsencrypt/accounts/*/*/* >/dev/null 2>&1 && yes "сертификат выпустит certbot, он уже настроен" || no "нет сертификата для $DOM и нет настроенного certbot"; };;
    none) no "веб-сервера на 443 нет, а мне нужен готовый: чужое сам не ставлю";;
    *) no "с «$WEB» сам не умею: нужно руками отправить $DOM на 127.0.0.1:${PORT:-8787}";;
  esac
  if [ ! -f "$MARK" ]; then case $WEB in caddy) grep -rsqF "$DOM" "$(dirname "$CADDYFILE")" && no "$DOM уже упомянут в настройках Caddy";; nginx) nginx -T 2>/dev/null | grep -qF "$DOM" && no "$DOM уже упомянут в настройках nginx";; esac; fi
  curl -s -o /dev/null -m 10 https://auth.robokassa.ru/ && yes "Робокасса отсюда доступна" || no "до auth.robokassa.ru отсюда не достучаться"
  curl -sf -o /dev/null -m 10 "$NODE_URL/SHASUMS256.txt" && yes "Node скачается" || { [ -x $APP/node ] || no "не открывается $NODE_URL"; }
  say "  Чужие сайты, которые проверю до и после: $(hosts | tr '\n' ' ')"
  say ''; [ $bad = 0 ] && say "Можно ставить." || say "Ставить рано: сначала строки «НЕТ»."; return $bad
}
cert_for() { local d; for d in /etc/letsencrypt/live/*/; do [ -f "$d/fullchain.pem" ] && openssl x509 -in "$d/fullchain.pem" -noout -checkend 604800 >/dev/null 2>&1 && openssl x509 -in "$d/fullchain.pem" -noout -checkhost "$DOM" 2>/dev/null | grep -q 'does match' && { echo "${d%/}"; return 0; }; done; return 1; }

# ---------- установка ----------
get_node() {
  [ -x $APP/node ] && return 0; local a t s f; case $(uname -m) in x86_64) a=x64;; aarch64) a=arm64;; esac; t=$(mktemp -d)
  curl -sf -m 30 "$NODE_URL/SHASUMS256.txt" -o "$t/s" && f=$(grep -oE "node-v[0-9.]+-linux-$a\.tar\.gz" "$t/s" | head -1) && [ -n "$f" ] && curl -sf -m 600 "$NODE_URL/$f" -o "$t/$f" && (cd "$t" && grep " $f\$" s | sha256sum -c --quiet -) || { rm -rf "$t"; return 1; }
  tar xzf "$t/$f" -C "$t" "${f%.tar.gz}/bin/node" && install -m 755 "$t/${f%.tar.gz}/bin/node" $APP/node; rm -rf "$t"; $APP/node -e 'require("node:sqlite")' 2>/dev/null
}
files() {
  getent passwd $USR >/dev/null || useradd --system --home-dir $DATA --no-create-home --shell /usr/sbin/nologin $USR || return 1
  mkdir -p $APP/app $CONF $DATA && : > $MARK && chmod 755 $APP $APP/app && chown root:$USR $CONF && chmod 750 $CONF && chown $USR:$USR $DATA && chmod 700 $DATA || return 1
  get_node || { say "Node не скачался или не запускается"; return 1; }
  local f; for f in server.js index.js core.js db-file.js robokassa.js yookassa.js pages.js config.js refund.js; do install -m 644 "$HERE/$f" $APP/app/$f || return 1; done; [ "$HERE" = $APP ] || install -m 755 "$HERE/setup.sh" $APP/setup.sh
  [ -s $CONF/sign.pem ] || (umask 077; openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out $CONF/sign.pem 2>/dev/null) || return 1
  [ -s $CONF/shop.env ] || (umask 077; printf 'RK_LOGIN=%s\nRK_TEST=1\nAUTO=0\nSITE=https://%s\nPAGES=%s\n' "${SHOP:-shahmatnydvor}" "$DOM" "$PAGES" > $CONF/shop.env)
  curl -sf -m 15 "$PAGES/rekvizity.txt" -o $CONF/r.new && grep -q '^ФИО:.*[^ ]' $CONF/r.new && mv $CONF/r.new $CONF/rekvizity.txt; rm -f $CONF/r.new
  printf 'PORT=%s\n' "$PORT" > $CONF/port.env; printf '%s\n' "$DOM" > $CONF/domain; chown root:$USR $CONF/*; chmod 640 $CONF/*
  cat > $UNIT <<U
[Unit]
Description=Сервер оплаты «Шахматного двора»
After=network-online.target
Wants=network-online.target
[Service]
User=$USR
Group=$USR
Environment=CONF=$CONF DATA=$DATA PORT=$PORT NODE_ENV=production
ExecStart=$APP/node --disable-warning=ExperimentalWarning $APP/app/server.js
Restart=always
RestartSec=3
UMask=0077
MemoryMax=300M
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=$DATA
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
CapabilityBoundingSet=
[Install]
WantedBy=multi-user.target
U
  systemctl daemon-reload && systemctl enable dvor-pay >/dev/null 2>&1; systemctl restart dvor-pay && health "$PORT"
}
SITEF='' MAIN_BAK=''
web_reload() { systemctl reload "$WEB"; }
web_check() { if [ $WEB = caddy ]; then runuser -u "$WUSER" -- caddy validate --adapter caddyfile --config "$CADDYFILE" >/dev/null 2>&1; else nginx -t >/dev/null 2>&1; fi; }
web_back() { [ -n "$SITEF" ] && { [ -f "$SITEF.dvor-old" ] && mv "$SITEF.dvor-old" "$SITEF" || rm -f "$SITEF"; }; [ -n "$MAIN_BAK" ] && cat "$MAIN_BAK" > "$CADDYFILE"; web_check && web_reload; }
web_on() {
  if [ $WEB = caddy ]; then
    SITEF=$(dirname "$CADDYFILE")/dvor-pay.caddy; [ -f "$SITEF" ] && cp -p "$SITEF" "$SITEF.dvor-old"
    printf '# Сервер оплаты «Шахматного двора». Убирает setup.sh remove\n%s {\n\treverse_proxy 127.0.0.1:%s\n}\n' "$DOM" "$PORT" > "$SITEF"; chmod 644 "$SITEF"
    if ! grep -qxF "import $SITEF" "$CADDYFILE"; then MAIN_BAK="$CADDYFILE.dvor-$(date +%Y%m%d-%H%M%S)"; cp -p "$CADDYFILE" "$MAIN_BAK"; [ -z "$(tail -c1 "$CADDYFILE")" ] || echo >> "$CADDYFILE"; printf '\nimport %s\n' "$SITEF" >> "$CADDYFILE"; fi
    web_check && web_reload
  else
    SITEF=/etc/nginx/conf.d/dvor-pay.conf; [ -f "$SITEF" ] && cp -p "$SITEF" "$SITEF.dvor-old"; local c
    if ! c=$(cert_for); then
      mkdir -p /var/lib/dvor-pay-acme; printf 'server {\n  listen 80;\n  server_name %s;\n  location /.well-known/acme-challenge/ { root /var/lib/dvor-pay-acme; }\n  location / { return 404; }\n}\n' "$DOM" > "$SITEF"; web_check && web_reload || return 1; sleep 1
      certbot certonly --non-interactive --webroot -w /var/lib/dvor-pay-acme -d "$DOM" --deploy-hook 'systemctl reload nginx' || { say "certbot не выпустил сертификат"; return 1; }; c=$(cert_for) || return 1
    fi
    cat > "$SITEF" <<S
# Сервер оплаты «Шахматного двора». Убирает setup.sh remove
server {
  listen 80;
  server_name $DOM;
  location /.well-known/acme-challenge/ { root /var/lib/dvor-pay-acme; }
  location / { return 301 https://\$host\$request_uri; }
}
server {
  listen 443 ssl;
  server_name $DOM;
  ssl_certificate $c/fullchain.pem;
  ssl_certificate_key $c/privkey.pem;
  client_max_body_size 64k;
  location / {
    proxy_pass http://127.0.0.1:$PORT;
    proxy_set_header Host \$host;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto https;
  }
}
S
    web_check && web_reload
  fi
}
outside() { local i; for i in $(seq 1 "${WAIT:-60}"); do curl -s ${INSECURE:+-k} -m 5 --noproxy "$DOM" --resolve "$DOM:443:127.0.0.1" "https://$DOM/health" 2>/dev/null | grep -q '^ok' && return 0; sleep 1; done; return 1; }
drop_new() { [ "$NEW" = 1 ] || return 0; systemctl disable --now dvor-pay >/dev/null 2>&1; rm -f $UNIT; systemctl daemon-reload; rm -rf $APP $CONF $DATA; userdel $USR 2>/dev/null; }
install_all() {
  look || die "установка не началась"; NEW=1; [ -f $MARK ] && NEW=0; local before after; before=$(snap)
  say; say "Ставлю…"; if [ $NEW = 0 ]; then rm -rf $APP/app.old; cp -r $APP/app $APP/app.old; fi
  if ! files; then journalctl -u dvor-pay -n 20 --no-pager 2>/dev/null; if [ $NEW = 0 ]; then rm -rf $APP/app; mv $APP/app.old $APP/app; systemctl restart dvor-pay; else drop_new; fi; die "сервер оплаты не поднялся, вернул как было"; fi
  if ! web_on; then web_back; drop_new; die "веб-сервер не принял настройки, вернул как было"; fi
  if ! outside; then web_back; drop_new; die "по адресу https://$DOM сервер не ответил (сертификат?), вернул как было"; fi
  after=$(snap); if [ "$before" != "$after" ]; then diff <(say "$before") <(say "$after"); web_back; drop_new; die "чужой сайт стал отвечать иначе, вернул как было"; fi
  rm -rf $APP/app.old "$SITEF.dvor-old"; say "Чужие сайты отвечают как раньше: $(wc -w <<<"$before" | awk '{print $1/2}') шт."; status; facts
}
facts() {
  DOM=$(cat $CONF/domain); say; say "Для Робокассы:"; say "  Result URL   https://$DOM/pay/notice"; say "  Success URL  https://$DOM/done"; say "  Fail URL     https://$DOM/fail"
  say "Для сборки игры (это не секрет):"; say "  PAY_API=https://$DOM"; say "  PAY_SITE=$PAGES"; say "  PAY_PUB=$(openssl pkey -in $CONF/sign.pem -pubout -outform DER 2>/dev/null | base64 -w0)"
}
status() { local p; p=$(port_of); DOM=$(cat $CONF/domain 2>/dev/null); say; say "Служба: $(systemctl is-active dvor-pay), внутри: $(curl -s -m 3 --noproxy 127.0.0.1 "http://127.0.0.1:$p/health" || echo молчит), снаружи https://$DOM: $(curl -s ${INSECURE:+-k} -m 8 --noproxy "$DOM" --resolve "$DOM:443:127.0.0.1" "https://$DOM/health" || echo молчит)"; say "Копий базы: $(ls $DATA/copy 2>/dev/null | grep -c '\.db$')"; }
put() { local t; t=$(mktemp -p $CONF); grep -v "^$1=" $CONF/shop.env > "$t"; printf '%s=%s\n' "$1" "$2" >> "$t"; chown root:$USR "$t"; chmod 640 "$t"; mv "$t" $CONF/shop.env; }
restart() { systemctl restart dvor-pay && health "$(port_of)" && say "Сервер перезапущен: $(curl -s -m 3 --noproxy 127.0.0.1 "http://127.0.0.1:$(port_of)/health")" || die "сервер не поднялся: journalctl -u dvor-pay"; }
passwords() {
  [ -f $MARK ] || die "сначала install"; [ -t 0 ] || [ "${STDIN_OK:-}" = 1 ] || die "пароли вводит хозяин магазина в своём окне терминала"; local a b w; case ${1:-} in test) w=пробный;; real) w=боевой;; *) die "напиши test или real";; esac
  [ "$1" = test ] && grep -qx 'RK_TEST=0' $CONF/shop.env && [ "${SURE:-}" != 1 ] && die "сервер уже принимает настоящие платежи, пробный режим их закроет. Если так и надо: SURE=1"
  read -rsp "Робокасса, $w пароль №1: " a; echo; read -rsp "Робокасса, $w пароль №2: " b; echo; [ -n "$a" ] && [ -n "$b" ] && [ "$a" != "$b" ] || die "пароли пустые или одинаковые"
  if [ "$1" = real ] && grep -qx 'RK_TEST=1' $CONF/shop.env; then systemctl stop dvor-pay; mkdir -p $DATA/copy; [ -f $DATA/pay.db ] && { $APP/node --disable-warning=ExperimentalWarning -e 'const d=require(process.argv[1])(process.argv[2]);d.copy(process.argv[3]);d.close()' $APP/app/db-file.js $DATA/pay.db "$DATA/copy/proba-$(date +%Y%m%d-%H%M%S).db" && rm -f $DATA/pay.db $DATA/pay.db-wal $DATA/pay.db-shm && for f in $DATA/copy/pay-*.db; do [ -f "$f" ] && mv "$f" "$DATA/copy/proba-${f##*/}"; done; [ ! -e $DATA/pay.db ] || { systemctl start dvor-pay; die "пробную базу не удалось убрать в архив"; }; }; chown -R $USR:$USR $DATA; fi
  put RK_PASS1 "$a"; put RK_PASS2 "$b"; put RK_TEST "$([ "$1" = test ] && echo 1 || echo 0)"; restart
}
remove() {
  [ -f $MARK ] || die "нашего сервера тут нет"; DOM=$(cat $CONF/domain); find_web; local z=/root/dvor-pay-$(date +%Y%m%d-%H%M%S).tar.gz; systemctl stop dvor-pay; (umask 077; tar czf "$z" -C / "${CONF#/}" "${DATA#/}") || die "архив не записался"
  if [ $WEB = caddy ]; then SITEF=$(dirname "$CADDYFILE")/dvor-pay.caddy; MAIN_BAK="$CADDYFILE.dvor-$(date +%Y%m%d-%H%M%S)"; cp -p "$CADDYFILE" "$MAIN_BAK"; grep -vxF "import $SITEF" "$MAIN_BAK" > "$CADDYFILE"; web_check && { web_reload; rm -f "$SITEF"; } || { cat "$MAIN_BAK" > "$CADDYFILE"; die "Caddy не принял настройки без нас"; }
  elif [ $WEB = nginx ]; then rm -f /etc/nginx/conf.d/dvor-pay.conf; web_check && web_reload; fi
  NEW=1; drop_new; say "Убрано. База, ключ и настройки в архиве $z (внутри пароли, никому не отдавать)."
}
case $CMD in
  look) look;; install) install_all;; passwords) passwords "${2:-}";; status) status; facts;; remove) remove;;
  auto) case ${2:-} in on) put AUTO 1;; off) put AUTO 0;; *) die "on или off";; esac; restart;;
  refund) [ -f $MARK ] || die "сначала install"; [ -n "${2:-}" ] || die "нужен код покупки"; runuser -u $USR -- env DATA=$DATA $APP/node --disable-warning=ExperimentalWarning $APP/app/refund.js "$2";;
  *) sed -n '2,12p' "$0" | sed 's/^# \?//';;
esac

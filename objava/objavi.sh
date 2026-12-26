#!/usr/bin/env bash
# Objava na server. Pokreće se SAMO uz Vladanovo „da“.
#   SERVER=korisnik@adresa bash objava/objavi.sh
# Preduslov na serveru: /opt/taman/.env (po .env.example), mreža „web“, Caddy blok i DNS.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${SERVER:?Upiši SERVER=korisnik@adresa}"
CILJ=/opt/taman

[ -z "$(git status --porcelain)" ] || { echo "Ima nesačuvanih izmjena; prvo commit."; exit 1; }
VERZIJA=$(git rev-parse --short HEAD)
SAJT_ADRESA="${SAJT_ADRESA:-https://taman.vladandjurovic.com}" pnpm build

tar -czf - package.json pnpm-lock.yaml pnpm-workspace.yaml dist -C objava Dockerfile |
  ssh "$SERVER" "docker build --memory 700m --cpu-shares 256 -t taman:$VERZIJA -"
ssh "$SERVER" "mkdir -p $CILJ"
scp objava/docker-compose.yml "$SERVER:$CILJ/"
# Prethodna verzija se pamti za povratak.
ssh "$SERVER" "cd $CILJ && (cat .verzija 2>/dev/null > .prethodna || true) && echo $VERZIJA > .verzija && VERZIJA=$VERZIJA docker compose up -d && sleep 10 && docker compose ps"
echo "Objavljeno: $VERZIJA"
echo "Povratak:   ssh $SERVER 'cd $CILJ && VERZIJA=\$(cat .prethodna) docker compose up -d'"

#!/usr/bin/env bash
# Prenosi OpenAI ključ i mjesečnu granicu iz lokalnog .env na server, bez prikaza. Pokreće ga SAMO vlasnik ključa.
#   bash objava/kljuc.sh            (SSH ključ prethodno otključan u ~/.ssh/agent.sock)
set -euo pipefail
cd "$(dirname "$0")/.."
export SSH_AUTH_SOCK="${SSH_AUTH_SOCK:-$HOME/.ssh/agent.sock}"
SERVER="${SERVER:-root@89.116.139.39}"
[ "$(grep -cE '^(OPENAI_API_KEY|AI_MJESECNI_LIMIT_USD)=.' .env)" = 2 ] || { echo "U .env nedostaje ključ ili granica."; exit 1; }
grep -E '^(OPENAI_API_KEY|AI_MJESECNI_LIMIT_USD)=' .env | tr -d '\r' |
  ssh "$SERVER" 'cd /opt/taman && umask 077 && cat > .env && VERZIJA=$(cat .verzija) docker compose up -d'
echo "Upisano na server."

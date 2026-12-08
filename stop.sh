#!/data/data/com.termux/files/usr/bin/bash
set -e
echo "Tentando encerrar o Bot de Divulgação..."
PIDS="$(pgrep -f '[n]ode bot.js' || true)"
if [ -z "$PIDS" ]; then
  echo "Nenhum processo bot.js encontrado."
  exit 0
fi
echo "$PIDS" | xargs -r kill
echo "Sinal de encerramento enviado."

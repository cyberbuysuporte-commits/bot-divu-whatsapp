#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js não encontrado. Execute: bash install-termux.sh"
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Dependências ausentes. Instalando..."
  PUPPETEER_SKIP_DOWNLOAD=1 npm install --no-audit --no-fund
fi

mkdir -p data logs session

if [ -z "${PUPPETEER_EXECUTABLE_PATH:-}" ]; then
  for browser in chromium chromium-browser google-chrome; do
    if command -v "$browser" >/dev/null 2>&1; then
      export PUPPETEER_EXECUTABLE_PATH="$(command -v "$browser")"
      break
    fi
  done
fi

echo "Iniciando Bot de Divulgação..."
echo "Para encerrar, pressione Ctrl+C ou execute ./stop.sh em outra sessão."
echo "Log: logs/bot.log"
node bot.js 2>&1 | tee -a logs/terminal.log

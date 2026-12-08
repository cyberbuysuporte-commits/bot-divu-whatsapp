#!/data/data/com.termux/files/usr/bin/bash
set -e

echo "======================================"
echo "  INSTALADOR - BOT DE DIVULGAÇÃO"
echo "======================================"

if ! command -v pkg >/dev/null 2>&1; then
  echo "ERRO: este instalador deve ser executado dentro do Termux."
  exit 1
fi

echo "[1/4] Atualizando pacotes..."
pkg update -y
pkg upgrade -y

echo "[2/4] Instalando Node.js e ferramentas..."
pkg install -y nodejs-lts git python make clang

echo "[3/4] Instalando dependências Node..."
# Evita que o Puppeteer tente baixar um Chromium Linux incompatível com Android.
export PUPPETEER_SKIP_DOWNLOAD=1
npm install --no-audit --no-fund

echo "[4/4] Preparando pastas e permissões..."
mkdir -p data logs session
chmod +x start.sh stop.sh install-termux.sh

echo
echo "Instalação das dependências concluída."
echo
echo "IMPORTANTE SOBRE O NAVEGADOR:"
echo "O whatsapp-web.js precisa de Chromium/Chrome compatível."
echo "O Termux padrão nem sempre oferece um Chromium executável em modo headless."
echo "Se você já tiver Chromium instalado, informe o caminho em config.js"
echo "ou defina PUPPETEER_EXECUTABLE_PATH antes de iniciar."
echo
echo "Próximo passo: ./start.sh"

// Configurações do Bot de Divulgação
// Números no formato internacional, somente dígitos (sem +, espaços ou traços).

const OWNER_NUMBER = '86998392656';
const BOT_NUMBER = '86998392656'; // Conforme solicitado: mesmo número do dono.

module.exports = {
  OWNER_NUMBER,
  BOT_NUMBER,
  BOT_NAME: 'Bot Divulgação',
  PREFIX: '!',
  MESSAGE_DELAY: 5000,
  SESSION_PATH: './session',
  GROUPS_FILE: './data/grupos.json',
  MESSAGES_FILE: './data/mensagens.json',
  LOG_DIR: './logs',
  PUPPETEER_EXECUTABLE_PATH: process.env.PUPPETEER_EXECUTABLE_PATH || '',
  PUPPETEER_CONFIG: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--no-first-run',
      '--no-zygote'
    ]
  }
};

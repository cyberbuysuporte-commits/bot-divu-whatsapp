'use strict';

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs-extra');
const path = require('path');
const CONFIG = require('./config');

const DATA_DIR = path.resolve('./data');
const GROUPS_FILE = path.resolve(CONFIG.GROUPS_FILE);
const MESSAGES_FILE = path.resolve(CONFIG.MESSAGES_FILE);
const SESSION_PATH = path.resolve(CONFIG.SESSION_PATH);
const LOG_DIR = path.resolve(CONFIG.LOG_DIR);

let grupos = [];
let mensagensSalvas = [];
let divulgacaoEmAndamento = false;
const inicio = Date.now();

fs.ensureDirSync(DATA_DIR);
fs.ensureDirSync(LOG_DIR);
fs.ensureDirSync(SESSION_PATH);

function log(tipo, mensagem) {
  const linha = `[${new Date().toISOString()}] [${tipo}] ${mensagem}`;
  console.log(linha);
  try {
    fs.appendFileSync(path.join(LOG_DIR, 'bot.log'), linha + '\n');
  } catch (err) {
    console.error('Não foi possível gravar o log:', err.message);
  }
}

function normalizarNumero(valor) {
  let numero = String(valor || '').replace(/\\D/g, '');
  // O número informado está no formato nacional brasileiro (DDD + número).
  if (numero.length === 10 || numero.length === 11) numero = `55${numero}`;
  return numero;
}

function jidDoNumero(numero) {
  const digits = normalizarNumero(numero);
  return digits ? `${digits}@c.us` : '';
}

function ehDono(message) {
  const dono = normalizarNumero(CONFIG.OWNER_NUMBER);
  const candidatos = [
    message.author,
    message.from,
    message._data && message._data.id && message._data.id.remote,
    message.fromMe ? CONFIG.BOT_NUMBER : ''
  ];
  return candidatos.some((valor) => {
    const numero = normalizarNumero(String(valor || '').split('@')[0]);
    return numero && numero === dono;
  });
}

function salvarJsonSeguro(arquivo, dados) {
  const temporario = `${arquivo}.tmp`;
  fs.ensureDirSync(path.dirname(arquivo));
  fs.writeFileSync(temporario, JSON.stringify(dados, null, 2), 'utf8');
  fs.moveSync(temporario, arquivo, { overwrite: true });
}

function carregarDados() {
  try {
    if (fs.existsSync(GROUPS_FILE)) {
      const dados = fs.readJsonSync(GROUPS_FILE);
      grupos = Array.isArray(dados) ? dados : [];
    }
    if (fs.existsSync(MESSAGES_FILE)) {
      const dados = fs.readJsonSync(MESSAGES_FILE);
      mensagensSalvas = Array.isArray(dados) ? dados : [];
    }
  } catch (err) {
    log('ERRO', `Falha ao carregar dados: ${err.message}`);
  }
}

function salvarDados() {
  try {
    salvarJsonSeguro(GROUPS_FILE, grupos);
    salvarJsonSeguro(MESSAGES_FILE, mensagensSalvas);
  } catch (err) {
    log('ERRO', `Falha ao salvar dados: ${err.message}`);
  }
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatarTempo(ms) {
  const total = Math.floor(ms / 1000);
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;
  return `${horas}h ${minutos}m ${segundos}s`;
}

async function atualizarGrupos() {
  const chats = await client.getChats();
  grupos = chats
    .filter((chat) => chat.isGroup)
    .map((chat) => ({
      id: chat.id._serialized,
      name: chat.name || 'Grupo sem nome',
      participants: Array.isArray(chat.participants) ? chat.participants.length : 0
    }));
  salvarDados();
  return grupos;
}

const puppeteer = {
  headless: CONFIG.PUPPETEER_CONFIG.headless,
  args: CONFIG.PUPPETEER_CONFIG.args
};
if (CONFIG.PUPPETEER_EXECUTABLE_PATH) {
  puppeteer.executablePath = CONFIG.PUPPETEER_EXECUTABLE_PATH;
}

const client = new Client({
  authStrategy: new LocalAuth({
    clientId: 'bot-divulgacao',
    dataPath: SESSION_PATH
  }),
  puppeteer
});

client.on('qr', (qr) => {
  console.log('\n📲 Escaneie o QR Code pelo WhatsApp:');
  qrcode.generate(qr, { small: true });
  console.log('WhatsApp > Dispositivos conectados > Conectar dispositivo\n');
});

client.on('authenticated', () => log('OK', 'Autenticação realizada.'));
client.on('auth_failure', (msg) => log('ERRO', `Falha na autenticação: ${msg}`));

client.on('ready', async () => {
  log('OK', `Bot conectado. Conta WhatsApp: ${client.info?.wid?.user || 'não identificada'}`);
  carregarDados();
  try {
    const lista = await atualizarGrupos();
    log('OK', `${lista.length} grupos encontrados.`);
  } catch (err) {
    log('ERRO', `Não foi possível atualizar os grupos: ${err.message}`);
  }
});

client.on('disconnected', (reason) => {
  log('AVISO', `WhatsApp desconectado: ${reason}`);
});

client.on('change_state', (state) => log('INFO', `Estado do WhatsApp: ${state}`));

// message_create também permite comandos enviados pelo próprio aparelho conectado.
client.on('message_create', async (message) => {
  try {
    if (!message || !message.body || !message.body.trim()) return;
    if (!ehDono(message)) return;

    const body = message.body.trim();
    if (!body.startsWith(CONFIG.PREFIX)) return;

    const chatId = message.fromMe ? (message.to || message.from) : message.from;
    if (!chatId) return;

    const partes = body.slice(CONFIG.PREFIX.length).trim().split(/\s+/);
    const comando = (partes.shift() || '').toLowerCase();
    const argumento = body.slice(CONFIG.PREFIX.length).trim().replace(/^\S+\s*/, '');

    log('COMANDO', `${comando} solicitado por ${message.fromMe ? 'conta conectada' : (message.author || message.from)}`);

    switch (comando) {
      case 'menu':
      case 'comandos':
        await enviarMenu(chatId);
        break;
      case 'ajuda':
        await enviarAjuda(chatId);
        break;
      case 'grupos':
        await listarGrupos(chatId);
        break;
      case 'atualizargrupos': {
        const lista = await atualizarGrupos();
        await client.sendMessage(chatId, `✅ Lista atualizada: ${lista.length} grupo(s) encontrado(s).`);
        break;
      }
      case 'divulgar':
        if (!argumento) return client.sendMessage(chatId, `❌ Use: ${CONFIG.PREFIX}divulgar sua mensagem`);
        await divulgarMensagem(chatId, argumento);
        break;
      case 'salvar':
        if (!argumento) return client.sendMessage(chatId, `❌ Use: ${CONFIG.PREFIX}salvar sua mensagem`);
        await salvarMensagem(chatId, argumento);
        break;
      case 'mensagens':
        await listarMensagens(chatId);
        break;
      case 'usar': {
        const indice = Number.parseInt(partes[0], 10);
        if (!Number.isInteger(indice) || indice < 1) {
          await client.sendMessage(chatId, `❌ Use: ${CONFIG.PREFIX}usar número`);
          break;
        }
        await usarMensagemSalva(chatId, indice);
        break;
      }
      case 'deletar': {
        const indice = Number.parseInt(partes[0], 10);
        if (!Number.isInteger(indice) || indice < 1) {
          await client.sendMessage(chatId, `❌ Use: ${CONFIG.PREFIX}deletar número`);
          break;
        }
        await deletarMensagem(chatId, indice);
        break;
      }
      case 'status':
        await mostrarStatus(chatId);
        break;
      default:
        await client.sendMessage(chatId, `❌ Comando não reconhecido. Digite ${CONFIG.PREFIX}menu.`);
    }
  } catch (err) {
    log('ERRO', `Erro ao processar mensagem: ${err.stack || err.message}`);
    try {
      const destino = message.fromMe ? (message.to || message.from) : message.from;
      if (destino) await client.sendMessage(destino, '❌ Ocorreu um erro ao executar o comando. Consulte logs/bot.log.');
    } catch (_) {}
  }
});

async function enviarMenu(chatId) {
  const texto = `🤖 *${CONFIG.BOT_NAME}*\n\n` +
    `📢 *DIVULGAÇÃO*\n${CONFIG.PREFIX}divulgar mensagem — Divulgar nos grupos\n${CONFIG.PREFIX}grupos — Listar grupos\n${CONFIG.PREFIX}atualizargrupos — Atualizar lista de grupos\n\n` +
    `💾 *MENSAGENS SALVAS*\n${CONFIG.PREFIX}salvar mensagem — Salvar mensagem\n${CONFIG.PREFIX}mensagens — Listar mensagens\n${CONFIG.PREFIX}usar número — Divulgar mensagem salva\n${CONFIG.PREFIX}deletar número — Excluir mensagem salva\n\n` +
    `ℹ️ *SISTEMA*\n${CONFIG.PREFIX}status — Ver status\n${CONFIG.PREFIX}ajuda — Ajuda\n${CONFIG.PREFIX}menu — Exibir este menu`;
  await client.sendMessage(chatId, texto);
}

async function enviarAjuda(chatId) {
  await client.sendMessage(chatId,
    `📖 *AJUDA*\n\n` +
    `1. Adicione a conta conectada aos grupos que autorizaram receber comunicados.\n` +
    `2. Use ${CONFIG.PREFIX}divulgar mensagem para enviar um aviso.\n` +
    `3. Use ${CONFIG.PREFIX}salvar mensagem para guardar um texto.\n` +
    `4. Use ${CONFIG.PREFIX}usar 1 para enviar a primeira mensagem salva.\n\n` +
    `O envio é feito sequencialmente, com intervalo de ${CONFIG.MESSAGE_DELAY / 1000}s. Respeite as regras dos grupos e envie somente conteúdo esperado pelos participantes.`
  );
}

async function listarGrupos(chatId) {
  try { await atualizarGrupos(); } catch (err) { log('AVISO', err.message); }
  if (!grupos.length) return client.sendMessage(chatId, '📭 Nenhum grupo encontrado.');
  let texto = `📊 *GRUPOS (${grupos.length})*\n\n`;
  grupos.forEach((grupo, i) => {
    texto += `${i + 1}. *${grupo.name}*\n👥 ${grupo.participants} participantes\n\n`;
  });
  // Evita exceder o limite de tamanho de uma mensagem do WhatsApp.
  const partes = texto.match(/[\s\S]{1,3500}/g) || [];
  for (const parte of partes) await client.sendMessage(chatId, parte);
}

async function divulgarMensagem(chatId, mensagem) {
  if (divulgacaoEmAndamento) {
    return client.sendMessage(chatId, '⏳ Já existe uma divulgação em andamento. Aguarde terminar.');
  }
  if (!mensagem.trim()) return client.sendMessage(chatId, '❌ A mensagem não pode ficar vazia.');
  if (mensagem.length > 60000) return client.sendMessage(chatId, '❌ A mensagem está muito longa.');
  try { await atualizarGrupos(); } catch (err) {
    log('ERRO', `Falha ao atualizar grupos antes do envio: ${err.message}`);
  }
  if (!grupos.length) return client.sendMessage(chatId, '📭 Nenhum grupo disponível. Use !atualizargrupos.');

  divulgacaoEmAndamento = true;
  await client.sendMessage(chatId,
    `🚀 Divulgação iniciada para ${grupos.length} grupo(s).\n` +
    `Intervalo entre envios: ${CONFIG.MESSAGE_DELAY / 1000}s.\n` +
    `Envie somente mensagens relevantes e autorizadas pelos grupos.`
  );

  let sucessos = 0;
  let erros = 0;
  const falhas = [];
  const total = grupos.length;

  try {
    for (let i = 0; i < total; i++) {
      const grupo = grupos[i];
      try {
        await client.sendMessage(grupo.id, mensagem);
        sucessos++;
        log('ENVIO', `Mensagem enviada para ${grupo.name}`);
      } catch (err) {
        erros++;
        falhas.push(`${grupo.name}: ${err.message}`);
        log('ERRO', `Falha em ${grupo.name}: ${err.message}`);
      }
      if (i < total - 1) await esperar(CONFIG.MESSAGE_DELAY);
    }
  } finally {
    divulgacaoEmAndamento = false;
  }

  let resultado = `✅ *DIVULGAÇÃO FINALIZADA*\n\n📨 Enviadas: ${sucessos}\n⚠️ Falhas: ${erros}\n👥 Total: ${total}\n🕒 ${new Date().toLocaleString('pt-BR')}`;
  if (falhas.length) resultado += `\n\n*Primeiras falhas:*\n${falhas.slice(0, 5).join('\n')}`;
  await client.sendMessage(chatId, resultado);
}

async function salvarMensagem(chatId, texto) {
  const nova = {
    id: mensagensSalvas.length ? Math.max(...mensagensSalvas.map((m) => Number(m.id) || 0)) + 1 : 1,
    texto,
    criadaEm: new Date().toISOString()
  };
  mensagensSalvas.push(nova);
  salvarDados();
  await client.sendMessage(chatId, `✅ Mensagem salva com número ${mensagensSalvas.length}.`);
}

async function listarMensagens(chatId) {
  if (!mensagensSalvas.length) return client.sendMessage(chatId, '📭 Nenhuma mensagem salva.');
  let texto = `💾 *MENSAGENS SALVAS (${mensagensSalvas.length})*\n\n`;
  mensagensSalvas.forEach((msg, i) => {
    const preview = String(msg.texto || '').replace(/\s+/g, ' ');
    texto += `${i + 1}. ${preview.slice(0, 90)}${preview.length > 90 ? '…' : ''}\n\n`;
  });
  texto += `Use ${CONFIG.PREFIX}usar número para divulgar.`;
  await client.sendMessage(chatId, texto);
}

async function usarMensagemSalva(chatId, indice) {
  const mensagem = mensagensSalvas[indice - 1];
  if (!mensagem) return client.sendMessage(chatId, '❌ Mensagem não encontrada.');
  await divulgarMensagem(chatId, mensagem.texto);
}

async function deletarMensagem(chatId, indice) {
  if (indice < 1 || indice > mensagensSalvas.length) {
    return client.sendMessage(chatId, '❌ Número inválido. Use !mensagens para conferir a lista.');
  }
  const removida = mensagensSalvas.splice(indice - 1, 1)[0];
  salvarDados();
  await client.sendMessage(chatId, `🗑️ Mensagem ${indice} excluída.`);
}

async function mostrarStatus(chatId) {
  let totalGrupos = grupos.length;
  try { totalGrupos = (await atualizarGrupos()).length; } catch (_) {}
  const conta = client.info?.wid?.user || 'Não identificada';
  await client.sendMessage(chatId,
    `📊 *STATUS DO BOT*\n\n` +
    `🤖 ${CONFIG.BOT_NAME}\n📱 Conta conectada: ${conta}\n` +
    `🔌 Conexão: ${client.info ? 'Online' : 'Inicializando'}\n` +
    `👥 Grupos: ${totalGrupos}\n💾 Mensagens salvas: ${mensagensSalvas.length}\n` +
    `⏱️ Tempo ativo: ${formatarTempo(Date.now() - inicio)}\n` +
    `🟢 Node.js: ${process.version}`
  );
}

function encerrar(sinal) {
  log('INFO', `Encerrando (${sinal})...`);
  client.destroy()
    .catch((err) => log('ERRO', `Erro ao encerrar: ${err.message}`))
    .finally(() => process.exit(0));
}
process.on('SIGINT', () => encerrar('SIGINT'));
process.on('SIGTERM', () => encerrar('SIGTERM'));
process.on('unhandledRejection', (err) => log('ERRO', `Promise rejeitada: ${err?.stack || err}`));
process.on('uncaughtException', (err) => {
  log('FATAL', err.stack || err.message);
  process.exit(1);
});

carregarDados();
log('INFO', `${CONFIG.BOT_NAME} iniciando. Dono: ${CONFIG.OWNER_NUMBER}`);
client.initialize().catch((err) => {
  log('FATAL', `Não foi possível iniciar o WhatsApp: ${err.stack || err.message}`);
  process.exit(1);
});

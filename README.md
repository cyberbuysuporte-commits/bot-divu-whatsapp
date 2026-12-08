# Bot de Divulgação WhatsApp — Termux

Projeto revisado para Node.js/Termux, usando `whatsapp-web.js`.

## Configuração já aplicada
- Dono: `86998392656`
- Conta/número do bot informado: `86998392656` (o código do Brasil `55` é acrescentado automaticamente para comparar com o WhatsApp)
- Prefixo: `!`
- Intervalo entre envios: 5 segundos

Os números ficam centralizados em `config.js`. Use o formato internacional, somente dígitos.

## Instalação
1. Extraia esta pasta no Termux.
2. Entre na pasta do projeto: `cd Bot-Divulgacao-Termux`
3. Execute: `bash install-termux.sh`
4. Inicie: `./start.sh`
5. Escaneie o QR Code pelo WhatsApp em **Dispositivos conectados**.

## Atenção: Chromium no Android
`whatsapp-web.js` controla o WhatsApp Web por meio do Chromium. O Termux padrão nem sempre possui um Chromium compatível com execução headless; portanto, a instalação das dependências não garante que o navegador funcione em todo aparelho. Se já tiver um Chromium compatível, configure `PUPPETEER_EXECUTABLE_PATH` com o caminho do executável. Em caso de falha de navegador, veja `MANUAL.md`.

## Comandos
- `!menu` — lista comandos
- `!ajuda` — instruções
- `!status` — status
- `!grupos` — atualiza e lista grupos
- `!atualizargrupos` — atualiza a lista
- `!divulgar mensagem` — envia aos grupos em que a conta está
- `!salvar mensagem` — salva texto
- `!mensagens` — lista textos salvos
- `!usar 1` — divulga a mensagem da posição 1
- `!deletar 1` — remove a mensagem da posição 1

Use divulgação apenas em grupos que aceitaram receber comunicados. Envio repetitivo ou não solicitado pode gerar denúncias e restrições na conta. O intervalo de 5 segundos é apenas uma pausa técnica, não uma garantia contra bloqueios.

## Arquivos de dados
Dados em `data/`; sessão em `session/`; logs em `logs/`. Não compartilhe a pasta `session`, pois ela contém credenciais de autenticação.

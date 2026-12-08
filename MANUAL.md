# Manual de instalação e uso no Termux

O número `86998392656` foi configurado como você informou. O código do Brasil (`55`) é acrescentado automaticamente durante a validação do WhatsApp.

## 1. Preparar o Termux
Instale o Termux de uma fonte confiável e abra o aplicativo. Extraia o ZIP para uma pasta acessível. Se necessário, execute `termux-setup-storage` para conceder acesso ao armazenamento.

## 2. Instalar
Dentro da pasta do projeto:
```bash
bash install-termux.sh
```

## 3. Iniciar e conectar
```bash
./start.sh
```
Na primeira execução, o terminal exibirá um QR Code. No WhatsApp, abra **Dispositivos conectados > Conectar dispositivo** e escaneie o código.

## 4. Comandos
Envie os comandos pela conta autorizada:
```text
!menu
!status
!grupos
!atualizargrupos
!divulgar Sua mensagem
!salvar Texto para guardar
!mensagens
!usar 1
!deletar 1
```

## 5. Chromium: observação importante
O `whatsapp-web.js` depende de um navegador Chromium controlado pelo Puppeteer. Android/Termux não equivale a Linux desktop: dependendo da versão do Android, arquitetura e repositórios instalados, pode não existir Chromium headless compatível.

Se você já tiver um binário compatível:
```bash
export PUPPETEER_EXECUTABLE_PATH="/caminho/do/chromium"
./start.sh
```
Não use um caminho fictício: confirme o executável com `which chromium` ou `which chromium-browser`. Se não houver navegador compatível, rode o projeto em um computador ou servidor Linux com Chromium instalado.

## 6. Problemas comuns
- `node: command not found`: execute `bash install-termux.sh`.
- Erro de navegador/Puppeteer: verifique se há Chromium compatível e configure `PUPPETEER_EXECUTABLE_PATH`.
- QR Code não aparece: verifique a conexão com a internet e tente novamente.
- Sessão inválida: encerre o processo e, como último recurso, remova a sessão `rm -rf session/` para gerar novo QR. Isso desconecta a sessão anterior.
- Bot desconectado: confira `logs/bot.log` e reconecte o WhatsApp.

## 7. Encerrar
Pressione `Ctrl+C` na sessão do bot ou execute `./stop.sh` em outra sessão do Termux.

## Segurança e uso responsável
A pasta `session/` guarda a autenticação do WhatsApp. Não envie essa pasta a terceiros nem a publique no GitHub. Divulgue somente em grupos que aceitaram receber mensagens e respeite as regras de cada comunidade.

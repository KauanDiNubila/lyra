# ADR-038: Limites e cabeçalhos de segurança

- **Data**: 2026-12-23
- **Status**: Proposta, altera a [ADR-015](015-hosting-on-oracle-always-free.md) (duração da sessão, conexão com o banco e comando de deploy)
- **Decisores**: Kauan Di Nubila
- **Tags**: segurança, deploy, sessão, api

## Contexto e problema

Uma revisão de segurança não achou vazamento entre usuários, mas achou pontos que qualquer visitante ou conta podia explorar:

- uma chamada sem login a `/api` criava uma sessão de 30 dias na memória do backend, o que permitia enchê-la aos poucos;
- não havia limite para o corpo de uma requisição, nem para a quantidade de alimentos de um plano, e a importação consultava cada alimento do arquivo antes de validar o plano;
- a landing e o app não tinham Content Security Policy nem proteção contra abertura em iframe;
- a conexão com o banco era cifrada, mas não conferia o certificado do servidor;
- o deploy reaproveitava imagens base antigas.

## Decisão

- **Sessão**: uma chamada sem login não cria mais sessão. O fluxo do Google ainda precisa de uma, que dura 10 minutos. Só depois do login ela passa a durar o mesmo que o cookie (`server.servlet.session.cookie.max-age`, 30 dias), como antes.
- **Limites**: o Caddy recusa corpos acima de 1 MB em `/api`, `/oauth2` e `/login`. A resposta é um `413` do próprio Caddy, fora do formato Problem Details. Um plano tem no máximo 300 alimentos, contando as substituições. Acima disso a API responde `400` no formato que já existe, e na importação isso acontece antes de qualquer consulta ao banco ou ao Open Food Facts.
- **CSP**: vale para a landing e o app. Scripts só do próprio endereço, sem script inline, por isso o script do tema virou o arquivo `theme.js`. `wasm-unsafe-eval` existe pelo leitor de código de barras, e `blob:` pela cena 3D da landing. Estilos inline continuam liberados, porque os componentes do Radix criam elementos `<style>`. As fotos do Google são a única origem externa.
- **Banco**: a conexão usa `sslmode=verify-full` com as autoridades certificadoras da JVM.
- **Deploy**: passa a ser `docker compose build --pull` seguido de `docker compose up -d`, para trazer as correções das imagens base.

## Consequências

- Um recurso externo novo (fonte, imagem, script) precisa entrar na CSP do `deploy/Caddyfile`, ou o navegador o bloqueia.
- O servidor de desenvolvimento do Vite não aplica a CSP. Uma mudança desse tipo precisa ser conferida com a imagem `web`.
- Quem demorar mais de 10 minutos na tela do Google precisa começar o login de novo.

## Fora do escopo

- Backup próprio do banco fora do Neon.
- Limite de requisições por usuário no backend. O limite por IP continua na Cloudflare.

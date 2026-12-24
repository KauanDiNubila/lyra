# ADR-015: Hospedagem na VM Always Free da Oracle, atrás da Cloudflare

- **Data**: 2026-12-04
- **Status**: Proposta, alterada pela [ADR-038](038-security-hardening.md) (duração da sessão, conexão com o banco e comando de deploy)
- **Decisores**: Kauan Di Nubila
- **Tags**: deploy, infraestrutura, custo, segurança

## Contexto e problema

O Lyra já roda inteiro no PC de desenvolvimento, com o `TestLyraApplication` e um Postgres temporário. Para ser usado no dia a dia ele precisa de um endereço fixo com HTTPS, um banco que guarde os dados e um servidor que fique ligado sem o PC. A [ADR-014](014-iphone-app-login-scan-and-distribution.md) deixou a hospedagem para esta ADR.

A restrição principal é custo: nada pode gerar cobrança. A conta da Oracle é Pay As You Go com cartão, então só os recursos Always Free são aceitos. A região de São Paulo raramente tem capacidade para uma VM A1 nova, por isso a VM `lexo-server`, que hoje roda o Lexo, passa a rodar o Lyra. O Lexo não tem usuários e foi salvo antes da troca.

## Fatores de decisão

1. Custo zero, sem recurso fora do Always Free.
2. Login do Google funcionando por HTTPS no domínio próprio.
3. A VM exposta o mínimo possível à internet.
4. Os dados sobrevivem a uma VM perdida.
5. Um deploy é um comando, sem pipeline nova.
6. Nenhuma dependência nova no código.

## Decisão

### Servidor

- A VM `lexo-server` (VM.Standard.A1.Flex, 1 OCPU, 6 GB, disco de boot de 45 GB, Ubuntu 22.04 ARM) roda o Lyra. Ela fica dentro do Always Free, que cobre até 4 OCPUs, 24 GB e 200 GB de disco. **Não se cria** load balancer, volume extra, IP reservado pago nem shape maior.
- Um alerta de orçamento na Oracle avisa por e-mail a qualquer gasto acima de zero.

### Containers

- O `deploy/compose.yaml` sobe dois containers:
  - `app`: o backend, construído pelo `backend/Dockerfile` (JDK 25 para compilar, JRE 25 para rodar, usuário sem root). Ele não publica porta: só o Caddy fala com ele.
  - `web`: o Caddy, construído pelo `deploy/web.Dockerfile`, com o build da landing page e o do frontend dentro da imagem. Ele serve os arquivos dos dois e repassa `/api`, `/oauth2` e `/login` para o `app`. Só a porta 443 é publicada.
- As imagens são construídas na própria VM, a partir de um clone do repositório (que é público), com `docker compose up -d --build`. Um registry de imagens e um deploy pelo CI ficam para quando o deploy manual incomodar.
- Segredos ficam só na VM, no `deploy/.env`, que o git ignora. O `deploy/.env.example` lista as variáveis.

### Domínio e Cloudflare

- O endereço é `lyra.astra-app.dev`, um subdomínio do domínio que já existe. Não há domínio novo para comprar.
- O registro DNS passa pelo proxy da Cloudflare (nuvem laranja), no plano gratuito.
- O SSL da zona é **Full (strict)**. O Caddy usa um **Origin Certificate** da Cloudflare, válido por 15 anos, guardado só na VM em `deploy/certs/`. Assim o caminho do navegador até a VM é cifrado e conferido nas duas pontas, sem depender do Let's Encrypt.
- Na security list, as portas 80 e 443 aceitam apenas as faixas de IP da Cloudflare, e a porta 22 continua aberta para o SSH. A lista é da rede (VCN), então vale também para a VM do Astra.
- A porta 80 fica liberada por causa do Astra, que renova o certificado do Let's Encrypt por ela, através da Cloudflare. O Lyra não a usa: o Caddy não a publica, e o domínio `.dev` está na lista HSTS dos navegadores, que só o abrem por HTTPS.
- As faixas são copiadas de [cloudflare.com/ips](https://www.cloudflare.com/ips/) e não se atualizam sozinhas. Se a Cloudflare criar uma faixa nova, ela precisa entrar na security list.
- A regra de rate limiting que já existe na zona (50 requisições a cada 10 segundos por IP) continua. O build de produção carrega poucos arquivos, então não esbarra nela.

### Landing page e app no mesmo endereço

- A landing page (Astro, pasta `landing/`) fica na raiz, `lyra.astra-app.dev`, com a página de privacidade em `/privacidade/`. O app fica em `/app/`.
- O manifest e o service worker do app têm escopo `/app/`, então o app instalado abre direto no app, sem passar pela landing.
- Depois do login o backend manda o navegador para `/app/`. As rotas `/api`, `/oauth2` e `/login` continuam na raiz, e o redirect cadastrado no Google não muda.
- O app esteve na raiz por um dia. Por isso a landing publica um `/sw.js` que apenas remove o service worker antigo, para ele não continuar mostrando o app no lugar da landing. Ele pode sair quando nenhum aparelho tiver mais o antigo.
- Um subdomínio separado para o app foi descartado: pediria certificado, registro DNS e redirect novos.

### Banco

- O banco é um Postgres no plano gratuito do **Neon**, que não pede cartão e guarda os dados fora da VM. Se a VM se perder, os dados continuam lá, e o Neon já traz restauração de um ponto no passado.
- O Flyway cria o schema na primeira subida, como nos testes.
- A conexão usa `sslmode=require`.
- O Neon desliga o banco depois de alguns minutos parado. A primeira requisição depois disso demora cerca de um segundo a mais, o que é aceitável para um diário pessoal.
- O plano gratuito dá 100 CU-horas por mês, o que só é suficiente se o banco puder dormir. Por padrão o HikariCP mantém 10 conexões abertas e as testa a cada 2 minutos, e o banco ficaria acordado o mês inteiro. Por isso o pool não mantém conexão ociosa (`minimum-idle=0`), fecha as que passam 1 minuto paradas (`idle-timeout`) e não as testa em segundo plano (`keepalive-time=0`). O preço é abrir uma conexão nova na primeira requisição depois de uma pausa.

### Configuração do backend

- `server.forward-headers-strategy=framework`: o Spring lê os cabeçalhos `X-Forwarded-*` que o Caddy envia e monta a `redirect_uri` do Google com `https://lyra.astra-app.dev`. Sem isso o Google recusa o login. Essa opção confia nos cabeçalhos de quem chama, e por isso o `app` não publica porta.
- A sessão dura 30 dias, tanto no servidor (`server.servlet.session.timeout`) quanto no cookie (`server.servlet.session.cookie.max-age`). Sem o `max-age`, o cookie some quando o sistema fecha o PWA, e o usuário teria de entrar de novo a cada abertura.
- A sessão continua na memória do processo. Um deploy ou reinício desloga todo mundo e pede um novo login pelo Google, que é rápido com a conta já aberta no aparelho.

## Consequências

- O Lyra fica no ar com custo zero e HTTPS de ponta a ponta.
- O Lexo sai da VM. Os dumps dos bancos e a configuração dele foram salvos fora da VM antes da troca.
- Um deploy é `git pull` seguido de `docker compose up -d --build` na VM. A compilação leva alguns minutos com 1 OCPU, e o site fica fora do ar só durante a troca dos containers.
- O login do Google precisa de um client OAuth de produção com a origem `https://lyra.astra-app.dev` e o redirect `https://lyra.astra-app.dev/login/oauth2/code/google`.

## Fora do escopo

- Sessão guardada no banco (Spring Session JDBC), que manteria o login entre deploys. Exige dependência nova e entra se os deploys frequentes incomodarem.
- Deploy automático pelo CI e registry de imagens.
- Backup próprio do banco além do que o Neon oferece.
- Publicação nas lojas da Apple e do Google, tratada na [ADR-014](014-iphone-app-login-scan-and-distribution.md).

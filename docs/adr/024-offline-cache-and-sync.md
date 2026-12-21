# ADR-024: Cache, leitura offline e marcação sem internet

- **Data**: 2026-12-04
- **Status**: Proposta. Substituída em parte pela [ADR-035](035-google-picture-cache.md) no cache da foto do Google
- **Decisores**: Kauan Di Nubila
- **Tags**: frontend, pwa, offline, cache

## Contexto e problema

As decisões de cache foram tomadas por feature: o leitor de código de barras fica fora do precache ([ADR-019](019-camera-barcode-scan-on-the-web.md)) e o gráfico de peso entra nele ([ADR-020](020-weight-chart-with-evil-charts.md)). A fonte Geist ficou fora sem decisão, porque o padrão do Workbox só guarda `js`, `css` e `html`. A [ADR-004](004-pwa-with-astryx.md) e a slice 8 da RFC prometem ler o diário de hoje sem internet, e nada disso existe: sem rede, o app abre só a casca, vazio.

O usuário também quer marcar o que comeu (o check da [ADR-021](021-mark-what-was-eaten.md)) e registrar sem internet, com o envio depois. A RFC adiou as escritas offline por causa de conflitos (questão em aberto 2).

## Fatores de decisão

1. Sem internet, o app mostra o último estado conhecido de Hoje, Plano e Peso.
2. Marcar uma refeição ou um alimento sem internet funciona e não se perde ao fechar o app.
3. Nenhum dado pessoal fica no aparelho depois de sair da conta.
4. Nenhuma dependência nova; nenhum contrato da API muda.
5. Funciona no Safari do iPhone ([ADR-014](014-iphone-app-login-scan-and-distribution.md)), que não tem a Background Sync API.

## Opções consideradas

Para a leitura:

1. **NetworkFirst no service worker** para os `GET` de `/api`: com rede, busca no servidor e guarda a resposta; sem rede, devolve a última resposta guardada.
2. **Guardar os dados no `localStorage` pela página**: cada tela salva o que leu. Duplica o que o service worker já faz e espalha a regra por todas as telas.

Para a escrita:

1. **Fila na página, só com escritas que definem um valor**: marcar alimento (`PATCH /api/diary/entries/{id}` com `eaten`), marcar refeição (`POST /api/diary/{date}/meals/eaten`) e salvar peso (`PUT /api/weights/{date}`). Reenviar qualquer uma delas duas vezes dá o mesmo resultado.
2. **Background Sync do Workbox**: o service worker guarda o pedido que falhou e reenvia sozinho. No iPhone só reenvia quando o service worker acorda, a tela não sabe o que está pendente e o token CSRF guardado pode vencer.
3. **Fila de todas as escritas**, incluindo adicionar alimento, preencher o dia e editar plano. Adicionar cria um id no servidor, então a tela precisaria de ids temporários e de trocar os ids depois; a busca de alimentos também teria que funcionar offline.

## Decisão

Leitura: opção 1. Escrita: opção 1.

Precache (o que é baixado ao instalar e a cada versão):

- Entram: `index.html`, o JS e o CSS do app, o chunk do gráfico (ADR-020), o subset latino da Geist, os ícones do manifest e o `apple-touch-icon`.
- Ficam fora: o leitor de código de barras (`zxing` e `ponyfill`, ADR-019) e os outros subsets da Geist, que o português não usa.

Leitura offline:

- O service worker usa NetworkFirst, sem tempo limite, para os `GET` de `/api/me`, `/api/diary/**`, `/api/plans/**` e `/api/weights`, num cache próprio (`lyra-api`). Sem tempo limite, uma rede lenta espera o servidor em vez de devolver um dado guardado anterior a uma marcação recém-enviada; a troca de abas já é instantânea pelo cache em memória das telas. A busca de alimentos, a foto de perfil (que já tem cache HTTP de um ano com versão na URL) e a exportação não entram.
- O cache `lyra-api` é apagado ao sair da conta, ao excluir a conta e ao receber `401`, no mesmo ponto que já limpa o cache em memória das telas.
- Sem internet, um aviso no topo diz que o app está offline e mostra o último estado conhecido.

Escrita offline:

- Marcar alimento, marcar refeição e salvar peso sempre passam por uma fila no `localStorage`, enviada em ordem. Sem rede ou com erro 5xx, a escrita fica na fila para a próxima tentativa. Com erro 4xx, sai da fila e o erro aparece na tela que fez a escrita.
- Apagar o peso de um dia também tira da fila o peso pendente desse dia, para o envio não recriá-lo.
- A tela mostra a mudança na hora, aplicando a fila por cima do último estado conhecido. O "consumido" do dia é recalculado na tela somando as entradas marcadas, só enquanto houver marcação pendente; a resposta do servidor substitui esse valor.
- A fila é enviada em ordem quando o navegador volta a ficar online e quando o app abre. Depois de enviar, as telas abertas recarregam os dados do servidor. Uma marcação nova para o mesmo alimento ou a mesma refeição substitui a pendente.
- Conflito: vence a última marcação enviada. Uma entrada que não existe mais (`404`) sai da fila.
- As outras escritas (adicionar alimento, preencher o dia, editar quantidade, planos, excluir) continuam como hoje: sem internet, falham com a mensagem de que não há conexão.
- A fila é apagada junto com o cache ao sair da conta.

## Consequências

- Bom: abrir o app sem rede mostra o dia, o plano e os pesos; marcar o que comeu funciona no metrô e é enviado depois.
- Bom: nenhuma dependência nova (o Workbox já vem com o `vite-plugin-pwa`) e nenhum contrato da API muda.
- Ruim: dados pessoais ficam no Cache Storage do aparelho enquanto a conta estiver aberta.
- Ruim: o "consumido" recalculado na tela pode diferir na última casa decimal do valor do servidor até o envio.
- Ruim: um dia que nunca foi aberto com internet (por exemplo, amanhã cedo, sem rede) não tem o que mostrar nem pode ser preenchido pelo plano.
- Neutro: duas abas abertas podem enviar a mesma fila; como as escritas definem um valor, o resultado é o mesmo.

## Fora do escopo

- Adicionar alimento, preencher o dia e editar planos sem internet.
- Busca de alimentos offline.

# ADR-035: Cache da foto do Google no service worker

- **Data**: 2026-12-21
- **Status**: Proposta
- **Decisores**: Kauan Di Nubila
- **Tags**: frontend, pwa, cache

## Contexto e problema

A foto do Google ([ADR-023](023-profile-picture.md)) vem de `*.googleusercontent.com` com `Cache-Control: public, max-age=86400`. Passado um dia, o navegador pergunta ao Google antes de mostrar a imagem. No celular o avatar só é montado na aba Perfil, então a espera aparece na tela. A [ADR-024](024-offline-cache-and-sync.md) deixou a foto de perfil fora do service worker contando com um cache de um ano, que só existe para a foto própria (`/api/me/picture?v=`).

## Fatores de decisão

1. A foto do Google aparece sem atraso visível a partir da segunda abertura.
2. Nenhum dado pessoal fica no aparelho depois de sair da conta.
3. Nenhuma dependência nova.

## Opções consideradas

1. **`StaleWhileRevalidate` no service worker** para `*.googleusercontent.com`.
2. **Pré-carregar a imagem quando o app abre**: antecipa o pedido, mas continua dependendo da rede e do cache HTTP.
3. **O backend copiar a foto do Google e servir como a foto própria**: muda o que se guarda no banco e o contrato de `GET /api/me`.

## Decisão

Opção 1. Substitui, só para a foto do Google, a exclusão da foto de perfil na ADR-024.

- O cache se chama `lyra-avatar` e só guarda respostas `200`. O `<img>` usa `crossOrigin="anonymous"` para a resposta não ser opaca.
- O cache é apagado junto com o `lyra-api`: ao sair da conta, ao excluir a conta e ao receber `401`.
- A foto própria continua fora do service worker.

## Consequências

- Bom: a foto aparece na hora. O esperado é que também apareça sem internet, o que ainda não foi testado.
- Ruim: depois de trocar de endereço, a cópia antiga fica no aparelho até sair da conta. Um limite de entradas pediria o `ExpirationPlugin`, que guarda o endereço da foto no IndexedDB, fora da limpeza acima.
- Neutro: a primeira vez que a foto é pedida continua indo à rede.

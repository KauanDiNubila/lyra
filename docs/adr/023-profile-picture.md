# ADR-023: Foto do perfil

- **Data**: 2026-12-02
- **Status**: Proposta
- **Decisores**: Kauan Di Nubila
- **Tags**: identidade, api, dados

## Contexto e problema

A tela de perfil do celular mostra o avatar do usuário. Hoje o avatar é a inicial do nome, porque o backend só guarda `id`, `email` e `name`. O login é só pelo Google ([ADR-012](012-user-identity-and-data-ownership.md)), e o token do Google já traz a foto da conta no claim `picture`.

O usuário quer ver a foto da conta e também poder trocar por uma foto escolhida no próprio aparelho.

## Fatores de decisão

1. A foto do Google aparece sem o usuário fazer nada.
2. Trocar a foto é possível e desfazer a troca volta à foto do Google.
3. Nenhuma dependência nova e nenhum serviço externo de armazenamento.
4. O contrato só ganha campos e rotas; nada que existe muda de sentido.
5. Uma foto que não carrega não pode quebrar a tela.

## Opções consideradas

1. **Só a foto do Google**: guarda a URL do claim `picture`. Pouco trabalho, mas o usuário não troca a foto.
2. **A foto do Google como padrão e uma foto própria guardada no banco**: a imagem própria é reduzida no aparelho e guardada numa tabela. Sem serviço externo.
3. **Foto própria num armazenamento de objetos externo**: escala melhor, mas pede um serviço, credenciais e custo que o projeto ainda não tem.

## Decisão

Opção 2. Quando há as duas fotos, a própria vale.

- **Foto do Google.** `app_user.picture_url` (`varchar(2048)`, nula), atualizada a cada login com o que o Google mandou, inclusive quando some. O domínio recusa um valor que não seja um endereço `https` de até 2048 caracteres, e o login falha com `invalid_profile`, como com os outros campos do perfil.
- **Foto própria.** Tabela `user_picture` (`user_id` chave primária, chave estrangeira para `app_user` com `on delete cascade`, e `content bytea`). `app_user.custom_picture_updated_at` marca que existe uma foto própria e serve de versão na URL.
- **Regras da imagem**, no domínio (`ProfilePicture`): JPEG (confere os primeiros bytes, não confia no tipo enviado) e no máximo 256 KiB. O aplicativo recorta um quadrado central, reduz para 256 px e converte para JPEG antes de enviar, o que fica em 20 a 40 KB.
- **Rotas**:
  - `PUT /api/me/picture` com `image/jpeg`: guarda a foto e responde `204`. O servidor lê no máximo 256 KiB mais um byte do corpo e deixa o domínio recusar o que passar. Imagem inválida responde `400` e outro tipo de conteúdo responde `415`.
  - `GET /api/me/picture`: devolve a imagem, com `Cache-Control: private, immutable` por um ano. A URL leva a versão, então uma foto nova muda a URL. Sem foto própria responde `404`.
  - `DELETE /api/me/picture`: apaga a foto própria e responde `204`; o avatar volta à foto do Google.
- **`GET /api/me`** ganha `pictureUrl` e `hasCustomPicture`. `pictureUrl` é `/api/me/picture?v=<milissegundos>` quando há foto própria, a URL do Google quando não há, ou nulo.
- Trocar e remover gravam a imagem e a marca no usuário na mesma transação.
- A exportação da conta inclui a foto própria, em `account.pictureJpegBase64`, ou nulo quando não há.
- Apagar a conta apaga a imagem pelo `on delete cascade`, coberto pelo teste que confere o cascade de toda tabela com `user_id`.
- A tela mostra a foto com `referrerPolicy="no-referrer"` e volta à inicial do nome se a imagem não carregar.

## Consequências

- Bom: o avatar mostra a foto da conta sem o usuário fazer nada, e ele pode trocar e voltar atrás.
- Bom: sem dependência nova e sem serviço externo.
- Bom: o cache imutável por versão evita ler a imagem do banco a cada abertura do app.
- Ruim: o banco passa a guardar dados binários, até 256 KiB por usuário.
- Ruim: a foto do Google só muda no próximo login, e o aparelho a pede direto ao Google, que vê o endereço IP do usuário. O `no-referrer` evita só o envio do endereço do Lyra.
- Neutro: o `openapi.json` ganha as três rotas, os campos novos de `MeResponse` e o campo da foto na exportação. O gerador de contrato não descreve o corpo do `PUT`, porque o servidor lê o fluxo de entrada para limitar o tamanho; o corpo é `image/jpeg`, como dito acima. A exportação engorda uns 55 KB por usuário com foto, em base64.

## Fora do escopo

- Editar o nome.
- Ajustar o recorte à mão, com zoom e posição.
- Outros formatos além de JPEG.

# ADR-025: Substituições nos itens do plano

- **Data**: 2026-12-07
- **Status**: Proposta, complementa a [ADR-011](011-diet-plan-and-diary-from-plan.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: plano, diário, domínio, dados, api

## Contexto e problema

Dietas prescritas trazem substituições por item: "arroz branco 320 g, ou batata 400 g, ou macarrão 240 g". Cada opção tem a sua própria quantidade, calculada para dar o mesmo macro principal. Hoje o plano guarda um alimento só por item, e trocar no diário exige buscar o alimento e acertar a quantidade na mão, toda vez.

O usuário quer cadastrar as substituições no plano e, no dia, abrir o item e escolher uma delas.

## Fatores de decisão

1. Escolher uma substituição no dia é um toque, sem digitar quantidade.
2. A troca continua sendo a troca da ADR-011: a origem `SWAPPED` e a diferença para o plano seguem calculadas como hoje.
3. Os dias já registrados não mudam (ADR-003).
4. Pouco estado novo (o fator 5 da ADR-011).

## Opções consideradas

1. **Alternativas no item do plano, lidas do plano ativo ao abrir o dia**: o item ganha uma lista de alternativas (alimento e quantidade). A resposta do dia junta, em cada entrada que veio do plano, as alternativas do item na mesma posição do plano ativo.
2. **Alternativas copiadas na entrada ao preencher o dia**: uma tabela nova ligada à entrada do diário, preenchida junto com o dia. Guarda estado que só serve para escolher, e um dia preenchido ficaria preso às opções antigas.
3. **Só no frontend**: a tela busca o plano ativo e os alimentos de cada alternativa. Espalha a regra de casar posição e alimento pela tela e pede uma chamada por alimento para a prévia dos macros.

## Decisão

Opção 1.

### Plano

- `PlannedItem` ganha `alternatives`, uma lista em ordem de `PlannedAlternative(foodId, quantity)`.
- Regras: quantidade maior que zero e na unidade de referência do alimento, como o item; nenhuma alternativa repete o alimento do item nem outra alternativa; no máximo 10 por item.
- Tabela nova `planned_item_alternative` (id, item, ordem, alimento, quantidade e unidade), com `on delete cascade` a partir de `planned_item`. O id segue a regra da ADR-011: derivado do id do pai e da ordem.
- O contrato do plano ganha `alternatives` em cada item, no pedido e na resposta. Na resposta, cada alternativa traz também `foodName`. Um pedido sem `alternatives` vale como lista vazia, então clientes antigos continuam funcionando.
- A exportação da conta ganha `alternatives` em cada item do plano, com `foodId`, `quantityAmount` e `quantityUnit`, e lista vazia quando não há opções. É um campo novo no JSON, sem mudar os que existem, então a versão da exportação continua `1` (a regra da [ADR-016](016-weight-log.md)).

### Dia

- Cada entrada da resposta do dia ganha `alternatives`: alimento, nome, quantidade e macros de cada opção. Lista vazia nas extras e quando não há opções. As respostas de uma entrada sozinha (`POST` e `PATCH` de entrada) trazem o campo sempre vazio, porque não leem o plano; a tela recarrega o dia depois de mudar uma entrada.
- As opções vêm do **plano ativo no momento da leitura**, a mesma regra das metas na ADR-011: o item na mesma posição (`planned_slot`) cujo alimento é o alimento planejado da entrada. Se o plano mudou e a posição aponta para outro alimento, a entrada fica sem opções.
- Escolher uma opção é o `PATCH` que já existe, com `foodId` e `quantity`. Voltar ao planejado usa os dados de `planned`, que a entrada já traz.

## Consequências

- Bom: trocar por uma substituição é um toque, e o diário continua sabendo que houve troca.
- Bom: nada muda no diário guardado; só a resposta ganha um campo.
- Ruim: abrir o dia passa a ler os alimentos das alternativas do plano ativo (uma consulta a mais).
- Ruim: dias antigos mostram as opções do plano ativo de hoje, e as perdem se o plano trocou de alimento naquela posição.
- Ruim: a coluna "ajuste" das dietas (o que tirar da refeição quando a troca muda as calorias) fica de fora.

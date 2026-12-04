# ADR-021: Marcar o que foi comido

- **Data**: 2026-12-01
- **Status**: Proposta
- **Decisores**: Kauan Di Nubila
- **Tags**: diário, api, dados

## Contexto e problema

Pela [ADR-011](011-diet-plan-and-diary-from-plan.md), abrir o dia de hoje preenche o diário com o plano ativo. A partir daí, o total do dia já conta o plano inteiro como comido. De manhã, a tela diz que faltam só as calorias que o plano não cobre, e não o que falta comer de fato.

O usuário quer marcar o que já comeu, por refeição inteira e por alimento: num café com aveia, banana e ovo, pode ter comido só a aveia e a banana.

## Fatores de decisão

1. O número de "consumido" mostra só o que foi comido, em qualquer dia, com uma regra só.
2. Marcar uma refeição inteira é uma ação só, sem deixar a refeição meio marcada.
3. Os dias já registrados não mudam.
4. Pouco estado novo (o fator 5 da ADR-011).

## Opções consideradas

1. **Marca por entrada**: cada entrada do diário guarda se foi comida. A refeição está feita quando todas as entradas dela, fora as puladas, estão marcadas.
2. **Marca por refeição**: uma tabela nova com data e nome da refeição. Não permite marcar um alimento sozinho.
3. **Pelo horário do plano**: conta como comida a refeição cujo horário passou. O horário é opcional e erra quando a refeição atrasa.

## Decisão

Opção 1.

- A entrada ganha `eaten` (booleano). A coluna `eaten` entra em `diary_entry` com `default true`, então todo registro que já existe continua contando como comido.
- As entradas criadas pelo plano nascem **não comidas**, salvo quando o preenchimento pede o contrário (abaixo). Uma entrada registrada à mão (busca, código de barras ou registro rápido) nasce **comida**: quem registra, registra o que comeu.
- O dia e cada refeição ganham `eatenTotal`, a soma dos macros das entradas comidas, calculada em `BigDecimal` no domínio como os outros totais. O `total`, o `plannedTotal`, a diferença do plano e a diferença das metas continuam contando todas as entradas: comparam o registrado com o planejado e não mudam de sentido.
- A tela usa o `eatenTotal` como "consumido", **em qualquer dia**. Esquecer de marcar vale como não comido. Não há regra especial para hoje.
- Marcar um alimento: o `PATCH /api/diary/entries/{id}` passa a aceitar `eaten`, sozinho ou junto com os outros campos.
- Marcar uma refeição: `POST /api/diary/{date}/meals/eaten` com `{ mealName, eaten }` marca ou desmarca todas as entradas da refeição com um único `update` no banco e devolve o dia. Um único `update` não regrava a entrada inteira, então não desfaz uma mudança de quantidade feita ao mesmo tempo. Uma refeição sem entradas naquela data responde `404`; sem `eaten`, responde `400`.
- A refeição aparece como feita quando todas as entradas que não foram puladas estão marcadas, e como feita em parte quando só algumas estão. Uma entrada pulada não conta, para um alimento pulado não deixar a refeição sempre em parte.
- Preencher um dia passado: `POST /api/diary/{date}/plan?eaten=true` cria as entradas já comidas. A tela manda `eaten=true` só ao preencher pelo botão um dia anterior a hoje, porque ali se registra o que já aconteceu. O preenchimento automático de hoje e o de um dia futuro criam as entradas não comidas. Quem decide o que é "hoje" é a tela, como na ADR-011.
- Pular continua sendo quantidade zero e é outra coisa: "sem marca" quer dizer que ainda não comeu ou não registrou; "pulado" quer dizer que decidiu não comer. Uma entrada pulada soma zero, marcada ou não.
- Mudar a entrada de refeição leva a marca junto.
- A exportação da conta inclui o `eaten` de cada entrada.
- A marcação vale em todas as larguras: o celular mostra os mesmos checks de refeição e de alimento que o desktop, e o resumo do dia ("Consumido" e as barras de macros) usa o `eatenTotal` em qualquer largura. A linha "Plano" do resumo continua usando o `total`, como no desktop.

## Consequências

- Bom: o anel e as barras mostram o que foi comido até agora, e marcar só parte de uma refeição funciona.
- Bom: os dias antigos não mudam, pelo `default true` da coluna.
- Bom: o contrato só ganha campos e uma rota; nenhum campo existente muda de sentido.
- Ruim: um dia de hoje que o usuário esquece de marcar mostra menos do que foi comido.
- Ruim: o `openapi.json` muda (campos `eaten` e `eatenTotal`, a rota nova e o parâmetro `eaten` do preenchimento).
- Neutro: nenhuma rota nem campo novo para levar a marcação ao celular; só a tela muda.

## Fora do escopo

- Lembretes no horário da refeição.

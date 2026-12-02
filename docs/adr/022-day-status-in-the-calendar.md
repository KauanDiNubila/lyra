# ADR-022: Estado de cada dia no calendário

- **Data**: 2026-12-01
- **Status**: Proposta
- **Decisores**: Kauan Di Nubila
- **Tags**: diário, api, desktop

## Contexto e problema

Na tela larga, a faixa de dias da semana deu lugar a um calendário do mês ao lado do diário. O calendário só mostra datas, e o usuário quer ver de relance em quais dias registrou a dieta, como num registro de hábito.

A [ADR-021](021-mark-what-was-eaten.md) já guarda, em cada entrada, se ela foi comida. Falta uma regra para o dia inteiro e um jeito de buscar essa regra para um mês sem abrir dia por dia.

## Fatores de decisão

1. A regra é a mesma que a tela já usa para a refeição: sem regra nova para aprender.
2. O calendário busca o mês com uma chamada só.
3. O contrato só ganha uma rota; nada que existe muda.

## Opções consideradas

1. **Dia completo quando todas as entradas foram marcadas**: o estado vem só das marcas de comido.
2. **Dia completo quando foi marcado e ficou perto do plano**: soma uma tolerância de calorias ao item 1.
3. **Buscar cada dia do mês com `GET /api/diary/{date}`**: sem rota nova, mas até 31 chamadas por mês.

## Decisão

Opção 1, com uma rota nova para o intervalo.

- O dia tem um estado, calculado no domínio (`DiaryDay.status()`), sobre as entradas que não foram puladas:
  - `COMPLETE`: todas estão marcadas como comidas.
  - `PARTIAL`: só parte delas está marcada.
  - `NOT_MARKED`: nenhuma está marcada, ou o dia só tem entradas puladas.
- O estado não olha quantidades, trocas nem extras: marcar tudo basta. Quem registra o que comeu já disse que seguiu o dia; o quanto se afastou do plano continua no resumo do dia.
- `GET /api/diary/days?from=2026-12-01&to=2026-12-31` devolve `[{ date, status }]` só dos dias com entradas, em ordem de data, com uma consulta só. `from` depois de `to` ou um intervalo de mais de 62 dias responde `400`.
- O dia também traz o seu `status` em `GET /api/diary/{date}`. O calendário busca o mês que está à vista, e para o dia aberto usa o `status` do dia carregado: a tela recarrega o dia a cada marcação, então a marca muda na hora sem buscar o mês de novo, e a regra só existe no domínio.
- Visual: o completo ganha uma marca em lime (progresso, como o anel), o parcial uma marca neutra, e o dia sem marca fica sem nada.
- No celular, a faixa da semana ganha o mesmo estado: um ponto abaixo de cada dia, com a mesma regra visual (lime completo, neutro parcial, nada sem marca). Ela busca os 7 dias da semana à vista com uma chamada só ao mesmo `GET /api/diary/days`, e o dia aberto usa o `status` do dia carregado. A faixa só existe fora da tela larga; na tela larga fica o calendário do mês.
- Fora da tela larga, um botão no cabeçalho da página abre o mês num sheet que reaproveita o mesmo calendário e fecha ao escolher o dia.

## Consequências

- Bom: o mês mostra a constância do usuário sem regra nova.
- Bom: uma chamada por mês.
- Ruim: os dias registrados antes da ADR-021 aparecem completos, porque a coluna `eaten` nasceu verdadeira. É coerente com o que esses dias já mostravam no total.
- Neutro: o `openapi.json` ganha a rota, o esquema do estado e o campo `status` no dia.
- Neutro: levar o estado ao celular não muda o contrato; usa a mesma rota.

## Fora do escopo

- Sequências ("7 dias seguidos") e estatísticas do mês.

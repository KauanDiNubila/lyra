# ADR-030: Resumo do período

- **Data**: 2026-12-08
- **Status**: Proposta, complementa a [ADR-021](021-mark-what-was-eaten.md) e a [ADR-022](022-day-status-in-the-calendar.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: diário, api, frontend

## Contexto e problema

O app mostra o resumo de um dia só. O usuário quer ver como foi a dieta numa semana ou num mês: quanto comeu no total, a média por dia, como isso se compara com o plano e em quantos dias registrou.

A [ADR-022](022-day-status-in-the-calendar.md) já busca um intervalo de dias com `GET /api/diary/days`, mas devolve só o estado de cada dia, sem nutrientes.

## Fatores de decisão

1. A conta de nutrientes fica no back-end, em `BigDecimal`; o front só arredonda para mostrar.
2. Uma chamada por período, como o calendário.
3. A comparação usa o plano que valia em cada dia, não o plano ativo hoje.
4. O contrato só ganha uma rota; nada que existe muda.

## Opções consideradas

1. **Rota nova `GET /api/diary/summary` com os totais calculados no domínio.**
2. **Acrescentar os nutrientes em `GET /api/diary/days`** e somar no front.
3. **Buscar cada dia com `GET /api/diary/{date}`** e somar no front: até 31 chamadas por mês.

## Decisão

Opção 1.

- `GET /api/diary/summary?from=2026-12-07&to=2026-12-13` devolve:
  - `from`, `to`;
  - `loggedDays`: dias com pelo menos uma entrada marcada como comida (estado `COMPLETE` ou `PARTIAL` da ADR-022);
  - `eatenTotal` e `plannedTotal`: soma do consumido (`eatenTotal` de cada dia) e do planejado (`plannedTotal`, a cópia do plano guardada em cada entrada) só nos dias registrados;
  - `plannedDays`: quantos dos dias registrados têm pelo menos uma entrada vinda do plano;
  - `eatenAverage`: o consumido dividido por `loggedDays`; `plannedAverage`: o planejado dividido por `plannedDays`. Zero quando o divisor é zero;
  - `days`: `[{ date, status, eaten, planned }]` dos dias com entradas, em ordem de data.
- Os mesmos limites da ADR-022: `from` depois de `to` ou mais de 62 dias responde `400`.
- Só os dias registrados entram nos totais e nas médias. Um dia preenchido pelo plano e não marcado não diz o que foi comido, e somar o plano dele deixaria a comparação injusta.
- Um dia registrado sem plano (só extras) entra no consumido, mas não divide a média do plano: contado como "plano zero", ele faria o período parecer acima do plano. O total do período só é comparado com o plano quando todos os dias registrados têm um.
- A conta fica num objeto de domínio, `DiarySummary`, sobre os `DiaryDay` que `ListDiaryDaysUseCase` já monta.
- A comparação usa o planejado guardado em cada entrada ([ADR-003](003-nutrient-snapshot-on-log.md)), então trocar de plano não muda semanas passadas.
- No front, uma aba nova **Resumo**, depois de Hoje. Ela escolhe entre **Semana** (segunda a domingo) e **Mês**, com setas para os períodos anteriores, e mostra:
  - a média por dia de calorias e macros, comparada com a média do plano;
  - o total do período, comparado com o plano;
  - quantos dias do período foram registrados;
  - um gráfico de barras com as calorias de cada dia e a marca do planejado.

## Consequências

- Bom: o usuário vê a constância e o quanto se afastou do plano num período, com uma chamada.
- Bom: a regra de "dia registrado" é a mesma do calendário.
- Ruim: a navegação do celular passa de quatro para cinco itens.
- Neutro: o `openapi.json` ganha a rota e o esquema do resumo.

## Fora do escopo

- Períodos livres (escolher datas de início e fim).
- Cruzar com o peso e sequências de dias.

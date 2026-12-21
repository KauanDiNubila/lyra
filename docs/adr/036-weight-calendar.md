# ADR-036: Calendário de pesos no lugar do gráfico

- **Data**: 2026-12-21
- **Status**: Proposta
- **Decisores**: Kauan Di Nubila
- **Tags**: frontend, peso, dependências

## Contexto e problema

A [ADR-020](020-weight-chart-with-evil-charts.md) colocou um gráfico de linha com a média móvel de 7 dias na tela do peso. No celular, o gráfico não deixa ver o peso exato de um dia, e a média esconde o que a pessoa quer acompanhar: quanto ela evoluiu, para mais ou para menos.

## Fatores de decisão

1. Ver o peso exato de cada dia sem precisar tocar.
2. Ver a evolução sem média.
3. Caber na tela do celular.

## Opções consideradas

1. **Calendário compacto**: os últimos 7 dias, que abrem no mês inteiro, com o peso de cada dia e a mudança de cada semana.
2. **Destaque do quanto mudou** desde o primeiro registro, com períodos.
3. **Barras com a mudança de cada semana**.
4. **Caminho até uma meta de peso**, que pede campo novo no banco e na API.

## Decisão

Opção 1.

- O topo mostra o último peso registrado e a mudança do período na tela: os últimos 7 dias ou o mês.
- Fechado, o calendário mostra os últimos 7 dias, com hoje na direita; a semana de segunda a domingo ficaria quase toda vazia no começo da semana. Aberto, mostra o mês até a semana atual, com setas para os meses anteriores.
- A mudança de uma semana, de um mês ou dos últimos 7 dias é o último peso do intervalo menos o último registrado antes dele, desde que esse tenha no máximo 7 dias antes do começo do intervalo. Sem um peso recente, a conta começa no primeiro do intervalo. No mês, cada semana conta só os dias do mês, para a soma das semanas bater com o mês.
- Os dias mostram uma casa decimal, ou duas quando o peso as tem.
- No registro, os botões + e − andam de 0,05 kg e o campo mostra duas casas.
- A mudança não tem cor de bom ou ruim: o app não sabe se a pessoa quer ganhar ou perder peso.
- O gráfico, a média móvel, os componentes do Evil Charts e a dependência `recharts` saem do projeto.
- O calendário é uma grade própria, e não o `Calendar` do shadcn: ele precisa da coluna com a mudança de cada semana.
- Backend e contrato não mudam.

## Consequências

- Bom: o número de cada dia fica visível, e o app fica mais leve sem o `recharts`.
- Ruim: a tendência de períodos longos deixa de ser visível de uma vez; é preciso passar mês a mês.
- Ruim: a mudança compara pesagens de dois dias, então a oscilação de água e sal aparece no número.

## Fora do escopo

- Meta de peso (continua fora, pela [ADR-016](016-weight-log.md)).

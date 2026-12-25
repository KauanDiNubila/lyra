# ADR-034: Medidas dos produtos do código de barras e correção pelo usuário

- **Data**: 2026-12-19
- **Status**: Proposta, complementa a [ADR-029](029-household-measures.md) e a [ADR-027](027-brand-food-catalog.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: food, medidas, dados

## Contexto e problema

Um produto lido pelo código de barras vem do Open Food Facts em gramas e sem medida caseira. O rótulo traz "40 g (3 fatias e meia)", mas o cadastro público muitas vezes guarda só "40 g". O usuário quer ver fatias, e hoje o alimento do código de barras abre em gramas.

## Decisão

- **Contagem do rótulo**: quando o `serving_size` traz a contagem, o produto ganha uma medida com o peso dividido pela contagem (40 g e 3,5 fatias dão 11,4285714286 g). A fonte da medida é a página do produto no Open Food Facts.
- **Peso típico**: sem contagem, uma categoria conhecida do Open Food Facts dá uma fatia típica: mortadela e presunto 15 g, muçarela fatiada 20 g, outros queijos fatiados 15 g e pão de forma fatiado 25 g. Os valores vêm da Tabela de Medidas Referidas do IBGE, a mesma fonte da [ADR-029](029-household-measures.md), e a medida cita essa tabela. A categoria `en:hams` também inclui presunto inteiro, e nesse caso o usuário corrige.
- **Só no primeiro cadastro**: a medida é gravada junto com o produto, como medida semeada visível a todos. Um produto já cadastrado não volta ao Open Food Facts para ganhar medidas: o ganho é pequeno e cada leitura passaria a escrever no banco.
- **Texto longo**: um `serving_size` com mais de 200 caracteres não é um rótulo e é ignorado. O produto entra sem a contagem.
- **Sincronização das medidas**: a migração que atualiza as medidas do arquivo (`R__Sync_household_measures`) só apaga medidas de alimentos da TACO e do catálogo. As dos produtos não estão no arquivo e, pela regra acima, não seriam buscadas de novo.
- **Correção pelo usuário**: a medida que o usuário cria com o mesmo nome de uma semeada passa a ser aceita e vale só para ele, como a [ADR-029](029-household-measures.md) já dizia para a leitura. Duas medidas do próprio usuário com o mesmo nome continuam recusadas.

## Consequências

- Bom: o produto do código de barras abre em fatias na primeira leitura, e o usuário corrige o peso uma vez.
- Ruim: o peso típico errado vale para todos até cada um corrigir o seu.
- Ruim: produto sem contagem e sem categoria conhecida continua em gramas.

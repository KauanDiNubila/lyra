# ADR-031: Nomes amigáveis para os alimentos da TACO

- **Data**: 2026-12-14
- **Status**: Proposta, complementa a [ADR-008](008-food-catalog-import-and-api.md) e altera a [ADR-003](003-nutrient-snapshot-on-log.md) quanto ao nome
- **Decisores**: Kauan Di Nubila
- **Tags**: food, dados, busca

## Contexto e problema

A TACO nomeia os alimentos como um índice, com a categoria primeiro e os detalhes separados por vírgula: "Pão, trigo, forma, integral". No diário esse formato é difícil de ler.

## Fatores de decisão

1. O `taco-foods.tsv` continua igual ao que o conversor gera a partir da planilha oficial.
2. A migração `V2` já rodou em produção e não muda.
3. Quem busca pelo nome antigo continua encontrando o alimento.

## Opções consideradas

1. **Arquivo `taco-names.tsv` revisado à mão, aplicado por uma migração repetível.**
2. **Reordenar as palavras com uma regra automática**: gera nomes errados.
3. **Mudar só a apresentação no front**: não resolve a leitura.

## Decisão

Opção 1. O `R__Sync_taco_names` grava o nome amigável em `food.name` e, em `food.search_name`, o nome amigável seguido do nome da tabela. Um alimento que sai do arquivo volta ao nome da TACO. O schema e o contrato HTTP não mudam.

## Consequências

- O campo `name` da API passa a trazer o nome amigável.
- A ADR-003 diz que os dias passados não mudam sem uma edição do usuário. Aqui há uma exceção, pedida pelo usuário: a migração troca o nome dos alimentos da TACO nas cópias do diário, do que foi comido e do que o plano previa. Os nutrientes e as quantidades registrados não mudam, então os totais continuam iguais.
- Corrigir um nome é editar o `taco-names.tsv`.

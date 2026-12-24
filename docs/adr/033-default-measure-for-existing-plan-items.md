# ADR-033: Medida padrão nos itens que já estão no plano

- **Data**: 2026-12-19
- **Status**: Proposta, altera a [ADR-029](029-household-measures.md) quanto aos itens que já estão no plano e é alterada pela [ADR-039](039-whole-and-half-measures.md), que passa a ajustar a quantidade
- **Decisores**: Kauan Di Nubila
- **Tags**: plano, dados, medidas

## Contexto e problema

A [ADR-029](029-household-measures.md) diz que o que já está no plano mantém a quantidade guardada. Por isso o queijo que o usuário salvou em gramas antes de existir a medida "fatia" continua em gramas, e ele precisa abrir o plano e refazer o item para ver fatias. A dieta impressa fala em fatias.

## Decisão

Uma migração única (`V18`) dá aos itens e às substituições do plano, que estão sem medida, a medida semeada do alimento, na ordem unidade, fatia, lata, garrafa. A mesma regra da tela ao adicionar um alimento novo.

- A quantidade, em gramas ou mililitros, não muda. Só ganha o rótulo: 30 g de queijo com fatia de 20 g passa a mostrar "1,5 fatia (30 g)".
- Só mexe quando a quantidade vale pelo menos meia medida: 5 g de queijo com fatia de 20 g continuam em gramas, para não virar "0,25 fatia".
- Só mexe em item sem medida de alimento que tem uma dessas quatro medidas semeadas. Alimentos sem medida natural, como arroz e feijão, continuam em gramas.
- Dias do diário já preenchidos não mudam ([ADR-003](003-nutrient-snapshot-on-log.md)). Os próximos dias, preenchidos pelo plano, já vêm com a medida.
- A migração roda uma vez. Medidas semeadas depois (por exemplo, novas linhas do `household-measures.tsv`) não voltam a mexer nos itens antigos, para não desfazer uma escolha em gramas feita pelo usuário.

## Consequências

- Ruim: a regra "unidade, fatia, lata, garrafa" existe agora na tela e neste SQL. Mudar uma exige mudar a outra, até o backend devolver a medida padrão do alimento.
- Bom: o plano antigo fala em fatias e unidades sem o usuário refazer nada.
- Ruim: a migração altera dados do usuário e não tem volta automática; o usuário volta para gramas editando o item.
- Ruim: item de alimento que só ganhou medida depois desta migração continua em gramas até ser editado.

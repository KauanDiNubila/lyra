# ADR-029: Medidas caseiras

- **Data**: 2026-12-07
- **Status**: Proposta, alterada pela [ADR-039](039-whole-and-half-measures.md) (o número de medidas é inteiro ou meio), complementa a [ADR-003](003-nutrient-snapshot-on-log.md), a [ADR-011](011-diet-plan-and-diary-from-plan.md) e a [ADR-026](026-plan-export-and-import.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: alimentos, plano, diário, dados, api

## Contexto e problema

Cada alimento tem uma unidade só: grama, mililitro ou porção. A TACO dá tudo por 100 g e não traz medida caseira, então "Banana, prata, crua" e "Pão de forma" só existem em gramas, e o plano exige a unidade do alimento.

A dieta da nutricionista fala em medidas: "pão, 3 fatias", "1 banana", "2 ovos". Para registrar que comeu 2 fatias em vez de 3, o usuário precisa saber quanto pesa uma fatia e fazer a conta. O app deveria falar a língua do plano.

## Fatores de decisão

1. Ver e mudar a quantidade na medida do plano: "3 fatias" vira "2 fatias" com um toque.
2. A conta de nutrientes continua uma só, em `BigDecimal`, sobre a unidade do alimento.
3. Dias já registrados não mudam quando a medida muda depois ([ADR-003](003-nutrient-snapshot-on-log.md)).
4. O usuário cria a medida que faltar, sem depender de nós.
5. Todo número semeado é rastreável até a fonte.

## Opções consideradas

1. **Medidas caseiras por alimento**: cada alimento tem uma lista de medidas ("fatia = 25 g"); o plano e o diário guardam a medida escolhida ao lado da quantidade.
2. **Um alimento por unidade**: criar "Pão de forma (fatia)" como alimento em porção. Não precisa de código, mas duplica alimentos e cada novo é trabalho manual.
3. **Só mostrar a conversão**: "75 g (≈ 3 fatias)" na tela, editando em gramas. Não resolve o fator 1.

## Decisão

Opção 1.

### Modelo

- No domínio de alimentos, o valor `Measure(name, pluralName, amount)`: `amount` é quanto a medida vale na unidade do alimento (25 g, 200 ml). `name` e `pluralName` têm de 1 a 40 caracteres, porque o plural em português não é regular ("colher de sopa", "colheres de sopa"). `amount` é positivo.
- `HouseholdMeasure(id, foodId, measure, own)` é uma medida guardada de um alimento; `own` diz se foi o usuário que a criou.
- Só alimentos em grama ou mililitro têm medidas. Um alimento em porção já é a sua própria medida.
- `Food` não muda. O caso de uso `FindMeasuresUseCase` devolve, de uma vez para vários alimentos, as medidas visíveis ao usuário: as semeadas e as que ele criou. O nome da medida é único por alimento para cada usuário, sem diferenciar maiúscula. Quando uma medida semeada depois repete o nome de uma que o usuário já tinha criado, vale a dele e a semeada não aparece para ele.
- A quantidade continua sendo `Quantity` na unidade do alimento. A medida vai ao lado, como rótulo com o próprio valor: uma cópia de `Measure`. O número de medidas é `quantity / amount` e pode ser fracionado (1,5 fatia).
- O snapshot existe para que mudar o peso de uma medida depois não altere planos nem dias já registrados, como os nutrientes na [ADR-003](003-nutrient-snapshot-on-log.md).

### Onde a medida fica

- **Plano**: `PlannedItem` e `PlannedAlternative` ganham uma medida opcional. Ao salvar, o serviço do plano confere que a medida existe para aquele alimento e guarda o snapshot.
- **Diário**: `DiaryEntry` ganha uma medida opcional. Ao preencher pelo plano, ela vem do item; ao trocar por uma substituição, vem da substituição; ao registrar ou editar, vem do que o usuário escolheu. Na edição, a medida acompanha a quantidade: mudar a quantidade sem mandar medida volta para a unidade do alimento, e mandar medida sem quantidade é recusado. Mudar só a refeição ou o "comido" mantém a medida. `Planned` guarda a medida planejada, para a tela dizer "planejado 3 fatias, comeu 2".
- Sem medida, tudo funciona como hoje, em gramas.

### Fonte das medidas

- **Semeadas**: um arquivo TSV versionado (`db/measures/household-measures.tsv`), carregado por migração repetível como o catálogo da [ADR-027](027-brand-food-catalog.md). Cada linha tem o alimento, a medida, o valor, o link da fonte e a data em que foi conferida. A primeira versão cobre os alimentos da dieta em uso. A fonte preferida é a Tabela de Medidas Referidas da POF 2008-2009 do IBGE; quando ela não tiver o alimento, vale o rótulo do fabricante.
- **Do usuário**: qualquer alimento em grama ou mililitro aceita uma medida criada pelo usuário, visível só para ele. Ele pode apagar as suas, nunca as semeadas. Apagar não muda planos nem dias, que guardam o snapshot e continuam editáveis com ele.

### API

- A resposta de alimento ganha `measures: [{id, name, pluralName, amount, own}]`.
- `GET /api/foods/{id}/measures` lista as medidas visíveis do alimento, para a tela montar o seletor de um item que já está no plano ou no diário. `POST /api/foods/{id}/measures` cria uma medida do usuário; `DELETE /api/foods/{id}/measures/{measureId}` apaga uma dele.
- Itens e substituições do plano, entradas do diário e o planejado ganham `measure: {name, pluralName, amount}` opcional na resposta. Os pedidos mandam o mesmo objeto, mas o servidor só usa o nome: procura a medida do alimento com esse nome e guarda o valor dela, não o que veio no pedido. A quantidade continua em `quantity`, na unidade do alimento, e o servidor recusa uma medida que o alimento não tem. A exceção é a medida que o item do plano ou a entrada do diário já guardava para aquele alimento: se o usuário apagou a medida, o nome dela continua aceito e vale a cópia guardada, para que editar outra parte do plano ou da entrada não falhe.
- `QuantityJson` não muda: a medida é um campo ao lado. Assim as três cópias da [ADR-010](010-shared-kernel-for-errors.md) continuam iguais.
- Mudança de contrato de `POST/PUT /api/plans`, `GET /api/plans/{id}`, das rotas do diário que devolvem entradas e de `POST/PATCH` de entrada, refletida em `docs/api/openapi.json`. Pedidos antigos, sem `measure`, continuam válidos.

### Arquivo de plano

- Itens e substituições do arquivo ([ADR-026](026-plan-export-and-import.md)) aceitam `measure: {name, pluralName, amount}` opcional. Na importação, se o alimento não tem uma medida com esse nome, ela é criada para o usuário com esse valor; se tem, vale a que existe. A exportação leva a medida de cada item.

### Tela

- No editor do plano e na edição de uma entrada do diário, a quantidade tem um seletor de medida ("g" e as medidas do alimento) e o número fica nessa medida. O stepper anda de uma em uma medida.
- A quantidade aparece como "3 fatias (75 g)". Sem medida, como hoje.
- Ao adicionar um alimento ao diário, colocar no plano ou trocar por um alimento da busca, quem tem "unidade", "fatia", "lata" ou "garrafa" começa nela, com 1 (havendo mais de uma, vale a primeira dessa ordem). Colheres e demais medidas começam em grama. O que já está no plano ou no diário mantém a quantidade guardada. A tela de adicionar também tem o seletor.
- Trocar de medida arredonda para um número inteiro, no mínimo 1, e a quantidade em grama acompanha: 100 g de ovo viram 2 unidades (90 g). O número fracionado continua aceito quando digitado. O arredondamento parte sempre do último valor digitado ou carregado, e voltar para a medida dele devolve o valor exato.
- Ao adicionar, editar e montar o plano, o peso fica ao lado do número de medidas ("= 45g"). Enter no formulário de medida nova cria a medida, sem salvar a tela de fora.
- Na ficha do alimento, o usuário vê as medidas e cria ou apaga as suas.

## Consequências

- Bom: o plano e o diário falam como a dieta impressa, e ajustar uma refeição não pede conta.
- Bom: a conta de nutrientes não muda, porque a quantidade continua na unidade do alimento.
- Bom: o usuário resolve sozinho a medida que faltar.
- Ruim: mexe em três módulos (alimentos, plano e diário), no frontend, em quatro tabelas e no contrato da API e do arquivo de plano.
- Ruim: medidas semeadas são médias; uma fatia de verdade varia. O valor aparece ao lado ("75 g") para o usuário saber o que está sendo contado.
- Ruim: a exportação da conta precisa levar as medidas do usuário e as dos itens; fica numa parte própria desta entrega.

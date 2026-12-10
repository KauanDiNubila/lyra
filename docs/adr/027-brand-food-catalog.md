# ADR-027: Catálogo de alimentos de marca

- **Data**: 2026-12-07
- **Status**: Proposta, altera a [ADR-006](006-food-data-sources.md) (itens de restaurante deixam de depender só do quick add) e a [ADR-026](026-plan-export-and-import.md) (novo tipo de alimento no arquivo de plano)
- **Decisores**: Kauan Di Nubila
- **Tags**: alimentos, dados, api

## Contexto e problema

A [ADR-006](006-food-data-sources.md) deixou os itens de restaurante para o quick add: o usuário digita nome, porção e macros a partir da tabela que o restaurante publica. Na prática, o mesmo Whopper é digitado de novo por cada pessoa, com erro de digitação e sem dizer de onde veio o número.

Além disso, ao montar a dieta de 2.700 kcal para importar, 12 dos alimentos não estavam na TACO. Os de marca (Rap10, pasta de amendoim Dr. Peanut, pastas da Growth, muçarela light) têm tabela publicada pelo fabricante, mas o Lyra só os acha pelo código de barras no Open Food Facts, que é colaborativo e nem sempre tem o produto.

As redes de fast food publicam tabelas nutricionais oficiais (site ou PDF) do cardápio brasileiro inteiro. Esses dados mudam pouco, são públicos e não têm API.

## Fatores de decisão

1. Digitar "whopper" e achar o item com os valores oficiais, sem montar nada.
2. Todo número rastreável até a fonte oficial, com a data em que foi conferido.
3. Mudança de dado revisada em pull request, como a TACO ([ADR-008](008-food-catalog-import-and-api.md)).
4. Um item que sai do cardápio não pode quebrar planos nem o diário que já o usam.
5. Nada de custo recorrente nem dependência de rede em tempo de uso.

## Opções consideradas

1. **Catálogo versionado no repositório**: arquivos TSV por marca, carregados no banco por migração.
2. **Tabela editável por uma tela de administrador**: muda sem deploy, mas exige papel de admin, tela e validação, e perde o histórico.
3. **Alimentos personalizados públicos**: qualidade imprevisível, dado de um usuário visível para outro e moderação.
4. **Raspar os sites das marcas em tempo de uso**: quebra quando o site muda e pode ferir os termos de uso.

## Decisão

Opção 1.

### Escopo

- Entram itens **com marca e tabela oficial brasileira**: o cardápio inteiro das redes que publicam a tabela, e produtos embalados cujo fabricante publica os valores.
- As primeiras redes são **Burger King** e **McDonald's**, com tudo o que as tabelas oficiais trazem (sanduíches, acompanhamentos, bebidas, sobremesas, café da manhã), Produtos embalados entram pela tabela que o fabricante publica ou pela foto do rótulo (item abaixo); os da dieta de 2.700 kcal (Rap10, Dr. Peanut, Growth) não têm tabela no site do fabricante e ficam como alimento personalizado até alguém trazer a foto do rótulo.
- Quando o fabricante não publica a tabela num site que se consiga ler, vale a **foto do rótulo** da embalagem, que é a tabela oficial exigida pela Anvisa. A fonte é a foto, nunca um valor digitado por outra pessoa. Ela fica no Open Food Facts (quem tira a foto envia para a página do produto), e o link da foto é o `source_url` da linha. A foto tem de mostrar a tabela inteira e legível, no formato da RDC 429/2020 (com a coluna de 100 g ou 100 ml); tabela borrada, cortada ou no formato anterior não entra.
- Os primeiros produtos embalados são **refrigerantes**: os da Coca-Cola Brasil pelas tabelas do site da marca (`coca-cola.tsv`) e os da Ambev pelas fotos dos rótulos (`ambev.tsv`), já que os sites da Ambev não deixam ler a tabela. A porção copiada é a da fonte (200 ml, 350 ml ou a coluna de 100 ml do rótulo); lata, garrafa e copo americano são medidas caseiras ([ADR-029](029-household-measures.md)) sobre essa porção.
- Preparos genéricos sem marca (tilápia grelhada, macarrão cozido) **não** entram: não têm fonte oficial de marca. Continuam como alimento personalizado até uma fonte genérica maior (por exemplo, a TBCA) ser decidida em outra ADR.

### Arquivos

Um TSV por marca em `backend/src/main/resources/db/catalog/`, por exemplo `burger-king.tsv` e `mcdonalds.tsv`, com as colunas:

| Coluna | Conteúdo |
|---|---|
| `slug` | identificador estável, minúsculo, com o prefixo da marca e no máximo 42 caracteres (o que cabe em `source_reference` depois de `catalog:`): `bk-whopper`, `mcd-big-mac` |
| `name` | nome como aparece no cardápio ou no rótulo, seguido da marca: `Whopper (Burger King)`. Quando o nome impresso não é o que se busca, o nome conhecido vai entre parênteses no lugar da marca: `Coca-Cola Sem Açúcar (Coca-Cola Zero)` |
| `reference_amount`, `reference_unit` | a porção da tabela: `1 PORTION` para um item de restaurante, o volume em `MILLILITER` para uma bebida servida em mais de um tamanho com a mesma tabela, a porção do rótulo (`GRAM` ou `MILLILITER`) para um produto embalado |
| `kcal`, `protein`, `carbohydrate`, `fat` | obrigatórios |
| `fiber`, `sodium` | vazios quando a tabela não traz |
| `discontinued` | `true` quando o item saiu do cardápio |
| `source_url` | link da tabela oficial |
| `checked_on` | data em que o valor foi conferido na fonte |

- A marca vai no nome para a busca achar "whopper", "whopper burger king" e para o diário mostrar de onde veio, sem coluna nova no banco.
- Quando a tabela informa o peso de um item de restaurante, ele entra no nome: `Whopper (Burger King, 325 g)`. A porção continua sendo 1 unidade. O site do McDonald's não publica o peso de forma confiável, então os nomes de lá não o trazem.
- `source_url` e `checked_on` ficam só no TSV: servem para quem revisa o dado, não para o app.
- Os valores são copiados da tabela como estão, sem arredondar nem recalcular. Um item cuja tabela está incompleta (sem calorias ou sem macros) ou claramente errada (falha na conferência abaixo) fica de fora até a marca corrigir; combos e caixas que somam outros itens também ficam de fora. Exceção: em refrigerante, suco e outra bebida sem leite, proteína e gordura vazias ou marcadas com `*` contam como 0, porque a tabela só deixa de preencher o que a bebida não tem.

Tamanho: as duas redes somam algumas centenas de linhas de texto, dezenas de KB. A TACO já tem 592 linhas. Não há impacto de espaço nem de busca.

### Banco de dados

- `FoodSource` ganha `CATALOG`. O check `food_source_check` passa a aceitar o valor novo; o dono continua existindo só nos alimentos personalizados.
- `source_reference` é `catalog:<slug>`, e o id é determinístico (`UUID` a partir de `catalog:<slug>`), como na TACO: todo ambiente tem os mesmos ids.
- `Food.reference` ([ADR-026](026-plan-export-and-import.md)) é o `slug`, sem o prefixo, que continua um detalhe do adaptador de persistência.
- Coluna nova `discontinued boolean not null default false` em `food`. A busca esconde os itens descontinuados; planos e diário que já os usam continuam funcionando.

### Carga

- Uma migração Java **repetível** do Flyway, `R__Sync_catalog_foods`, lê todos os TSV do diretório e faz upsert por `source_reference`. O checksum dela é calculado a partir do conteúdo dos arquivos, então ela roda de novo sempre que um TSV muda.
- Nada é apagado: as linhas de `food` são referenciadas por planos e pelo diário. Um item que some do cardápio continua no TSV com `discontinued = true`.
- Depois do upsert, a migração marca como descontinuado todo alimento do catálogo cujo `slug` não está mais em nenhum TSV. Um `slug` renomeado ou removido por engano sai da busca em vez de aparecer em dobro, e os planos que o usam continuam funcionando.
- Mudar o valor de um item não altera o diário antigo, que guarda a cópia dos nutrientes ([ADR-003](003-nutrient-snapshot-on-log.md)). Os planos apontam para o alimento pelo id, então passam a usar o valor novo.

### Conferência dos dados

Um teste lê todos os TSV e falha quando:

- falta uma coluna obrigatória, um número é negativo ou uma unidade é desconhecida;
- um `slug` se repete ou não começa pelo prefixo da marca do arquivo;
- as calorias se afastam da soma de 4 kcal/g de proteína e carboidrato e 9 kcal/g de gordura mais do que 20% do maior dos dois valores, com piso de 15 kcal para itens pequenos (molhos, bebidas zero, café), em que o arredondamento da tabela pesa mais que a porcentagem. Isso pega erro de transcrição (coluna trocada, vírgula no lugar errado). Uma linha que falha é conferida de novo na fonte antes de ser corrigida; o limite não é afrouxado para fazer o teste passar.

### Busca

Nada muda na regra da [ADR-008](008-food-catalog-import-and-api.md), a não ser esconder os itens descontinuados. A ordem continua: alimentos personalizados primeiro, depois nomes mais curtos.

### Arquivo de plano

O alimento do arquivo de plano ([ADR-026](026-plan-export-and-import.md)) ganha um quarto tipo, `catalog`:

```json
{ "catalog": "bk-whopper", "name": "Whopper (Burger King)" }
```

- Como em `taco` e `barcode`, o `name` é só para leitura humana.
- Na importação, um `slug` inexistente responde `400` dizendo qual é. Um item descontinuado é aceito.
- A exportação escreve `catalog` para os alimentos do catálogo.
- É uma mudança do contrato de `GET /api/plans/{id}/export` e `POST /api/plans/import`, refletida em `docs/api/openapi.json`. Os arquivos que já existem continuam válidos.

### Atualização

Quando uma rede publica uma tabela nova, o TSV da marca é refeito a partir dela num pull request próprio, com o link e a data novos. O diff mostra exatamente quais valores mudaram.

## Consequências

- Bom: itens de restaurante e de marca aparecem na busca com os valores oficiais, sem digitação.
- Bom: cada número tem fonte e data, e toda mudança passa por revisão.
- Bom: um item fora do cardápio some da busca sem quebrar planos nem diário.
- Bom: planos gerados fora do Lyra podem citar itens de marca pelo `slug`.
- Ruim: a coleta é manual (transcrever a tabela de cada rede) e o dado envelhece até alguém refazer o TSV.
- Ruim: corrigir um valor exige deploy.
- Ruim: o cardápio muda por região e por promoção; o catálogo segue só a tabela nacional publicada.
- Ruim: produtos embalados podem existir duas vezes, no catálogo e salvos do Open Food Facts por código de barras.

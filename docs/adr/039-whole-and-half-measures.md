# ADR-039: Medidas caseiras só em inteiros e meios

- **Data**: 2026-12-24
- **Status**: Proposta, altera a [ADR-029](029-household-measures.md) e a [ADR-033](033-default-measure-for-existing-plan-items.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: plano, diário, medidas, dados

## Contexto e problema

O plano guardava 100 g de ovo e a tela dividia pelo peso da unidade: "2,2 unidades". Ninguém come 2,2 ovos. A [ADR-033](033-default-measure-for-existing-plan-items.md) piorou isso ao colocar a medida em itens antigos sem mexer nas gramas.

O guia de porções da Secretaria da Saúde de São Paulo escreve as quantidades em medidas inteiras ou meias ("1 e 1/2 unidade", "1/2 unidade") e trata a caloria como valor médio da porção. A comida é que fica redonda, não a caloria.

## Opções consideradas

1. **Só medidas inteiras e meias, com as gramas calculadas a partir delas.**
2. **Arredondar só na tela.** Mostraria "2 unidades" e contaria 100 g.
3. **Avisar no plano e deixar o usuário corrigir.** Rejeitada pelo usuário: a quantidade quebrada não deve ser possível.

## Decisão

Opção 1.

- Uma quantidade com medida vale sempre um número inteiro ou meio de medidas, no mínimo meia. Vale para toda medida, do sistema ou do usuário.
- O servidor garante a regra ao criar, editar e importar um plano, e ao registrar ou editar uma entrada do diário: guarda o inteiro ou meio mais próximo da medida guardada e devolve esse valor. Não recusa o pedido, porque um arquivo de plano antigo ainda pode trazer 100 g de ovo.
- O número de medidas é contado com o peso que veio no pedido, e as gramas saem do peso guardado hoje. Se a fatia foi corrigida de 20 g para 25 g, 4 fatias continuam 4 e passam a valer 100 g. Por isso o diário passa a exigir o objeto `measure` completo, como o plano já exigia; o app sempre o envia assim.
- Zero continua valendo no diário, para pular um item do plano.
- Nas telas não dá para digitar um número quebrado: o campo recusa "2,2" e mantém o último valor válido. "+" e "−" andam de uma em uma medida. Um dia antigo com número quebrado abre no inteiro ou meio mais próximo e só muda se o usuário salvar.
- Sem medida nada muda: gramas e mililitros aceitam qualquer valor, e "g" continua no seletor para quem pesa a comida.
- **As calorias e os macros não são arredondados.** São calculados sobre as gramas exatas da medida. A tela continua mostrando uma casa decimal.
- Batata inglesa e batata-doce são pesadas: perdem a "unidade" e a "fatia" semeadas e começam em gramas, porque o tamanho varia demais. Quem quiser cria a própria medida. A `V20` tira a medida delas dos planos salvos e mantém as gramas originais.
- A migração `V20` ajusta uma vez os itens e as substituições que já têm medida nos planos salvos. Dias já registrados não mudam ([ADR-003](003-nutrient-snapshot-on-log.md)).

## Consequências

- Bom: o plano e o diário mostram quantidades que dá para servir.
- Bom: os campos da API não mudam; só um `measure` incompleto no diário passa a ser recusado com 400.
- Ruim: a quantidade devolvida pode ser diferente da enviada por um cliente que não siga a regra.
- Ruim: um quarto de medida não existe; quem precisar usa gramas.
- Ruim: a migração muda a quantidade, e por isso as calorias, de planos salvos, e não tem volta automática.
- Ruim: dias antigos ainda podem mostrar um número quebrado.

## Fora do escopo

- Sugerir a quantidade de uma substituição pelas calorias do item.

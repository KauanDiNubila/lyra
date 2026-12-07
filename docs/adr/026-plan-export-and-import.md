# ADR-026: Exportar e importar um plano

- **Data**: 2026-12-07
- **Status**: Proposta, complementa a [ADR-011](011-diet-plan-and-diary-from-plan.md) e a [ADR-025](025-plan-item-alternatives.md), alterada pela [ADR-027](027-brand-food-catalog.md) (tipo de alimento `catalog`)
- **Decisores**: Kauan Di Nubila
- **Tags**: plano, alimentos, api, dados

## Contexto e problema

O usuário quer duas coisas: guardar um plano completo num arquivo e trazê-lo de volta, e receber um plano montado fora do Lyra (por exemplo, gerado por um assistente a partir da dieta em PDF) e importá-lo na própria conta, sem montar item por item.

O `POST /api/plans` já cria um plano, mas referencia cada alimento pelo `id` do banco. Os ids dos alimentos da TACO são fixos (derivados do número TACO na migração `V2`), os produtos do Open Food Facts ganham um id aleatório quando são salvos, e os alimentos personalizados pertencem a uma conta. Um plano escrito fora do Lyra não conhece esses ids.

## Fatores de decisão

1. Um plano gerado fora do Lyra precisa apontar para os alimentos com o que uma pessoa ou um assistente consegue ler: o número da TACO, o código de barras, ou o próprio alimento.
2. Importar não deixa nada pela metade: ou o plano entra inteiro, ou nada muda.
3. Reaproveitar a criação de plano que já existe, com as mesmas regras.
4. Importar de novo um plano exportado da mesma conta não duplica os alimentos personalizados.

## Opções consideradas

1. **Só no frontend, com os ids do banco**: exportar baixa o plano com `foodId`, importar chama o `POST /api/plans`. Não serve para planos gerados fora, que não conhecem os ids, e não cria alimentos personalizados.
2. **Arquivo portátil, resolvido no backend**: cada alimento do arquivo diz de onde vem (TACO, código de barras ou personalizado), e o backend acha ou cria o alimento antes de criar o plano.

## Decisão

Opção 2.

### Formato do arquivo

```json
{
  "version": 1,
  "name": "Cutting",
  "targets": { "kcal": 2000, "protein": 140, "carbohydrate": 200, "fat": 60 },
  "meals": [
    {
      "name": "Almoço",
      "time": "12:30",
      "items": [
        {
          "food": { "taco": 3, "name": "Arroz, tipo 1, cozido" },
          "quantity": { "amount": 320, "unit": "GRAM" },
          "alternatives": [
            { "food": { "taco": 91, "name": "Batata, inglesa, cozida" }, "quantity": { "amount": 400, "unit": "GRAM" } }
          ]
        },
        {
          "food": {
            "name": "Whey da marca X",
            "referenceAmount": { "amount": 30, "unit": "GRAM" },
            "nutrients": { "kcal": 120, "protein": 24, "carbohydrate": 3, "fat": 1.5, "fiber": null, "sodium": 50 }
          },
          "quantity": { "amount": 30, "unit": "GRAM" },
          "alternatives": []
        }
      ]
    }
  ]
}
```

- `version` é obrigatório e hoje só vale `1`. Um formato novo ganha outro número.
- Cada `food` é de um tipo só:
  - `taco`: o número do alimento na TACO (a primeira coluna de `taco-foods.tsv`);
  - `barcode`: o código de barras de um produto, buscado como na busca por código (ADR-013), inclusive no Open Food Facts quando ainda não está salvo;
  - personalizado: `name`, `referenceAmount` e `nutrients`, os mesmos campos de `POST /api/foods`.
- Em `taco` e `barcode`, o `name` é só para leitura humana e a importação o ignora.
- `alternatives` pode faltar e vale como lista vazia, como no `POST /api/plans`.

### API

- `GET /api/plans/{id}/export` devolve o arquivo.
- `POST /api/plans/import` recebe o arquivo, cria o plano **desativado** e responde `201` com o plano, como o `POST /api/plans`.

### Importar

1. Resolve cada alimento diferente do arquivo uma vez só:
   - TACO: pelo número; se não existe, `400` dizendo qual número.
   - Código de barras: pela busca por código; produto inexistente vira `400` dizendo qual código. Falha do Open Food Facts continua `503`.
   - Personalizado: usa um alimento personalizado da conta com o mesmo nome (sem diferenciar maiúsculas), porção de referência e nutrientes; se não houver, cria um. A comparação é `Food.hasSameDataAs`, no domínio de `food`.
2. Cria o plano pelo `CreatePlanUseCase`, com as mesmas regras de sempre (unidade, substituições, limites).
3. Tudo roda numa transação: um erro em qualquer passo desfaz também os alimentos criados.

### Alimentos

- O domínio `Food` ganha `reference`: o número na TACO ou o código de barras, vazio nos personalizados. É o que o banco já guarda em `source_reference`, sem os prefixos `taco:` e `off:`, que continuam um detalhe do adaptador de persistência.
- O módulo `food` ganha os casos de uso `FindTacoFoodUseCase`, que acha um alimento da TACO pelo número, e `FindOrCreateCustomFoodUseCase`, que acha ou cria o alimento personalizado da conta.

## Consequências

- Bom: um plano gerado fora do Lyra entra com um toque, com as substituições.
- Bom: o arquivo se lê sem o banco: cada alimento vem com o nome.
- Bom: nada de esquema novo no banco.
- Ruim: o adaptador web do plano ganha uma cópia de `NutrientsJson`, pela mesma razão das cópias de `QuantityJson` (ADR-010).
- Ruim: para gerar um plano fora do Lyra é preciso consultar o `taco-foods.tsv` para achar os números.
- Ruim: importar um produto que ainda não está no banco chama o Open Food Facts dentro da transação, que fica aberta durante a chamada.

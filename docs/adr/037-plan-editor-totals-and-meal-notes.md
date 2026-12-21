# ADR-037: Soma e observações no editor de plano

- **Data**: 2026-12-21
- **Status**: Proposta, complementa a [ADR-011](011-diet-plan-and-diary-from-plan.md) e a [ADR-026](026-plan-export-and-import.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: plano, diário, api, dados

## Contexto e problema

Quem monta o plano para outra pessoa não via quanto as refeições já somavam, não tinha onde escrever uma orientação e não sabia o que faltava para salvar. A tela também ficava longa demais no celular.

## Decisão

### Soma enquanto monta

- `GET`, `POST` e `PUT` de plano passam a devolver, em cada item e substituição, `referenceAmount` e `nutrients` do alimento. São campos novos; nada muda nos que existiam.
- O `NutrientsJson` fica copiado nos adaptadores web de `food` e `plan`, pelo mesmo motivo do `QuantityJson` na [ADR-010](010-shared-kernel-for-errors.md).
- A soma é feita no frontend, só com o item principal (as substituições não entram).
- Uma resposta antiga guardada pelo service worker não tem esses campos; nesse caso a soma não aparece.

### Observações por refeição

- `planned_meal` ganha a coluna `notes`, de até 500 caracteres (migração V19).
- O campo `notes` entra no plano, na exportação da conta, no arquivo de exportação (a versão continua 1, porque é opcional) e nas refeições do diário.
- No diário, a observação vem do plano ativo, pela refeição de mesmo nome, como as metas. Não é copiada para o dia.

### Tela

- Refeições recolhidas ao editar um plano com mais de uma, com botões de subir e descer.
- Duplicar refeição e duplicar plano, sem rota nova.
- O que falta para salvar aparece no topo, um item por vez.
- Remover uma refeição com alimento pede confirmação.

## Consequências

- Bom: dá para fechar o plano olhando a meta, e o aluno lê a orientação na tela do dia.
- Ruim: mudar o texto muda o que aparece nos dias antigos, e renomear a refeição esconde a observação neles.
- Ruim: a resposta do plano fica maior.

## Fora do escopo

- Vínculo entre a conta da nutricionista e a do aluno: o plano continua indo por arquivo.
- Arrastar para reordenar e reordenar alimentos.

# ADR-018: Excluir um plano

- **Data**: 2026-11-30
- **Status**: Proposta
- **Decisores**: Kauan Di Nubila
- **Tags**: plano, api, dados

## Contexto e problema

A [ADR-011](011-diet-plan-and-diary-from-plan.md) deixou a exclusão de plano de fora da slice 4. Quem cria um plano de teste, ou troca de nutricionista, hoje só consegue ativar outro plano, e a lista de planos só cresce. Faltam as regras: quem pode ser excluído, o que acontece com o diário e como a exclusão convive com a ativação e a edição.

O que a ADR-011 e a [ADR-012](012-user-identity-and-data-ownership.md) já fixam e pesa aqui:

- O plano guarda só o `foodId` de cada item. Refeições e itens têm `on delete cascade` para o plano no banco.
- A entrada do diário **não aponta para o plano**: ela guarda uma cópia do que foi planejado (alimento, quantidade, macros e posição), pela [ADR-003](003-nutrient-snapshot-on-log.md). Excluir um plano não pode mudar nenhum dia já registrado.
- As metas de um dia vêm do plano **ativo de hoje**, inclusive nos dias antigos (consequência já aceita na ADR-011).
- Ativar e editar um plano são serializados por um lock advisory por usuário (`lockPlanChanges`).

## Decisão

### Rota

- `DELETE /api/plans/{id}` apaga o plano do usuário e responde `204`. Um plano que não existe, ou que é de outro usuário, responde `404` com Problem Details, como as outras rotas de plano. A consulta filtra por dono, então o id de um plano de outro usuário se comporta como um id inexistente.
- É uma rota nova no contrato (`docs/api/openapi.json`); nenhuma rota existente muda.

### Qualquer plano pode ser excluído, inclusive o ativo

- Não há regra especial para o plano ativo. Excluí-lo deixa o usuário **sem plano ativo**, o mesmo estado de quem ainda não ativou nenhum. Proibir a exclusão do ativo (`409`) obrigaria a ativar outro plano só para apagar um, e quem tem um plano só nunca conseguiria apagá-lo.
- O que muda ao excluir o plano ativo (um teste de ponta a ponta confere os três pontos):
  - Os dias já preenchidos continuam como estão: as entradas guardam o planejado (ADR-003).
  - Os dias novos deixam de ser preenchidos a partir do plano (`404` em `POST /api/diary/{date}/plan`, "sem plano ativo"), até outro plano ser ativado.
  - As metas aparecem sem valor em todos os dias, passados e futuros, até outro plano ser ativado, porque elas acompanham o plano ativo (ADR-011). A tela precisa confirmar a exclusão do plano ativo dizendo isso.

### Concorrência

- A exclusão toma o mesmo `lockPlanChanges` da ativação e da edição. Sem ele, uma ativação que lê o plano ativo, uma exclusão desse plano e a gravação obsoleta da ativação terminavam em erro `500` (`StaleObjectStateException`). Com o lock, a segunda operação espera e lê o estado já confirmado: ou a ativação termina antes e a exclusão apaga um plano já inativo, ou a exclusão termina antes e a ativação do outro plano segue sem erro.
- Dois testes cobrem isso, e cada um prova uma coisa:
  - **O lock é tomado.** Um teste segura o lock do plano numa transação, chama `DELETE` em outra thread e confere que a chamada fica esperando; ao liberar o lock, a exclusão termina com `204`. É determinístico: sem o lock no serviço, a chamada termina na hora e o teste falha sempre.
  - **O resultado da corrida.** Um teste com duas threads (exclusão do plano ativo contra ativação de outro plano, 15 rodadas) confere que sobra só o outro plano, ativo, e nenhum erro. Ele sozinho não garante o lock, porque a janela da corrida é pequena e ele passa mesmo sem o lock em boa parte das execuções. Fica como teste de regressão do resultado final.

### Banco

- Nenhuma migração: o `on delete cascade` de `planned_meal` e `planned_item` (V4) já apaga as refeições e os itens junto com o plano. A porta `PlanRepository` ganha `delete(user, id)`, que devolve se apagou, e a consulta é um `delete` por JPQL filtrado por usuário.

### Exportação e exclusão da conta

- Nada muda: a exportação lista os planos que existem, e apagar a conta já apaga os planos por cascata.

## Consequências

- Bom: dá para limpar planos de teste e apagar o único plano.
- Bom: o passado não muda, porque o diário não depende do plano.
- Bom: sem migração e sem mudança em rota existente.
- Ruim: excluir o plano ativo apaga as metas de todos os dias até outro plano ser ativado. A tela precisa avisar.
- Ruim: a exclusão é definitiva. Não há lixeira nem desfazer.

## Fora do escopo

- A tela de exclusão, que entra com a tela de planos do novo frontend ([ADR-017](017-frontend-rewrite-tailwind-shadcn-astro.md)).
- Guardar as metas de cada dia no próprio dia, o que tiraria o efeito sobre os dias antigos.
- Lixeira ou desfazer.

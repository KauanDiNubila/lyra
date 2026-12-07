# ADR-028: Período do plano

- **Data**: 2026-12-07
- **Status**: Proposta, altera a [ADR-011](011-diet-plan-and-diary-from-plan.md) (dias passados dentro do período se preenchem sozinhos)
- **Decisores**: Kauan Di Nubila
- **Tags**: plano, diário, domínio, dados, api

## Contexto e problema

A [ADR-011](011-diet-plan-and-diary-from-plan.md) preenche sozinho só o dia de hoje. Um dia passado vazio mostra o botão "Preencher com o plano", porque vazio quer dizer "nada registrado", não "segui o plano".

Na prática a nutricionista entrega planos com data: "Semana 3, de 07/12 a 13/12". Quem passa um ou dois dias sem abrir o app precisa voltar dia a dia e tocar no botão em cada um. O plano não sabe quando vale, então o app não tem como saber que aqueles dias pertencem a ele.

## Fatores de decisão

1. Um dia passado dentro do período do plano abre preenchido, sem ir e voltar.
2. O calendário não pode dizer que a dieta foi seguida num dia em que nada foi registrado.
3. O futuro continua sem preenchimento automático, pelo motivo da ADR-011: um dia preenchido não acompanha mudanças do plano.
4. Planos que já existem, sem período, continuam funcionando como hoje.

## Opções consideradas

1. **Período no plano**: data de início e data de fim opcional; dentro do período, dias passados se preenchem ao serem abertos.
2. **Planos em sequência**: o período mais um plano agendado que se ativa quando o anterior acaba.
3. **Preencher um intervalo de uma vez**: um botão que preenche de uma data a outra.

## Decisão

Opção 1. A opção 2 fica para quando planos semanais forem frequentes; ela parte desta. A opção 3 cria dias futuros presos ao plano de hoje, o problema que a ADR-011 evitou.

### Modelo

- `PlanPeriod(startsOn, endsOn)` no domínio do plano: `startsOn` obrigatório, `endsOn` opcional e nunca antes de `startsOn`. Sem `endsOn`, o período não tem fim.
- `DietPlan` tem um período opcional. Um plano sem período é o plano de antes desta ADR.
- `DietPlan.covers(date)` diz se o dia está no período; sem período, nenhum dia está.
- Banco: `diet_plan.starts_on` e `diet_plan.ends_on` (`date`, nulos), com check de que `ends_on` só existe com `starts_on` e não vem antes dele.

### Preenchimento

- `POST /api/diary/{date}/plan` ganha o parâmetro `inPeriodOnly` (padrão `false`). Com `true`, o dia só é preenchido se o plano ativo cobrir a data; fora do período, devolve o dia como está, vazio. A regra fica no backend, num lugar só.
- A tela, ao abrir um dia vazio:
  - **hoje**: preenche como antes, com ou sem período;
  - **passado**: chama o preenchimento com `inPeriodOnly=true` e `eaten=false`. Dentro do período, o dia abre com as refeições do plano, ainda não marcadas como comidas, então o calendário não mostra "dieta completa" sem que o usuário marque. Fora do período, continua o botão "Preencher com o plano", que marca como comido como antes;
  - **futuro**: nada muda.
- Só o plano ativo preenche. Trocar de plano não altera dias já preenchidos ([ADR-003](003-nutrient-snapshot-on-log.md)).

### API e tela

- `PlanRequest` e `PlanResponse` ganham `startsOn` e `endsOn` (datas ISO, opcionais). Mudança de contrato de `POST /api/plans`, `PUT /api/plans/{id}` e `GET /api/plans/{id}`, refletida em `docs/api/openapi.json`. Pedidos antigos, sem os campos, continuam válidos e criam plano sem período.
- O editor do plano ganha "Início" e "Fim (opcional)".
- O arquivo de plano ([ADR-026](026-plan-export-and-import.md)) não leva o período: é o conteúdo da dieta, e a data de uso é de quem importa.

## Consequências

- Bom: quem fica dias sem abrir o app encontra os dias do período preenchidos ao abri-los.
- Bom: o calendário continua honesto, porque o preenchimento automático do passado não marca nada como comido.
- Bom: planos sem período não mudam de comportamento.
- Ruim: abrir um dia passado vazio faz um `POST` a mais; sem plano ativo ele responde `404` e a tela mostra "Nenhum plano ativo" em vez do botão.
- Ruim: o fim do período só limita os dias passados; hoje continua sendo preenchido pelo plano ativo mesmo depois do fim, até outro plano ser ativado.

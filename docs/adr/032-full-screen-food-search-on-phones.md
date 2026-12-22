# ADR-032: Busca de alimento em tela cheia no celular

- **Data**: 2026-12-15
- **Status**: Proposta, complementa a [ADR-017](017-frontend-rewrite-tailwind-shadcn-astro.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: frontend, ux, mobile

## Contexto e problema

No celular, adicionar um alimento abria um bottom sheet com o campo de busca, e digitar nele era ruim. A altura do sheet mudava com o foco e com cada etapa da busca, e dependia de cálculos sobre o `visualViewport` para fugir do teclado do iPhone.

## Opções consideradas

1. **Busca em uma página própria no celular.**
2. **Manter o sheet com altura fixa**: menor, mas o campo continua dentro de um elemento fixo sobre o teclado.

## Decisão

Opção 1. "Adicionar" abre a rota `#hoje/adicionar`, sem a barra de navegação. A quantidade é pedida em um sheet curto sobre a página. "Trocar alimento" abre a rota `#hoje/trocar` do mesmo jeito e, depois da escolha, volta para o sheet da entrada com o alimento novo. No desktop o painel lateral continua como está.

## Consequências

- A página rola normalmente e não depende da altura do teclado.
- O voltar do aparelho sai da busca.
- Recarregar em `#hoje/trocar`, ou avançar até ela com o sheet da entrada fechado, volta para o dia, porque a entrada escolhida só existe em memória.
- O editor de plano (`MealEditor`) continua com a busca dentro do sheet até ganhar a mesma página.

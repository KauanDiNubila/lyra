# ADR-020: Gráfico de peso com o Evil Charts

- **Data**: 2026-11-30
- **Status**: Substituída pela [ADR-036](036-weight-calendar.md)
- **Decisores**: Kauan Di Nubila
- **Tags**: frontend, peso, dependências

## Contexto e problema

A [ADR-016](016-weight-log.md) registrou o peso por dia e deixou fora do escopo "a tela do peso, o gráfico e a média móvel". A tela do peso já existe; falta ver a tendência. O peso de um dia oscila com água e sal, então o que importa é a **média móvel**, não o ponto do dia.

O que pesa na escolha:

- O app segue a [ADR-017](017-frontend-rewrite-tailwind-shadcn-astro.md): componentes do shadcn, cores e raios só dos tokens, animações que respeitam `prefers-reduced-motion`, e o `motion` já aprovado.
- A identidade visual é neon (lime sobre preto e branco), e o autor quer um gráfico animado, no nível das bibliotecas de UI atuais.
- O app é um PWA e será empacotado no iPhone: o gráfico não pode pesar na abertura.

## Fatores de decisão

1. Gráfico de linha animado, bonito, que caiba na identidade neon.
2. Instalação pelo registry do shadcn e cores pelos tokens.
3. Respeito ao "reduzir movimento" do sistema.
4. Nada a mais no carregamento inicial do app.

## Opções consideradas

1. **Evil Charts** (MIT): componentes do registry do shadcn sobre o **Recharts**, com animação de revelar feita com `motion`, linhas com brilho, tooltip de vidro e seletor de período.
2. **Bklit UI** (MIT): componentes sobre o **visx** e `motion`; mais leve, porém o projeto mais novo.
3. **Charts oficiais do shadcn**: Recharts, com animação básica.
4. **SVG feito à mão**: sem dependência, com tooltip, toque e acessibilidade por nossa conta.

## Decisão

Opção 1, com o line chart do Evil Charts no estilo de **linha com brilho**.

- O gráfico mostra a **média móvel de 7 dias** como linha lime com brilho, e o peso de cada dia como uma linha fina na cor do texto secundário. O tooltip usa a variação de vidro.
- O período é escolhido por chips (30 dias, 90 dias, tudo), que funcionam melhor no toque do que o seletor de arrastar.
- Entra a dependência **`recharts`**, que o Evil Charts exige. O `motion` já estava aprovado na ADR-017.
- O código vem do registry pelo CLI do shadcn (`npx shadcn@latest add @evilcharts/recharts-line-chart`) e fica no projeto, como os componentes do shadcn. Os comentários do código copiado são removidos, pela regra do projeto de não ter comentários.
- As cores vão no `config` como variáveis dos tokens (`var(--accent)`, `var(--muted-foreground)`), nunca em hex. O Evil Charts gera variáveis CSS com escopo `.dark`, o mesmo seletor do nosso tema.
- O gráfico é carregado **só quando a aba Peso abre** (`React.lazy`), para o Recharts não entrar no carregamento inicial.
- A média usa o **mesmo lime nos dois temas**, por decisão do autor, para o gráfico ter a mesma cara no claro e no escuro. No tema claro, o lime sobre o branco fica em cerca de 1,2:1, abaixo dos 3:1 que a WCAG pede para elementos gráficos (1.4.11). Foram testadas e descartadas duas alternativas: um verde-lima escurecido (3,7:1, mas com outra cor) e o lime com um contorno escuro por baixo (passa no contraste, mas ficou pesado). O peso do dia continua na cor do texto secundário, legível nos dois temas. **Limite:** vale até a revisão de acessibilidade do app; nela, a linha do claro volta a ser avaliada.
- O gráfico não marca cada dia com uma bolinha, em nenhum período: em 90 dias os pontos encostariam uns nos outros no celular, e uma regra diferente por período ficaria incoerente. As bolinhas só aparecem no dia apontado, nas duas linhas, ao tocar ou passar o mouse.
- A média móvel é calculada no frontend, por dia do calendário: a média dos pesos registrados nos 7 dias que terminam naquele dia. Não muda o backend nem o contrato.

## Consequências

- Bom: um gráfico animado e com a cara do app, sem escrever um motor de gráfico.
- Bom: a animação de revelar já cai para "nenhuma" com o "reduzir movimento".
- Bom: backend e contrato intactos.
- Ruim: o Recharts é a opção mais pesada entre as pesquisadas. O carregamento sob demanda limita o custo à aba Peso.
- Ruim: no tema claro, a linha da média fica abaixo do contraste recomendado, com risco de sumir sob sol forte ou em telas de pouco brilho (decisão registrada acima, com limite).
- Ruim: o código copiado do registry é nosso a partir de agora. Uma atualização do Evil Charts não chega sozinha, e reaplicar o CLI traria os comentários de volta.
- Neutro: o chunk do gráfico entra no precache do service worker, como os outros chunks do app.

## Fora do escopo

- Meta de peso e projeção (a ADR-016 deixa metas de peso fora).
- Outras unidades e medidas do corpo.

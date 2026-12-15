<h1 align="center">
  <img src="frontend/public/lyra.svg" width="72" alt=""><br>
  Lyra
</h1>

<p align="center"><strong>O plano é o padrão. O diário registra o que mudou.</strong></p>

<p align="center">O diário alimentar para quem segue o plano de um nutricionista.</p>

<p align="center"><a href="https://lyra.astra-app.dev"><strong>Conheça o Lyra</strong></a></p>

<p align="center">
  <img src="docs/readme/hoje.png" width="250" alt="O dia preenchido com o plano, com as refeições marcadas e os totais">
  <img src="docs/readme/troca.png" width="250" alt="Um item do plano com as substituições já calculadas">
  <img src="docs/readme/resumo.png" width="250" alt="O resumo da semana, com a média por dia e as calorias em um gráfico">
</p>

Quem segue um plano come quase a mesma coisa todo dia. Em vez de começar em branco e buscar "arroz" de novo, o dia já abre preenchido, e você anota só a diferença.

## O que ele faz

- **O dia nasce pronto.** Cadastre refeições, quantidades e metas uma vez. Comeu o previsto, é só marcar.
- **Troca sem conta.** Cada item pode ter substituições calculadas, como arroz ou batata.
- **Medidas de cozinha.** Fatias, colheres e unidades, com a conta feita em gramas.
- **Qualquer comida.** A tabela TACO com nomes fáceis de ler, produtos por código de barras, marcas conhecidas e os seus próprios alimentos.
- **Semana e mês.** Calorias por dia, média, comparação com o plano e o peso corporal ao longo do tempo.
- **No celular.** Instala pela tela de início e, sem conexão, ainda mostra o dia e deixa marcar o que você comeu.

Seus dados são seus: cada conta é isolada, e você exporta ou apaga tudo quando quiser.

## Arquitetura hexagonal

O back-end é um monólito modular em Java 25 e Spring Boot, com cinco módulos (`food`, `plan`, `diary`, `weight` e `identity`), cada um em arquitetura hexagonal:

```
domain/                 Java puro, sem Spring e sem JPA
application/port/in/    casos de uso
application/port/out/   o que a aplicação precisa de fora
application/service/    implementação dos casos de uso
adapter/in/web/         controllers
adapter/out/            banco de dados e APIs externas
```

As regras não dependem de disciplina: um teste de arquitetura quebra o build se o domínio importar um framework ou se um módulo acessar outro sem passar pelas portas de entrada ou pelo domínio.

- Cobertura mínima de 90% no domínio e na aplicação.
- Testes de persistência com PostgreSQL real (Testcontainers) e APIs externas simuladas com WireMock.
- Teste de contrato que falha quando a API se afasta do [OpenAPI](docs/api/openapi.json) versionado.
- Front-end em React, Tailwind CSS e shadcn/ui, como PWA, e landing page em Astro.

## Decisões

Cada decisão estrutural está registrada em [docs/adr](docs/adr/). Três exemplos:

| Problema | Escolha |
|---|---|
| Editar um alimento mudaria os totais de dias passados | O diário [guarda uma cópia dos nutrientes](docs/adr/003-nutrient-snapshot-on-log.md) no registro |
| Internet ruim na hora de marcar uma refeição | [Fila offline](docs/adr/024-offline-cache-and-sync.md) só com escritas que podem ser repetidas sem efeito duplo |
| Ninguém informa a comida em gramas | [Medidas caseiras](docs/adr/029-household-measures.md) sobre a mesma conta em gramas |

## Como rodar

Precisa de Java 25, Node e Docker.

```bash
cd backend && ./mvnw verify
cd frontend && npm install && npm run dev
```

Com o front-end rodando, `http://localhost:5173/app/?mock` abre o app com dados de demonstração, sem back-end.

## Fontes dos dados

- **TACO**, Tabela Brasileira de Composição de Alimentos, 4. ed., NEPA/Unicamp, 2011.
- **Open Food Facts**, sob a licença ODbL.

Criado por Kauan Di Nubila.

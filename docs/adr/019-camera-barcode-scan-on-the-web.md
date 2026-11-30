# ADR-019: Leitura do código de barras pela câmera na web

- **Data**: 2026-11-30
- **Status**: Proposta
- **Decisores**: Kauan Di Nubila
- **Tags**: frontend, alimentos, código de barras, dependências
- **Altera**: [ADR-014](014-iphone-app-login-scan-and-distribution.md), seção "O escaneamento é uma capacidade do cliente"

## Contexto e problema

A [ADR-014](014-iphone-app-login-scan-and-distribution.md) decidiu que, na web, o código de barras é **digitado**, e que a leitura pela câmera entra com o app nativo (o candidato é o plugin `@capacitor-mlkit/barcode-scanning`). O app para iPhone ainda não existe, e o autor vai usar o Lyra pelo Safari do iPhone até lá. Digitar 13 dígitos de uma embalagem a cada refeição é lento e erra fácil, e o escaneamento é um diferencial do produto (ADR-014).

O que pesa na escolha:

- O Safari, no iPhone e no Mac, **não tem** a Barcode Detection API (`BarcodeDetector`). O Chrome tem no Android e no macOS, mas não no Windows. Usar só a API do navegador não serve no aparelho do autor.
- A câmera só abre em contexto seguro: HTTPS, ou `localhost`.
- O que vai ao backend continua sendo só o texto do código, na rota da [ADR-013](013-open-food-facts-barcode-lookup.md).

## Fatores de decisão

1. Funcionar no Safari do iPhone, que é onde o autor usa o app.
2. Não mudar o backend nem o contrato da API.
3. Trocar pela leitura nativa no app Capacitor sem refazer a tela.
4. Não depender de um servidor de terceiros em tempo de execução.
5. Não pesar no carregamento de quem nunca abre a câmera.

## Opções consideradas

1. **Manter a ADR-014**: digitar na web, câmera só no app nativo.
2. **Só a `BarcodeDetector` nativa do navegador**, sem dependência.
3. **O pacote `barcode-detector`** (MIT), que implementa a mesma interface da Barcode Detection API em cima do ZXing-C++ compilado para WebAssembly (`zxing-wasm`).

## Decisão

Opção 3.

- O frontend ganha as dependências `barcode-detector` e `zxing-wasm`, com a versão exata (a mesma do `zxing-wasm` que o `barcode-detector` usa). O `zxing-wasm` entra declarado porque o app importa dele o arquivo `.wasm`.
- O `.wasm` é **servido pelo próprio app**: o Vite o publica junto com o build (`import ... from 'zxing-wasm/reader/zxing_reader.wasm?url'`), e o leitor é configurado com `prepareZXingModule` para buscá-lo ali. Por padrão a biblioteca baixaria o arquivo do jsDelivr, o que traria um terceiro para o caminho e quebraria sem internet.
- A biblioteca e o `.wasm` (cerca de 1 MB) são carregados **só quando a câmera abre**, por `import()` dinâmico. O carregamento inicial do app não muda.
- O leitor fica atrás de uma interface própria, `BarcodeScanner` (`detect(video) → código ou nada`), como a ADR-014 já previa. A tela não conhece a biblioteca. No app Capacitor, troca-se só a implementação pelo ML Kit.
- A leitura só aceita códigos de 8 a 14 dígitos (a mesma regra da ADR-013) e para no primeiro código válido.
- Digitar continua disponível: quando a câmera é negada, não existe ou o navegador não a abre, a tela explica e o campo de texto segue funcionando.

## Consequências

- Bom: o autor escaneia no Safari do iPhone antes do app existir.
- Bom: o backend e o contrato não mudam.
- Bom: a troca para a leitura nativa fica restrita à implementação de `BarcodeScanner`.
- Ruim: duas dependências de produção novas no frontend e um `.wasm` de cerca de 1 MB, baixado na primeira leitura.
- Ruim: a câmera exige HTTPS. Para testar no iPhone pela rede local, o servidor de desenvolvimento precisa de HTTPS. Em produção, a ADR-015 (hospedagem, ainda na branch `docs/adr-015-hosting`) prevê HTTPS.
- Ruim: os testes automatizados não usam uma câmera de verdade. Eles trocam a câmera e o leitor por versões falsas, e a leitura real só se confere no aparelho.
- Neutro: o `.wasm` não entra no precache do service worker. O uso offline é a slice 8 e decide isso.

## Fora do escopo

- A leitura nativa no app Capacitor (continua na ADR-014).
- Lanterna, troca de câmera e zoom.
- Leitura de QR Code: o formato existe na biblioteca, mas o Lyra só procura códigos de produto.

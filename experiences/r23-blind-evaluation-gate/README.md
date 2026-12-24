# EMOTION R23 — protocolo de avaliação cega por origem (candidata experimental)

Base R22 pública: `fc41b27905330740866b8272ce70dca4ad3c4107`. Esta bancada adiciona um contrato **sem detector**, sem dados privados, sem instalar ou alterar código principal. Resolve o próximo gargalo verificável após R22: impedir que o feedback editorial ou a hipótese em análise reescrevam a referência independente e sejam contabilizados como melhora do reconhecimento.

## Fluxo do gate

1. O analista declara uma referência ficcional autorizada e independente, congela rótulos, origem (SHA-256 e grupo declarado do vídeo original), instantes, divisão desenvolvimento/reserva e critérios numéricos/denominadores mínimos. O protocolo calcula digest SHA-256 de uma representação normalizada. Uma mesma origem ou SHA não pode cruzar as partições; grupo de origem evita reusar uma codificação diferente do mesmo vídeo quando corretamente declarado. A independência e o grupo são declarações do responsável, **não atestados pela máquina**.
2. Apenas rótulos do desenvolvimento são disponibilizados antes do lacre da hipótese. Congela-se identificador, digest declarado de modelo, implementação, parâmetros e referência; somente então o gate devolve solicitações da reserva sem rótulos (ID/SHA/tempo). Os digests declarados não atestam a execução do preditor. Não há acesso de volta ao desenvolvimento após lacre nesta sessão.
3. Previsões são lacradas uma única vez, com SHA da hipótese, correspondência exata de linhas e identidade/orientação explícitas. Uma proposta geométrica não é identidade positiva; não há orientação se a identidade predita não for positiva. Nenhum alvo ocular é permitido.
4. A avaliação única devolve matriz de confusão, cobertura, acerto inclusive abstenções, acurácia condicional (indefinida sem predição), taxa de falsa presença/afirmação ambígua, orientação e critérios previamente congelados. Denominadores vazios/sem controles mínimos não aprovam. Correções/feedback R22 permanecem externos ao protocolo; não são aceitos como ground truth nem dados de treino.
5. Recibo fechado e readback sem recontagem. Uma próxima rodada é derivada mediante o histórico de fontes expostas: reserva nova não pode repetir SHA ou grupo já exposto (dev ou reserva). A API é estado em memória; eventual persistência durável exige integrar e preservar o ledger de exposição entre processos. Abrir uma sessão independente omitindo histórico não é detectável; revisões e auditoria do protocolo continuam necessárias.

## Validação alcançada

- **18/18** casos dirigidos: origem/partição duplicada (incluindo recodificação por grupo), fonte/tempo/ID, declaração explícita, imutabilidade, hipótese/lacre/replay, remoção de acesso aos rótulos da reserva, denominadores, proposta R21 sem identidade/direção, falso positivo/ambiguidade e reuso proibido da exposição.
- **32/32** novos cenários sintéticos de contrato (427 linhas na reserva). Predições artificiais e métricas calculadas por referência independente de contagem; todas as 32 baterias adversas falham corretamente o critério declarado. O controle dirigido positivo perfeito passa o critério sem promover/homologar. Após reconexão do servidor, **8/8** novos controles positivos (128 linhas), quatro perfeitos e quatro no limite exato de 75% de cobertura de orientação, também passaram o critério sem promoção. Total: 40/40 cenários sintéticos, 555 linhas; os primeiros 32 não foram repetidos.
- Node v24.24.0 na nuvem, módulo exato em memória via data URL (ambiente somente leitura). Repetição: `node test-r23.mjs` e `node test-r23-positive.mjs`.

Não significa que EMOTION reconhece Bimo, direção, emoção ou personalidade. O teste sintético verifica o gate, não desempenho de visão computacional. Para prova real: fonte autorizada inédita, anotadores independentes antes de resultados, divisão por origem, preditor com hashes, e critérios fixados. Nenhum áudio, mídia externa ou arquivo privado acessado.

## R22: tentativa de navegador e insumos

O Chromium/Playwright local continua sem executável real (wrapper existente, binário ausente). Foi iniciado um servidor de prova efêmero com o código R22 exato em memória, mas o navegador cloud retornou `ERR_CONNECTION_REFUSED` e não permitiu controlar a página de erro. Servidor encerrado. Não há nova homologação gráfica; os 8 testes DOM da R22 não são browser real. Não se instalou browser novo nem se tocou o PC.

As fontes disponíveis na nuvem/Library para EMOTION são relatórios, artefatos e provas privadas da rodada R21 (69 instantes já processados), sem nova sequência de vídeo acessível pela pesquisa de metadados. Não se reutilizaram esses instantes nem se inventou anotação. Faltam nova mídia local autorizada de origem inédita, referência anterior ao preditor e integração de UI/navegador funcional. Nenhuma promoção, treino, instalação ou alteração de main.

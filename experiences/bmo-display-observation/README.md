# Observação técnica de visor fictício — candidata R3

Método local de estudo de geometria de um personagem animado de visor digital, com confirmação explícita de escopo. Não é reconhecimento de emoções humanas, identificação, clonagem de voz, treinamento de modelo emocional ou homologação de mimetismo. Não inclui imagem, áudio, vídeo, transcrição, caminhos, hashes ou timestamps do acervo de referência.

## Experimento local (23/12/2026)

- 8 MP4 (1 duplicata detectada por hash), 7 vídeos únicos, 1 MP3. Todos os 8 conteúdos únicos mantiveram hash de origem durante o processamento.
- 855 amostras de vídeo a 1 Hz, 267 candidatos de visor, 588 abstenções; 123 candidatos com as três regiões geométricas propostas. 631 componentes sugeridos e 170 abstenções.
- 925 medidas RMS de 1 segundo (somente amplitude, não identidade/voz); nenhuma forma de onda salva.
- Motor RIPVision real com threshold 45/minArea 4; referência comparada com o melhor IoU entre todas as regiões, baseline favorecido. 9 quadros claros anotados e 3 negativos: 1/9 baseline, 8/9 candidato IoU>=0,5, zero aceites dos três negativos. Conjunto exploratório ajustado.
- Conjunto adicional fixado depois do ajuste: 6 visores visíveis, 6 casos sem visor claro (ausente, texto oclusivo, diminuto, costas, holograma). 0/6 baseline vs 3/6 candidato IoU>=0,5; 0/6 aceites nos negativos. Não é grande benchmark independente; faltam visores pequenos, escuros, rachados e validação de perspectiva/oclusão.
- RIPTracking.associate real aplicado a 152 pares consecutivos com sobreposição de visor; 268 associações de mesmo papel geométrico, 201 entradas/saídas sem correspondência. Cor constante é apenas sentinela de papel, não medida; não é identidade, inferência de emoção nem movimentação física. O deslocamento de tela pode ser movimento da câmera.
- 267 cartões renderizados em revisão HTML privada; filtro por clipe, persistência local de uma decisão sintética e exportação somente JSON verificados via Electron isolado, sem rede. Nenhuma decisão humana confirmada nem treinamento promovido.
- Registro external-verified no histórico de projetos RIP real via IPC/preload/renderer candidato, perfil separado, deduplicado, 3 casos antigos preservados, execução do programa pelo RIP permanece pendente. Nunca afirmar geração autônoma.

## Implementação

detector.py é módulo candidato local Python + OpenCV/Numpy; entrada de imagem BGR limitada a 512 px, opt-in e escopo fictício, limiar e abstenção. Não recebe mídia arbitrária por padrão. Rode python -m unittest -v test_detector nesta pasta (fixtures inteiramente próprias, 5/5). O aplicativo mantém a rota 20 anterior e acrescenta link opcional para fictional-display-review.html. O importador JSON valida escopo, origem, caixas normalizadas, deduplicação, limites e decisão humana confirmada; mantém somente candidatos em memória, não ativa modelo, não sincroniza/reexporta referência. 4 testes dedicados e 74/74 na suíte Node acumulada. Em Electron isolado fizemos 5 verificações reais de navegação/importação usando JSON sintético e loopback: link, recusa sem confirmação, candidato válido, não aplicação e ausência de treinamento automático. A instalação atual e main estão preservadas.

## Próximos passos

Mais anotação privada e validação em grupos de cenas distintos, lidar com visores pequenos/escuros/oclusão, pose e homografia; não retunar holdout e declarar resultado independente. Revisar propostas explícitas antes de aprender; expressões como ritmo de abertura dos olhos e boca são medidas de exibição e não estado mental. Não sugerir reprodução de voz ou identidade.

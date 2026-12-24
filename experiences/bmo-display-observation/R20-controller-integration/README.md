# R20 — pré-localização opcional no painel manual, candidato experimental

R20 conecta o R19 de laboratório ao caminho de fonte atual no painel `app/manual-annotations-ui-r15.mjs` já chamado pelo scanner R5. As fontes comprovadas do R18 (reprovado sozinho) e do R19 (guardião aprovado exclusivamente no novo holdout sintético) são copiadas byte a byte para `app/` para resolver os imports do aplicativo. Experimentos R18/R19, módulo R17, scanner R5 e sessão manual originais não são substituídos. A modificação ao painel é aditiva em branch candidato, não main ou versão instalada.

## Fluxo

1. Abrir a área de regiões manuais, fonte autorizada pausada, origem local conferida e declarar que contém somente robô LCD genérico sintético/autoral. Não é autorização para vídeo de Bimo, humanoide real ou outro material não homologado.
2. **Sugerir corpo/visor**: chama R19, apresenta apenas proposta branca no quadro atual ou abstenção. Não altera as cores originais, não salva, não cria persona e não grava anotação.
3. **Confirmar âncora volátil**: valida de novo a mesma sessão, geração, hash da origem, tempo exato, conjunto de anotações e SHA-256 do quadro RGBA. O R19 revalida a proposta; o R17 nativo cria a âncora em memória. Só então callback síncrono instala `assistAnchor/Prev/Time` existente, não `session.set` ou `persist`. O operador pode usar o rastreio manual já existente e a confirmação posterior própria dele, independente da proposta R20.
4. **Cancelar proposta**: descarta rascunho/pedido pendente. Depois de ancorar, usar o botão R17 existente Parar/reancorar para limpar a âncora. Troca de fonte, consentimento, seek/play, edição manual, importação, fechamento do painel invalidam a proposta. Uma fonte nova exige nova declaração. Não substituir caixas corpo/visor já anotadas nem âncora anterior ativa. Se houver um erro, voltar às ferramentas manuais.

O controlador guarda apenas identificação e digest temporários, caixas propostas e referência da sessão. Captura RGBA temporária de no máximo 320×320, sem envio ou armazenamento de pixels. Nenhuma inferência de identidade, emoção, personalidade, voz, firmware ou controle de robô. 
   
## Evidência e reproduzir

27/27 verificações reais do controlador em 0,528463 s (Node v24.24.0, nuvem). Fixtures RGBA próprias novas, não os holdouts R18/R19. Sessão nativa `AnnotationSession` preservada; confirmação explícita chama `makePatternAnchor` e `suggestPattern` nativa R17 aceitou quadro novo deslocado 3px. Cancelamento, troca de origem/tempo/consentimento/de declaração, URL/readiness/fechamento, bytes alterados no mesmo tempo, edição manual, desfazer/refazer, corrida assíncrona de digest, corrida de confirmação, concorrente LCD e sessão substituída recusados. Proposta retornada é cópia, não muta o controlador. O arquivo `proof-r20.json` contém checks e hashes das fontes reais. 

Para repetir em checkout candidato novo, copiar o teste exato `test-r20.mjs` desta pasta para a raiz e rodar `node test-r20.mjs` a partir da raiz. Não sobrescreve o recibo existente. Sem dependências externas. Fonte R18/R19 idêntica aos hashes originais. A revisão do diff e `node --check` do painel/controlador confirmam ligação de fonte e sintaxe, mas **não equivalem a interação GUI**.

Chromium executável indisponível na nuvem. Não houve execução visual do painel, browser, vídeo real, instalação, promoção ou homologação 35 telas; este é um candidato de integração de fonte e fluxo nativo, condicionado a validação visual futura. R17/18/19 continuam historicamente preservados. Não confundir 27 checks do controlador com testes de detector real.

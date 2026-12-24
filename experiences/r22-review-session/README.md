# EMOTION R22 — sessão de revisão por quadro (candidata pública, não homologada)

Base: variante pública sanitizada R21 (`46235d69344cfe48cbd9e70a2577b4e3665c54f4`). Este experimento é **aditivo e isolado** em `experiences/r22-review-session/`. Não altera código principal, dados, rotas existentes, pesos, instalação ou fontes privadas. O módulo R21 público e a UI R21 original estão copiados exatamente como controle.

## Problema reproduzido

Na UI pública R21, a leitura assíncrona `await file.text()` pode concluir após a troca do arquivo. Embora o evento de mudança limpe a tela, a promessa antiga reinsere o recibo anterior e permite gerar/exportar um rascunho. O teste DOM invocou *os handlers reais* da R21 e reproduziu o bug (uma presença antiga após nova fonte selecionada, com exportação habilitada). R21 também aceita orientação em referência ausente e olhar fechado em identidade ambígua; ambos foram reproduzidos por validação direta.

## O que muda no candidato

- Sessão em memória com época, identidade do objeto File e digest SHA-256 do JSON. Mudança de fonte ou consentimento cancela leituras pendentes; exporta somente rascunho atual.
- Feedback explícito por linha: confirmar referência original, rejeitar, indeterminado ou propor correção. Prévia e confirmação separadas. Cada registro contém SHA da origem e do recibo, instante, sequência e vínculo à revisão anterior. Estado e arquivos não são gravados automaticamente; exportação JSON privada é ação local.
- Alterar linha/formulário invalida a prévia. Repetir revisão idêntica não conta nova experiência. As correções são uma fila editorial que exige anotação independente; **não reescrevem o ground truth, não entram no rascunho aprovado nem se convertem em treino.**
- Rascunho editorial só usa referências independentes **presentes e individualmente confirmadas**. O modo automático continua em abstenção. Métricas da comparação original são independentes do feedback e preservadas integralmente.
- Matriz de propostas/abstenções separada por presente, ausente e ambíguo. Orientação tem denominador explícito de referências conhecidas e cobertura 0 quando há referências conhecidas, sem previsão automática; acurácia `null`. Sem alvo ocular e sem atribuição de identidade, emoção interna ou personalidade automática.
- Nenhuma aplicação, promoção ou aprendizagem automática. Não modifica banco, sessões/experiência instalada, ou autorização de acesso a vídeos.

## Evidência, execução e limites

- **20/20** casos dirigidos de integridade, consentimento, corridas, revisão/recibos e abstenção.
- **36/36** lotes determinísticos novos em relação à R21 (666 registros abstratos, quatro famílias, 1–36 por lote), comparação independente dos denominadores e contagens, sem vídeo e sem detector. O conjunto sintético foi definido antes da primeira execução e reexecutado como regressão após ajuste da invalidação de prévia; **não** foi contado duas vezes, nem é reserva de reconhecimento real.
- **8/8** verificações de eventos reais da UI em fixture DOM Node, incluindo reprodução comparativa do bug na UI R21, troca de fonte, confirmação por quadro, formulário, revogação e separação de correções.
- Node v24.24.0 na nuvem, em memória; fonte exata dos módulos com import relativo resolvido por data URL equivalente. `proof-r22.json` registra resultados. Browser real **não executado**: inicialmente EROFS ao criar perfil temporário, e tentativa isolada autorizada falhou porque o wrapper Chromium não encontrou seu executável (127). O teste browser foi preparado para repetir em ambiente com Chromium funcional, não é aprovação visual.

No diretório deste experimento: `node test-r22.mjs`, `node test-r22-ui.mjs`. Para a nova tentativa de browser com Playwright/Chromium válidos: `node test-r22-browser.cjs` (opcional `PLAYWRIGHT_CHROMIUM_EXECUTABLE` aponta para binário instalado; servidor local efêmero e apenas dados sintéticos). Abra `source/persona-r22.html` via servidor local autorizado para avaliação visual. Não há integração com a instalação, com o scanner produtivo nem homologação das 35 telas.

A auditoria privada anterior R21 continua reprovada para identificação, orientação/olhar, ML e persona autônoma; este trabalho apenas melhora o contrato editorial da variante pública. Próxima etapa: navegador real, comparação de nova sequência local autorizada com anotação independente fechada antes das previsões e integração da fila sob revisão. Sem consultar Boo ou inventar fontes.

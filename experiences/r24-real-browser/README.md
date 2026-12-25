# EMOTION R24 — prova de navegador real da revisão de evidências

Candidata pública aditiva, sem alteração do código funcional R22/R23, main, instalação ou dados. Base R22 `fc41b27905330740866b8272ce70dca4ad3c4107`, R23 `c1d2b3b68dbfaaa26905665b13e2880d7c447f13`. R23 continua um gate cego de contrato; não foi reexecutado.

## Resultado empiricamente verificado

[CI Windows](https://github.com/douglascorreacavasso/EMOTION/actions/runs/51766583523) — job `160033868949`, commit `5031ee8ec2cb9d89dc4531578d73bafcc2332754`, Windows Server 2022, Edge real `159.0.4402.55`, Node `22.24.0`, Playwright Core `1.51.1`. Dez blobs exatos de fonte/harness conferidos. Servidor HTTP loopback, nenhum acesso aos vídeos particulares, sem usar o computador físico; 9 solicitações locais e zero solicitações externas/erros de script do navegador.

**16/16 verificações**: uma contraprova R21 que reproduziu a falha conhecida e 15 verificações da UI candidata R22/navegador. O teste exercita o HTML e os módulos originais de ambas as versões, real File input, eventos de clique/seleção/checkbox, espera controlada apenas sobre a promessa File.text e download nativo de Blob. Não é uma fixture DOM.

- R21: a conclusão antiga substitui o recibo novo e habilita exportação antiga, reprodução positiva da falha.
- R22: corrida após troca de fonte ou revogação bloqueada, apenas referência atual; denominador de orientação preservado sem previsão automática, sem acurácia inventada.
- Confirmação explícita por quadro; mudança de linha/campo invalida pendência e rascunho.
- Correção editorial não reescreve a referência nem entra na proposta; aceitar outra linha não importa a correção.
- Exportação JSON nativa com download e leitura do arquivo, igualdade byte-semântica com rascunho e digest SHA-256 do recibo atual.
- Revogar e trocar fonte limpam estado, histórico e exportação anterior.

Sem patch adicional: os testes reais passaram no R22 exato. O teste novo não executa detector, treino, classificação de Bimo, orientação/olhar real ou personalidade. São recibos sintéticos com SHA/instantes declarados, não quadros provenientes de vídeo.

## Capturas e reprodução

[Artefato CI com duas capturas da interface e JSON](https://github.com/douglascorreacavasso/EMOTION/actions/runs/51766583523/artifacts/17840394145), retido até 01/01/2027 09:57 UTC. Ambas as capturas são apenas dados sintéticos, sem mídia privada. O log registra as dimensões e hashes:

- `01-confirmed-review.png` 1366 × 3445, 182.709 bytes, SHA-256 `fa5ea6cb8c3540fb311604366ec5b179e21dc9526cfd6b6de174272b1cde835a`.
- `02-correction-queue.png` 1366 × 2950, 159.355 bytes, SHA-256 `236bc9023c875af2c2c8587eac29ddb5ecbc8c811ab2eb461d2537de6963f16b`.
- ZIP de artefato: 299.566 bytes, SHA-256 `61950ae181c9823246dc26de8b534224846deb4b428c3dd69e2a852a235fefa3`.

`proof-r24.json` conserva o recibo íntegro lido do log CI, e `test-r24-edge.cjs` o teste replicável com Playwright Core 1.51.1 e Edge nativo instalado no ambiente de prova. CI padrão pública, ambiente descartável, branch candidata, sem instalar nada no computador de Douglas.

## Pendências honestas

Aprovada a funcionalidade **limitada** de revisão de recibo da página pública no Edge Windows CI. Não é aprovação estética, não prova o scanner produtivo, as 35 telas, o EXE instalado ou os motores de identidade/direção; não houve nova mídia Bimo, comparação visual do personagem, feedback de aprendizado, treinamento, pesos, política de promoção ou alegação de persona. Próxima etapa: fonte local autorizada inédita + referência humana independente fechada antes do preditor, gate R23 com reserva por origem e integração real da interface com scanner. Sem repetir os mesmos recibos para inflar resultados.

# EMOTION 1.0 — RC final de software, 08/12/2026

## Base e intenção
Base V9 RC1, ZIP integral conferido: todos os arquivos da base estão presentes. Alterações incrementais. O alvo permanece rosto LCD digital, não mecanismo facial físico. 120 personalidades, 192 expressões e catálogos anteriores preservados. Não há escrita no cérebro NERAEL, publicação ou integração automática externa.

## RC2
- `app/final.js`: homografia projetiva de quadrilátero convexo; validação dos quatro cantos, rejeição de degeneração, amostragem pelo mapa inverso. Sugestão automática de cantos por extremos diagonais e ocupação da região, hipótese restrita a telas destacadas de fundo uniforme; confirmação manual disponível.
- Contraste adaptativo: estimar fundo pela mediana de borda, estimar ruído e percentil de distância de cor, escolher limiar bounded. Supressão opcional de pixels claros pouco saturados quando há conteúdo colorido suficiente. Não recupera áreas ocultas nem garante remoção de reflexos.
- Aprendizado por quadro: chave (personalidade, contexto, índice do quadro); limite de 500 registros e regularização de V7. Correções de contexto antigas continuam aplicadas como base; novas correções são armazenadas separadamente e podem ser desfeitas. Exportação de grafo inclui registros por quadro e legados. Nenhum treinamento neural.
- `tests/benchmark_visual.js`: duas rodadas de 600 imagens sintéticas, 6 cenários, sementes 20261209 e 20261210. IoU >= 0,5 para caixas; associação exclusiva gulosa; F1 = 2PR/(P+R). A segunda semente é inédita em relação à primeira, mas usa o mesmo gerador e não constitui teste cego independente. Em baixo contraste, F1 0 -> 1 no cenário gerado; em reflexo, multicolor anterior 0,667 e adaptativo 0,75. Oclusão de metade de uma caixa aceita por IoU 0,5; não comprova recuperação do conteúdo oculto. Ver JSONs em data/benchmark_visual_final*.json. Comparação entre modelos neurais reais permanece aberta.

## RC3
- `server.py`: servidor stdlib, localhost por padrão; LAN apenas por `--lan`. Token aleatório de 128 bits por execução, comparação constante, limite de entrada 65536 bytes, validação do contrato, sequência monotônica por sessão, expiração do quadro em 30 s, limite de sessões; sem gravação em disco, sem CORS, sem envio de fotos. HTTP não criptografado: apenas rede confiável, não publicar porta na internet. Token não é autenticação individual e não substitui TLS.
- `network.html`: transmissor/receptor de expressões, instruções e modo aula. O endpoint HTTP foi testado com clientes Python locais; interface testada com API simulada. Comunicação entre dois aparelhos físicos não foi testada.
- `app/bridge.js`: adaptadores propostos por eventos explícitos para BIM, XODO, NERAEL e ROBOFICINA; conversão testada, contratos não verificados contra repositórios ativos. `examples/emitir_evento.js` e `examples/enviar_frame.py` demonstram ligação com o servidor sem alterar projetos externos.
- `instalar_modelo.py`: instalação opcional de dependências externas versionadas, após aceite dos termos, com manifesto dos hashes recebidos; sem distribuir pesos. Caminho local no módulo de visão. Não validado com modelo real.
- PWA: ícones PNG 192/512, manifesto com identidade e cache atualizado. Nenhum teste de instalação PWA real foi aprovado aqui. Serviço HTTP do ambiente acessível via Python, bloqueado no Chromium por ERR_BLOCKED_BY_ADMINISTRATOR. Não usar HTTP LAN para câmera/PWA; HTTPS ou localhost necessário.
- Diagnóstico no dispositivo: contexto seguro, armazenamento, loopback BroadcastChannel, service worker/cache, geração de SVG, câmera opcional, checklist manual, exportação JSON. Não coleta imagem, identidade ou dados privados.

## Auditoria
- Corrigidas validações de camadas nulas, tipos de cor, resolução e formato SVG; resta revisão de segurança integral independente. Não afirmar ausência de vulnerabilidades.
- Navegação responsiva, foco visível, redução de movimento CSS, labels novos. Auditoria integral WCAG e leitores de tela não realizada.
- README, SECURITY, CONTRIBUTING, CI, scripts Windows e macOS/Linux; autor preservado; contato e licença dependem do autor. Não redistribuir componentes externos sem revisar termos.
- Testes: `node --test tests/*.test.js` -> 43/43; `python tests/server_test.py` -> 3/3; `python tests/final_browser.py`, `python tests/vision_browser.py`, `python tests/network_browser.py` -> três resoluções cada. Browser em memória; rede UI com API simulada; teste real HTTP separado. `tests/integration_browser.py` bloqueado; evidência em docs/INTEGRACAO_FINAL.txt. Nova bancada 1.000.000 de homografias (800.000 válidas e 200.000 quadriláteros degenerados rejeitados), não fotos reais. Relatórios e prints incluídos.

## Gate aberto — não declarar release estável
1. Validação visual real: modelo humano local e CDN, fotos/vídeos consentidos, comparação neural com métricas de landmarks/movimentos e dados independentes; casos reais de perspectiva, reflexo e oclusão. A heurística digital tem limites.
2. Validação física e de integração: Android/iOS e LCD real, dois aparelhos na rede, PWA instalada/recarga offline, FPS/RAM/latência em hardware, adaptadores nos programas reais. Diagnóstico auxilia e exporta evidência.
3. Aprovação de publicação: acessibilidade integral, segurança independente, licença do código definida pelo autor, contato confirmado, licenças/notices de terceiros e aceitação do autor. Não houve publicação.

Rollback: ZIP V9 RC1 original; chaves novas não sobrescrevem histórico V7. O servidor novo é opcional, a versão estática continua executável sem backend, salvo visor em rede e modelo local instalado. Todos os testes anteriores foram reexecutados; o status do pacote é candidato final de software, não produto homologado.

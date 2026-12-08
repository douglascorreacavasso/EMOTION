# Modelo de visão opcional, instalado pelo usuário

O adaptador de rosto humano continua usando MediaPipe Tasks Vision 0.10.21 e o bundle Face Landmarker float16/1. A versão local foi acrescentada para reduzir dependência do CDN durante o uso, sem redistribuir automaticamente pesos ou WebAssembly de terceiros.

Referências verificadas em 08/12/2026:
- https://developers.google.com/edge/api/mediapipe/js/tasks-vision.filesetresolver — resolução dos arquivos WASM.
- https://github.com/google-ai-edge/mediapipe — código upstream (Apache-2.0).
- https://github.com/google-ai-edge/mediapipe-samples/issues/407 — discussão sobre licenciamento dos modelos.
- https://github.com/google-ai-edge/mediapipe/issues/6403 — discussão sobre avisos de componentes WASM. Conferir avisos específicos da versão e dos pesos antes de redistribuir.

1. Revise os termos aplicáveis aos componentes externos. O projeto não concede licença sobre eles.
2. Execute `python instalar_modelo.py --aceito-termos` somente se concordar com esses termos. O script baixa arquivos versionados e registra URLs, tamanhos e hashes SHA-256; não confere assinatura independente. Não envia imagens nem dados do usuário.
3. Execute `python server.py` e abra `http://127.0.0.1:8765/vision.html`. Marque “Usar somente modelo instalado localmente (sem CDN)”. O carregamento é pela pasta vendor/mediapipe; não há fallback online nessa opção.
4. Para comprovar independência da internet, desconecte a internet sem parar o servidor local e processe uma imagem autorizada. Registre o resultado na página Diagnóstico.

A pasta vendor/ é ignorada pelo Git. O download e a execução real do modelo não foram verificados no ambiente de entrega. O service worker não inclui esses arquivos opcionais; modo local significa servidor local com arquivos previamente instalados, não garantia de funcionamento do modelo em PWA offline sem servidor. Em rede local HTTP não seguro, câmera pode ser bloqueada pelo navegador.

## Distribuição Windows 1.0.1
O núcleo do aplicativo usa o Electron incorporado, sem Python previamente instalado. A visão humana no modo padrão pode obter o modelo remoto. O modelo local opcional não está incorporado ao instalador. Para usar os arquivos já adquiridos no host desktop, copie a pasta `vendor/mediapipe` (incluindo a hierarquia wasm) para `%LOCALAPPDATA%\EMOTION\app-1.0.1\resources\app\web\vendor\mediapipe`; marque a opção de modelo local. O servidor desktop inclui esses caminhos de forma explícita. Ainda não foi homologado em Windows.

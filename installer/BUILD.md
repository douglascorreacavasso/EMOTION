# Construir o instalador Windows

O pacote `downloads/INSTALAR_EMOTION.exe` é um executável PE x64 de interface gráfica, compilado em Go. Incorpora os arquivos do EMOTION e o ícone original em 7 resoluções. Não exige Node, Python, npm ou navegador externo no computador de destino. O instalador disponibilizado nesta distribuição obtém o runtime Electron na primeira instalação por HTTPS, valida seu SHA-256 publicado, instala a aplicação por usuário, atualiza o ícone do executável instalado e cria atalhos. Após essa instalação, o núcleo digital funciona sem baixar o runtime novamente. A visão humana opcional pode precisar de internet.

## Compilar o bootstrap a partir do código

Na raiz, em ambiente com Go 1.23+ e Python 3:

```sh
python installer/prepare_payload.py
cd installer
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags='-H windowsgui -s -w' -o ../downloads/INSTALAR_EMOTION.exe .
```

No PowerShell, use `$env:GOOS='windows'; $env:GOARCH='amd64'; $env:CGO_ENABLED='0'` antes do `go build`. Os arquivos intermediários (payload.zip, icon.ico, icon_windows_amd64.syso, runtime.zip, runtime.sha256) são gerados pelo script, não são fontes editáveis. O runtime padrão é vazio; o instalador busca a distribuição oficial Electron v45.6.1 na primeira execução.

## Construir instalador totalmente offline

Execute manualmente o workflow **Instalador Windows e homologação desktop** (`.github/workflows/windows-desktop.yml`) no GitHub Actions. Ele obtém o runtime oficial, verifica o checksum, incorpora o runtime ao instalador, compila em Windows, instala e faz um smoke test dos módulos em janela Electron. O artefato `EMOTION_SETUP_OFFLINE.exe` só estará disponível após esse workflow completar com sucesso. A rotina não publica releases automaticamente. Para uma distribuição pública, revise as licenças e assine o instalador e o executável com certificado de assinatura de código do autor. O instalador atual não é assinado.

## Instalação e arquivos locais

O caminho previsto é `%LOCALAPPDATA%\EMOTION\app-1.0.1\EMOTION.exe`, com dados persistentes em `%APPDATA%\EMOTION`. O processo de instalação extrai em pasta temporária e só promove a instalação depois de validar runtime, payload e ícone. O Windows pode pedir confirmação para executar software não assinado. Não desative proteções do sistema. Não há instalação global nem solicitação de administrador.

O executor nativo usa Chromium incorporado pelo Electron; não abre Chrome, Edge ou Firefox externos. Usa loopback 127.0.0.1:18765 para os motores existentes. Rede LAN é opcional, ativada no menu Conexão, e usa porta 18766 e código temporário. Se a porta local estiver ocupada, o aplicativo mostra erro em vez de mudar silenciosamente a origem do armazenamento.

**Evidência atual:** o bootstrap foi compilado e a estrutura PE/ícone foi verificada em Linux. O runtime Windows não pôde ser obtido neste ambiente por falta de rede; a instalação, criação de atalhos, patch de ícones no Electron e a execução nativa ainda não foram efetivamente testadas no Windows. O workflow acima é a bancada reproduzível para esses passos.

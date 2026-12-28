# EMOTION — Estúdio de expressões digitais

**Autor:** Douglas Corrêa Cavasso · **Versão:** 1.0.1 (correção de distribuição desktop e identidade visual).  
**Contato:** e-mail a confirmar pelo autor. **Licença:** a definir antes da publicação pública.

Laboratório de rostos digitais para LCD, robôs e avatares. Simula estados emocionais e personalidades; não diagnostica sentimentos de pessoas nem controla músculos mecânicos.

## Windows — aplicativo em janela própria

1. Extraia o ZIP completo.
2. Execute `downloads/INSTALAR_EMOTION.exe` ou `INICIAR_WINDOWS.bat`.
3. Na primeira instalação, o instalador verifica e baixa o runtime oficial Electron, instala todos os arquivos locais e oferece a criação de um atalho na área de trabalho. Internet é necessária nessa etapa; não é necessário instalar Node, Python ou npm previamente.
4. Depois, abra EMOTION pelo menu Iniciar, pelo atalho ou pelo mesmo `INICIAR_WINDOWS.bat`. O executável instalado será `EMOTION.exe`, em `%LOCALAPPDATA%\EMOTION\app-1.0.1`. A janela tem moldura própria do Windows, ícone original e menu Conexão. Não abre o navegador padrão.

O instalador atual é x64, não assinado e compilado, mas **a execução em Windows ainda precisa ser homologada**. A versão de instalador completamente offline deve ser construída pelo workflow Windows incluído (não foi gerada nesta entrega, pois o ambiente não tem acesso ao runtime). O núcleo digital funciona localmente depois da instalação; o modelo humano opcional não acompanha o pacote.

Se você já gravou receitas ou avaliações no navegador antigo, exporte um backup antes de migrar. O aplicativo utiliza armazenamento próprio e não copia os dados privados do seu navegador automaticamente.

## GitHub Pages / celular — versão web

A página `index.html` é a vitrine pública, com botão de download do instalador Windows e acesso à versão web. Os mesmos motores JavaScript são usados nas duas distribuições. No celular, o menu de ferramentas é recolhível e a versão web não exige instalação do aplicativo desktop. Câmera e PWA dependem de HTTPS ou outro contexto seguro. O servidor Python continua disponível para desenvolvimento web (`python server.py`); não é requisito do aplicativo desktop Windows. macOS/Linux: a versão disponível neste pacote é web.

Para publicação: envie os arquivos desta raiz para um repositório GitHub; Settings → Pages → Deploy from a branch → main → / (root). A página inicial será `index.html`. O link de instalação usa `downloads/INSTALAR_EMOTION.exe`, portanto não depende de um nome de repositório fictício. O GitHub Pages não executa o relay de rede local. Para publicação do instalador offline, use o artefato de CI após a homologação, preferencialmente numa Release. Confirme licença, contato e direitos de redistribuição antes de publicar. Não envie dados pessoais, chaves ou backups.

## CAIN R24.1 - variacoes sinteticas

[Modulo de geracao concreta de rostos digitais ineditos](docs/CAIN-AVATAR-R24.md), com validacao LCD e grafo separado.

## Ferramentas

| Página | Função |
|---|---|
| `lcd.html` | 120 personalidades, 192 expressões-base, 1.920 reações, editor, máscaras LCD arbitrárias e aula |
| `laboratorio.html` | Estados simulados, eventos, avaliação e grafo |
| `vision.html` | Foto, vídeo, câmera e mimetismo; modelo humano opcional |
| `advanced.html` | Quadros-chave, composição e animação |
| `vector.html` | Contornos, rastreio e exportação SVG |
| `evolution.html` | Visão adaptativa, homografia, aprendizado contextual e por quadro, 1.440 sequências sociais |
| `integration.html` / `display.html` | EMO-LINK e visor na mesma origem |
| `network.html` | Relay local entre aparelhos, código temporário e expiração |
| `diagnostico.html` | Diagnóstico de recursos e registro de testes físicos |

O estúdio digital não exige modelo externo. Para visão humana, consulte [modelo local opcional](docs/MODELO_LOCAL.md). Não há gravação no cérebro NERAEL; os adaptadores são exemplos de contratos, não integrações instaladas nos demais programas.

## Galeria da interface corrigida

![Vitrine desktop](docs/screenshots/VITRINE_DESKTOP.png)
![Ferramentas com tipografia uniforme](docs/screenshots/VITRINE_FERRAMENTAS_DESKTOP.png)
![Estúdio desktop](docs/screenshots/ESTUDIO_DESKTOP.png)
![Estúdio móvel](docs/screenshots/ESTUDIO_CELULAR.png)

Capturas em Chromium emulado, não de aparelhos físicos ou da moldura Windows.

## Organização

- Raiz: `index.html` e módulos HTML; mesma fonte para GitHub Pages e desktop.
- `app/`: motores JavaScript e estilos, incluindo `professional.css` compartilhado.
- `desktop/`: host Electron, servidor local e ícone `.ico` do aplicativo.
- `installer/`: instalador Go, geração de payload e documentação de build.
- `downloads/`: instalador Windows efetivamente compilado.
- `data/`: catálogos, contratos e resultados comparativos.
- `docs/`: engenharia, pesquisas, evidências atuais e screenshots.
- `examples/`: contratos de integração.
- `tests/`: regressão e bancadas reproduzíveis.
- `.github/`: CI, workflow de instalador offline e homologação Windows.

## Testes e limites

Execute `node --test tests/*.test.js` (Node 22) e `python tests/server_test.py` (Python 3). Em ambiente com Playwright e Chromium, `python tests/publication_browser.py` reproduz as verificações de interface em memória. Consulte `docs/ENTREGA_1.0.1.md` e `installer/BUILD.md`. Os testes sintéticos não medem precisão em fotos humanas reais. Windows físico, celulares/LCDs físicos, PWA instalada e modelo humano real continuam pendentes de homologação.

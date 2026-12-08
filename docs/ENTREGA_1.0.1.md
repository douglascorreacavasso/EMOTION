# Correção da entrega reprovada — 1.0.1

## Causa e correções
- O antigo INICIAR_WINDOWS.bat abria uma URL no navegador padrão. O executor agora chama somente o EMOTION.exe instalado ou o instalador PE Windows x64. O host Electron abre janela própria, usa os motores anteriores sem duplicação de fonte e possui ícone .ico original, AppUserModelID e configuração do ícone de janela. O instalador atualiza o recurso de ícone do executável que instala.
- O instalador incorpora todos os arquivos próprios do aplicativo e obtém o runtime oficial Electron v45.6.1 na primeira execução. Não exige Python, Node ou npm no PC do usuário. O runtime não está embutido neste arquivo por bloqueio de rede do ambiente de entrega. O workflow Windows prepara um instalador integralmente offline, mas ainda não foi executado.
- Cabeçalhos e cartões agora usam a mesma hierarquia visual, fonte Segoe UI (fallback system-ui), títulos 22–24 px nos módulos, 26–34 px no conteúdo, texto 16 px e links de navegação 15 px. Paleta âmbar/jade e ícone originais em todas as ferramentas. Menu móvel recolhível. A vitrine web oferece download Windows e acesso web; no celular o acesso web é prioritário.
- A estrutura HTML de vision.html e vector.html foi corrigida; essas páginas antigas não tinham cabeçalho HTML completo. A versão nativa é separada em desktop/installer/, a fonte web continua na raiz para GitHub Pages. Capturas desatualizadas foram removidas da distribuição, não dos originais.
- Motores, catálogos e ferramentas anteriores preservados. O servidor local para o desktop usa Node incorporado no Electron, valida o mesmo contrato EMO-LINK e mantém os comandos temporários. O servidor Python anterior permanece para web/desenvolvimento.

## Evidência executada
- 46 grupos de testes Node aprovados, incluindo três novos grupos do desktop (servidor, relay, configuração do executor). As bancadas sintéticas anteriores fazem parte da regressão. Ver REGRESSAO_1.0.1.txt.
- 3 testes Python HTTP aprovados. Ver HTTP_1.0.1.txt.
- 33 combinações de 11 páginas e 3 resoluções verificadas com HTML/CSS/JS em memória no Chromium (1440x900, 390x844, 844x390), sem overflow horizontal geral nem erros JS. Navegação direta/interceptada foi bloqueada pela política do navegador deste ambiente. Armazenamento foi simulado nesses testes. Ver INTERFACE_1.0.1.txt/.json.
- PE Windows GUI x64 compilado com Go, seção de recursos contendo sete tamanhos de ícone e grupo original verificada com objdump. Ver BUILD_WINDOWS_1.0.1.txt e SHA256SUMS.txt em downloads/.
- O pacote final foi comparado com os arquivos de entrada e a integridade ZIP verificada. Nenhum código do NERAEL foi modificado e não houve publicação.

## Bloqueadores e homologação
O ambiente Linux não dispõe de Windows/Wine e bloqueia a rede necessária ao download do runtime oficial. Não foi possível executar o instalador nem testar o ícone na barra de tarefas do Windows real. O instalador online compilado é um bootstrap, não um pacote offline que já contém todas as bibliotecas Electron. O workflow Windows incluído permite gerar o instalador offline e validar uma abertura; não está executado. O modelo humano continua opcional e não incorporado. O e-mail, a licença e a assinatura de código dependem do autor. Homologação em hardware, câmera real, PWA e integrações externas continuam pendentes. Não declarar a versão homologada antes desses testes.

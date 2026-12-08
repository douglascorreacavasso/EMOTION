# Auditoria, plano, fórmulas e continuidade — 2.0

## Escopo e decisões
Documento mestre de 08/12/2026 orienta requisitos, não comprova estado executável. A base inspecionada possui protótipos históricos em TELAS_V2, documentos de referência e um laboratório autônomo com engine.js/ui.js. A extensão LCD não substitui esse laboratório. O pedido mais recente limita a expressão a rostos digitais. Sem hardware facial, comandos físicos, reconhecimento biométrico ou escrita no Nerael. A arquitetura é independente, estática e portátil; não usa frameworks nem modelos externos. A pasta de materiais externos do RAR não foi replicada integralmente; esta entrega reúne o aplicativo, código, documentação de projeto e protótipos preservados, não os repositórios de pesquisa de terceiros.

| ID | Lacuna / melhoria | Entrega | Evidência |
|---|---|---|---|
| LCD-01 | Formatos fixos | 7 predefinições + polígono personalizado | Testes de máscara e navegador |
| LCD-02 | Biblioteca pequena | 24 famílias × 8 variantes | 192 receitas validadas |
| LCD-03 | Personalidades limitadas | 12 arquétipos × 10 temperamentos | 120 IDs e vetores distintos |
| LCD-04 | Contexto e atitudes | 16 estímulos, estados internos, ritmo e ações simbólicas | 1.920 receitas iniciais distintas em parâmetros |
| LCD-05 | Gestos | animação procedural 24 atualizações/s nominal, pausa e preferência de movimento reduzido | validação de cinco instantes por reação |
| LCD-06 | Editor | controles, efeitos, até 32 camadas geométricas | teste de edição e salvamento |
| LCD-07 | Identificador | ID e distância normalizada de parâmetros | identificação exata das 192 receitas-base |
| LCD-08 | Referências | prévia imagem/vídeo local e ajuste manual | código; reconhecimento automático por pixels não implementado |
| LCD-09 | Ensino | 12 passos, próximo/anterior/pular/reabrir | navegação verificada em 3 viewports |
| LCD-10 | Exportação | SVG, 24 frames JSON, catálogo, histórico e grafo | SVG baixado em teste de navegador |
| LCD-11 | Feedback | histórico por perfil/receita/contexto | registro testado; adaptação automática no novo estúdio ainda pendente |
| LCD-12 | PC/celular | CSS adaptativo, resolução e tela cheia | 3 viewports Chromium, sem teste físico |
| LCD-13 | GitHub | README, gitignore, CI, prints e launcher | arquivos presentes; CI não executada remotamente |

## Motor matemático
Os seis traços (ânimo, ativação, curiosidade, sensibilidade, sociabilidade, recuperação) são adimensionais em [0,1]. Perfil = saturação(vetor do arquétipo + deslocamento do temperamento + pequena variação determinística). Não são resultados psicológicos validados.

Estado de repouso: ânimo = traço ânimo; estresse = 0,15; curiosidade = traço curiosidade; cansaço = 1 - ativação; vínculo = sociabilidade. Para estímulo k, o novo estado é clamp(s + delta_k × ganho do traço, 0, 1). Por exemplo, ânimo recebe delta × (0,5 + sensibilidade). Cada estado recupera exponencialmente: s(t+dt) = repouso + (s(t)-repouso) × exp(-dt/τ), τ = 15(i+1)/(recuperação+0,1) segundos. Eventos não são inferidos de pessoas; são selecionados explicitamente.

Reação: família pelo contexto, modificada por limites de estresse, cansaço e personalidade; variante (índice do arquétipo + índice do temperamento) módulo 8; intensidade = clamp(ganho × (0,55 + 0,5 sensibilidade), 0,3, 1,5). Abertura, boca, inclinação, olhar, pupila e duração dependem dos estados e dos traços. Tempo do gesto = 2,8/(0,45+ativação) × fator do temperamento × fator contextual. Gestos periódicos: q(t)=clamp(q0+A sin(2πt/duração)); piscar tem intervalo mínimo operacional de 0,5 s, sem flashes de tela. Não há simulação mecânica.

Identificador: distância euclidiana dos dez parâmetros faciais, normalizando ângulos por 45 graus; retorna cinco receitas próximas. Não mede similaridade semântica, não identifica pessoas. Imagens e vídeos são referências manuais.

## Micro-operações
- PER-SELECT: ID existente → traços → reiniciar estados e atualizar rosto; ID inválido mantém perfil anterior.
- EVT-APPLY: perfil + estados válidos + situação cadastrada → deltas limitados → reação → evento de grafo; rejeitar situação desconhecida.
- LCD-MASK: formato e 3–64 pares percentuais finitos → CSS clip-path; rejeitar valores fora de [0,100]. Polígonos degenerados e auto-interseções não são detectados nesta versão.
- LCD-EDIT: receita válida + parâmetro limitado → prévia; valores inválidos são rejeitados. Importação exige validação de todos os registros e limite de 10 MB.
- LCD-IDENT: vetor de referência → distâncias → ordenar → 5 IDs; não usa câmera.
- LCD-EXPORT: receita e resolução → SVG / 24 frames distribuídos ao longo da duração → download. O JSON de frames não é um GIF ou vídeo pronto.
- LCD-LEARN: feedback → histórico com perfil, receita e situação → grafo externo exportável. Aprendizagem por notas do motor original é separada; não aplicar automaticamente notas do LCD aos pesos do motor anterior.

## Dados e contratos
`app/personas.js`: catálogo e funções initial, event, tick, reaction, frame. `app/lcd.js`: famílias, receitas, valid, svg, mask, nearest. `app/lcd-ui.js`: interface, histórico, preferências, tutorial. `app/engine.js` e `app/ui.js`: laboratório anterior. IDs PER-aa-tt (arquétipo/temperamento), LCD-FAMILIA-vv (receita-base), PER-aa-tt-LCD-FAMILIA-vv-situacao (reação), USR-uuid (receita criada). O grafo exportado contém nodes e edges com from/to, tipo, origem e evidência. Adaptador canônico para Nerael não foi validado; o grafo permanece externo. Sem segredos ou dados pessoais nos catálogos de fábrica.

## Teste e limitações
15 testes unitários/de propriedade aprovados; 100 mil ciclos legados + 100 mil eventos do novo motor; 1.920 reações com 5 instantes de animação cada. Teste de interface em Chromium nos viewports 1440×900, 390×844 e 844×390, HTML em memória e armazenamento simulado devido ao bloqueio de navegação. Não equivale a PC Windows real, celular físico, GitHub Pages, PWA ou LCD/ESP32. Veja logs. Não há comprovação de que as 1.920 diferenças de parâmetros sejam todas perceptíveis a olho nu. São combinações procedurais, não 120 personagens desenhados manualmente.

## Próximas tarefas (não entregues)
1. Testar instalação real no Windows, Android/iOS e Pages; verificar cache offline e persistência entre sessões.
2. Acrescentar segmentação de referência gráfica digital, comparação de pixels e extração temporal de vídeo com prova cega.
3. Editor de camadas visuais com arrastar, curvas, máscaras, malhas e timeline de keyframes; validação de polígonos complexos e áreas seguras.
4. Transições contínuas entre estados com avaliação visual independente, reação a contexto textual e histórico, adaptação por feedback com controles e reversão.
5. Perfis de drivers LCD, quantização de paleta, exportação RGB565/monocromática e testes em hardware escolhido pelo autor.
6. Adaptador de eventos ao Nerael após confirmação do contrato oficial, sem escrever no cérebro canônico; testes de regressão externos pelo Triângulo.
7. Definir e-mail de contato e licença com o autor; publicar apenas após autorização.

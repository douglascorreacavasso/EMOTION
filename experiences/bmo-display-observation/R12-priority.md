# Prioridade de execução após R12

Ordem ordinal (1 maior impacto no objetivo original; não porcentagem medida). 35/35 apenas renderizadas, 0/35 homologadas integralmente. 13 candidatas parciais; 22 sem homologação. A prioridade combina dependência do scanner/persona, requisitos estruturais, não implementação e validação final; não é pontuação de qualidade.

| Prioridade | Tela | Gate | Lacuna |
|---:|---:|---|---|
| 1 | 20 | PARCIAL | R5: scanner parcial local, ROI manual e timeline; detector automático R4 reprovado, R3 preservado; persona não confirmada. |
| 2 | 13 | NÃO HOMOLOGADA | Grafo demo; sem atualização de pesos validada. |
| 3 | 14 | NÃO HOMOLOGADA | Consolidação demo; sem transação/reversão real. |
| 4 | 15 | NÃO HOMOLOGADA | Teste cego demonstrativo, sem avaliação cega mensurada. |
| 5 | 02 | PARCIAL | R8: cinco arquétipos autorais, radar, parâmetros vinculados, edição e animação LCD; não 120 perfis nem fidelidade total. |
| 6 | 35 | PARCIAL | R6–R11: SVG humanoide esquemático, AU5/AU12 proxy, sem malha de pele nem ator físico; referência individual não confirmada. |
| 7 | 09 | PARCIAL | R8: malha procedural CPU, juntas, órbita, 4 estados, estímulo temporizado, ângulos simulados; falta modelo mecânico detalhado e gráficos históricos. |
| 8 | 03 | NÃO HOMOLOGADA | Face genérica compartilhada; geometria/receitas completas e fidelidade ausentes. |
| 9 | 08 | NÃO HOMOLOGADA | Face genérica; edição vetorial por nós não efetiva. |
| 10 | 21 | NÃO HOMOLOGADA | Face compartilhada; editor vetorial específico ausente. |
| 11 | 19 | NÃO HOMOLOGADA | Timeline e onion skinning ilustrativos, sem edição multitrilha real. |
| 12 | 18 | NÃO HOMOLOGADA | Timeline ilustrativa; sequências sociais não homologadas. |
| 13 | 04 | NÃO HOMOLOGADA | Estados simulados; sem dinâmica real de estímulos. |
| 14 | 05 | NÃO HOMOLOGADA | Controles demo; resposta temporal real não homologada. |
| 15 | 12 | NÃO HOMOLOGADA | Estilo regional listado; sem TTS regional medido nem parâmetros comportamentais reais. |
| 16 | 06 | NÃO HOMOLOGADA | Corpo genérico; não tem modelo físico nem composição real. |
| 17 | 10 | NÃO HOMOLOGADA | Calibração e juntas demonstrativas; sem motor cinemático homologado. |
| 18 | 11 | NÃO HOMOLOGADA | Placa simulada; sem protocolo/hardware testado. |
| 19 | 22 | NÃO HOMOLOGADA | Transmissor de configuração não transmite; modo humanoide físico/API não homologado. |
| 20 | 23 | NÃO HOMOLOGADA | Sem pareamento local real/QR e reconexão homologados. |
| 21 | 16 | NÃO HOMOLOGADA | Privacidade indicada; backup/restore e permissões não verificados nesta rodada. |
| 22 | 17 | NÃO HOMOLOGADA | Guia genérico; quatro passos operacionais reais não homologados. |
| 23 | 26 | NÃO HOMOLOGADA | Grafo exemplo; sem evolução/repertório cumulativo validado. |
| 24 | 30 | NÃO HOMOLOGADA | Árvore de nós demo, sem editor/execução real. |
| 25 | 33 | NÃO HOMOLOGADA | Gráfico exemplo, sem stress test e detecção mensurada. |
| 26 | 27 | PARCIAL | R10: piscada, sacadas e respiração virtuais e export; sem FACS/humanoide físico. |
| 27 | 28 | PARCIAL | R10: áudio sintético decodificado + RMS, 8 visemas manuais e timeline, sem ASR, voz Bimo ou precisão fonética/servo. |
| 28 | 31 | PARCIAL | R9: seis camadas VFX reais Canvas, emissão, opacidade, ordenação, play/pause, export; falta criação/import sprites e fidelidade total. |
| 29 | 32 | PARCIAL | R9: quatro curvas, Bézier arrastável, atrasos reais 3 grupos, export e preview; sem 12 presets, matriz completa e servo físico. |
| 30 | 29 | PARCIAL | R12: quatro perfis raster reais, LED e E-Ink binário, fórmula SPI e framebuffer exatas, efeitos ópticos aproximados; não calibrado nem medido fisicamente. |
| 31 | 34 | PARCIAL | R12: sprites PNG, RGB565/RLE16, header C e manifesto exatos; não firmware compilado, sem driver, sem RAM/Flash de plataforma real. |
| 32 | 24 | PARCIAL | R11: 6 verificações reais software local, checklist manual indicativo, export JSON; não testa hardware, mic/câmera/GPU física, LAN ou servos. |
| 33 | 25 | PARCIAL | R11: visor limpo e ACK real em duas janelas de mesma origem, payload inválido rejeitado, frame seguinte aceito; tela cheia física/LAN não homologadas. |
| 34 | 07 | PARCIAL | R8: 192 receitas nativas, famílias visualmente distintas, filtro/preview/editar/exportar, quarentena e reimport; banco ROBOFICINA estático privado, não animação nativa. |
| 35 | 01 | NÃO HOMOLOGADA | Painel inicial: métricas 120/192/1920/1440 ilustrativas; sem base de personalidades validada. |

## Recomendação técnica
Parar a expansão de interfaces por um ciclo. Prioridade 1: Tela20, detecção do personagem/visor/landmarks reais e abstenção. R3 holdout 3/6 positivos e 0/6 falsos positivos, R4 2/6 positivos e 0/6 negativos; R4 reprovada. Não ajustar ao holdout já visto. Criar conjunto autoral novo de calibração e validação separados (clipes já autorizados, únicos, manualmente anotados com corpo/visor/olhos/boca/oclusão), métricas IoU e cobertura/abstenção, executar CPU leve. Exigir aprovação nova em positivos/negativos e não inferir personalidade até evidência comportamental revisada. Nenhum download de modelos pesados nem mídia externa. Em seguida consolidar traços observáveis (13/14/15 e 26), e só então polir render LCD rico/35 humanoide.

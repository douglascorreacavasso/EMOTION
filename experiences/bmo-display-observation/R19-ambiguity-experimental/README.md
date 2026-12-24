# R19 — guardião independente de ambiguidade LCD (experimental)

Continuação do experimento **reprovado** R18, sem modificar nem repetir o holdout anterior, inclusive seed 506. O R18 só rejeitava competição quando encontrava duas hierarquias completas. O R19 reutiliza essa proposta sem alterá-la e aplica busca independente: segmentos horizontais de borda, lacunas limitadas, alinhamento de lados verticais e pequenas marcas relativas ao fundo interno. Uma segunda região LCD plausível (mesmo sem corpo recuperado ou com somente duas marcas) ou limite computacional excedido veta a proposta. Não identifica o sujeito nem interpreta emoção.

## Gate congelado

Pré-registro e lock anteriores à execução: SHA256 lock **f0390bdd144b90ce0e93604d66b41c7168d0ee8efd07352ccab2b18771f8888c**. 7 casos de calibração disjuntos; 2 controles específicos de confirmação fora do holdout. Novo holdout de 24 positivos (12 com distratores não-robóticos) e 16 negativos (8 concorrentes e 8 demais). A/B executado uma única vez sobre os mesmos exemplos novos; nenhum reajuste após resultados.

| Medida | R18 no conjunto novo | R19 no conjunto novo |
|---|---:|---:|
| Positivos corretos (IoU ≥.75 corpo e visor) | 24/24 | 24/24 |
| Positivos com distratores corretos | 12/12 | 12/12 |
| Falsos candidatos negativos | 6/16 | 0/16 |
| Novos vetos | — | 6 |
| Tempo médio do entrypoint | 3,321 ms | 5,182 ms |
| Máximo | 45,082 ms | 60,421 ms |

**10/10 gates passaram no escopo sintético**, IoU mínimo 1.0 nas duas caixas geométricas (fixtures exatas), acréscimo médio de entrypoint +1,861 ms no único ensaio; não é benchmark isolado do guardião nem FPS real. Seis vetos novos: 2 concorrentes com duas marcas, 2 com visor isolado e 2 com corpo de contraste insuficiente. Os demais 10 negativos já recusados pelo R18 permaneceram recusados. Pixels originais preservados, confirmação explícita obrigatória, alteração/veto impedem draft. Não prova correção no seed 506 (não reavaliado), generalização a vídeo Bimo, robôs reais, humanos ou caixas não retangulares. Nenhuma afirmação psicológica ou de identidade; sem controle físico.

## Reprodução isolada

Em uma cópia nova desta pasta, copie `../R18-prelocalization-rejected/prelocalize-r18.mjs` para a nova pasta. SHA-256 obrigatório **11da33697eaa6cf9914fffda32f56638fde6d2f18323afd9a84ed9689d185314**. Execute `node test-r19.mjs`; o teste verifica fontes e sementes congeladas e não sobrescreve prova. Node v24.24.0, sem dependências externas. A entrada experimental é `suggestLCD19(frame,{subject:'synthetic-fictional-lcd'})`; proposta não é anotação até `confirmDraft19(...,{confirmed:true,subject:'synthetic-fictional-lcd'})`. Não invoque guardião diretamente com mídia fora de escopo: entrada validada é a função de proposta. R18/R17 e anotação manual intocados. Não instalado, sem browser/GUI; 35 telas e vídeo real não homologados. O teste salvou recibo por seed, não PNGs; nenhum visual foi regenerado.

`proof-r19.json` é prova agregada e por seed, sem mídia nem dados pessoais. **Candidato experimental aprovado somente neste holdout sintético, sem promoção automática.**

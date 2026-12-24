# R18 — Pré-localização geométrica LCD (REPROVADO, experimental isolado)

**Não promover.** A base R17 (`f7a4a4ae20122952bb25200f7a6ca944df56d8a7`) é preservada. A pré-localização automática global não existia nos módulos testados: `robot-roi.js` pede caixas e `vision.digital` supõe região; `VectorFace.scan` usa contraste contra a cor mediana da borda e rotula partes, mas não corpo e visor.

O candidato R18 verifica bordas locais RGB em três limiares, suporte dos quatro lados, contenção de caixas, proporções corpo/visor e três marcas geométricas internas. Ele não muda saturação/contraste do original, não classifica pessoa, personagem, identidade, emoção, voz, anatomia, robô físico ou vídeo real. Aceita somente o escopo experimental `synthetic-fictional-lcd`, RGBA 48..640 por eixo e ≤262144 pixels; propõe caixas para revisão humana e respeita a via manual. A API `confirmDraft` rejeita proposta alterada e exige confirmação explícita antes de produzir o formato de âncoras geométricas que o R17 consome. Não foi conectada ao scanner ou interface instalada.

## Holdout congelado

`prereg-r18.json` e `prereg-lock-r18.json` foram gravados antes de executar o holdout (lock SHA256 **30d2cd8495943764b35ff4d38c3541097bd7fe112b0689c8a929156263770adc**). Sete casos de calibração disjuntos foram usados antes da congelagem; não contam o holdout. Uma única execução: 24 positivos em quatro grupos de seis, 12 negativos em seis grupos de dois. Critérios definidos: ≥18/24 positivos corretos (IoU ≥0.75 corpo e visor), zero caixas positivas incorretas, zero candidatos negativos. A prova `proof-r18.json` contém resultados por seed e digest das fontes.

- **24/24 positivos corretos**, 6/6 por grupo. O comparador real `VectorFace.scan`, oracle máximo IoU sobre todas as partes em três limiares (45/85/125), disponibilizou ambas as caixas em 12/24. Esse comparador é um limite superior de disponibilidade de caixa, não detector anterior; não possui uma política de falsos candidatos comparável.
- **11/12 negativos recusados.** Seed 505 com duas máquinas geométricas abstém por competição; seed **506** com duas máquinas aceitou uma única hierarquia. Isso mostra que rejeitar só candidatos concorrentes encontrados não basta: o segundo objeto pode não ser recuperado pelo conjunto de contornos. Não se comprovou qual etapa específica perdeu a segunda hierarquia. **Um falso candidato invalida o gate**; não reajustamos nem voltamos a avaliar esse conjunto.
- 10/11 verificações passaram; a negativa falhou. O módulo nativo R17 aceitou o formato de anotação somente depois da confirmação. Dados originais imutáveis, escopo e tamanho limitados. Tempo médio do candidato 4.147 ms, máximo 30.643 ms (fixtures 240×170, execução única na nuvem; não FPS de vídeo).
- Casos negativos de recorte, ausência de visor, tela sem marcas, contraste muito baixo e ruído foram recusados nestas amostras; isso não prova generalização. Não foram usados vídeos de personagens nem imagens reais.

## Reexecução independente

Em cópia nova desta pasta, copie os cinco arquivos pinados do checkout R17 para `native/app/`: `vector.js`, `lcd.js`, `advanced.js`, `personas.js`, `anchored-pattern-r17.mjs`. O lock contém SHA256 exatos, o teste falha se divergir. Execute `node test-r18.mjs`. O código de saída 2 corresponde ao gate reprovado. As fixtures são geradas pelo código próprio; nenhum material audiovisual ou captura protegida é incluído. Não execute o teste em pasta já usada, pois a prova e os previews não são sobrescritos.

Este é um registro reprovado de engenharia; preservar R17 e scanner manual como caminho existente. Uma rodada futura precisaria de mecanismo distinto para detectar competição não recuperada e novos casos cegos, não ajustar seed 506 nem declarar identificação facial real. As 35 telas/GUI, vídeo real, instalação e performance em hardware do usuário permanecem não homologadas nesta rodada.

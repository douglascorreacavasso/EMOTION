# Auditoria da distribuição organizada

Base: EMOTION 1.0 RC final. A distribuição foi criada em cópia; os arquivos originais permanecem intactos. A página inicial tornou-se uma vitrine responsiva. O laboratório anterior foi preservado em laboratorio.html; páginas e motores ativos continuam na raiz/app para preservar caminhos relativos e execução estática. Foram removidos do pacote os protótipos TELAS_V2, imagens históricas redundantes, mockups, relatórios intermediários e caches Python. As referências históricas foram preservadas como índice documental, não como dependências executáveis. Nenhuma licença ou endereço de e-mail foi inventado.

## Verificação desta edição
- Node 22: 43/43 testes aprovados.
- Python: 3/3 testes HTTP aprovados (relay, autenticação, privacidade de arquivos e tamanho).
- Todos os caminhos locais href/src das páginas HTML existentes.
- Vitrine: Chromium em memória, 1440×900, 390×844 e 844×390; nove cartões, sem erro de script ou transbordamento horizontal.
- Navegação HTTP no Chromium: bloqueada por ERR_BLOCKED_BY_ADMINISTRATOR; não validada. O servidor foi testado separadamente.
- Não há homologação física, validação de modelo humano real, teste de instalação PWA ou publicação GitHub nesta rodada. O modelo de terceiros é opcional e não acompanha o pacote. Licença e e-mail dependem do autor.

## Evidências
Veja REGRESSAO_PUBLICACAO.txt, HTTP_PUBLICACAO.txt e screenshots/VITRINE_*.png. Os relatórios anteriores são evidências históricas, não novos testes.

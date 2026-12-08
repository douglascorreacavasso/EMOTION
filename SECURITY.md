# Segurança e privacidade

Não exponha o servidor do EMOTION à internet. O modo `--lan` usa HTTP sem criptografia e um código temporário compartilhado; qualquer usuário autorizado pelo código pode enviar uma expressão. Use somente rede local confiável. Reinicie o servidor para invalidar o código. O quadro expira em 30 segundos e não é armazenado em disco. Não envie informações pessoais no JSON.

Fotos, vídeos e câmera exigem autorização. O modo de visão mede movimentos visíveis e não determina sentimentos ou identidade. O modo humano remoto baixa código/modelo de terceiros; há opção de instalação local, ainda pendente de validação. Não inclua backups, dados pessoais ou segredos em commits.

Ao encontrar falha, registre versão, passos mínimos e comportamento observado sem publicar tokens ou imagens pessoais. Contato privado do autor ainda não informado. Não há garantia de auditoria externa ou segurança integral.

## Aplicativo Windows 1.0.1
O host usa Electron com Node desabilitado no renderer, isolamento de contexto, sandbox e navegação restrita ao loopback. A rede LAN é opt-in na sessão, com código e expiração. O instalador obtém a distribuição oficial do runtime por HTTPS, confere SHA-256 da release e extrai em diretório temporário. O pacote não é assinado e o runtime incorporado não foi construído nesta entrega. O SHA-256 baixado da mesma origem não substitui assinatura de código. Não ignore alertas do sistema nem instale de fontes não confiáveis. Em caso de falha, preserve seus backups e registre a mensagem. A auditoria em Windows real segue pendente.

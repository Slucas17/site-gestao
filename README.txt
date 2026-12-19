MARKETERIZZE GESTÃO — DASHBOARD INICIAL

Este é um protótipo visual local da central de gestão MARKETERIZZE.
Inclui:
- Navegação lateral entre Visão geral, Projetos, Contactos, Estatísticas, Integrações e Configurações.
- Cartões de resumo e lista de projetos.
- Modal para adicionar projetos (apenas demonstração local; não persiste após atualizar).
- Contactos de demonstração inspirados nos testes enviados pelo utilizador.
- Pesquisa, filtro por estado e exportação CSV de demonstração.
- Layout responsivo para desktop e mobile.

COMO ABRIR
1. Crie uma pasta local chamada marketerizze-gestao.
2. Coloque index.html, styles.css, app.js e README.txt nessa pasta.
3. No VS Code, abra a pasta e inicie o Live Server em index.html.
4. Abra o endereço local fornecido pelo Live Server.

IMPORTANTE
Esta versão é apenas a interface inicial e usa dados fictícios/de demonstração.
Ainda NÃO tem autenticação real, ligação ao Supabase, leitura de contactos reais nem Analytics.
Não publique como painel seguro. A próxima etapa será integrar Supabase Auth e estruturar uma tabela central de projetos/leads com origem por projeto, mantendo as políticas RLS.

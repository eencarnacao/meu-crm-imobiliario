# Meu CRM — site sem IA

Este é um ponto de partida de um CRM pessoal. A interface é HTML/CSS/JavaScript simples; o banco e o login usam Supabase. A hospedagem pode ser feita em um plano gratuito compatível, mas limites e condições podem mudar.

## 1) Criar o banco
1. Crie um projeto em https://supabase.com/
2. Abra SQL Editor > New query.
3. Copie todo o conteúdo de `schema.sql`, cole e clique em Run.
4. Em Project Settings > API, copie Project URL e a chave `anon`/publishable.

## 2) Ligar o site ao banco
1. Abra `app.js` num editor de texto/VS Code.
2. Substitua `COLE_A_URL_DO_SUPABASE` pela Project URL.
3. Substitua `COLE_A_CHAVE_PUBLICA_ANON` pela chave pública anon/publishable.
4. Salve o arquivo.

Nunca coloque `service_role` ou chave secreta no navegador. A chave pública anon é usada com RLS; as políticas do schema limitam os dados ao usuário autenticado.

## 3) Testar localmente no Mac
1. Instale VS Code (opcional) ou use um editor de texto.
2. Abra a pasta do projeto no VS Code.
3. Instale a extensão Live Server, clique com o botão direito em `index.html` e escolha Open with Live Server.
   Alternativa: no Terminal, entre na pasta e execute `python3 -m http.server 8000`; depois abra http://localhost:8000.
4. Crie sua conta no formulário. Se a confirmação de e-mail estiver ativa no Supabase, confirme pelo e-mail antes de entrar.

## 4) Importar leads
A importação aceita `.xlsx`, `.xls` e `.csv`. A primeira linha deve conter cabeçalhos. Para o reconhecimento automático, use pelo menos `Nome` e `Telefone` (ou `WhatsApp`). Campos reconhecidos: `E-mail`, `Origem`, `Empreendimento`/`Interesse`.
Faça primeiro um teste com 3 a 5 registros fictícios. Confira telefones e duplicados antes de importar sua carteira real. A importação em lote não deduplica automaticamente.

## 5) Publicar gratuitamente
Uma opção é colocar os arquivos em um repositório GitHub e conectar a um serviço de hospedagem estática com plano gratuito, como Cloudflare Pages. Configure o diretório raiz do projeto e publique. Consulte os limites atuais do provedor antes de depender dele.

## Limitações desta primeira versão
- Não envia notificações push ou e-mails; a agenda é exibida dentro do CRM.
- Não há deduplicação automática na importação ainda.
- O cadastro de retorno cria tarefa e histórico, mas a conclusão de tarefa é separada.
- O histórico detalhado e edição/exclusão de tarefas podem ser ampliados.
- Use apenas dados fictícios até testar login, permissões RLS, importação e backup.
- Não armazene documentos ou dados financeiros sensíveis desnecessários.

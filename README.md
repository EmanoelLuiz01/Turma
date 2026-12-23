# Turma Pontos — EBD (versão conectada ao Supabase)

Aplicativo de pontos para sala de EBD (Escola Bíblica Dominical).
Agora os dados ficam na nuvem (Supabase): professor e alunos veem os
mesmos pontos em qualquer aparelho, com login de verdade.

## Antes de publicar: rodar o schema-v2.sql
As tabelas já foram criadas com o `schema.sql`. Falta a parte 2, que
cria o **código da turma** e a função de entrada do aluno:

1. Abra o painel do Supabase → projeto **turma-pontos** → **SQL Editor**.
2. Cole o conteúdo de `schema-v2.sql` e clique em **Run**.
3. Deve aparecer "Success. No rows returned".

Sem esse passo, o aluno não consegue entrar na turma pelo código.

## Como usar
- **Professor:** crie a conta (nome, e-mail, senha, "Professor").
  No primeiro acesso a turma **EBD — Jovens** é criada sozinha, já com
  os tipos de ponto e recompensas padrão. Na aba **Conta** aparece o
  **código da turma** — compartilhe com os alunos.
- **Aluno:** crie a conta ("Aluno"), confirme o e-mail se o Supabase
  pedir, entre e digite o código da turma. Se o professor já tinha
  cadastrado um aluno com o mesmo nome, os pontos se ligam à conta.
- Se o cadastro pedir confirmação de e-mail, clique no link recebido
  e depois toque em **Entrar**.

## O que tem no app
- **Início:** ranking (pódio dos 3 primeiros) na parte de cima, com
  **Ver tudo** para a aba Ranking, e menu em cartões logo abaixo
  (no celular, 2 por linha).
- **Ranking:** pódio, avatar com iniciais, barra de progresso e pontos.
- **Pontos (professor):** criar e excluir tipos de ponto (excluir um
  tipo não tira os pontos já ganhos).
- **Turma (professor):** lista de alunos; tocando no aluno, abre o
  painel lateral com total, tipos de ponto (botão **Adicionar** em
  cada um), retirada de pontos, últimos pontos e **Excluir aluno**.
- **Prevenção de erros:** trava de toque duplo, botão **Desfazer**,
  retirada não deixa o aluno negativo e retirada acima de 20 pontos
  pede confirmação.
- **Conta:** professor vê código da turma, recompensas e nome da
  turma; aluno vê seus pontos e as recompensas do semestre.

## Segurança
A chave em `js/supabase-config.js` é a **publishable (pública)** —
feita para ficar no site. Quem protege os dados são as regras de
acesso (RLS) do banco: só o professor dono da turma dá/retira pontos,
e o aluno só lê a própria turma. Nunca coloque a chave
`service_role`/secret no site nem no GitHub.

## Estrutura
- `index.html` — estrutura das telas
- `css/styles.css` — visual do app
- `js/supabase-config.js` — URL do projeto e chave pública
- `js/app.js` — lógica: login, telas, pontos, ranking e diálogos

# Turma Pontos — EBD (versão conectada ao Supabase)

Aplicativo de pontos para sala de EBD (Escola Bíblica Dominical).
Agora os dados ficam na nuvem (Supabase): professor e alunos veem os
mesmos pontos em qualquer aparelho, com login de verdade.

## Antes de publicar: rodar os schemas no Supabase
As tabelas já foram criadas com o `schema.sql`. Faltam a parte 2
(**código da turma** e entrada do aluno) e a parte 3 (**dois ou mais
professores na mesma turma** e aluno vendo quem são os professores):

1. Abra o painel do Supabase → projeto **turma-pontos** → **SQL Editor**.
2. Cole o conteúdo de `schema-v2.sql`, clique em **Run**; depois faça o mesmo com `schema-v3.sql`.
3. Deve aparecer "Success. No rows returned".

Sem o v2, o aluno não entra pelo código; sem o v3, um segundo professor não entra na turma.

## Como usar
- **Professor:** crie a conta (nome, e-mail, senha, "Professor").
  Dentro da conta, crie a sua turma (nome padrão **EBD — Jovens**, já
  com tipos de ponto e recompensas padrão) **ou** entre numa turma
  existente digitando o código dela — você vira professor dela também,
  com os mesmos poderes. Uma turma pode ter dois ou mais professores.
  Na aba **Conta** aparece o **código da turma** — compartilhe com
  alunos e com o outro professor.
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
- **Conta:** professor vê código da turma, recompensas, nome da turma
  e a lista de professores; aluno vê seus pontos, as recompensas do
  semestre e **quem são os professores da turma**.

## Segurança
A chave em `js/supabase-config.js` é a **publishable (pública)** —
feita para ficar no site. Quem protege os dados são as regras de
acesso (RLS) do banco: só professor da turma (dono ou co-professor) dá/retira pontos,
e o aluno só lê a própria turma. Nunca coloque a chave
`service_role`/secret no site nem no GitHub.

## Estrutura
- `index.html` — estrutura das telas
- `css/styles.css` — visual do app
- `js/supabase-config.js` — URL do projeto e chave pública
- `js/app.js` — lógica: login, telas, pontos, ranking e diálogos

# Turma Pontos — EBD (versão conectada ao Supabase)

Aplicativo de pontos para sala de EBD (Escola Bíblica Dominical).
Agora os dados ficam na nuvem (Supabase): professor e alunos veem os
mesmos pontos em qualquer aparelho, com login de verdade.

## Antes de publicar: rodar os schemas no Supabase
As tabelas já foram criadas com o `schema.sql`. Faltam a parte 2
(**código da turma** e entrada do aluno), a parte 3 (**dois ou mais
professores na mesma turma** e aluno vendo quem são os professores)
e a parte 4 (**super usuário / administração**):

1. Abra o painel do Supabase → projeto **turma-pontos** → **SQL Editor**.
2. Cole o conteúdo de `schema-v2.sql`, clique em **Run**; depois faça o mesmo com `schema-v3.sql` e com `schema-v4.sql`.
3. Deve aparecer "Success. No rows returned".

Sem o v2, o aluno não entra pelo código; sem o v3, um segundo
professor não entra na turma; sem o v4, a conta de administrador
não enxerga a área de Administração.

## Como usar
- **Professor:** crie a conta (nome, e-mail, senha, "Professor").
  Dentro da conta, crie a sua turma (nome padrão **EBD — Jovens**, já
  com tipos de ponto padrão) **ou** entre numa turma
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
- **Conta:** professor vê código da turma, nome da turma, entrar em
  outra turma e a lista de professores; aluno vê seus pontos e
  **quem são os professores da turma**.
- **Administração (super usuário):** conta com papel `admin` não
  entra no fluxo de turma; vê **todas as turmas** (nome, código,
  nº de alunos/professores) e, tocando numa, os detalhes dela
  (professores, alunos com pontos, tipos de ponto), podendo
  **excluir turma ou aluno**; na aba **Usuários** vê todos os
  cadastros (nome, e-mail, papel) e pode **excluir usuário**
  (menos a si mesmo). Toda exclusão pede confirmação.

## Super usuário (admin)
Não dá pra criar conta de admin pelo cadastro do app — de propósito,
pra ninguém se promover sozinho. O caminho é:

1. Crie a conta normalmente no app (pode ser como professor), com
   um e-mail e uma senha forte, só seus.
2. Rode o `schema-v4.sql` no SQL Editor (se ainda não rodou).
3. No SQL Editor, promova a conta (troque o e-mail pelo dela):

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'EMAIL-DA-CONTA');
   ```

4. Saia e entre de novo no app com essa conta: abre direto na
   **Administração**. Guarde bem essa senha — ela apaga qualquer
   turma e qualquer usuário, sem desfazer.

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

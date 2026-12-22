# Turma Pontos — EBD

Aplicativo de pontos para sala de EBD (Escola Bíblica Dominical), versão de teste para demonstração aos professores.

## Como ver
Abra o link do GitHub Pages deste repositório no navegador (celular ou computador).

Contas de demonstração:
- Professor: usuário `professor`, senha `1234`
- Aluno: usuário `aluno`, senha `1234`

Ou toque nos botões **Professor** / **Aluno** na tela de entrada.

## O que tem no app
- **Início:** "Em breve..."
- **Ranking:** só a tabela do ranking.
- **Pontos:** o professor cria e exclui tipos de ponto (excluir um tipo não tira os pontos já ganhos).
- **Turma:** lista de alunos com botão **+**. Tocando no aluno, abre um diálogo para escolher o tipo de ponto; no fim do diálogo fica a opção **Excluir aluno**.
- **Conta:** recompensas do semestre e nome da turma.

## Observação
Nesta versão de teste, os dados ficam salvos no navegador de cada pessoa (não sincronizam entre aparelhos). A próxima etapa é conectar um banco de dados (Supabase) para professor e alunos verem os mesmos dados.

## Estrutura
- `index.html` — estrutura das telas
- `css/styles.css` — visual do app
- `js/dados.js` — dados iniciais e contas de demonstração
- `js/app.js` — lógica: login, telas, pontos, ranking e diálogos

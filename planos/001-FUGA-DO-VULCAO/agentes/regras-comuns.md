# Regras comuns às frentes da Onda 1

- Tudo em português do Brasil, com acentos: textos, comentários, documentação e commits.
- Leia antes: `docs/decisoes.md`, `src/shared/config.ts`, `src/engine/tipos.ts`, `src/engine/trilha.ts`, `src/scene/contrato.ts`.
- Trabalhe só na sua pasta de trabalho e só nos arquivos da sua frente. Não toque em `D:\projetos\jogo_ludo*` nem nas pastas das outras frentes. Os contratos citados acima são do orquestrador: se precisar mudar um, faça a menor mudança que acrescente (sem renomear nem remover) e diga no relatório.
- O código veio do Ludo: apague o que não serve mais na sua frente e adapte os testes dela. Fora da sua frente o `tsc` global vai falhar até a junção; confira os seus arquivos e rode os seus testes.
- Comportamento novo com teste (vermelho e depois verde). Testes que importam: regras, contas e estados; não teste aparência.
- Código simples, comentários curtos e só quando ajudam.
- Nunca invoque agentes. Não faça push, não troque de branch, não use o tablet nem o adb.
- **Comandos:** sem `sleep` nem laços de espera. O que termina sozinho roda em primeiro plano; servidor vai para background pela ferramenta e é encerrado no fim. Comando lento é dividido em partes independentes, rodadas ao mesmo tempo numa só chamada, sem cortar nem rarear nenhuma verificação e sem sobrecarregar a máquina. Script de medição termina em cerca de 1 minuto, salvo se o resultado exigir mais. Um teste que não devolve a vez ao Node por 60 s derruba o Vitest: divida em arquivos.
- **Sem pedidos de aprovação:** o usuário está ausente e um comando que abra confirmação trava tudo. Use comandos curtos e simples, um propósito por chamada; leia, crie e edite arquivos com as ferramentas próprias (Read, Write, Edit, Grep, Glob). Para git em outra pasta, `git -C <pasta>`. Evite `rm -rf`, curingas em exclusão, `eval`, `$(...)` aninhado e scripts longos embutidos: grave o script num arquivo temporário e rode. Arquivo versionado sai com `git rm <caminho>`; temporário vai para o diretório temporário e pode ficar lá. Não escreva em `.git`, `.claude` nem em configuração do sistema. Se um comando for negado ou bloqueado, não contorne: siga com outra parte e diga no relatório.
- Antes de apagar algo que não foi você que criou e que não faz parte da sua frente, veja o que é e pergunte no relatório.
- Use porta própria no Vite (`--port N --strictPort`): cena 5311, telas 5312, partida 5313, música 5314.
- Faça commits pequenos na sua branch ao longo do trabalho, terminando a mensagem com `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. A documentação da sua frente vai no mesmo commit, em `docs/<frente>.md` (não edite `decisoes.md` nem `diario.md`).
- Relatório final curto: o que ficou pronto, evidência dos testes, mudanças em contrato, desvios e pendências. Sem despejar código.

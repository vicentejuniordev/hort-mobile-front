# MOB-25 — Rede, isolamento de sessão e diagnóstico de falhas

Implementação em 28/11/2026, na branch `feat/mob-25-network-session-telemetry`, sobre `2851edb` da MOB-24. O PR tem como base a branch da MOB-24 enquanto o PR #22 aguarda revisão/merge. Não exige alteração de API, dependência ou migration.

## Rede e repetição segura

O transporte recusa uma solicitação já cancelada antes de chamar `fetch`, inclusive em POST de contratação. Também recusa confirmação tardia quando o transporte ignora o cancelamento ou o timeout durante a leitura. O primeiro motivo de interrupção prevalece: um cancelamento anterior não vira timeout depois.

Caminhos com barra invertida, fragmentos e caminhos normalizados que saem da origem/prefixo da API são recusados antes do transporte. A validação inclui travessia codificada como `%2e%2e`, impedindo envio de credenciais fora da base configurada.

Respostas não JSON com HTTP 401 preservam a sessão e retornam `invalid_response`, assim como as falhas de infraestrutura 502/503. Não iniciam refresh nem encerram uma sessão que acabou de ser renovada. Uma rejeição de autenticação JSON continua com o limite existente: um refresh compartilhado e uma repetição. Consultas e mutações do TanStack Query continuam com `retry: false`; escritas não ganham repetição automática por indisponibilidade.

A contratação conserva a chave e o payload persistidos da MOB-21; cancelamento e demais escritas conservam seus fluxos de recuperação de resultado incerto. A ausência de resposta não comprova falha no servidor. Não foi alterado o caso especial de rotação de refresh com resposta perdida: exigir login continua necessário para não reutilizar credencial possivelmente consumida. Falhas de rede em consultas e no bootstrap conservam as credenciais para nova tentativa explícita.

## Isolamento de sessão

Além da geração que protege logout e troca de conta, requisições privadas capturam uma revisão de conta/perfil. Alterar modo, ID ou perfis invalida a conclusão de requisições iniciadas na revisão anterior, mesmo após alternar de cliente para produtor e voltar. Respostas tardias são recusadas com `cancelled`; um 401 antigo não inicia refresh na revisão nova.

Uma renovação compartilhada já iniciada pode concluir e persistir o novo par de tokens após a troca de modo. Apenas a requisição da revisão antiga é descartada. Isso evita interromper a rotação e perder a sessão de quem continua usando a conta. O cancelamento individual também não interrompe a renovação das outras consultas. Uma escrita já enviada pode ter sido processada pelo servidor; descartar sua resposta não desfaz a operação.

## Diagnóstico sem dados pessoais

`failureDiagnostics`, em `src/shared/api/diagnostics.ts`, recebe falhas do cliente HTTP de produção e mantém somente as últimas 50 em memória. Cada registro contém exclusivamente área funcional enumerada, método, status e uma categoria restrita (`network_error`, `timeout`, `invalid_response` ou `http_error`). Códigos de domínio livres são reduzidos a `http_error`.

Não recebe URL, parâmetros de busca, IDs de recursos, tokens, senha, CPF/CNPJ, cabeçalhos, chave de contratação, corpo, mensagem, detalhes do servidor ou stack. Cancelamentos esperados não entram no registro. `snapshot()` retorna cópias e `clear()` limpa o buffer; podem ser usados na investigação em depuração. Exceções do coletor não interferem no resultado nem provocam repetição da solicitação.

Este é diagnóstico local de falhas HTTP. Não há persistência, envio externo, coleta de crashes nativos ou painel remoto. Monitoramento remoto de produção ainda requer serviço/destino configurado e integração própria; não é comprovado por esta entrega.

## Verificação

- Lint e TypeScript aprovados, incluindo a verificação adicional dos scripts de contratação.
- 192 testes mobile aprovados, incluindo 13 novos cenários de transporte, privacidade, infraestrutura e isolamento. Permanecem cobertos refresh concorrente, logout, bootstrap offline, repetição com a mesma chave/payload e reinício de contratação incerta.
- Contrato e tipos gerados sincronizados; fixtures verificadas pela suíte. Nenhuma alteração de contrato.
- Prettier dos arquivos entregues e `git diff --check` aprovados. A configuração TypeScript versionada foi conferida separadamente para preservar a edição local preexistente.
- Exportação Android/Hermes aprovada em `/tmp/hort-mob25-android-export`. É validação de empacotamento; não produz APK nem comprova execução em aparelho.

O PR #22 já apresentava falha no job `offer-e2e` antes desta task: o checkout do backend privado retorna HTTP 403 no run `46134977788`, antes de executar testes. O mantenedor precisa corrigir o acesso de leitura de `HORT_BACKEND_READ_TOKEN` ao repositório backend para executar esse job. O check principal daquele PR passou. Nenhum secret ou configuração de acesso foi alterado nesta task.

As validações automatizadas não substituem testes de conectividade, suspensão e retomada em aparelhos Android/iOS. A alteração preexistente de `tsconfig.json`, o plano original não versionado e `.env.local` permanecem fora dos commits. Próxima task sequencial: MOB-26, dependente do contrato real de exclusão da MOB-27.

Referências consultadas: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [índice oficial Expo](https://docs.expo.dev/llms.txt) e [repetição de consultas no TanStack Query](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries).

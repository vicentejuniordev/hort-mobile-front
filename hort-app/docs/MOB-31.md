# MOB-31 — Preparação de implantação e restauração com exclusões preservadas

01/12/2026, branch `chore/mob-31-release-readiness`, sobre main mobile `607758b`, após merge do PR #27. Entrega principal no [PR backend #22](https://github.com/vicentejuniordev/hort-backend/pull/22), revisão `37070c154c6a09ee0b0a415b25fc53e107156273`, preparada em checkout isolado sobre `f9dc9ed`. **Aceite operacional da MOB-31 pendente:** o responsável informou que domínios e serviços de homologação/produção ainda não foram definidos.

## Backend preparado

- Configuração opt-in `core.production`, sem leitura de `.env`, com validação de hosts/origens HTTPS, segredo forte, PostgreSQL por rede com TLS/CA, SMTP STARTTLS e cache compartilhado no banco. Confiança em cabeçalhos de proxy exige configuração explícita; por padrão o cliente não controla a indicação de HTTPS nem o IP usado pelo throttle via X-Forwarded-For.
- Logs de implantação limitados a nível, área enumerada e status; mensagens, corpos, exceções, URLs, tokens e dados pessoais não são renderizados pelo handler. Logs do provedor/ingress e alertas continuam sendo uma configuração externa.
- `check_shared_cache` verifica uma chave temporária em dois processos, sem limpar o cache. Manutenção de sessões e blacklist expiradas permanece nos comandos oficiais `clearsessions` e `flushexpiredtokens`, com testes que preservam credenciais ativas.
- Migration `users/0004_account_erasure_journal`: chave UUID interna por conta e registro mínimo de UUID/data de exclusão. O serviço grava o registro na mesma transação da remoção, sem e-mail/documento/senha no registro. A chave não aparece no contrato público.
- Exportação assinada em arquivo privado novo e reaplicação administrativa transacional, por UUID, no destino offline de restauração. Sem `--apply` o comando apenas simula. Arquivo adulterado é recusado, uma nova conta que reutilize e-mail/documento é preservada e repetir a reaplicação é seguro.
- CI backend passa a exercitar backup anterior à exclusão, restauração em banco novo e reaplicação, além de cache entre processos e manutenção. O [runbook backend](https://github.com/vicentejuniordev/hort-backend/blob/37070c154c6a09ee0b0a415b25fc53e107156273/docs/MOB-31.md) descreve implantação, migração, rollback compatível, retenção e gates de operação.

O CI mobile fixa essa revisão backend para que as jornadas continuem cobrindo as novas migrations e a exclusão com registro. Não houve mudança de UI, dependência ou payload público no mobile. Nenhum secret ou permissão foi alterado.

## Verificação

- 232 testes backend aprovados em PostgreSQL 18 descartável, sem ignorados, incluindo a concorrência anterior. As configurações de produção foram novamente verificadas após o ajuste de confiança no proxy.
- Migração real de duas contas legadas da 0003 para UUIDs distintos na 0004; migrations sem divergência. Cache compartilhado confirmado entre dois processos.
- `pg_dump` custom e `pg_restore --exit-on-error --single-transaction` em outro banco novo; `dumpdata` integral idêntico antes da reaplicação e `migrate --check` aprovado. Simulação preserva a conta restaurada; aplicação remove a conta original, mantém o histórico/valor/programação da contraparte e a segunda aplicação remove zero contas.
- OpenAPI exportado/validado em PostgreSQL idêntico ao snapshot mobile; contrato e tipos gerados sincronizados. Não foi necessário alterar `contracts/source.json` ou gerar novos tipos.
- Lint, TypeScript, 210 testes mobile, Prettier do conteúdo versionado e `git diff --check` aprovados.
- Treze cenários E2E mobile aprovados contra o novo backend, com Django/JWT real em SQLite descartável, incluindo cadastro, publicação, contratação, cancelamento, exclusão e retomada. Não substituem testes em aparelhos.

Todos os ensaios usaram serviços e bancos descartáveis. O checkout e o backend em execução do desenvolvimento foram preservados. Os arquivos de dados/credenciais de ensaio não são versionados nem enviados como artifacts.

## Pendências de implantação e aceite

HSTS inicia por uma hora sem incluir subdomínios nem preload. `check --deploy` mantém somente W005/W021, decisões deliberadas enquanto não houver domínio validado; não foram silenciados. A política definitiva precisa ser revista com o ingress/domínio escolhido.

Antes de aceitar a MOB-31, ainda é necessário escolher e comprovar: domínios/HTTPS, ingress e servidor WSGI/ASGI, banco/TLS real, SMTP e recuperação por e-mail real, proteção contra abuso na borda, estáticos, cache no ambiente, agendas de manutenção, alertas, retenção e procedimento de suporte. Nenhuma publicação, migração compartilhada, mensagem por e-mail ou cron foi executado.

O registro assinado não é criptografado nem comprova sozinho sua completude. É preciso preservá-lo de forma privada e durável fora do conjunto restaurado, cobrindo as exclusões até o encerramento das escritas. Exportação periódica deixa uma janela de perda, e a tabela no próprio banco não resolve a perda integral desse banco. Registro incompleto/ausente impede reabrir uma restauração ao público.

Fazer backup completo após a migration 0004. Backups anteriores não contêm UUIDs e exclusões anteriores não ganham registros retroativos; é necessário inventariar esses backups e definir seu tratamento antes de restaurá-los. Não voltar diretamente a um binário antigo para cadastros após a coluna obrigatória: rollback precisa preservar os dados e a compatibilidade da chave. Aplicar primeiro o complemento backend e suas migrations na futura integração operacional.

A MOB-30 continua com cinco sessões humanas pendentes e seu roteiro já preparado. A próxima task técnica é a MOB-32, candidato a lançamento/metadados, dependente de contas e decisões de distribuição.

A edição preexistente de `tsconfig.json`, o plano original não versionado e `.env.local` foram preservados fora dos commits.

# MOB-26 — Exclusão de conta e acessibilidade

Implementação sobre a main `7ca17eb`, na branch `feat/mob-26-account-deletion-accessibility`. A dependência de backend foi antecipada a pedido do responsável: [MOB-27, PR backend #21](https://github.com/vicentejuniordev/hort-backend/pull/21), revisão `62e0ae842e5f6b1029fbede8abcb522472ffc075`. Integrar o backend e aplicar `users/0003` antes de disponibilizar esta versão mobile. Nenhum ambiente compartilhado foi atualizado.

## Fluxo no app

Cliente e produtor encontram **Excluir minha conta** em Conta. A rota `/excluir-conta` é protegida por sessão e usa a mesma tela nos dois modos. Primeiro consulta `GET auth/account-deletion/`, com prazo, efeitos e retenção vindos do servidor. Versão desconhecida, resposta inválida, serviço antigo e falha de consulta impedem a exclusão e oferecem nova consulta.

Após ler, a pessoa informa sua senha atual e digita `EXCLUIR`. **Revisar exclusão** abre uma confirmação que pode ser cancelada sem POST. A confirmação final envia somente senha, confirmação e versão da política; não aceita um ID de outra conta. A senha mantém os espaços do contrato, fica apenas em memória e é limpa da tela ao iniciar o envio. Não é persistida nem registrada em diagnóstico.

Somente HTTP 204 confirma a exclusão. Então a sessão remove credenciais, rascunho privado de contratação e cache; não tenta logout ou refresh de uma conta que já foi removida. A mensagem de conclusão informa o encerramento de todas as sessões. Falha na limpeza segura mantém o app bloqueado e exige concluir a limpeza local. Uma confirmação antiga não remove um login novo.

Um comando compartilhado impede envios concorrentes. Se a tela fechar após enviar, uma resposta confirmada ainda conclui a limpeza da mesma sessão; não afeta outra geração de conta. Timeout, indisponibilidade ou resposta incompatível não anunciam sucesso e não repetem o POST. A tela bloqueia novo envio até verificar a conta ou sair localmente. Uma rejeição de login posterior não é apresentada como prova de exclusão. Senha incorreta e 429 têm tratamento próprio.

## Acessibilidade e teclado

- `Input` associa cada erro ao campo por descrição e estado inválido na web; no nativo, inclui o erro na dica acessível e mantém anúncio da mensagem. IDs de erros são próprios de cada instância, inclusive das duas senhas do cadastro.
- A validação de login, cadastro e recuperação/redefinição direciona o foco ao primeiro campo inválido. Campos de uma linha preservam o teclado ao enviar; a tela decide quando fechá-lo após validação. A web usa a opção compatível com React Native Web, e Android/iOS usam `submitBehavior`.
- Botões têm nome acessível explícito, além de estado ocupado/desabilitado. A confirmação oferece ações descritivas e identifica visualmente a ação destrutiva. Diálogos passam a rolar em altura limitada, para manter as ações alcançáveis em telas pequenas e com texto ampliado.
- Sem nova dependência, fonte ou asset. A tela reutiliza Conta, tema e componentes existentes; não implementa funcionalidades demonstrativas.

## Contrato, backend e CI

Snapshot e tipos derivam do OpenAPI da revisão backend acima, exportado com PostgreSQL para preservar os limites numéricos. A página externa real é `/excluir-conta/` no domínio do backend, com confirmação de identidade, CSRF e política de referência compatível com formulários da própria origem.

O job E2E fixa essa revisão de backend. Continua dependendo de `HORT_BACKEND_READ_TOKEN` com acesso de leitura e `HORT_OFFER_E2E_ENABLED=true`. O novo job `public-accessibility` roda separadamente e não precisa desses secrets nem da API. Não foram alteradas credenciais ou configurações de acesso.

## Verificação

- Lint, TypeScript, contrato/fixtures, Prettier e diff aprovados. 206 testes mobile aprovados: 11 novos de política/comando/contrato e três de limpeza/isolamento de sessão.
- Oito cenários Playwright aprovados com Django/JWT real em SQLite descartável: desistência, senha incorreta, exclusão confirmada, resposta perdida após remoção efetiva, página externa, as duas jornadas anteriores de ofertas e três jornadas públicas de teclado/descrições acessíveis. A perda da resposta é injetada depois de um 204 real, sem simular a regra de exclusão do backend.
- Os três testes públicos usam viewport 320 × 640 e podem ser executados sem backend com `npm run e2e:accessibility`. A suíte completa usa o runner existente `npm run e2e:offers`, com o checkout backend deste PR e os parâmetros documentados na MOB-24.
- Backend: 218 testes aprovados em PostgreSQL 18 descartável, sem ignorados, incluindo exclusão com relações protegidas, rollback, credenciais, CSRF e concorrência com compra/refresh/escritas por JWT e sessão Django.
- Exportação Android/Hermes aprovada. Não produz APK nem comprova execução nativa.

Os testes web verificam nomes/descrições na árvore acessível e navegação de teclado. Não substituem TalkBack/VoiceOver, teclado virtual, fonte ampliada, área segura ou ciclo de vida em aparelhos. O aceite físico desses itens permanece pendente. Também permanecem pendentes domínio HTTPS da página externa, cache compartilhado e procedimentos operacionais de retenção/restauração descritos na MOB-27/MOB-31.

Na supervisão Android/iOS: percorrer cadastro e recuperação com leitor de tela; ampliar a fonte e confirmar rolagem dos campos/diálogos; usar o teclado para avançar/corrigir campos; cancelar a confirmação sem escrita; testar senha incorreta e rede interrompida com conta sintética; conferir limpeza de sessão/rascunho após um 204. Não usar uma conta de produção nesses ensaios.

`tsconfig.json` local, plano original não versionado e `.env.local` foram preservados fora dos commits. Os serviços e bancos dos ensaios são descartáveis. Próxima task sequencial após revisão/integração das MOB-26/27: MOB-28, revisão da gestão do produtor e remoção de controles de demonstração.

Referências técnicas: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [Expo Router](https://docs.expo.dev/versions/v58.0.0/sdk/router/), [acessibilidade React Native](https://reactnative.dev/docs/accessibility), [TextInput](https://reactnative.dev/docs/textinput) e [CSRF Django](https://docs.djangoproject.com/en/6.1/ref/csrf/).

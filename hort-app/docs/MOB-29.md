# MOB-29 — Retomada e consultas sem repetição desnecessária

Implementação em 01/12/2026, na branch `feat/mob-29-app-resume-performance`, sobre main `7bca26b`, após merge do PR #25 (MOB-28). Expo SDK 58. Não exige nova dependência, contrato, migration ou configuração de backend.

## Retomada

Catálogo, produtos, planos, assinaturas e agenda já usam o TanStack Query. O `PrivateQueryProvider` conecta o `AppState` nativo ao `focusManager`; a web usa visibilidade do documento. Consultas ativas vencidas são revalidadas ao retornar, com renovação centralizada da sessão quando a API rejeita o access. Não foi acrescentado polling, renovação antecipada por timer ou repetição automática de comandos.

Conta, política de exclusão e formulários de produto/endereço usavam `useFocusedResource`, que observava somente a navegação. Permanecer na mesma rota durante a suspensão não provocava nova consulta. Agora `observeForeground` combina a vida da rota com o foco do app: inicia uma leitura ao entrar em uma rota ativa, aborta sua leitura ao suspender/sair e inicia outra ao retornar. Eventos repetidos com o mesmo foco não repetem a consulta; desmontar remove a inscrição. A lista paginada de endereços aplica o mesmo mecanismo e recomeça na primeira página para evitar misturar páginas de momentos diferentes.

Respostas de leituras abortadas continuam impedidas de atualizar a tela. Formulários mantêm seu estado e a proteção de campos já editados; o ciclo de vida não envia nem repete POST/PATCH/DELETE. A política de exclusão é relida, mas o comando de exclusão mantém seu próprio ciclo de confirmação e resultado incerto.

A validação da sessão ocorre nas leituras privadas e, ao iniciar o processo, no bootstrap existente. Telas sem consulta, como o resumo estático do produtor, não geram um `/me/` adicional a cada retorno. Um access expirado renova mediante 401; refresh rejeitado exige login. Falha de leitura de rede preserva a sessão para recuperação explícita ou na próxima retomada. A regra existente para resultado incerto da rotação permanece: não reutilizar refresh possivelmente consumido.

## Cache e listas

A lista de planos, as cestas e os detalhes de plano/cesta/item forçavam `staleTime: 0`, repetindo consultas ao navegar entre gestão, composição e prévia. Passam a usar a janela de 30 segundos já adotada no cache privado e nos produtos. As chaves continuam isoladas por geração/conta/modo. Alterações continuam invalidando consultas antes/depois dos comandos; uma escrita ou atualização manual não espera a janela vencer. A revisão de contratação conserva sua consulta fresca específica.

Catálogo, produtos, planos, cestas, composição do produtor, assinaturas, agenda e endereços já usam listas virtualizadas; foram mantidas. Os detalhes de oferta e assinatura têm composição limitada pelo contrato e não exigem uma nova lista aninhada. Não houve ajuste especulativo de buffers de renderização nem medição de FPS nativo.

## Verificação

- 210 testes aprovados, incluindo quatro novos cenários de foco, cancelamento, desmontagem, cache recente/invalidação e revalidação de consultas vencidas observadas. O teste com `QueryObserver` real confirma ausência de refetch de consultas sem observador, eventos repetidos e repetição em loop após erro.
- Lint, TypeScript, contrato/tipos gerados, Prettier dos arquivos entregues e `git diff --check` aprovados. A configuração TypeScript versionada é preservada; a edição local preexistente fica fora dos commits.
- Doze cenários E2E com Django/JWT real em banco SQLite descartável, incluindo os nove cenários anteriores e três novos de retomada/cache/sessão revogada. O cenário antigo de falha na prévia agora vence o cache antes de injetar a falha, mantendo as duas verificações de recuperação de paginação.
- O teste de expiração encurta a validade de um access obtido por login real, assinado exclusivamente com a chave aleatória do runner descartável. O backend realmente rejeita o token expirado e emite o par rotacionado. O teste não usa nem imprime a chave de desenvolvimento. Falha de rede é injetada apenas no transporte da leitura, e revogação usa logout real no banco de ensaio.
- Health e OpenAPI aprovados (27 rotas) no backend de desenvolvimento em `http://localhost:8000/api/v1/`, com o verificador somente de leitura. O mesmo serviço recusou o hostname `127.0.0.1` com 400; nenhuma configuração foi alterada.
- Exportação Android/Hermes em diretório temporário. É empacotamento JavaScript, não build instalável nem medição de desempenho em aparelho.

Para reproduzir os testes com banco próprio descartável, usar o runner documentado na MOB-24/MOB-28:

```bash
HORT_E2E_BACKEND_DIR=/caminho/hort-backend \
HORT_E2E_PYTHON=/caminho/venv/bin/python \
npm run e2e:offers
```

O runner usa o código backend local, mas cria serviço/banco próprios e remove banco/manifesto ao encerrar. O serviço e os dados já em execução no desenvolvimento não recebem as escritas de ensaio. Backend usado: `f9dc9ed`, já compatível com a revisão fixada no CI. A nova suíte é descoberta pelo job E2E existente, sujeito ao acesso de leitura ao backend privado.

## Limites e próxima etapa

As mudanças de visibilidade E2E exercitam a retomada web. Os testes do observador cobrem a regra compartilhada com o `AppState`; não comprovam a suspensão do processo, SecureStore, economia de bateria, memória, FPS ou retomada do sistema operacional em Android/iOS. Continuam pendentes ensaios físicos com access expirado/refresh revogado, suspensão prolongada, encerramento do processo, rede intermitente e formulários sujos. Conferir também que uma contratação incerta preserva chave/payload após reinício, conforme MOB-21/MOB-25, sem envio provocado pelo retorno ao primeiro plano.

A edição local de `tsconfig.json`, o plano original não versionado e `.env.local` permanecem fora dos commits. Próxima tarefa do plano: MOB-30, sessões acompanhadas de uso com clientes; sua realização depende de participantes e aparelhos e não pode ser substituída pelos testes automatizados.

Referências: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [índice Expo](https://docs.expo.dev/llms.txt), [Expo Router SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/router/), [TanStack Query em React Native](https://tanstack.com/query/latest/docs/framework/react/react-native), [revalidação por foco](https://tanstack.com/query/latest/docs/framework/react/guides/window-focus-refetching) e [AppState](https://reactnative.dev/docs/appstate).

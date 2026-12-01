# MOB-28 — Acessibilidade e estados da gestão do produtor

Implementação em 01/12/2026, na branch `feat/mob-28-producer-accessibility`, sobre a main `b9a5f1e`, após integração do PR mobile #24 (MOB-26). Backend local usado nos ensaios: `f9dc9ed`, merge do PR #21 (MOB-27). Não exige novo contrato, migration, dependência ou asset.

## Conferência do plano

O plano `MOBILE_IMPLEMENTATION_PLAN.md` foi confrontado com as rotas, funcionalidades, testes e registros `MOB-01` a `MOB-26` existentes. Fundação, cadastro dos dois perfis, sessão, recuperação, conta/endereços, catálogo, produtos, planos/cestas/itens, consulta/agenda, contratação/cancelamento, repetição idempotente, diagnóstico de rede e exclusão possuem implementação. As tarefas de backend foram tratadas como complementos nos registros correspondentes; a numeração dos documentos mobile não significa que todas as tarefas foram executadas neste repositório.

A MOB-26 documenta a integração do serviço de exclusão da MOB-27, já presente no backend consultado. Por isso, a próxima etapa do mobile é a MOB-28. Os registros anteriores também distinguem implementação de aceite: aparelhos Android/iOS, leitor de tela nativo, links HTTPS, distribuição, homologação e operação continuam com pendências. O MVP implementado não equivale a lançamento público aprovado.

## Alterações

- `ProductInput`, compartilhado pelos formulários de produto, plano, cesta e quantidade, associa erros por ID próprio na web e por dica acessível no nativo. As mensagens mantêm anúncio acessível. Campos de uma linha preservam o teclado ao enviar, seguindo o padrão já usado pelo `Input` público.
- `ProductSelect` também descreve seus erros e recebe a referência do formulário, permitindo focar a categoria/unidade inválida. O diálogo limita sua altura e permite rolar opções e cancelar em orientação horizontal. A seleção continua usando valores reais do contrato.
- Erros de comandos em produto, plano, cesta e quantidade direcionam o foco ao campo correspondente; o produto aguarda o fim do estado ocupado antes de focar. Validações locais continuam impedindo envios inválidos.
- Campos passam a ter altura mínima de 48 e textos legíveis. Cartões de produto usam a largura disponível, mantendo a lista virtualizada e a escolha existente entre uma e duas colunas conforme largura/fonte nativa. As ações podem quebrar linha e o cabeçalho acomoda o botão de adicionar em telas estreitas.
- O formulário de produto usa ajuste de teclado específico por plataforma, consistente com os formulários de planos. A gestão de planos/cestas inclui proteção inferior da área segura.
- Removidas `ProducerSectionScreen` e `TechnicalAccountScreen`, ambas sem referências/importações, com mensagens antigas sobre recursos futuros. Removido o estilo exclusivo do aviso antigo. Resumo, produtos, planos e conta usam as telas reais; o resumo não inventa ganhos, assinantes ou entregas.

Foram revisados carregamento, vazio, falha, paginação, confirmação destrutiva e resultado incerto nos componentes existentes. Permanecem os bloqueios de repetição de escrita e a orientação de consultar dados atualizados. O teste anterior de jornada real continua cobrindo exclusão protegida e desativação da oferta, com preservação de histórico.

## Verificação

- Lint, TypeScript, suíte existente de testes, contrato/tipos gerados e `git diff --check` aprovados.
- Prettier aprovado para código, testes, scripts, E2E e configurações entregues. A edição local preexistente de `tsconfig.json` permanece fora dos commits.
- Nove cenários Playwright com API Django/JWT real em SQLite descartável: exclusão/resultado incerto/página externa, jornada produtor → cliente, prévia paginada, três jornadas públicas e a nova jornada de acessibilidade da gestão.
- O novo cenário verifica foco e descrições acessíveis em produto/categoria/plano/cesta/quantidade, cancelamento do seletor em 640 × 320, criação real e correção após validação inválida. Em 320 × 640, amplia os textos para 28 px e confere limites do cartão/ações e alvo mínimo de 48 px. A captura `producer-large-text.png` foi inspecionada; fica em `test-results/`, ignorado pelo Git.
- Exportação Android/Hermes concluída em diretório temporário. Não produz APK nem comprova execução em aparelho.

Execução reproduzível, com dependências frontend/backend e Chromium instalados:

```bash
HORT_E2E_BACKEND_DIR=/caminho/hort-backend \
HORT_E2E_PYTHON=/caminho/venv/bin/python \
npm run e2e:offers
```

O runner existente cria e remove banco/manifesto próprios e recusa porta de API ocupada; não usa o banco configurado do desenvolvimento. A nova jornada é descoberta pelo job E2E existente, que depende do acesso de leitura ao backend documentado na MOB-24. Nenhum secret foi alterado.

## Aceite em aparelhos e sequência

Continuam pendentes TalkBack/VoiceOver, fonte ampliada do sistema, teclado virtual, áreas seguras e orientação nos aparelhos Android/iOS. A ampliação CSS é uma regressão web e não substitui Dynamic Type/fontScale nativo. Em supervisão: percorrer os quatro formulários, corrigir o primeiro campo inválido, rolar/cancelar seletores em paisagem, usar fonte máxima, conferir ações de cartões e botões após abertura do teclado, cancelar exclusões e verificar recuperação de rede com dados sintéticos.

A alteração local de `tsconfig.json`, o plano original não versionado e `.env.local` foram preservados fora dos commits. Nenhuma build foi distribuída ou submetida. Próxima tarefa de implementação: MOB-29, desempenho, ciclo de vida e retomada, mantendo pendente o aceite físico da MOB-28.

Referências: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [índice Expo](https://docs.expo.dev/llms.txt), [Expo Router SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/router/), [acessibilidade React Native](https://reactnative.dev/docs/accessibility), [TextInput](https://reactnative.dev/docs/textinput), [Modal](https://reactnative.dev/docs/modal) e [KeyboardAvoidingView](https://reactnative.dev/docs/keyboardavoidingview).

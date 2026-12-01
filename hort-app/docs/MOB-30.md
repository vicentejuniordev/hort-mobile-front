# MOB-30 — Preparação de testes de uso e correções na jornada do cliente

Trabalho iniciado em 01/12/2026 na branch `feat/mob-30-customer-usability`, sobre main `c5c8147`, após merge do PR #26 (MOB-29). **Aceite da MOB-30 pendente: 0 de 5 sessões acompanhadas registradas.** Não foram recrutadas pessoas, agendadas sessões ou distribuídas builds nesta execução.

## Entrega disponível para revisão

O [roteiro de sessões](MOB-30_USABILITY_PROTOCOL.md) define preparação de ambiente/build, tarefas sem induzir caminhos de navegação, perguntas de compreensão, registro S01–S05, classificação de problemas e reteste. Cadastro, preço/cobrança, dias distintos, programação, desistência e cancelamento são avaliados. A matriz de aparelhos e a disponibilidade dos participantes precisam ser preenchidas pela equipe antes da execução; nenhum resultado humano foi presumido.

A revisão técnica da jornada encontrou dois obstáculos verificáveis no código. São achados de revisão/automação, não observações de clientes:

| ID | Evidência | Correção |
|---|---|---|
| H01 | Boas-vindas e login exibiam Google/WhatsApp/Facebook como acesso, mas `SocialAccess` somente abria um aviso de indisponibilidade | Removidos os controles, o subtítulo “Outras formas de acesso”, o componente sem implementação e suas referências de assets no objeto usado pelo app; login/cadastro reais por e-mail permanecem. As imagens originais do repositório não foram apagadas |
| H02 | Ao tocar Revisar contratação no fim de sete cestas sem selecionar dias, `localError` era definido no topo sem reposicionar a rolagem | A validação agora usa o mesmo retorno ao início da tela usado na troca de etapas e mantém anúncio acessível da mensagem |

A descrição inicial passa a falar em planos de alimentos, coerente com o catálogo existente. As cores, fontes, componentes e navegação seguem o padrão do projeto. Não há login social novo, pagamento, logística ou alteração de contrato.

## Automação e validação técnica

`e2e/customer-journey.spec.mjs` percorre as telas reais em 320 × 640 com uma conta sintética nova: boas-vindas → escolha de cliente → cadastro em três etapas → erro/correção de CPF → login → oferta real de sete cestas → erro visível de dias → seleção sem dias repetidos → revisão/alteração de dias → contratação confirmada → desistência do cancelamento → cancelamento confirmado. Confere uma criação de conta, uma contratação com sete programações, valor de `43.75`, nenhum cancelamento ao desistir, um cancelamento confirmado e preservação do valor/histórico. A asserção do valor é limitada ao cartão de detalhe da assinatura para evitar confundi-lo com telas de catálogo ainda montadas.

O runner existente aceita argumentos do Playwright, permitindo executar a nova jornada isoladamente sem alterar a configuração de CI:

```bash
HORT_E2E_BACKEND_DIR=/caminho/hort-backend \
HORT_E2E_PYTHON=/caminho/venv/bin/python \
npm run e2e:offers -- e2e/customer-journey.spec.mjs
```

Sem argumentos, continua executando a suíte completa. Cada execução cria seu próprio serviço SQLite/Django e manifesto privado, usa apenas contas sintéticas e remove banco/manifesto no encerramento. Não escreve no banco de desenvolvimento já em execução. Backend usado: `f9dc9ed`.

Verificações desta entrega: lint, TypeScript, suíte de 210 testes, contrato/tipos gerados, Prettier dos arquivos entregues, `git diff --check`, regressão E2E com API real e exportação Android/Hermes. A captura `missing-days-visible.png` foi inspecionada: o erro de dias aparece no viewport após revisar em 320 px. Capturas de teste ficam em `test-results/`, ignorado pelo Git. Não contêm dados de participantes reais.

## Pendências de aceite

As cinco sessões acompanhadas continuam necessárias. Testes E2E demonstram funcionamento técnico e regressões específicas; não demonstram compreensão ou facilidade de uso por clientes. TalkBack/VoiceOver, fonte do sistema, teclado virtual, instalação e uso em aparelhos também permanecem sujeitos aos ensaios físicos descritos nas MOB-28/29. Exportação Android não é APK nem distribuição.

O próximo passo desta task é disponibilizar build/ambiente e participantes, executar S01–S05, consolidar problemas prioritários e retestar as correções. A MOB-31 é a próxima task técnica do plano, de homologação/produção e exclusão no backend; ela não substitui o aceite humano da MOB-30.

`tsconfig.json`, o plano original não versionado e `.env.local` preexistentes foram preservados fora dos commits. Nenhuma dependência, migration, secret ou configuração compartilhada foi alterada.

Referências técnicas consultadas: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [índice Expo](https://docs.expo.dev/llms.txt), [Expo Router SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/router/), [acessibilidade React Native](https://reactnative.dev/docs/accessibility) e [ScrollView](https://reactnative.dev/docs/scrollview).

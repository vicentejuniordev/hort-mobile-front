# MOB-32 — candidato Android e material de distribuição

Atualização: 01/12/2026. Preparação técnica da próxima etapa após os merges do PR mobile #28 (`c80dbf3`) e backend #22 (`dff58b2`). Não representa aprovação para lançamento público.

## Escopo

Mantida a decisão da MOB-04: distribuição Android por APK interno, sem Play Store, iOS ou OTA. O projeto real EAS e a assinatura Android existentes foram reutilizados. Não foi criado identificador Apple ou enviada versão a loja.

- Candidato 1.0.0, Android `versionCode: 3`, pacote `com.hort.mobile`. As builds anteriores usaram códigos 1 e 2.
- Ícones normal, adaptativo e monocromático substituem os placeholders do Expo pelas folhas vetoriais já existentes em `assets/brand/leaves.svg`. Fontes e renderizador reproduzíveis incluídos; assets anteriores preservados.
- Splash configurada pelo plugin oficial `expo-splash-screen`, instalado com `npx expo install`, fundo do app e imagem das folhas. Nenhum projeto nativo foi editado manualmente. A aparência efetiva da splash exige APK release em aparelho.
- Pacotes alinhados com o Expo Doctor: Expo 58.1.0, dev-client 58.0.22, image 58.0.19, router 58.0.33 e splash 58.0.15, dentro do SDK 58.
- `cross-spawn` atualizado no lockfile para 7.1.2, versão compatível que elimina o alerta crítico observado na instalação. A auditoria ainda apontava três alertas moderados na cadeia Expo/fingerprint/minimatch; não foi aplicado downgrade de SDK ou `audit fix --force`. Referência: [aviso do projeto](https://github.com/advisories/GHSA-ghv9-86vm-4v8m).

## API online e isolamento

O valor informado em `.env.local` apontava para a raiz HTTPS. Após health e OpenAPI aprovados na base `/api/v1/`, somente essa variável local foi corrigida. O contrato servido coincide com o snapshot de 27 rotas. Nenhuma conta, contratação, e-mail, exclusão ou migração foi disparada no ambiente online. Esse check não autentica nem comprova a conexão em aparelho.

A URL pública foi configurada somente no ambiente EAS `preview`, explicitamente usado por esse perfil. Arquivos `.env` não são enviados ao EAS, conforme `.easignore`. O perfil `production` continua separado. A build parte de clone limpo, sem o `tsconfig.json` local modificado ou o plano original não versionado.

## Materiais

[Material de distribuição](MOB-32_DISTRIBUTION.md): descrição, notas da versão, suporte, inventário de dados, minuta de privacidade, roteiro de instalação e atualização. Contato de suporte e privacidade confirmado pelo responsável: vicentejunior4522@gmail.com.

Quatro capturas reais da versão web em viewport móvel, obtidas com Django real e banco descartável. Cenários e ofertas estão explicitamente identificados como sintéticos. Não são screenshots nativas ou evidência de teste em aparelho. Captura opt-in, fora da suíte normal quando não solicitada.

A política segue como minuta aguardando identificação do controlador, condições operacionais e publicação em URL pública. Os materiais não afirmam que as pendências operacionais da MOB-31 foram concluídas pela simples existência da URL.

## Build e validação

Fonte enviada: commit `14a88ab48da799ba869b43940e725db1c973897b`. Perfil `preview`, APK interno release, sem Metro e sem auto-submit; credenciais existentes congeladas com `--freeze-credentials`.

[Build EAS](https://expo.dev/accounts/vicentedev/projects/hort-app/builds/d4f6e487-c81a-40e5-aa15-3b8636dff026). Estado observado na entrega: `IN_QUEUE`; o serviço ainda não disponibilizou APK. Download, hash do arquivo e conferência local de assinatura permanecem pendentes da conclusão externa. Não considerar a solicitação de build como artefato já gerado.

Verificações locais: lint, TypeScript, 210 testes unitários, contrato/tipos sincronizados, Prettier e Expo Doctor 20/20. As capturas passaram em execução dedicada. As 13 jornadas passaram em uma execução local completa.

O CI remoto depois expôs uma perda intermitente de foco no CPF; houve também uma ocorrência local no login. A reprodução controlada confirmou a causa: `keyboardDismissMode="on-drag"` do React Native Web dispara blur em rolagens programáticas, inclusive as causadas pelo foco de erro. O teste ampliado falhou antes do ajuste e passou nas três repetições após configurar `none` somente para web no `PublicScreen`. Android/iOS conservam `on-drag`. [Código do RN Web 0.21.4](https://github.com/necolas/react-native-web/blob/0.21.4/packages/react-native-web/src/exports/ScrollView/index.js). Após a correção, as 13 jornadas passaram novamente localmente. O [CI remoto do commit 494e8df](https://github.com/vicentejuniordev/hort-mobile-front/actions/runs/46721484155) aprovou as três etapas: checks (incluindo bundle Android), acessibilidade pública e jornadas com backend. A fonte do APK informada acima precede esse ajuste exclusivo da web; o comportamento nativo é o mesmo.

## Pendências de aceite

Ainda necessários: aprovação do PR, instalação e atualização do APK em Android real, verificação visual da splash/ícones, conexão e jornadas nativas com contas autorizadas, sessões humanas da MOB-30 e comprovação dos gates operacionais da MOB-31. Nenhum teste físico ou aceite humano foi presumido. iOS permanece fora da distribuição atual; o critério genérico Android/iOS do plano não está integralmente atendido.

Fontes técnicas consultadas: [SDK 58](https://docs.expo.dev/versions/v58.0.0/), [índices Expo](https://docs.expo.dev/llms.txt), [configuração](https://docs.expo.dev/versions/v58.0.0/config/app/), [splash](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/), [APK](https://docs.expo.dev/build-reference/apk/), [versões](https://docs.expo.dev/build-reference/app-versions/) e [variáveis](https://docs.expo.dev/eas/environment-variables/usage/).

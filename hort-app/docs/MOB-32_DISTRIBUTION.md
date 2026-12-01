# Hort — material de distribuição Android

Atualização: 01/12/2026. Candidato interno, sujeito à revisão e aos testes em aparelho. Distribuição por APK conforme decisão da MOB-04; lojas e iOS não fazem parte da distribuição atual.

## Metadados

- Nome: Hort.
- Versão visível: 1.0.0. Código Android: 3. Pacote: `com.hort.mobile`.
- Descrição curta: Consulte planos de cestas e organize suas assinaturas de hortaliças.
- Descrição: No Hort, clientes consultam os planos disponíveis, conferem a composição das cestas, escolhem os dias de suas programações e acompanham ou cancelam assinaturas. Produtores cadastram produtos, montam cestas e administram seus planos. O aplicativo permite gerenciar a conta, endereços e solicitar a exclusão da conta.
- Suporte e privacidade: vicentejunior4522@gmail.com, informado pelo responsável. Não incluir senhas, tokens ou documentos pessoais na primeira mensagem.
- Política pública de privacidade: URL ainda pendente; não apresentar a minuta abaixo como política aprovada.
- Sem promessa de pagamentos pelo app, entrega monitorada, chat, login social ou notificações push.

## Notas do candidato

Cadastro e recuperação de senha; sessão persistente no Android; catálogo de planos; contratação com revisão, programação e prevenção de duplicação; acompanhamento e cancelamento de assinaturas; produtos, cestas e planos do produtor; endereços e exclusão da conta. Ícone adaptativo e splash usam as folhas verdes já adotadas pelo design do Hort. Sem envio a lojas ou OTA.

## Capturas para revisão

`docs/distribution/screenshots/`: boas-vindas, catálogo, detalhes do plano e programação. Capturas reais da aplicação web em viewport móvel de 393 × 852, usando somente o banco descartável e dados sintéticos. Não representam testes Android, ofertas disponíveis na API online ou evidência de aprovação de clientes.

Regenerar com o backend compatível e Chromium instalados:

```bash
HORT_E2E_BACKEND_DIR=/caminho/backend \
HORT_E2E_PYTHON=/caminho/venv/bin/python \
HORT_E2E_CHROMIUM=/caminho/chromium \
HORT_RELEASE_SCREENSHOTS_DIR=docs/distribution/screenshots \
npm run e2e:offers -- e2e/distribution-screenshots.spec.mjs
```

Os ícones são reproduzíveis com `HORT_E2E_CHROMIUM=/caminho/chromium node scripts/generate-distribution-assets.mjs`. Fontes SVG e PNG ficam em `assets/distribution/`. Não exigem serviço de geração de imagens nem novas dependências de renderização no app.

## Inventário de dados para revisão do responsável

| Dados | Uso observado na implementação |
| --- | --- |
| Nome, e-mail, CPF de cliente ou CNPJ de produtor e endereço | Cadastro, identificação do perfil, manutenção da conta e endereços |
| Senha e tokens de sessão | Autenticação e recuperação; senha tratada pelo backend, tokens persistidos via SecureStore no Android |
| Produtos, estoque, preços, planos, cestas, dias e assinaturas | Gestão do produtor, catálogo, contratação e histórico |
| Histórico desvinculado após exclusão | Preservação da integridade das contratações, sem CPF/CNPJ ou vínculo com usuário excluído |
| Chave aleatória e instante de exclusão | Reaplicação de exclusões após restauração de backup, conforme MOB-31 |
| IP e metadados de infraestrutura | Podem ser tratados pelo provedor/proxy; configuração efetiva e retenção precisam ser confirmadas |

O cliente mobile não implementa publicidade, analytics de terceiros, acesso a contatos, câmera ou GPS. Confirmar as permissões do APK final e os operadores de infraestrutura antes da distribuição externa. A existência de HTTPS e de health não comprova retenção, SMTP, backups, proteção de borda ou funcionamento em aparelho.

## Minuta de privacidade — revisão pendente

O Hort usa os dados de cadastro e endereço para identificar clientes e produtores e permitir a gestão de suas contas. Os dados de produtos, planos, cestas e assinaturas permitem consultar ofertas e registrar contratações, dias e cancelamentos. A autenticação usa senha e tokens; no Android, os tokens são armazenados no armazenamento seguro do sistema.

É possível consultar e editar a conta e os endereços no aplicativo. A opção de excluir conta fica na área de Conta e exige confirmação e senha. A exclusão remove a identidade da conta, revoga o acesso e preserva registros de negócio desvinculados quando necessários à integridade do histórico. O backend mantém um registro mínimo de exclusão para impedir que uma restauração de backup reative a conta; a operação deve manter esse registro fora do backup restaurado.

Dúvidas sobre uso do aplicativo e pedidos sobre dados podem ser encaminhados a vicentejunior4522@gmail.com. O responsável ainda deve completar a identificação do controlador, operadores/provedores, finalidades e bases aplicáveis, prazos e critérios de retenção, processo de atendimento, tratamento dos backups e eventual transferência internacional. Esta minuta descreve o código e não atesta as práticas da operação hospedada. Publicar uma versão revisada em URL pública antes de apresentá-la aos usuários como política vigente.

## Aceite do APK

1. Confirmar origem, assinatura SHA-256 do certificado e SHA-256 do arquivo pelo registro da build.
2. Instalar em Android real; conferir ícone normal/adaptativo/temático e splash na inicialização fria.
3. Conferir conexão HTTPS, fontes/teclado/gestos, cadastro, recuperação por e-mail, login, contratação, cancelamento, retomada e exclusão com contas de teste autorizadas.
4. Conferir atualização sobre o APK anterior sem desinstalar, mantendo sessão quando aplicável. Nenhuma instalação foi executada nesta entrega.
5. Registrar aparelho, versão Android, build, resultado e responsável. Ainda faltam as cinco sessões humanas da MOB-30 e os gates operacionais da MOB-31.

Referências: [APK EAS](https://docs.expo.dev/build-reference/apk/), [versões](https://docs.expo.dev/build-reference/app-versions/), [splash SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/splash-screen/), [variáveis EAS](https://docs.expo.dev/eas/environment-variables/usage/).

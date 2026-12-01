# MOB-30 — Roteiro de sessões acompanhadas com clientes

Estado: preparado; **0 de 5 sessões realizadas/registradas**. Este arquivo é um instrumento de execução, não um relatório de participantes. A automação de `e2e/customer-journey.spec.mjs` não conta como sessão de uso.

## Preparação

- Separar cinco pessoas que representem clientes do produto. Registrar somente códigos S01–S05 neste repositório, sem nome, e-mail, CPF ou credenciais.
- Instalar a build com o commit em avaliação em aparelhos Android/iOS. Anotar modelo, sistema, versão/build e rede. Definir a matriz antes de iniciar; incluir os dois sistemas e uma tela pequena. Se faltar uma plataforma, registrar a lacuna e não declarar validação nela.
- Usar ambiente de teste autorizado e dados sintéticos, com cadastro e ofertas reais da API. O endereço da API precisa ser alcançável pelo aparelho; `localhost` no telefone aponta para o próprio telefone. Conferir conexão antes da sessão.
- Preparar um plano publicado com duas cestas, composição e valor positivos; reservar a oferta de sete cestas para a verificação de rolagem. O seed documentado na MOB-23 fornece os dois cenários (`purchase` e `seven`). Usar uma conta sintética nova por sessão e documentos de teste fornecidos pelo moderador. Não pedir documentos reais para este ensaio.
- Explicar o objetivo, permitir interrupção a qualquer momento e combinar a observação. Anotar ações e comentários sem registrar senhas/documentos. Não gravar tela por padrão.
- Separar moderador e, se possível, observador. Prever cerca de 30–40 minutos por pessoa como reserva de agenda, ajustando conforme o ritmo. Não enviar convites ou marcar horários a partir deste roteiro sem coordenação do responsável.

A preparação do runner E2E cria um banco temporário e o apaga ao terminar; ele não oferece um ambiente duradouro de sessões em aparelhos. A equipe deve preparar o ambiente humano separadamente e identificar qual build/API foi usada.

## Condução

Dizer: “Estamos avaliando o aplicativo. Faça as tarefas como faria normalmente e diga o que espera que aconteça. Você pode parar quando quiser.” Não explicar nomes de botões antes da tentativa. Iniciar o tempo após ler o cenário; encerrar quando o objetivo for atingido, a pessoa desistir ou o moderador precisar intervir. Registrar a intervenção e a ação que ela destravou.

| Tarefa | Cenário lido para a pessoa | Evidência de conclusão |
|---|---|---|
| T1 — Cadastro e entrada | “Você quer conhecer os planos disponíveis. Comece pela primeira tela e crie uma conta de cliente com os dados de teste que recebeu.” | Conclui as três etapas, identifica que precisa entrar após o cadastro e acessa o catálogo; registra se precisou de ajuda |
| T2 — Entender uma oferta | “Encontre o plano indicado e descubra o que ele contém e quanto custa.” | Localiza composição/cestas/quantidades e valor; relata com suas palavras o que está sendo oferecido |
| T3 — Contratar | “Você decidiu contratar esse plano. Escolha os dias que prefere e conclua a contratação.” | Seleciona um dia diferente por cesta, revisa, confirma e encontra o recibo/assinatura com o valor devolvido pela API |
| T4 — Consultar programação | “Depois de sair da confirmação, descubra em quais dias está programada sua assinatura.” | Encontra Assinaturas ou Agenda e distingue programação recorrente de entrega realizada |
| T5 — Desistir e cancelar | “Você não quer mais manter essa assinatura. Veja como cancelar, volte sem concluir e depois faça o cancelamento.” | A primeira desistência não cancela; a segunda tentativa recebe confirmação do servidor; identifica o status cancelado e o histórico preservado |

Após T2/T3, perguntar sem sugerir a resposta: “O que acontece com o pagamento ao confirmar?”, “O que este valor representa?” e “Como você entende o endereço informado no cadastro em relação a esta assinatura?”. O contrato atual não cobra automaticamente e não vincula endereço à assinatura. Registrar a interpretação literal da pessoa e somente depois esclarecer equívocos.

Após T5, perguntar: “Como você sabe que terminou?” e “O que ficou difícil ou diferente do que esperava?”. Solicitar uma nota de facilidade de 1 (muito difícil) a 5 (muito fácil) por tarefa, sem converter isso em um indicador padronizado de pesquisa.

## Registro por sessão

Copiar o bloco abaixo para um registro interno autorizado, usando apenas o código da sessão. Resumir neste repositório somente evidências sem dados pessoais.

```text
Sessão: S__
Data/hora e moderador:
Build/commit e revisão da API:
Aparelho / sistema / tamanho de fonte / rede:
Tarefa | conclusão (sem ajuda / com ajuda / não concluiu) | duração | facilidade 1–5
T1:
T2:
T3:
T4:
T5:
Comentários observados, telas e passos exatos:
Interpretação de preço / cobrança / endereço / agenda:
Intervenções e motivo:
Problemas novos e referência ao registro de priorização:
```

| Sessão | Estado | Evidência e plataforma |
|---|---|---|
| S01 | Aguardando participante/build | Não executada |
| S02 | Aguardando participante/build | Não executada |
| S03 | Aguardando participante/build | Não executada |
| S04 | Aguardando participante/build | Não executada |
| S05 | Aguardando participante/build | Não executada |

## Triagem e reteste

Para cada problema, registrar ID, sessão, tela/passos, comportamento esperado/observado, efeito, frequência observada, prioridade, correção/PR e resultado do reteste. Prioridade sugerida: P0 para exposição de dados ou operação indevida; P1 para impedir cadastro/contratação/cancelamento ou induzir interpretação financeira incorreta; P2 para dificuldade recuperável; P3 para ajuste visual sem prejuízo da tarefa. Atribuir prioridade pelo efeito observado, não apenas pelo número de relatos.

Uma falha de rede planejada, fonte ampliada e a oferta de sete cestas podem ser verificadas em um bloco adicional após a jornada espontânea; registrar como tarefa orientada, separada da descoberta sem ajuda. Na retomada incerta, a pessoa deve consultar/recuperar o resultado sem iniciar uma compra nova. Não cortar a rede durante uma escrita de uma conta de produção.

O aceite da MOB-30 exige cinco sessões acompanhadas com evidências, entendimento de cadastro → contratação → cancelamento e correção/reteste dos obstáculos prioritários. Qualquer P0/P1 aberto impede declarar esse aceite. Contar tarefas concluídas com ajuda separadamente das concluídas sem ajuda; não extrapolar cinco sessões para uma taxa de sucesso de toda a população.

Ao encerrar, atualizar o estado S01–S05 e `MOB-30.md` com os resultados reais e as pendências. Se ainda não houver participantes/build/aparelhos, manter a task pendente, mesmo que todos os testes automatizados passem.

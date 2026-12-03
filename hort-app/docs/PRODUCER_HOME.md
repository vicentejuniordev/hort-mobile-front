# Home, entregas e ganhos do produtor

A home `/(produtor)/resumo` usa a referência Figma `57:230`, com resumo privado, prévia de dois planos ativos e relatório semanal. A prévia consulta `GET /api/v1/planos/?is_ativo=true&page_size=2&ordering=id`, com escopo do produtor autenticado, contagem de planos e acesso ao detalhe de cada plano. O botão **Adicionar novo plano** inicia a criação de um rascunho. Os indicadores abrem a tela `/(produtor)/resumo/entregas`, mantendo as quatro abas principais.

## Fluxo

1. O cliente contrata um plano com dias recorrentes para cada cesta.
2. Em **Cestas para enviar**, o produtor consulta as pendências da data e confirma cada entrega. Datas futuras não podem ser concluídas.
3. Após a conclusão, **Registrar recebimento** permite informar e confirmar o valor efetivamente recebido por aquela entrega.
4. **Recebimentos** lista os lançamentos da data de registro e seu total. Os ganhos da home são atualizados após a confirmação.

São registros manuais de entrega e recebimento: não existe cobrança, transferência ou integração bancária nesse fluxo. O valor contratado da assinatura não é alterado nem transformado automaticamente em receita.

## Datas e relatórios

- `ganhos_hoje`: valores cujo recebimento foi confirmado hoje, no fuso do backend.
- `entregas_concluidas_hoje`: ocorrências cuja conclusão foi confirmada hoje, incluindo entregas atrasadas. O filtro **Concluídas** usa essa data de confirmação.
- `cestas_pendentes_hoje`: programações de assinaturas ativas previstas para hoje que ainda não possuem conclusão registrada.
- Demais filtros de entregas usam a data prevista. A interface identifica qual referência está selecionada.
- O gráfico considera a semana atual, de segunda a domingo, por data prevista: conclusões registradas e pendências de assinaturas ativas. Não inclui programações anteriores à contratação.
- Conclusões e recebimentos permanecem no histórico após cancelamento. Cancelar impede registrar novas conclusões; o recebimento de uma entrega já concluída continua disponível.

## Backend e contrato

Implementação em `subscriptions/producer_deliveries.py`, `subscriptions/producer_summary.py` e `subscriptions/models.py` do checkout `hort-backend`.

| Endpoint                                   | Operação                                                   |
| ------------------------------------------ | ---------------------------------------------------------- |
| `GET /api/v1/produtor/resumo/`             | Indicadores, cestas publicadas e relatório semanal         |
| `GET /api/v1/produtor/entregas/`           | Listar entregas por `data` e `situacao`, com paginação     |
| `POST /api/v1/produtor/entregas/concluir/` | Confirmar `programacao` e `data_prevista`                  |
| `POST /api/v1/produtor/entregas/receber/`  | Confirmar ocorrência e `valor` recebido                    |
| `GET /api/v1/produtor/recebimentos/`       | Lançamentos por data de recebimento e total, com paginação |

Todos os endpoints exigem autenticação e perfil de produtor. O escopo vem do usuário autenticado, sem aceitar um ID de produtor do app. As listagens são somente leitura: não materializam ocorrências pendentes no banco.

`RegistroEntrega` possui uma restrição única por programação/data. Conclusão e recebimento são serializados pelo bloqueio da assinatura, compartilhado com o cancelamento. Repetir a conclusão preserva o registro; repetir o mesmo recebimento preserva valor e horário; outro valor retorna conflito. Restrições de banco impedem recebimentos inconsistentes e valores não positivos. Atores são desvinculados na exclusão da conta, preservando o histórico sem congelar nomes pessoais.

O app não repete automaticamente os POSTs. Se a resposta for incerta, orienta atualizar os registros para consultar o resultado antes de tentar novamente. Cache e respostas de mutações respeitam a sessão e o modo ativos.

O snapshot OpenAPI e os tipos TypeScript incluem esses endpoints. A origem identifica o commit do backend que implementa esses endpoints.

## Atualização e validação

O backend precisa acompanhar o app. Antes de iniciar a versão atualizada, execute a migração `subscriptions/0004_registro_entrega.py` pelo procedimento normal do ambiente (`python manage.py migrate`). Não há criação ou migração automática do banco pelo frontend.

Os testes de API cobrem autorização, isolamento, valores e datas inválidos, duplicações, cancelamento, entregas atrasadas, totalização, histórico e anonimização. Os testes específicos de PostgreSQL exercitam conclusões e recebimentos simultâneos, valores conflitantes e corrida com cancelamento.

`e2e/producer-deliveries.spec.mjs` percorre a conclusão e o recebimento com Django/JWT real em banco temporário, valida os indicadores e simula a perda da resposta após o servidor gravar o valor. `e2e/producer-summary.spec.mjs` cobre a home, navegação e criação de plano, imagens, lista vazia e recuperação das leituras do resumo e dos planos ativos. As capturas ficam em `test-results/`, ignorado pelo Git. Testes web não substituem a validação em aparelhos Android/iOS.

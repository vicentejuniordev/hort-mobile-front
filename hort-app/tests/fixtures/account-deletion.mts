import type { components } from '../../src/shared/api/generated/schema';
export const deletionPolicy = {
  versao: '1',
  prazo: 'imediato',
  efeitos: ['A exclusão afeta ambos os perfis e encerra as sessões.'],
  retencao: 'Valores e dias permanecem sem dados pessoais da conta excluída.',
} satisfies components['schemas']['PoliticaExclusao'];
export const deletionInput = {
  password: ' Current-password!42 ',
  confirmacao: 'EXCLUIR',
  versao: '1',
} satisfies components['schemas']['ExcluirContaInput'];

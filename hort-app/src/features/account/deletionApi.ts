import { authenticatedApi, sessionManager } from '@/shared/session/runtime';
import { AccountDeletion, createDeletionPolicyApi } from './deletion';

export const loadDeletionPolicy = createDeletionPolicyApi(authenticatedApi);
export const accountDeletion = new AccountDeletion(
  authenticatedApi,
  sessionManager.getSnapshot,
  sessionManager.accountDeleted,
);

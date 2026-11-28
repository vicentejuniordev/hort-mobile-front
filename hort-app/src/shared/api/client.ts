import { getApiUrl } from '@/shared/config/env';
import { createHttpClient } from './http';
import { failureDiagnostics } from './diagnostics';
export const api = createHttpClient(
  getApiUrl,
  fetch,
  15000,
  failureDiagnostics.report,
);

import type { FailureReporter, HttpFailure } from './http';

// Memory only: no console, disk, identifiers, payloads or external service.
export function createFailureDiagnostics() {
  const failures: HttpFailure[] = [];
  const report: FailureReporter = (failure) => {
    failures.push({
      area: failure.area,
      method: failure.method,
      status: failure.status,
      kind: failure.kind,
    });
    if (failures.length > 50) failures.shift();
  };
  return {
    report,
    snapshot: () => failures.map((failure) => ({ ...failure })),
    clear: () => {
      failures.length = 0;
    },
  };
}

export const failureDiagnostics = createFailureDiagnostics();

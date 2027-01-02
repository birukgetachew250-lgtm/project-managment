import { getAuditLogs } from './actions';
import { AuditLogsClient } from './audit-logs-client';

export const dynamic = 'force-dynamic';

export default async function AuditLogsPage({ searchParams }: { searchParams: { page?: string; search?: string; entity?: string } }) {
  const page = parseInt(searchParams.page ?? '1');
  const search = searchParams.search ?? '';
  const entity = searchParams.entity ?? '';

  const data = await getAuditLogs({ page, limit: 50, search, entity });

  return <AuditLogsClient {...data} currentSearch={search} currentEntity={entity} />;
}

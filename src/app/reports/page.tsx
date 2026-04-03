
import { getReportData } from './actions';
import { ReportsClient } from './reports-client';

export const dynamic = 'force-dynamic';

export default async function ReportsPage({ searchParams }: { searchParams: { year?: string } }) {
  const year = searchParams.year ?? 'all';
  const data = await getReportData(year);
  return <ReportsClient data={data} />;
}


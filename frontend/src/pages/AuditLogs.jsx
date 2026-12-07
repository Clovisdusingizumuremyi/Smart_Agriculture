import { ShieldCheck } from 'lucide-react';
import { t, tText } from '../i18n';
import { useApi } from '../utils/useApi';
import DataTable from '../components/DataTable';
import { Badge, ErrorAlert, Loading, PageHeader } from '../components/ui';
import { dateTime, label } from '../utils/format';

export default function AuditLogs() {
  const logs = useApi('/audit-logs', { initial: [] });
  const actions = [...new Set(logs.data.map((l) => l.action))].sort();
  return (
    <div>
      <PageHeader icon={ShieldCheck} title={t('Audit Logs')} subtitle={t('Security-relevant and data-changing actions (latest 500)')} />
      <ErrorAlert message={logs.error} onRetry={logs.reload} />
      {logs.loading ? <Loading /> : (
        <DataTable rows={logs.data} pageSize={20} filter={{ label: 'actions', options: actions.map((a) => ({ value: a, label: label(a) })), get: (l) => l.action }}
          columns={[
            { key: 'createdAt', header: 'Time', render: (l) => dateTime(l.createdAt) },
            { key: 'userEmail', header: 'User' },
            { key: 'action', header: 'Action', render: (l) => <Badge tone={l.action.includes('FAILED') ? 'red' : l.action.includes('DELETE') ? 'amber' : 'slate'}>{label(l.action)}</Badge> },
            { key: 'entityType', header: 'Entity', render: (l) => (l.entityType ? `${l.entityType}${l.entityId ? ` #${l.entityId}` : ''}` : '—') },
            { key: 'details', header: 'Details', render: (l) => tText(l.details) || '—' },
            { key: 'ipAddress', header: 'IP' },
          ]} />
      )}
    </div>
  );
}

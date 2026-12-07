import { Card, CardContent, PageHeader, StatusBadge } from '@/shared/ui';

export function ModulePlaceholderPage({ title, phaseLabel, description }) {
  return (
    <div>
      <PageHeader
        title={title}
        subtitle={description}
        actions={<StatusBadge variant="info">{phaseLabel}</StatusBadge>}
      />
      <Card>
        <CardContent>
          <p className="text-sm text-slate-600">
            Route & permission boundary active. This module will be implemented in{' '}
            <span className="font-semibold text-slate-900">{phaseLabel}</span>.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

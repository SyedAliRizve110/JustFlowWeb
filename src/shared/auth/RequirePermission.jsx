import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/shared/auth/AuthContext';
import { Button, EmptyState } from '@/shared/ui';

export function RequirePermission({ permission, anyOf, children }) {
  const { hasPermission, hasAnyPermission } = useAuth();

  const allowed = permission
    ? hasPermission(permission)
    : Array.isArray(anyOf) && anyOf.length > 0
      ? hasAnyPermission(anyOf)
      : true;

  if (!allowed) {
    return (
      <div className="mx-auto max-w-lg py-12">
        <EmptyState
          icon={ShieldAlert}
          title="Access Restricted (403)"
          description="You do not have the required permission to view this section."
          action={
            <Link to="/">
              <Button variant="secondary">Back to Home</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return children;
}

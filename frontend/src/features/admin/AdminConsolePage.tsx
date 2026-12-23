import React, { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { apiFetch, ApiClientError } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';

interface AuditRow {
  readonly id: string;
  readonly timestamp: string;
  readonly role: string;
  readonly action_type: string;
  readonly endpoint: string;
  readonly status_code: number;
}

interface AdminUserRow {
  readonly id: string;
  readonly email: string;
  readonly full_name: string;
  readonly role: string;
  readonly country_code: string;
  readonly clinician_status: string;
  readonly is_active: boolean;
  readonly is_synthetic: boolean;
}

interface ModelRegistryCard {
  readonly model_version?: string;
  readonly artifact_sha256?: string;
  readonly task_scope?: string;
  readonly holdout_test_metrics?: {
    readonly n_samples?: number;
    readonly auroc?: number;
    readonly brier_score?: number;
    readonly ece?: number;
  };
}

export const AdminConsolePage: React.FC = () => {
  const currentUser = useAuthStore((s) => s.user);
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [modelCard, setModelCard] = useState<ModelRegistryCard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [logsRes, usersRes, modelRes] = await Promise.all([
          apiFetch<AuditRow[]>('/admin/audit-logs?limit=25'),
          apiFetch<AdminUserRow[]>('/admin/users'),
          apiFetch<ModelRegistryCard | ModelRegistryCard[]>('/admin/models'),
        ]);
        if (!active) return;
        setLogs(Array.isArray(logsRes) ? logsRes : []);
        setUsers(Array.isArray(usersRes) ? usersRes : []);
        setModelCard(
          modelRes && !Array.isArray(modelRes) && modelRes.model_version ? modelRes : null
        );
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Administrator credentials required to inspect audit trail.'
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleUserStatus = async (target: AdminUserRow): Promise<void> => {
    setActionMsg(null);
    try {
      const updated = await apiFetch<AdminUserRow>(`/admin/users/${target.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !target.is_active }),
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setActionMsg(
        `Account ${updated.email} is now ${updated.is_active ? 'ACTIVE' : 'SUSPENDED'}.`
      );
    } catch (err) {
      setActionMsg(
        err instanceof ApiClientError ? err.message : 'Unable to update account status.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Administrative Console &amp; Immutable Audit Trail
        </h1>
        <p className="text-sm text-slate-600">
          Append-only security event log and synthetic account oversight. Restricted to ADMINISTRATOR
          role.
        </p>
      </div>

      {error && <Alert severity="warning" title="Access Restricted" description={error} />}
      {actionMsg && <Alert severity="info" title="Account Oversight" description={actionMsg} />}

      {modelCard && (
        <Card>
          <CardHeader>
            <CardTitle as="h2">Active Model Registry ({modelCard.model_version})</CardTitle>
            <CardDescription>{modelCard.task_scope ?? 'Task A Retrospective CAD Model'}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-xs sm:grid-cols-4">
            <div>
              <p className="font-medium text-slate-500">Holdout AUROC</p>
              <p className="font-mono text-sm font-semibold text-slate-900">
                {modelCard.holdout_test_metrics?.auroc?.toFixed(4) ?? '—'}
              </p>
            </div>
            <div>
              <p className="font-medium text-slate-500">Holdout Brier</p>
              <p className="font-mono text-sm font-semibold text-slate-900">
                {modelCard.holdout_test_metrics?.brier_score?.toFixed(4) ?? '—'}
              </p>
            </div>
            <div>
              <p className="font-medium text-slate-500">10-Bin ECE</p>
              <p className="font-mono text-sm font-semibold text-slate-900">
                {modelCard.holdout_test_metrics?.ece?.toFixed(4) ?? '—'}
              </p>
            </div>
            <div>
              <p className="font-medium text-slate-500">Artifact SHA-256</p>
              <p className="truncate font-mono text-slate-700" title={modelCard.artifact_sha256}>
                {modelCard.artifact_sha256 ?? '—'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle as="h2">Synthetic User Account Oversight ({users.length})</CardTitle>
          <CardDescription>
            Manage Category B account active status (self-suspension disabled).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <p className="text-sm text-slate-500">No user accounts loaded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="p-2 font-semibold">Email (RFC 2606)</th>
                    <th className="p-2 font-semibold">Role</th>
                    <th className="p-2 font-semibold">Country</th>
                    <th className="p-2 font-semibold">Status</th>
                    <th className="p-2 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    return (
                      <tr key={u.id} className="border-b border-slate-100">
                        <td className="p-2 font-mono">{u.email}</td>
                        <td className="p-2">{u.role}</td>
                        <td className="p-2">{u.country_code}</td>
                        <td className="p-2">
                          <Badge variant={u.is_active ? 'low' : 'elevated'}>
                            {u.is_active ? 'ACTIVE' : 'SUSPENDED'}
                          </Badge>
                        </td>
                        <td className="p-2">
                          <Button
                            size="sm"
                            variant={u.is_active ? 'danger' : 'outline'}
                            disabled={isSelf && u.is_active}
                            onClick={() => void handleToggleUserStatus(u)}
                          >
                            {u.is_active ? 'Suspend' : 'Reactivate'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2">Security &amp; Access Audit Log ({logs.length})</CardTitle>
          <CardDescription>Read-only audit ledger; modifications and deletions disabled.</CardDescription>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500">No audit entries available.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="p-2 font-semibold">Timestamp</th>
                    <th className="p-2 font-semibold">Role</th>
                    <th className="p-2 font-semibold">Action</th>
                    <th className="p-2 font-semibold">Endpoint</th>
                    <th className="p-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((row) => (
                    <tr key={row.id} className="border-b border-slate-100">
                      <td className="p-2 font-mono">{row.timestamp}</td>
                      <td className="p-2">{row.role}</td>
                      <td className="p-2 font-medium">{row.action_type}</td>
                      <td className="p-2 font-mono">{row.endpoint}</td>
                      <td className="p-2">
                        <Badge variant={row.status_code < 400 ? 'low' : 'elevated'}>
                          {row.status_code}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

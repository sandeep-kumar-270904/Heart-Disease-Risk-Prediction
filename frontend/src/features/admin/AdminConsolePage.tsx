import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, Lock, Search, ShieldCheck, Users } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui';
import { AUDITED_MODEL_TELEMETRY } from '@/data/syntheticShowcase';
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
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [modelCard, setModelCard] = useState<ModelRegistryCard | null>(
    isAuthenticated ? null : AUDITED_MODEL_TELEMETRY
  );
  const [logFilter, setLogFilter] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setModelCard(AUDITED_MODEL_TELEMETRY);
      setLogs([]);
      setUsers([]);
      return;
    }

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
  }, [isAuthenticated]);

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

  const filteredLogs = useMemo(() => {
    const q = logFilter.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (row) =>
        row.action_type.toLowerCase().includes(q) ||
        row.endpoint.toLowerCase().includes(q) ||
        row.role.toLowerCase().includes(q) ||
        String(row.status_code).includes(q)
    );
  }, [logs, logFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Administrative Console &amp; Immutable Audit Trail
          </h1>
          <p className="text-sm text-slate-600">
            Append-only security event log and synthetic account oversight. Restricted to
            ADMINISTRATOR role.
          </p>
        </div>
        <Badge variant="verified" icon={<Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}>
          Append-Only Security Ledger
        </Badge>
      </div>

      {!isAuthenticated && (
        <div className="space-y-4">
          <Alert
            severity="info"
            title="Open Preview Mode — Protected Admin Actions Paused"
            description="Live audit logs and user suspension endpoints stay gated server-side (zero 401 calls while auth is paused). Explore the audited model registry below or inspect calibration curves in Calibration Explorer."
            action={
              <Button size="sm" variant="outline" asChild>
                <Link to="/models">Open Calibration &amp; Fairness Explorer</Link>
              </Button>
            }
          />
          <Card>
            <CardHeader className="pb-3">
              <CardTitle as="h2" className="text-base">
                Immutable Security Event Taxonomy (DEC-005 Audited)
              </CardTitle>
              <CardDescription>
                Sample append-only PostgreSQL audit schema recorded automatically on protected mutations.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 text-xs sm:grid-cols-3">
              {[
                { code: 'SYNTHETIC_ASSESSMENT_CREATED', desc: 'Logs Task A score execution with RFC 9562 UUIDv7 correlation.' },
                { code: 'CONSENT_GRANT_REVOKED', desc: 'Records patient revocation timestamp blocking clinician access.' },
                { code: 'CLINICAL_NOTE_BLOCKED_DEC005', desc: 'Captures blocked free-text note attempts enforcing synthetic-only MVP.' },
              ].map((ev) => (
                <div key={ev.code} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <p className="font-mono text-[11px] font-bold text-slate-900">{ev.code}</p>
                  <p className="mt-1 leading-relaxed text-slate-600">{ev.desc}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {error && <Alert severity="warning" title="Access Restricted" description={error} />}
      {actionMsg && <Alert severity="info" title="Account Oversight" description={actionMsg} />}

      {modelCard && (
        <Card elevated className="overflow-hidden">
          <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-sky-50/50 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle as="h2" className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-sky-600" aria-hidden="true" />
                  <span>Active Model Registry ({modelCard.model_version})</span>
                </CardTitle>
                <CardDescription>
                  {modelCard.task_scope ?? 'Task A Retrospective CAD Model'}
                </CardDescription>
              </div>
              <Badge variant="low">
                Holdout N = {modelCard.holdout_test_metrics?.n_samples ?? 61}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 pt-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <p className="font-semibold uppercase tracking-wider text-slate-500">Holdout AUROC</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-clinical text-slate-900">
                {modelCard.holdout_test_metrics?.auroc?.toFixed(4) ?? '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <p className="font-semibold uppercase tracking-wider text-slate-500">Holdout Brier</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-clinical text-slate-900">
                {modelCard.holdout_test_metrics?.brier_score?.toFixed(4) ?? '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <p className="font-semibold uppercase tracking-wider text-slate-500">10-Bin ECE</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-clinical text-slate-900">
                {modelCard.holdout_test_metrics?.ece?.toFixed(4) ?? '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <p className="font-semibold uppercase tracking-wider text-slate-500">
                Artifact SHA-256
              </p>
              <p
                className="mt-2 truncate rounded-md bg-white px-2.5 py-1.5 font-mono text-xs text-slate-700 ring-1 ring-slate-200"
                title={modelCard.artifact_sha256}
              >
                {modelCard.artifact_sha256 ?? '—'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card elevated>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle as="h2" className="flex items-center gap-2">
            <Users className="h-5 w-5 text-sky-600" aria-hidden="true" />
            <span>Synthetic User Account Oversight ({users.length})</span>
          </CardTitle>
          <CardDescription>
            Manage Category B account active status (self-suspension disabled).
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          {users.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
              {isAuthenticated
                ? 'No user accounts loaded.'
                : 'Account roster paused during Open Preview mode.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                    <th className="p-3 font-semibold">Email (RFC 2606)</th>
                    <th className="p-3 font-semibold">Role</th>
                    <th className="p-3 font-semibold">Country</th>
                    <th className="p-3 font-semibold">Status</th>
                    <th className="p-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    return (
                      <tr key={u.id} className="transition-colors hover:bg-slate-50/80">
                        <td className="p-3 font-mono font-medium text-slate-900">
                          {u.email}
                          {isSelf && (
                            <span className="ml-2 rounded bg-sky-50 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-sky-700">
                              You
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-medium text-slate-700">{u.role}</td>
                        <td className="p-3 font-mono text-slate-700">{u.country_code}</td>
                        <td className="p-3">
                          <Badge variant={u.is_active ? 'low' : 'elevated'}>
                            {u.is_active ? 'ACTIVE' : 'SUSPENDED'}
                          </Badge>
                        </td>
                        <td className="p-3">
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

      <Card elevated>
        <CardHeader className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle as="h2" className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <span>Security &amp; Access Audit Log ({filteredLogs.length})</span>
            </CardTitle>
            <CardDescription>
              Read-only audit ledger; modifications and deletions disabled.
            </CardDescription>
          </div>
          <div className="w-full sm:w-72">
            <Input
              label="Filter Audit Events"
              placeholder="Search action, role, endpoint..."
              leftIcon={<Search className="h-4 w-4" />}
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          {filteredLogs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
              {isAuthenticated
                ? 'No audit entries available.'
                : 'Audit trail ledger paused during Open Preview mode.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-800">
                    <th className="p-3 font-semibold">Timestamp</th>
                    <th className="p-3 font-semibold">Role</th>
                    <th className="p-3 font-semibold">Action</th>
                    <th className="p-3 font-semibold">Endpoint</th>
                    <th className="p-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="p-3 font-mono text-slate-600">{row.timestamp}</td>
                      <td className="p-3 font-medium text-slate-800">{row.role}</td>
                      <td className="p-3 font-semibold text-slate-900">{row.action_type}</td>
                      <td className="p-3 font-mono text-slate-700">{row.endpoint}</td>
                      <td className="p-3">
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

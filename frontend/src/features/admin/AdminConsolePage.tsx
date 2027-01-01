import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Cpu,
  ListChecks,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CopyStatusIcon,
  SectionState,
} from '@/components/ui';
import { TechnicalDetailsDrawer } from '@/components/layout/TechnicalDetailsDrawer';
import { AUDITED_MODEL_TELEMETRY } from '@/data/syntheticShowcase';
import { copyToClipboard } from '@/lib/clipboard';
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
  const [eventTypesOpen, setEventTypesOpen] = useState<boolean>(false);
  const [copiedSha, setCopiedSha] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadAdminData = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) {
      setModelCard(AUDITED_MODEL_TELEMETRY);
      setLogs([]);
      setUsers([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [logsRes, usersRes, modelRes] = await Promise.all([
        apiFetch<AuditRow[]>('/admin/audit-logs?limit=25'),
        apiFetch<AdminUserRow[]>('/admin/users'),
        apiFetch<ModelRegistryCard | ModelRegistryCard[]>('/admin/models'),
      ]);
      setLogs(Array.isArray(logsRes) ? logsRes : []);
      setUsers(Array.isArray(usersRes) ? usersRes : []);
      setModelCard(
        modelRes && !Array.isArray(modelRes) && modelRes.model_version ? modelRes : null
      );
    } catch (err) {
      setLogs([]);
      setUsers([]);
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Administrator sign-in is required to view live account and audit logs.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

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

  const handleCopySha = async (sha?: string): Promise<void> => {
    if (!sha) return;
    if (await copyToClipboard(sha)) {
      setCopiedSha(true);
      window.setTimeout(() => setCopiedSha(false), 1800);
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

  const hasSearchQuery = logFilter.trim().length > 0;
  const sectionErrorReason = error
    ? error.includes('ADMINISTRATOR')
      ? 'Administrator permissions are required to view this section.'
      : error
    : '';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-display text-display text-ink">
            Administrative Console &amp; Audit Trail
          </h1>
          <p className="font-sans text-body text-muted">
            Model benchmarks, read-only security logs, and demo account management for
            administrators. Non-diagnostic research environment only.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="verified" icon={<Lock className="h-4 w-4 shrink-0" aria-hidden="true" />}>
            Read-Only Audit Trail
          </Badge>
          <TechnicalDetailsDrawer />
        </div>
      </div>

      {/* 1. One-Line Preview Notice */}
      {!isAuthenticated && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 rounded-control border border-border bg-surface px-4 py-3"
        >
          <p className="font-sans text-label text-ink">
            Admin edits and live security logs are paused in Open Preview because sign-in is off.
          </p>
          <Link to="/models" className="font-sans text-label text-primary underline">
            Open Calibration Explorer
          </Link>
        </div>
      )}

      {error && <Alert severity="warning" title="Access Restricted" description={error} />}
      {actionMsg && <Alert severity="info" title="Account Updated" description={actionMsg} />}

      {/* 2. Model Registry */}
      <Card className="overflow-hidden">
        <CardHeader
          icon={<Cpu className="h-5 w-5" aria-hidden="true" />}
          title={`Active Model Registry (${modelCard?.model_version ?? 'v2.0.0'})`}
          description="Experimental retrospective classification model evaluated on held-out research data (non-diagnostic)."
          action={
            <Badge variant="neutral" className="font-mono">
              Small test set: {modelCard?.holdout_test_metrics?.n_samples ?? 61}
            </Badge>
          }
        />
        <CardContent className="pt-6">
          {isLoading ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="Loading model registry metrics"
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-control border border-border bg-canvas"
                />
              ))}
            </div>
          ) : error && !modelCard ? (
            <SectionState
              tone="warning"
              icon={<ShieldAlert className="h-5 w-5" />}
              title="Model registry unavailable"
              reason={sectionErrorReason}
              action={
                <Button variant="secondary" size="sm" onClick={() => void loadAdminData()}>
                  Retry
                </Button>
              }
            />
          ) : !modelCard ? (
            <SectionState
              icon={<Cpu className="h-5 w-5" />}
              title="No active model loaded"
              reason="No model benchmark card was returned by the server."
              action={
                <Button variant="secondary" size="sm" onClick={() => void loadAdminData()}>
                  Refresh registry
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wider text-muted">
                  Holdout AUROC
                </p>
                <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                  {modelCard.holdout_test_metrics?.auroc?.toFixed(4) ?? '—'}
                </p>
                <p className="mt-2 font-sans text-meta text-muted">
                  How often positive cases rank above negative ones (1.00 = perfect).
                </p>
              </div>
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wider text-muted">
                  Holdout Brier
                </p>
                <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                  {modelCard.holdout_test_metrics?.brier_score?.toFixed(4) ?? '—'}
                </p>
                <p className="mt-2 font-sans text-meta text-muted">
                  Mean squared probability error vs actual outcomes (0.00 = exact).
                </p>
              </div>
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wider text-muted">
                  Calibration Error (ECE)
                </p>
                <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                  {modelCard.holdout_test_metrics?.ece?.toFixed(4) ?? '—'}
                </p>
                <p className="mt-2 font-sans text-meta text-muted">
                  Average confidence vs outcome gap (target under 0.05; small test set).
                </p>
              </div>
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wider text-muted">
                  Artifact SHA-256
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <p
                    className="min-w-0 flex-1 truncate rounded-control border border-border bg-surface px-3 py-2 font-mono text-meta text-muted"
                    title={modelCard.artifact_sha256}
                  >
                    {modelCard.artifact_sha256 ?? '—'}
                  </p>
                  {modelCard.artifact_sha256 && (
                    <Button
                      variant="icon"
                      size="icon"
                      onClick={() => void handleCopySha(modelCard.artifact_sha256)}
                      aria-label={copiedSha ? 'SHA-256 copied' : 'Copy SHA-256 fingerprint'}
                      title={copiedSha ? 'Copied' : 'Copy SHA-256'}
                    >
                      <CopyStatusIcon copied={copiedSha} />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Audit Log */}
      <Card>
        <CardHeader
          icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
          title={`Audit Log (${filteredLogs.length})`}
          description="Permanent record of account and data-access events; editing or deleting entries is disabled."
          className="flex-col sm:flex-row sm:items-center"
          action={
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative flex w-full items-center sm:w-72">
                <label htmlFor="audit-search-input" className="sr-only">
                  Filter Audit Events
                </label>
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="audit-search-input"
                  type="text"
                  placeholder="Search event, role, endpoint..."
                  value={logFilter}
                  onChange={(e) => setLogFilter(e.target.value)}
                  className="hx-btn w-full rounded-control border border-border bg-surface py-2 pl-10 pr-3 font-sans text-label text-ink placeholder:text-muted transition-colors hover:border-primary focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                />
              </div>
              {hasSearchQuery && (
                <Button
                  variant="icon"
                  size="icon"
                  aria-label="Clear audit search"
                  title="Clear search"
                  onClick={() => setLogFilter('')}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          }
        />
        <CardContent className="pt-6">
          <div className="md:overflow-x-auto md:rounded-control md:border md:border-border">
            <table className="hx-responsive-table w-full border-collapse text-left font-sans text-label">
              <thead>
                <tr className="border-b border-border bg-canvas text-ink">
                  <th className="p-3 font-sans text-meta">Timestamp</th>
                  <th className="p-3 font-sans text-meta">Role</th>
                  <th className="p-3 font-sans text-meta">Action</th>
                  <th className="p-3 font-sans text-meta">Endpoint</th>
                  <th className="p-3 font-sans text-meta">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  [1, 2, 3].map((row) => (
                    <tr key={row} aria-busy="true">
                      <td colSpan={5} className="p-3">
                        <div className="h-6 w-full animate-pulse rounded-control bg-canvas" />
                      </td>
                    </tr>
                  ))
                ) : hasSearchQuery && filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4">
                      <SectionState
                        icon={<Search className="h-5 w-5" />}
                        title="No matching audit events"
                        reason={`No recorded audit events matched "${logFilter}".`}
                        action={
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setLogFilter('')}
                          >
                            Clear search
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={5} className="p-4">
                      <SectionState
                        tone="warning"
                        icon={<ShieldAlert className="h-5 w-5" />}
                        title="Unable to load audit log"
                        reason={sectionErrorReason}
                        action={
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void loadAdminData()}
                          >
                            Retry
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : !isAuthenticated ? (
                  <tr>
                    <td colSpan={5} className="p-4">
                      <SectionState
                        icon={<Lock className="h-5 w-5" />}
                        title="Preview mode active"
                        reason="Sign in with an administrator account to inspect recorded security events. No simulated audit rows are shown."
                        action={
                          <Button variant="secondary" size="sm" asChild>
                            <Link to="/login">Sign in as administrator</Link>
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4">
                      <SectionState
                        icon={<ShieldCheck className="h-5 w-5" />}
                        title="No audit events yet"
                        reason="Protected account, assessment, and sharing actions will appear here automatically."
                        action={
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void loadAdminData()}
                          >
                            Refresh audit log
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-canvas">
                      <td data-label="Timestamp" className="p-3 font-mono text-meta text-muted">
                        {row.timestamp}
                      </td>
                      <td data-label="Role" className="p-3 font-sans text-label text-ink">
                        {row.role}
                      </td>
                      <td data-label="Action" className="p-3 font-sans text-label text-ink">
                        {row.action_type}
                      </td>
                      <td data-label="Endpoint" className="p-3 font-mono text-meta text-muted">
                        {row.endpoint}
                      </td>
                      <td data-label="Status" className="p-3">
                        <Badge
                          variant={row.status_code < 400 ? 'low' : 'elevated'}
                          className="font-mono"
                        >
                          {row.status_code}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* 4. User Accounts */}
      <Card>
        <CardHeader
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          title={`User Accounts (${users.length})`}
          description="Enable or suspend synthetic demonstration accounts (administrators cannot suspend their own active account)."
          action={
            <Badge variant="neutral" className="font-mono">
              {users.length} loaded
            </Badge>
          }
        />
        <CardContent className="pt-6">
          <div className="md:overflow-x-auto md:rounded-control md:border md:border-border">
            <table className="hx-responsive-table w-full border-collapse text-left font-sans text-label">
              <thead>
                <tr className="border-b border-border bg-canvas text-ink">
                  <th className="p-3 font-sans text-meta">Demo Email</th>
                  <th className="p-3 font-sans text-meta">Role</th>
                  <th className="p-3 font-sans text-meta">Region</th>
                  <th className="p-3 font-sans text-meta">Status</th>
                  <th className="p-3 font-sans text-meta">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  [1, 2, 3].map((row) => (
                    <tr key={row} aria-busy="true">
                      <td colSpan={5} className="p-3">
                        <div className="h-6 w-full animate-pulse rounded-control bg-canvas" />
                      </td>
                    </tr>
                  ))
                ) : error ? (
                  <tr>
                    <td colSpan={5} className="p-4">
                      <SectionState
                        tone="warning"
                        icon={<ShieldAlert className="h-5 w-5" />}
                        title="Unable to load user accounts"
                        reason={sectionErrorReason}
                        action={
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void loadAdminData()}
                          >
                            Retry
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : !isAuthenticated ? (
                  <tr>
                    <td colSpan={5} className="p-4">
                      <SectionState
                        icon={<Users className="h-5 w-5" />}
                        title="Preview mode active"
                        reason="Sign in with an administrator account to view and manage demonstration users."
                        action={
                          <Button variant="secondary" size="sm" asChild>
                            <Link to="/login">Sign in as administrator</Link>
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-4">
                      <SectionState
                        icon={<Users className="h-5 w-5" />}
                        title="No demonstration user accounts"
                        reason="No seeded or registered demonstration accounts were found."
                        action={
                          <Button variant="secondary" size="sm" asChild>
                            <Link to="/register">Create Demo Account</Link>
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    return (
                      <tr key={u.id} className="transition-colors hover:bg-canvas">
                        <td data-label="Demo Email" className="p-3 font-mono text-meta text-ink">
                          {u.email}
                          {isSelf && (
                            <span className="ml-2 rounded-control border border-border bg-canvas px-2 py-1 font-sans text-meta text-primary">
                              You
                            </span>
                          )}
                        </td>
                        <td data-label="Role" className="p-3 font-sans text-label text-muted">
                          {u.role}
                        </td>
                        <td data-label="Region" className="p-3 font-mono text-meta text-muted">
                          {u.country_code}
                        </td>
                        <td data-label="Status" className="p-3">
                          <Badge variant={u.is_active ? 'low' : 'elevated'}>
                            {u.is_active ? 'ACTIVE' : 'SUSPENDED'}
                          </Badge>
                        </td>
                        <td data-label="Action" className="p-3">
                          <Button
                            size="sm"
                            variant={u.is_active ? 'danger' : 'secondary'}
                            disabled={isSelf && u.is_active}
                            onClick={() => void handleToggleUserStatus(u)}
                          >
                            {u.is_active ? 'Suspend' : 'Reactivate'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* 5. Event Types (Collapsed by Default) */}
      <Card>
        <CardHeader
          icon={<ListChecks className="h-5 w-5" aria-hidden="true" />}
          title="Event Types"
          description="Categories recorded automatically in the audit ledger."
          divided={eventTypesOpen}
          action={
            <Button
              variant="secondary"
              size="sm"
              aria-label={eventTypesOpen ? 'Collapse Event Types' : 'Expand Event Types'}
              aria-expanded={eventTypesOpen}
              aria-controls="admin-event-types-panel"
              onClick={() => setEventTypesOpen((prev) => !prev)}
              rightIcon={
                eventTypesOpen ? (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              3 types
            </Button>
          }
        />
        {eventTypesOpen && (
          <CardContent id="admin-event-types-panel" className="grid gap-4 pt-6 sm:grid-cols-3">
            {[
              {
                name: 'Assessment Created',
                code: 'SYNTHETIC_ASSESSMENT_CREATED',
                desc: 'Records each experimental model score calculation for traceability.',
              },
              {
                name: 'Clinician Access Revoked',
                code: 'CONSENT_GRANT_REVOKED',
                desc: 'Records the exact time a patient ends clinician viewing permission.',
              },
              {
                name: 'Free-Text Notes Blocked',
                code: 'CLINICAL_NOTE_BLOCKED_DEC005',
                desc: 'Logs rejected free-text notes to keep real medical records out of the demo.',
              },
            ].map((ev) => (
              <div key={ev.code} className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-label text-ink">{ev.name}</p>
                <p className="mt-1 font-mono text-meta text-muted">{ev.code}</p>
                <p className="mt-2 font-sans text-meta text-muted">{ev.desc}</p>
              </div>
            ))}
          </CardContent>
        )}
      </Card>
    </div>
  );
};

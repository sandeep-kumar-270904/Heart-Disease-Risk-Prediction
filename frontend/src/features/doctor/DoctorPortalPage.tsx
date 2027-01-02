import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Clock,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Stethoscope,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  SectionState,
  SkeletonRows,
} from '@/components/ui';
import { apiFetch, ApiClientError } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { AssessmentDetailResponse } from '@/types';

interface GrantSummary {
  readonly id: string;
  readonly doctor_id: string;
  readonly status: string;
  readonly expires_at: string;
}

export const DoctorPortalPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [grants, setGrants] = useState<GrantSummary[]>([]);
  const [sharedAssessments, setSharedAssessments] = useState<AssessmentDetailResponse[]>([]);
  const [doctorIdInput, setDoctorIdInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const isClinician = user?.role === 'CLINICIAN';

  const loadConsentRecords = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) {
      setGrants([]);
      setSharedAssessments([]);
      setLoadError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);
    try {
      if (isClinician) {
        const shared = await apiFetch<AssessmentDetailResponse[]>('/consents/doctor/shared');
        setSharedAssessments(Array.isArray(shared) ? shared : []);
      } else {
        const myGrants = await apiFetch<GrantSummary[]>('/consents');
        setGrants(Array.isArray(myGrants) ? myGrants : []);
      }
    } catch (err) {
      setLoadError(
        err instanceof ApiClientError ? err.message : 'Unable to load sharing records.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, isClinician]);

  useEffect(() => {
    void loadConsentRecords();
  }, [loadConsentRecords]);

  const handleIssueGrant = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setStatusMsg(null);
    if (!isAuthenticated) {
      setStatusMsg('Sign in as a synthetic patient account to save sharing permissions.');
      return;
    }
    try {
      const created = await apiFetch<GrantSummary>('/consents', {
        method: 'POST',
        body: JSON.stringify({ doctor_id: doctorIdInput }),
      });
      setGrants((prev) => [created, ...prev]);
      setDoctorIdInput('');
      setStatusMsg('72-hour sharing grant issued.');
    } catch (err) {
      setStatusMsg(err instanceof ApiClientError ? err.message : 'Unable to issue grant.');
    }
  };

  const handleRevoke = async (grantId: string): Promise<void> => {
    try {
      const updated = await apiFetch<GrantSummary>(`/consents/${grantId}/revoke`, {
        method: 'POST',
      });
      setGrants((prev) => prev.map((g) => (g.id === grantId ? updated : g)));
      setStatusMsg('Consent grant revoked immediately.');
    } catch (err) {
      setStatusMsg(err instanceof ApiClientError ? err.message : 'Unable to revoke consent grant.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-display text-display text-ink">
            {isClinician ? 'Clinician Shared Review Portal' : 'Patient Consent & Access Grants'}
          </h1>
          <p className="font-sans text-body text-muted">
            Zero-trust time-bounded consent control enforced server-side in UTC across all
            assessment, TreeSHAP, simulation, and PDF endpoints.
          </p>
        </div>
        <Badge variant="verified" icon={<Clock className="h-4 w-4 shrink-0" aria-hidden="true" />}>
          72-Hour UTC Window
        </Badge>
      </div>

      {!isAuthenticated && (
        <div className="space-y-4">
          <Alert
            severity="info"
            title="Open Preview Mode — Sharing Actions Sign-In Required"
            description="Sign in as a synthetic patient or clinician to create or revoke time-limited sharing links."
          />
          <Card>
            <CardHeader
              icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
              title="72-Hour Patient Sharing Controls"
              description="Server-verified permission checks across every assessment view, explanation, what-if simulator, and PDF export."
            />
            <CardContent className="grid gap-4 sm:grid-cols-4">
              {[
                {
                  step: '1. Permission Granted',
                  detail: 'Patient chooses a verified clinician account for a 72-hour window.',
                },
                {
                  step: '2. Verified Access',
                  detail: 'Every view confirms active permission before returning shared records.',
                },
                {
                  step: '3. Instant Revocation',
                  detail: 'Patients can end clinician access in one click at any time.',
                },
                {
                  step: '4. Free-Text Notes Disabled',
                  detail: 'Clinician free-text notes remain off to prevent real patient info entry.',
                },
              ].map((node) => (
                <div key={node.step} className="rounded-control border border-border bg-canvas p-4">
                  <p className="font-sans text-label text-primary">{node.step}</p>
                  <p className="mt-1 font-sans text-meta text-muted">{node.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {statusMsg && <Alert severity="info" title="Consent Status" description={statusMsg} />}

      {!isClinician ? (
        <div className="space-y-6">
          <Card>
            <CardHeader
              icon={<KeyRound className="h-5 w-5" aria-hidden="true" />}
              title="Grant 72-Hour Clinician Access"
              description="Share synthetic assessments safely with a verified clinician. Revoke anytime in one click."
            />
            <CardContent className="pt-6">
              <form onSubmit={handleIssueGrant} className="flex flex-wrap items-end gap-4">
                <div className="w-full min-w-0 sm:min-w-[260px] sm:flex-1">
                  <Input
                    label="Verified Clinician ID"
                    required
                    value={doctorIdInput}
                    onChange={(e) => setDoctorIdInput(e.target.value)}
                    placeholder="Enter clinician UUID"
                  />
                </div>
                <Button type="submit" leftIcon={<ShieldCheck className="h-4 w-4" />}>
                  Issue 72-Hour Grant
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
              title={`Active & Historical Sharing Grants (${grants.length})`}
              description="Manage time-bounded synthetic viewing grants."
              action={
                <Badge variant="neutral" className="font-mono">
                  {grants.length} total
                </Badge>
              }
            />
            <CardContent className="space-y-4 pt-6">
              {isLoading ? (
                <SkeletonRows rows={2} label="Loading clinician grants" />
              ) : loadError ? (
                <SectionState
                  tone="warning"
                  icon={<ShieldAlert className="h-5 w-5" />}
                  title="Unable to load sharing grants"
                  reason={loadError}
                  action={
                    <Button variant="secondary" size="sm" onClick={() => void loadConsentRecords()}>
                      Retry
                    </Button>
                  }
                />
              ) : !isAuthenticated ? (
                <SectionState
                  icon={<KeyRound className="h-5 w-5" />}
                  title="Preview mode active"
                  reason="Sign in with a synthetic patient account to create and inspect 72-hour sharing links."
                  action={
                    <Button variant="secondary" size="sm" asChild>
                      <Link to="/login">Sign in</Link>
                    </Button>
                  }
                />
              ) : grants.length === 0 ? (
                <SectionState
                  icon={<Clock className="h-5 w-5" />}
                  title="No sharing grants yet"
                  reason="Use the form above to grant a verified clinician temporary 72-hour view access."
                  action={
                    <Button variant="secondary" size="sm" onClick={() => void loadConsentRecords()}>
                      Refresh list
                    </Button>
                  }
                />
              ) : (
                grants.map((grant) => (
                  <div
                    key={grant.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-control border border-border bg-canvas p-4"
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-meta text-ink">Doctor ID: {grant.doctor_id}</p>
                      <p className="inline-flex items-center gap-2 font-sans text-meta text-muted">
                        <Clock className="h-4 w-4" aria-hidden="true" />
                        <span>Expires (UTC): {grant.expires_at}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={grant.status === 'ACTIVE' ? 'verified' : 'neutral'}>
                        {grant.status}
                      </Badge>
                      {grant.status === 'ACTIVE' && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => void handleRevoke(grant.id)}
                          leftIcon={<ShieldOff className="h-4 w-4" />}
                        >
                          Revoke Access
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardHeader
            icon={<Stethoscope className="h-5 w-5" aria-hidden="true" />}
            title={`Consented Patient Assessments (${sharedAssessments.length})`}
            description="Read-only synthetic review view. Free-text clinician notes are disabled in this synthetic demonstration."
          />
          <CardContent className="space-y-4 pt-6">
            {isLoading ? (
              <SkeletonRows rows={2} label="Loading consented assessments" />
            ) : loadError ? (
              <SectionState
                tone="warning"
                icon={<ShieldAlert className="h-5 w-5" />}
                title="Unable to load shared assessments"
                reason={loadError}
                action={
                  <Button variant="secondary" size="sm" onClick={() => void loadConsentRecords()}>
                    Retry
                  </Button>
                }
              />
            ) : sharedAssessments.length === 0 ? (
              <SectionState
                icon={<Stethoscope className="h-5 w-5" />}
                title="No shared assessments yet"
                reason="Patient records shared with this clinician account during an active 72-hour window will appear here."
                action={
                  <Button variant="secondary" size="sm" onClick={() => void loadConsentRecords()}>
                    Refresh shared records
                  </Button>
                }
              />
            ) : (
              sharedAssessments.map((item) => (
                <div
                  key={item.id}
                  className="hx-card-clickable relative flex flex-wrap items-center justify-between gap-4 rounded-control border border-border bg-canvas p-4 hover:border-primary hover:bg-surface"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-label text-ink">
                        Assessment {item.id.slice(0, 8)}…
                      </p>
                      <Badge variant="verified" className="font-mono">
                        {item.cad_likelihood_percent.toFixed(1)}% Task A
                      </Badge>
                    </div>
                    <p className="font-sans text-meta text-muted">{item.plain_language_summary}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    rightIcon={<ArrowUpRight className="h-4 w-4" />}
                  >
                    <Link
                      to={`/assessments/${item.id}`}
                      className="after:absolute after:inset-0 after:content-['']"
                    >
                      Review Assessment
                    </Link>
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

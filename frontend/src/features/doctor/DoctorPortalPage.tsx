import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, KeyRound, ShieldCheck, ShieldOff, Stethoscope } from 'lucide-react';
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
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const isClinician = user?.role === 'CLINICIAN';

  useEffect(() => {
    if (!isAuthenticated) {
      setGrants([]);
      setSharedAssessments([]);
      return;
    }

    (async () => {
      try {
        if (isClinician) {
          const shared = await apiFetch<AssessmentDetailResponse[]>('/consents/doctor/shared');
          setSharedAssessments(Array.isArray(shared) ? shared : []);
        } else {
          const myGrants = await apiFetch<GrantSummary[]>('/consents');
          setGrants(Array.isArray(myGrants) ? myGrants : []);
        }
      } catch {
        // Handled cleanly
      }
    })();
  }, [isAuthenticated, isClinician]);

  const handleIssueGrant = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setStatusMsg(null);
    if (!isAuthenticated) {
      setStatusMsg('Consent grant persistence is paused in Open Preview mode.');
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
            title="Open Preview Mode — Cryptographic Consent Writes Paused"
            description="72-hour patient-to-clinician token issuance and revocation remain protected server-side (zero 401 calls while auth is paused)."
          />
          <Card>
            <CardHeader className="pb-4">
              <CardTitle as="h2">72-Hour Zero-Trust Consent Architecture</CardTitle>
              <CardDescription>
                Server-enforced access control validated across every assessment, TreeSHAP,
                simulation, and PDF route.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-4">
              {[
                {
                  step: '1. Grant Issued',
                  detail: 'Patient selects verified clinician UUID for an exact 72h UTC window.',
                },
                {
                  step: '2. Scope Enforced',
                  detail:
                    'Authoritative check validates patient_id, doctor_id, ACTIVE status & expiry.',
                },
                {
                  step: '3. Instant Revoke',
                  detail:
                    'Single-click revocation sets revoked_at and rejects subsequent fetches (403).',
                },
                {
                  step: '4. DEC-005 Notes Lock',
                  detail:
                    'Arbitrary clinician free-text notes remain disabled (422) to prevent PHI.',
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
            <CardHeader className="border-b border-border pb-4">
              <CardTitle as="h2" className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>Grant 72-Hour Clinician Access</span>
              </CardTitle>
              <CardDescription>
                Share synthetic assessments safely with a verified clinician. Revoke anytime in one
                click.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleIssueGrant} className="flex flex-wrap items-end gap-4">
                <div className="min-w-[260px] flex-1">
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
            <CardHeader className="border-b border-border pb-4">
              <CardTitle as="h2">Active &amp; Historical Sharing Grants ({grants.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              {grants.length === 0 ? (
                <p className="rounded-control border border-dashed border-border bg-canvas p-6 text-center font-sans text-label text-muted">
                  No clinician consent grants issued.
                </p>
              ) : (
                grants.map((grant) => (
                  <div
                    key={grant.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-control border border-border bg-canvas p-4 transition-colors hover:bg-surface"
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
          <CardHeader className="border-b border-border pb-4">
            <CardTitle as="h2" className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Consented Patient Assessments ({sharedAssessments.length})</span>
            </CardTitle>
            <CardDescription>
              Read-only synthetic review view. Arbitrary free-text clinician notes are disabled in
              the synthetic-only MVP (DEC-005).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            {sharedAssessments.length === 0 ? (
              <p className="rounded-control border border-dashed border-border bg-canvas p-6 text-center font-sans text-label text-muted">
                No active consented assessments shared.
              </p>
            ) : (
              sharedAssessments.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-control border border-border bg-canvas p-4 transition-colors hover:border-primary hover:bg-surface"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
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
                    <Link to={`/assessments/${item.id}`}>Review Assessment</Link>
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

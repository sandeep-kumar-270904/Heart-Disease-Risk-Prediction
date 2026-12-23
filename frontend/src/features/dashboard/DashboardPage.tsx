import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Compass,
  Cpu,
  Database,
  FileSearch,
  History,
  Lock,
  ShieldCheck,
  Sliders,
  Stethoscope,
} from 'lucide-react';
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
import type { AssessmentDetailResponse } from '@/types';

export const DashboardPage: React.FC = () => {
  const { user, countryCode } = useAuthStore();
  const [recentAssessments, setRecentAssessments] = useState<AssessmentDetailResponse[] | null>(
    null
  );
  const [isLoadingRuns, setIsLoadingRuns] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleLoadAssessments = async (): Promise<void> => {
    setLoadError(null);
    setIsLoadingRuns(true);
    try {
      const data = await apiFetch<AssessmentDetailResponse[]>('/assessments');
      setRecentAssessments(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(
        err instanceof ApiClientError ? err.message : 'Unable to load saved synthetic runs.'
      );
    } finally {
      setIsLoadingRuns(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Executive Welcome Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 p-7 text-white shadow-lg sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl"
        />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200">
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{user?.role ?? 'PATIENT'} WORKSPACE</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Adapter: {countryCode}</span>
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Cardiovascular Health Workspace
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              Welcome{user?.full_name ? `, ${user.full_name}` : ''}. Explore Task A CAD likelihood
              assessments, exact TreeSHAP explanations, and constrained lifestyle scenarios within
              the Category B synthetic boundary.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link to="/intake">Start New Assessment</Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              asChild
              className="border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/20"
            >
              <Link to="/directory">Browse Care Directory</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Architecture Telemetry Bento Strip */}
      <section aria-label="Platform Telemetry" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Inference Engine',
            value: 'XGBoost v2.0.0',
            sub: 'Platt-calibrated Task A',
            icon: <Cpu className="h-4 w-4 text-sky-600" aria-hidden="true" />,
          },
          {
            label: 'Training Cohort',
            value: 'UCI Cleveland (N=303)',
            sub: 'Retrospective cross-sectional',
            icon: <Database className="h-4 w-4 text-emerald-600" aria-hidden="true" />,
          },
          {
            label: 'Clinician Sharing',
            value: '72-Hour UTC Grants',
            sub: 'Instant single-click revoke',
            icon: <Lock className="h-4 w-4 text-sky-600" aria-hidden="true" />,
          },
          {
            label: 'Data Governance',
            value: 'Category B Synthetic',
            sub: 'Real PHI blocked server-side',
            icon: <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />,
          },
        ].map((stat) => (
          <Card key={stat.label} className="transition-shadow hover:shadow-md">
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {stat.label}
                </p>
                <p className="text-base font-bold text-slate-900">{stat.value}</p>
                <p className="text-xs text-slate-600">{stat.sub}</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-2.5">{stat.icon}</div>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Workflow Modules Grid */}
      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Card className="flex flex-col justify-between transition-all hover:border-sky-300 hover:shadow-md">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Sliders className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle as="h2">13-Biomarker Intake &amp; XAI</CardTitle>
            <CardDescription>
              Run a 5-step guided clinical intake with real-time mg/dL ↔ mmol/L conversion,
              TreeSHAP attributions, and counterfactual scenarios.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Link
              to="/intake"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Launch Intake Wizard</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between transition-all hover:border-sky-300 hover:shadow-md">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle as="h2">72h Consent &amp; Clinician Portal</CardTitle>
            <CardDescription>
              Manage cryptographic patient-to-clinician sharing tokens with strict expiry boundary
              controls and immediate revocation.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Link
              to="/doctor"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Open Consent Portal</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between transition-all hover:border-sky-300 hover:shadow-md">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle as="h2">Care Directory &amp; Audit Ledger</CardTitle>
            <CardDescription>
              Explore localized US/IN/UK demonstration cardiology centers or review append-only
              RBAC security logs.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4 pt-0">
            <Link
              to="/directory"
              className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Directory</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700 hover:text-slate-900"
            >
              <span>Audit Console</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* On-Demand Saved Synthetic Assessments Panel */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle as="h2" className="flex items-center gap-2">
              <History className="h-5 w-5 text-sky-600" aria-hidden="true" />
              <span>Saved Synthetic Assessment Runs</span>
            </CardTitle>
            <CardDescription>
              Inspect previously submitted Task A synthetic runs and reopen TreeSHAP / PDF reports.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLoadAssessments}
            isLoading={isLoadingRuns}
            loadingText="Loading..."
            leftIcon={<FileSearch className="h-4 w-4" />}
          >
            {recentAssessments === null ? 'Load Saved Assessments' : 'Refresh Assessments'}
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          {loadError && <Alert severity="warning" title="History Unavailable" description={loadError} />}

          {recentAssessments === null ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center text-sm text-slate-600">
              Click <strong>Load Saved Assessments</strong> above to fetch your stored Category B
              runs, or launch a new intake assessment.
            </p>
          ) : recentAssessments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center text-sm text-slate-600">
              No synthetic assessments saved for this account yet.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {recentAssessments.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition-colors hover:bg-white"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-bold tabular-clinical text-slate-900">
                        {item.cad_likelihood_percent.toFixed(1)}%
                      </span>
                      <Badge variant="neutral">{item.model_version}</Badge>
                    </div>
                    <p className="truncate font-mono text-xs text-slate-500">
                      ID: {item.id.slice(0, 8)} • BP {item.resting_bp} / Chol {item.serum_cholesterol}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/assessments/${item.id}`} state={{ assessment: item }}>
                      Open Results
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

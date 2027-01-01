import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRightLeft,
  ArrowUpRight,
  Compass,
  Cpu,
  Database,
  Gauge,
  History,
  RefreshCw,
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
import { usePreviewAssessmentStore } from '@/data/syntheticShowcase';
import { apiFetch, ApiClientError } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { AssessmentDetailResponse } from '@/types';

export const DashboardPage: React.FC = () => {
  const { user, isAuthenticated, countryCode } = useAuthStore();
  const previewAssessments = usePreviewAssessmentStore((s) => s.assessments);
  const [liveAssessments, setLiveAssessments] = useState<AssessmentDetailResponse[] | null>(null);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [isLoadingRuns, setIsLoadingRuns] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadLiveAssessments = async (): Promise<void> => {
    if (!isAuthenticated) return;
    setLoadError(null);
    setIsLoadingRuns(true);
    try {
      const data = await apiFetch<AssessmentDetailResponse[]>('/assessments');
      setLiveAssessments(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(
        err instanceof ApiClientError ? err.message : 'Unable to load saved synthetic runs.'
      );
    } finally {
      setIsLoadingRuns(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      void loadLiveAssessments();
    } else {
      setLiveAssessments(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const displayedRuns = useMemo<readonly AssessmentDetailResponse[]>(() => {
    if (isAuthenticated && liveAssessments !== null && liveAssessments.length > 0) {
      return liveAssessments;
    }
    return previewAssessments;
  }, [isAuthenticated, liveAssessments, previewAssessments]);

  const chartRuns = useMemo(
    () => [...displayedRuns].slice(0, 8).reverse(),
    [displayedRuns]
  );

  const activeRun =
    displayedRuns.find((r) => r.id === selectedRunId) ?? displayedRuns[0] ?? null;

  const cohortStats = useMemo(() => {
    if (displayedRuns.length === 0) {
      return { avgScore: 0, avgBp: 0, avgChol: 0, avgHr: 0 };
    }
    const n = displayedRuns.length;
    return {
      avgScore: Number(
        (displayedRuns.reduce((s, r) => s + r.cad_likelihood_percent, 0) / n).toFixed(1)
      ),
      avgBp: Math.round(displayedRuns.reduce((s, r) => s + r.resting_bp, 0) / n),
      avgChol: Math.round(displayedRuns.reduce((s, r) => s + r.serum_cholesterol, 0) / n),
      avgHr: Math.round(displayedRuns.reduce((s, r) => s + r.max_heart_rate, 0) / n),
    };
  }, [displayedRuns]);

  const svgWidth = 560;
  const svgHeight = 160;
  const padX = 36;
  const padY = 20;
  const chartPoints = chartRuns.map((run, idx) => {
    const x =
      chartRuns.length <= 1
        ? svgWidth / 2
        : padX + (idx / (chartRuns.length - 1)) * (svgWidth - padX * 2);
    const pct = Math.min(100, Math.max(0, run.cad_likelihood_percent));
    const y = svgHeight - padY - (pct / 100) * (svgHeight - padY * 2);
    return { run, x, y, pct };
  });
  const polylinePath = chartPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="space-y-8">
      {/* Flat Surface Workspace Hero Card */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-6 p-8 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="verified" icon={<Activity className="h-4 w-4" aria-hidden="true" />}>
                {isAuthenticated ? `${user?.role ?? 'PATIENT'} WORKSPACE` : 'OPEN PREVIEW WORKBENCH'}
              </Badge>
              <Badge variant="neutral">
                Adapter: {countryCode} • Category B Synthetic
              </Badge>
            </div>

            <h1 className="font-display text-display text-ink">
              Cardiovascular Health Workspace
            </h1>
            <p className="max-w-2xl font-sans text-body text-muted">
              {isAuthenticated && user?.full_name
                ? `Welcome, ${user.full_name}. `
                : 'Sign-in gate is temporarily paused in Open Preview mode. '}
              Explore Task A CAD model scoring, exact TreeSHAP attributions, multi-run side-by-side
              comparisons, model calibration curves, and regional care directories.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 xl:shrink-0">
            <Button size="md" asChild>
              <Link to="/intake">Start New Assessment</Link>
            </Button>
            <Button variant="outline" size="md" asChild>
              <Link to="/compare">Compare Runs</Link>
            </Button>
            <Button variant="outline" size="md" asChild>
              <Link to="/models">Calibration Explorer</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Architecture & Cohort Telemetry Strip */}
      <section
        aria-label="Platform Telemetry"
        className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        {[
          {
            label: 'Active Runs Loaded',
            value: `${displayedRuns.length} Synthetic`,
            sub: `Mean Task A score: ${cohortStats.avgScore.toFixed(1)}%`,
            icon: <Activity className="h-5 w-5 text-primary" aria-hidden="true" />,
          },
          {
            label: 'Mean Cohort Vitals',
            value: `${cohortStats.avgBp} mmHg`,
            sub: `Chol ${cohortStats.avgChol} mg/dL • HR ${cohortStats.avgHr} bpm`,
            icon: <Database className="h-5 w-5 text-primary" aria-hidden="true" />,
          },
          {
            label: 'Calibrated Model',
            value: 'XGBoost v2.0.0',
            sub: 'Holdout AUROC 0.9502 (N=61)',
            icon: <Cpu className="h-5 w-5 text-primary" aria-hidden="true" />,
          },
          {
            label: 'Governance Scope',
            value: 'Task A Only',
            sub: 'Non-diagnostic • DEC-005 Safe',
            icon: <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />,
          },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-start justify-between gap-4 p-6">
              <div className="space-y-1">
                <p className="font-sans text-meta uppercase tracking-wider text-muted">
                  {stat.label}
                </p>
                <p className="font-mono text-heading tabular-clinical text-ink">{stat.value}</p>
                <p className="font-sans text-meta text-muted">{stat.sub}</p>
              </div>
              <div className="rounded-control border border-border bg-canvas p-2">{stat.icon}</div>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Score Progression Analytics & Active Run Spotlight */}
      <section className="grid gap-6 lg:grid-cols-12 xl:gap-8">
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle as="h2" className="flex items-center gap-2">
              <Gauge className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Task A Score Progression Across Synthetic Runs</span>
            </CardTitle>
            <CardDescription>
              Interactive score series across current synthetic runs (click any point to inspect).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {chartPoints.length === 0 ? (
              <p className="py-10 text-center font-sans text-body text-muted">
                No runs to plot.
              </p>
            ) : (
              <div className="space-y-4">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="h-44 w-full overflow-visible"
                  role="img"
                  aria-label="Task A likelihood progression chart"
                >
                  {[25, 50, 75].map((tick) => {
                    const y = svgHeight - padY - (tick / 100) * (svgHeight - padY * 2);
                    return (
                      <g key={tick}>
                        <line
                          x1={padX}
                          x2={svgWidth - padX}
                          y1={y}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={4}
                          y={y + 4}
                          fontSize="12"
                          fontWeight="600"
                          fill="#475569"
                          fontFamily="JetBrains Mono Variable, monospace"
                        >
                          {tick}%
                        </text>
                      </g>
                    );
                  })}
                  {chartPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#0369A1"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePath}
                    />
                  )}
                  {chartPoints.map(({ run, x, y, pct }) => {
                    const isSelected = activeRun?.id === run.id;
                    return (
                      <g
                        key={run.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedRunId(run.id)}
                      >
                        <circle
                          cx={x}
                          cy={y}
                          r={isSelected ? 7 : 5}
                          fill={isSelected ? '#0369A1' : '#FFFFFF'}
                          stroke="#0369A1"
                          strokeWidth="2"
                        />
                        <text
                          x={x}
                          y={y - 12}
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="600"
                          fill="#0B1633"
                          fontFamily="JetBrains Mono Variable, monospace"
                        >
                          {pct.toFixed(1)}%
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-meta text-muted">
                  <span>Showing {chartPoints.length} most recent synthetic runs</span>
                  <span className="font-mono">Y-axis: Experimental Task A Score (%)</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle as="h2">Selected Run Spotlight</CardTitle>
            <CardDescription>
              Quick inspection and direct navigation to TreeSHAP &amp; What-If exploration.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            {activeRun ? (
              <>
                <div className="flex items-center justify-between rounded-control border border-border bg-canvas p-4">
                  <div>
                    <p className="font-sans text-meta uppercase tracking-wider text-muted">
                      Task A Experimental Score
                    </p>
                    <p className="mt-1 font-mono text-display tabular-clinical text-ink">
                      {activeRun.cad_likelihood_percent.toFixed(1)}%
                    </p>
                  </div>
                  <Badge variant="neutral" className="font-mono">
                    ID: {activeRun.id.slice(0, 12)}
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-control border border-border bg-canvas p-3">
                    <span className="font-sans text-meta text-muted">BP</span>
                    <p className="font-mono text-label text-ink">
                      {activeRun.resting_bp} mmHg
                    </p>
                  </div>
                  <div className="rounded-control border border-border bg-canvas p-3">
                    <span className="font-sans text-meta text-muted">Cholesterol</span>
                    <p className="font-mono text-label text-ink">
                      {activeRun.serum_cholesterol} mg/dL
                    </p>
                  </div>
                  <div className="rounded-control border border-border bg-canvas p-3">
                    <span className="font-sans text-meta text-muted">Max HR</span>
                    <p className="font-mono text-label text-ink">
                      {activeRun.max_heart_rate} bpm
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button size="sm" asChild>
                    <Link to={`/assessments/${activeRun.id}`} state={{ assessment: activeRun }}>
                      Inspect TreeSHAP &amp; Simulate
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/compare">Compare Two Runs</Link>
                  </Button>
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      </section>

      {/* Full Workbench Modules Grid */}
      <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="flex flex-col justify-between transition-colors hover:border-primary">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-control border border-border bg-canvas text-primary">
              <Sliders className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle as="h2">13-Biomarker Intake</CardTitle>
            <CardDescription>
              5-step guided wizard with one-click synthetic persona presets &amp; unit converter.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Link
              to="/intake"
              className="inline-flex items-center gap-2 font-sans text-label text-primary hover:underline"
            >
              <span>Launch Intake</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between transition-colors hover:border-primary">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-control border border-border bg-canvas text-primary">
              <ArrowRightLeft className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle as="h2">Multi-Run Comparator</CardTitle>
            <CardDescription>
              Compare any two synthetic runs side-by-side on biomarkers &amp; TreeSHAP shifts.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Link
              to="/compare"
              className="inline-flex items-center gap-2 font-sans text-label text-primary hover:underline"
            >
              <span>Open Comparator</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between transition-colors hover:border-primary">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-control border border-border bg-canvas text-primary">
              <Gauge className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle as="h2">Calibration &amp; Fairness</CardTitle>
            <CardDescription>
              Inspect 10-bin reliability curve, OOF vs Holdout N=61 metrics &amp; sex subgroups.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Link
              to="/models"
              className="inline-flex items-center gap-2 font-sans text-label text-primary hover:underline"
            >
              <span>Open Explorer</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between transition-colors hover:border-primary">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-control border border-border bg-canvas text-primary">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle as="h2">Complete Care Hub</CardTitle>
            <CardDescription>
              Live directory providers, preventative insurance coverage &amp; biomarker education.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4 pt-0">
            <Link
              to="/directory"
              className="inline-flex items-center gap-1 font-sans text-label text-primary hover:underline"
            >
              <span>Open Care Hub</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/doctor"
              className="inline-flex items-center gap-1 font-sans text-label text-muted hover:text-ink"
            >
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              <span>Consents</span>
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Synthetic Assessment Runs List */}
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle as="h2" className="flex items-center gap-2">
              <History className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>
                {isAuthenticated ? 'Saved Account Assessment Runs' : 'Open Preview Synthetic Runs'}
              </span>
            </CardTitle>
            <CardDescription>
              {isAuthenticated
                ? 'Synced automatically from your PostgreSQL synthetic record history.'
                : 'Loaded from verified Category B fixtures and locally submitted Open Preview runs.'}
            </CardDescription>
          </div>
          {isAuthenticated && (
            <Button
              variant="outline"
              size="sm"
              onClick={loadLiveAssessments}
              isLoading={isLoadingRuns}
              loadingText="Refreshing..."
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Refresh Assessments
            </Button>
          )}
        </CardHeader>

        <CardContent className="space-y-4 pt-6">
          {loadError && <Alert severity="warning" title="History Notice" description={loadError} />}

          <div className="grid gap-4 md:grid-cols-2">
            {displayedRuns.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-control border border-border bg-canvas p-4 transition-colors hover:border-primary"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-heading tabular-clinical text-ink">
                      {item.cad_likelihood_percent.toFixed(1)}%
                    </span>
                    <Badge variant="neutral" className="font-mono">
                      {item.model_version}
                    </Badge>
                  </div>
                  <p className="truncate font-mono text-meta text-muted">
                    ID: {item.id.slice(0, 14)} • BP {item.resting_bp} • Chol{' '}
                    {item.serum_cholesterol}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/assessments/${item.id}`} state={{ assessment: item }}>
                      Open Results
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

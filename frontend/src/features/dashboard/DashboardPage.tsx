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

  // SVG Timeline Geometry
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
  const areaPath =
    chartPoints.length > 0
      ? `M ${chartPoints[0]!.x.toFixed(1)},${svgHeight - padY} L ${chartPoints
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' L ')} L ${chartPoints[chartPoints.length - 1]!.x.toFixed(1)},${svgHeight - padY} Z`
      : '';

  return (
    <div className="space-y-8 xl:space-y-10">
      {/* Executive Workspace Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 p-7 text-white shadow-lg sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl"
        />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200">
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isAuthenticated
                    ? `${user?.role ?? 'PATIENT'} WORKSPACE`
                    : 'OPEN PREVIEW WORKBENCH'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Adapter: {countryCode} • Category B Synthetic</span>
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Cardiovascular Health Workspace
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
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
            <Button
              variant="outline"
              size="md"
              asChild
              className="border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/20"
            >
              <Link to="/compare">Compare Runs</Link>
            </Button>
            <Button
              variant="outline"
              size="md"
              asChild
              className="border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/20"
            >
              <Link to="/models">Calibration Explorer</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Architecture & Cohort Telemetry Strip */}
      <section
        aria-label="Platform Telemetry"
        className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 xl:gap-6"
      >
        {[
          {
            label: 'Active Runs Loaded',
            value: `${displayedRuns.length} Synthetic`,
            sub: `Mean Task A score: ${cohortStats.avgScore.toFixed(1)}%`,
            icon: <Activity className="h-4 w-4 text-sky-600" aria-hidden="true" />,
          },
          {
            label: 'Mean Cohort Vitals',
            value: `${cohortStats.avgBp} mmHg`,
            sub: `Chol ${cohortStats.avgChol} mg/dL • HR ${cohortStats.avgHr} bpm`,
            icon: <Database className="h-4 w-4 text-emerald-600" aria-hidden="true" />,
          },
          {
            label: 'Calibrated Model',
            value: 'XGBoost v2.0.0',
            sub: 'Holdout AUROC 0.9502 (N=61)',
            icon: <Cpu className="h-4 w-4 text-sky-600" aria-hidden="true" />,
          },
          {
            label: 'Governance Scope',
            value: 'Task A Only',
            sub: 'Non-diagnostic • DEC-005 Safe',
            icon: <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />,
          },
        ].map((stat) => (
          <Card key={stat.label} className="transition-shadow hover:shadow-md">
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {stat.label}
                </p>
                <p className="font-mono text-lg font-bold tabular-clinical text-slate-900">
                  {stat.value}
                </p>
                <p className="text-xs text-slate-600">{stat.sub}</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-2.5">{stat.icon}</div>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Score Progression Analytics & Active Run Spotlight */}
      <section className="grid gap-6 lg:grid-cols-12 xl:gap-8">
        <Card elevated className="lg:col-span-7">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle as="h2" className="flex items-center gap-2">
              <Gauge className="h-5 w-5 text-sky-600" aria-hidden="true" />
              <span>Task A Score Progression Across Synthetic Runs</span>
            </CardTitle>
            <CardDescription>
              Interactive score series across current synthetic runs (click any point to inspect).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            {chartPoints.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">No runs to plot.</p>
            ) : (
              <div className="space-y-3">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="h-44 w-full overflow-visible"
                  role="img"
                  aria-label="Task A likelihood progression chart"
                >
                  <defs>
                    <linearGradient id="scoreAreaGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#0284c7" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#0284c7" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>
                  {[25, 50, 75].map((tick) => {
                    const y = svgHeight - padY - (tick / 100) * (svgHeight - padY * 2);
                    return (
                      <g key={tick}>
                        <line
                          x1={padX}
                          x2={svgWidth - padX}
                          y1={y}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={6}
                          y={y + 4}
                          fontSize="10"
                          fill="#64748b"
                          fontFamily="monospace"
                        >
                          {tick}%
                        </text>
                      </g>
                    );
                  })}
                  {areaPath && <path d={areaPath} fill="url(#scoreAreaGrad)" />}
                  {chartPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#0284c7"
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
                          fill={isSelected ? '#0369a1' : '#ffffff'}
                          stroke="#0284c7"
                          strokeWidth="2.5"
                        />
                        <text
                          x={x}
                          y={y - 11}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill="#0f172a"
                          fontFamily="monospace"
                        >
                          {pct.toFixed(1)}%
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>Showing {chartPoints.length} most recent synthetic runs</span>
                  <span className="font-mono">Y-axis: Experimental Task A Score (%)</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card elevated className="lg:col-span-5">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle as="h2">Selected Run Spotlight</CardTitle>
            <CardDescription>
              Quick inspection and direct navigation to TreeSHAP &amp; What-If exploration.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            {activeRun ? (
              <>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Task A Experimental Score
                    </p>
                    <p className="mt-1 font-mono text-3xl font-bold tabular-clinical text-slate-900">
                      {activeRun.cad_likelihood_percent.toFixed(1)}%
                    </p>
                  </div>
                  <Badge variant="neutral">ID: {activeRun.id.slice(0, 12)}</Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200/70">
                    <span className="text-slate-500">BP</span>
                    <p className="font-mono font-semibold text-slate-900">
                      {activeRun.resting_bp} mmHg
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200/70">
                    <span className="text-slate-500">Cholesterol</span>
                    <p className="font-mono font-semibold text-slate-900">
                      {activeRun.serum_cholesterol} mg/dL
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200/70">
                    <span className="text-slate-500">Max HR</span>
                    <p className="font-mono font-semibold text-slate-900">
                      {activeRun.max_heart_rate} bpm
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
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
      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <Card className="flex flex-col justify-between transition-all hover:border-sky-300 hover:shadow-md">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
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
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Launch Intake</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between transition-all hover:border-sky-300 hover:shadow-md">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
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
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Open Comparator</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between transition-all hover:border-sky-300 hover:shadow-md">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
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
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Open Explorer</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between transition-all hover:border-sky-300 hover:shadow-md">
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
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
              className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700 hover:text-sky-800"
            >
              <span>Open Care Hub</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/doctor"
              className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700 hover:text-slate-900"
            >
              <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Consents</span>
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Synthetic Assessment Runs List */}
      <Card elevated>
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle as="h2" className="flex items-center gap-2">
              <History className="h-5 w-5 text-sky-600" aria-hidden="true" />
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

        <CardContent className="space-y-3 pt-5">
          {loadError && <Alert severity="warning" title="History Notice" description={loadError} />}

          <div className="grid gap-3 md:grid-cols-2">
            {displayedRuns.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition-all hover:border-sky-300 hover:bg-white hover:shadow-sm"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-lg font-bold tabular-clinical text-slate-900">
                      {item.cad_likelihood_percent.toFixed(1)}%
                    </span>
                    <Badge variant="neutral">{item.model_version}</Badge>
                  </div>
                  <p className="truncate font-mono text-xs text-slate-500">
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

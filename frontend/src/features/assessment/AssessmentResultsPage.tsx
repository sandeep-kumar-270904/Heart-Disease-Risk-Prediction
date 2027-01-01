import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Activity, ArrowRightLeft, Download, Printer, ShieldCheck } from 'lucide-react';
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
import { ApiClientError, apiFetch, apiFetchBlob } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { AssessmentDetailResponse, ShapExplanationResponse } from '@/types';
import { CounterfactualSimulator } from './CounterfactualSimulator';
import { ShapWaterfall } from './ShapWaterfall';

export const AssessmentResultsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const previewAssessments = usePreviewAssessmentStore((s) => s.assessments);
  const previewShapById = usePreviewAssessmentStore((s) => s.shapById);

  const initialAssessment =
    (location.state as { assessment?: AssessmentDetailResponse } | null)?.assessment ?? null;

  const [assessment, setAssessment] = useState<AssessmentDetailResponse | null>(initialAssessment);
  const [shapData, setShapData] = useState<ShapExplanationResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const initialAssessmentRef = useRef<AssessmentDetailResponse | null>(initialAssessment);
  initialAssessmentRef.current =
    assessment?.id === id ? assessment : initialAssessment?.id === id ? initialAssessment : null;

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoadError(null);

    const previewMatch = previewAssessments.find((item) => item.id === id) ?? null;
    const previewShap = previewShapById[id] ?? null;
    if (!isAuthenticated || id.startsWith('preview-')) {
      if (previewMatch) {
        setAssessment(previewMatch);
        setShapData(previewShap);
        return;
      }
      if (!isAuthenticated) {
        setLoadError('Open Preview assessment record not found in local session fixtures.');
        return;
      }
    }

    const cached = initialAssessmentRef.current;

    (async () => {
      try {
        const [detailRes, shapRes] = await Promise.all([
          cached
            ? Promise.resolve(cached)
            : apiFetch<AssessmentDetailResponse>(`/assessments/${id}`),
          apiFetch<ShapExplanationResponse>(`/assessments/${id}/shap`),
        ]);
        if (active) {
          setAssessment(detailRes);
          setShapData(shapRes);
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof ApiClientError ? err.message : 'Unable to load assessment results.'
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [id, isAuthenticated, previewAssessments, previewShapById]);

  if (loadError && !assessment) {
    return <Alert severity="warning" title="Assessment Unavailable" description={loadError} />;
  }

  if (!assessment) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-slate-600">
          Loading Task A assessment results...
        </CardContent>
      </Card>
    );
  }

  const handleDownloadPdf = async (): Promise<void> => {
    setExportError(null);
    if (!isAuthenticated || assessment.id.startsWith('preview-')) {
      setExportError(
        'Server-sealed ReportLab PDF export requires an authenticated session. Use "Print Summary" for Open Preview dossiers.'
      );
      return;
    }
    setIsExporting(true);
    try {
      const blob = await apiFetchBlob(`/assessments/${assessment.id}/export-pdf`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `heartxai_assessment_${assessment.id}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(
        err instanceof ApiClientError ? err.message : 'Unable to export assessment PDF dossier.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const scorePct = Math.min(100, Math.max(0, assessment.cad_likelihood_percent));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (scorePct / 100) * circumference;

  return (
    <div className="space-y-8">
      <Alert
        severity="info"
        title="Experimental Non-Diagnostic Model Notice (DEC-003 Option A)"
        description="Task A outputs represent an experimental retrospective UCI Cleveland (N=303) classification model score. This is NOT a medical diagnosis, validated clinical risk tier, or prospective 10-year cardiovascular risk prediction."
      />

      {exportError && (
        <Alert severity="warning" title="PDF Export Notice" description={exportError} />
      )}

      <Card elevated className="overflow-hidden">
        <CardHeader className="flex flex-col gap-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-sky-50/50 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="verified">Model {assessment.model_version}</Badge>
              <Badge variant="neutral">UNSTRATIFIED RESEARCH SCORE</Badge>
            </div>
            <CardTitle as="h1" className="text-2xl">
              Task A Cardiovascular Assessment Results
            </CardTitle>
            <CardDescription>{assessment.cohort_name}</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button variant="outline" size="sm" asChild leftIcon={<ArrowRightLeft className="h-4 w-4" />}>
              <Link to="/compare">Compare</Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              leftIcon={<Printer className="h-4 w-4" />}
            >
              Print Summary
            </Button>
            <Button
              variant="outline"
              onClick={handleDownloadPdf}
              isLoading={isExporting}
              loadingText="Exporting PDF..."
              leftIcon={<Download className="h-4 w-4" />}
            >
              Export Sealed PDF Dossier
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Hero Score Gauge Card */}
            <div className="flex items-center gap-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 lg:col-span-5">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="9"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <Activity className="absolute h-7 w-7 text-sky-600/80" aria-hidden="true" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Experimental Retrospective Task A Score
                </p>
                <p className="font-mono text-4xl font-bold tabular-clinical text-slate-900">
                  {assessment.cad_likelihood_percent.toFixed(1)}%
                </p>
                <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>SHA-256 PDF Seal Ready</span>
                </p>
              </div>
            </div>

            {/* Key Recorded Biomarker Snapshot */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Resting BP
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-clinical text-slate-900">
                  {assessment.resting_bp}{' '}
                  <span className="text-xs font-normal text-slate-500">mmHg</span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Cholesterol
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-clinical text-slate-900">
                  {assessment.serum_cholesterol}{' '}
                  <span className="text-xs font-normal text-slate-500">mg/dL</span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Fasting Glucose
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-clinical text-slate-900">
                  {assessment.fasting_blood_sugar !== null
                    ? `${assessment.fasting_blood_sugar} mg/dL`
                    : `>${assessment.fasting_blood_sugar_gt_120 ? '120' : '≤120'} flag`}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Max Heart Rate
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-clinical text-slate-900">
                  {assessment.max_heart_rate}{' '}
                  <span className="text-xs font-normal text-slate-500">bpm</span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  ST Depression
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-clinical text-slate-900">
                  {assessment.st_depression}{' '}
                  <span className="text-xs font-normal text-slate-500">mm</span>
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Provenance
                </p>
                <p
                  className="mt-1 truncate text-xs font-semibold text-slate-800"
                  title={assessment.data_provenance}
                >
                  {assessment.data_provenance}
                </p>
              </div>
            </div>
          </div>

          <p className="rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
            {assessment.plain_language_summary}
          </p>
        </CardContent>
      </Card>

      {shapData && <ShapWaterfall data={shapData} />}

      <CounterfactualSimulator key={assessment.id} assessment={assessment} />
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Activity, ArrowRightLeft, Download, Printer, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  SectionState,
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
    return (
      <Card>
        <CardContent className="p-6">
          <SectionState
            tone="warning"
            icon={<ShieldAlert className="h-5 w-5" />}
            title="Assessment unavailable"
            reason={loadError}
            action={
              <Button variant="secondary" size="sm" asChild>
                <Link to="/dashboard">Back to Workspace</Link>
              </Button>
            }
          />
        </CardContent>
      </Card>
    );
  }

  if (!assessment) {
    return (
      <Card>
        <CardContent className="space-y-6 p-6" role="status" aria-busy="true" aria-label="Loading assessment results">
          <div className="h-12 w-2/3 animate-pulse rounded-control bg-canvas" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-control border border-border bg-canvas" />
            ))}
          </div>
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
        title="Experimental Non-Diagnostic Model Notice"
        description="Task A outputs represent an experimental retrospective UCI Cleveland (N=303) classification model score. This is NOT a medical diagnosis, validated clinical risk tier, or prospective 10-year cardiovascular risk prediction."
      />

      {exportError && (
        <Alert severity="warning" title="PDF Export Notice" description={exportError} />
      )}

      <Card className="overflow-hidden">
        <CardHeader
          icon={<Activity className="h-5 w-5" aria-hidden="true" />}
          title="Task A Cardiovascular Assessment Results"
          titleAs="h1"
          description={assessment.cohort_name}
          className="flex-col bg-canvas sm:flex-row sm:items-center"
          action={
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Badge variant="verified" className="font-mono">
                Model {assessment.model_version}
              </Badge>
              <Badge variant="neutral">UNSTRATIFIED RESEARCH SCORE</Badge>
              <Button variant="secondary" size="sm" asChild leftIcon={<ArrowRightLeft className="h-4 w-4" />}>
                <Link to="/compare">Compare</Link>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.print()}
                leftIcon={<Printer className="h-4 w-4" />}
              >
                Print Summary
              </Button>
              <Button
                variant="primary"
                onClick={handleDownloadPdf}
                isLoading={isExporting}
                loadingText="Exporting PDF..."
                leftIcon={<Download className="h-4 w-4" />}
              >
                Export Sealed PDF Dossier
              </Button>
            </div>
          }
        />

        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Hero Score Gauge Card */}
            <div className="flex flex-col gap-6 rounded-control border border-border bg-canvas p-6 sm:flex-row sm:items-center lg:col-span-5">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="8" />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#0369A1"
                    strokeWidth="8"
                    strokeLinecap="butt"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <Activity className="absolute h-6 w-6 text-primary" aria-hidden="true" />
              </div>

              <div className="space-y-1">
                <p className="font-sans text-meta uppercase tracking-wider text-muted">
                  Experimental Retrospective Task A Score
                </p>
                <p className="font-mono text-display tabular-clinical text-ink">
                  {assessment.cad_likelihood_percent.toFixed(1)}%
                </p>
                <p className="inline-flex items-center gap-2 font-sans text-meta text-primary">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>SHA-256 PDF Seal Ready</span>
                </p>
              </div>
            </div>

            {/* Key Recorded Biomarker Snapshot */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wide text-muted">Resting BP</p>
                <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                  {assessment.resting_bp}{' '}
                  <span className="font-sans text-meta text-muted">mmHg</span>
                </p>
              </div>
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wide text-muted">Cholesterol</p>
                <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                  {assessment.serum_cholesterol}{' '}
                  <span className="font-sans text-meta text-muted">mg/dL</span>
                </p>
              </div>
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wide text-muted">
                  Fasting Glucose
                </p>
                <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                  {assessment.fasting_blood_sugar !== null
                    ? `${assessment.fasting_blood_sugar} mg/dL`
                    : `>${assessment.fasting_blood_sugar_gt_120 ? '120' : '≤120'} flag`}
                </p>
              </div>
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wide text-muted">
                  Max Heart Rate
                </p>
                <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                  {assessment.max_heart_rate}{' '}
                  <span className="font-sans text-meta text-muted">bpm</span>
                </p>
              </div>
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wide text-muted">
                  ST Depression
                </p>
                <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                  {assessment.st_depression}{' '}
                  <span className="font-sans text-meta text-muted">mm</span>
                </p>
              </div>
              <div className="rounded-control border border-border bg-canvas p-4">
                <p className="font-sans text-meta uppercase tracking-wide text-muted">Provenance</p>
                <p
                  className="mt-1 truncate font-sans text-label text-ink"
                  title={assessment.data_provenance}
                >
                  {assessment.data_provenance}
                </p>
              </div>
            </div>
          </div>

          <p className="rounded-control border border-border bg-canvas px-4 py-3 font-sans text-body text-ink">
            {assessment.plain_language_summary}
          </p>
        </CardContent>
      </Card>

      {shapData && <ShapWaterfall data={shapData} />}

      <CounterfactualSimulator key={assessment.id} assessment={assessment} />
    </div>
  );
};

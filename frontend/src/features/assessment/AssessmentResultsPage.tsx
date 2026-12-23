import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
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
import { ApiClientError, apiFetch, apiFetchBlob } from '@/services/apiClient';
import type { AssessmentDetailResponse, ShapExplanationResponse } from '@/types';
import { CounterfactualSimulator } from './CounterfactualSimulator';
import { ShapWaterfall } from './ShapWaterfall';

export const AssessmentResultsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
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
  }, [id]);

  if (loadError && !assessment) {
    return <Alert severity="warning" title="Assessment Unavailable" description={loadError} />;
  }

  if (!assessment) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-slate-600">
          Loading Task A assessment results...
        </CardContent>
      </Card>
    );
  }

  const handleDownloadPdf = async (): Promise<void> => {
    setExportError(null);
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

  return (
    <div className="space-y-6">
      <Alert
        severity="info"
        title="Experimental Non-Diagnostic Model Notice (DEC-003 Option A)"
        description="Task A outputs represent an experimental retrospective UCI Cleveland (N=303) classification model score. This is NOT a medical diagnosis, validated clinical risk tier, or prospective 10-year cardiovascular risk prediction."
      />

      {exportError && (
        <Alert severity="warning" title="PDF Export Notice" description={exportError} />
      )}

      <Card elevated>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle as="h1">Task A Cardiovascular Assessment Results</CardTitle>
            <CardDescription>{assessment.cohort_name}</CardDescription>
          </div>
          <Button
            variant="outline"
            onClick={handleDownloadPdf}
            isLoading={isExporting}
            loadingText="Exporting PDF..."
            leftIcon={<Download className="h-4 w-4" />}
          >
            Export Sealed PDF Dossier
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Experimental Retrospective Task A Score
              </p>
              <p className="font-mono text-4xl font-bold tabular-clinical text-slate-900">
                {assessment.cad_likelihood_percent.toFixed(1)}%
              </p>
            </div>
            <div className="space-y-1">
              <Badge variant="neutral">UNSTRATIFIED RESEARCH SCORE</Badge>
              <p className="text-xs text-slate-600">
                Provenance: {assessment.data_provenance} • FBS:{' '}
                {assessment.fasting_blood_sugar !== null
                  ? `${assessment.fasting_blood_sugar} mg/dL`
                  : `>${assessment.fasting_blood_sugar_gt_120 ? '120' : '≤120'} mg/dL flag`}
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-700">{assessment.plain_language_summary}</p>
        </CardContent>
      </Card>

      {shapData && <ShapWaterfall data={shapData} />}

      <CounterfactualSimulator key={assessment.id} assessment={assessment} />
    </div>
  );
};

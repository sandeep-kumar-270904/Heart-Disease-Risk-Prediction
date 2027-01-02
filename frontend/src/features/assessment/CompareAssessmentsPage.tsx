import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, BarChart2, Printer, SlidersHorizontal, Table as TableIcon } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  SectionState,
  Select,
  SkeletonRows,
} from '@/components/ui';
import { usePreviewAssessmentStore } from '@/data/syntheticShowcase';
import { ApiClientError, apiFetch } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { AssessmentDetailResponse } from '@/types';

const BIOMARKER_ROWS: Array<{
  label: string;
  unit: string;
  pick: (r: AssessmentDetailResponse) => string | number;
  numeric?: (r: AssessmentDetailResponse) => number;
}> = [
  {
    label: 'Task A Model Score',
    unit: '%',
    pick: (r) => r.cad_likelihood_percent.toFixed(1),
    numeric: (r) => r.cad_likelihood_percent,
  },
  { label: 'Age', unit: 'years', pick: (r) => r.age, numeric: (r) => r.age },
  { label: 'Resting Systolic BP', unit: 'mmHg', pick: (r) => r.resting_bp, numeric: (r) => r.resting_bp },
  {
    label: 'Serum Cholesterol',
    unit: 'mg/dL',
    pick: (r) => r.serum_cholesterol,
    numeric: (r) => r.serum_cholesterol,
  },
  {
    label: 'Fasting Blood Sugar',
    unit: 'mg/dL',
    pick: (r) =>
      r.fasting_blood_sugar !== null
        ? r.fasting_blood_sugar
        : r.fasting_blood_sugar_gt_120
          ? '>120'
          : '≤120',
    numeric: (r) => r.fasting_blood_sugar ?? (r.fasting_blood_sugar_gt_120 ? 125 : 95),
  },
  {
    label: 'Max Heart Rate',
    unit: 'bpm',
    pick: (r) => r.max_heart_rate,
    numeric: (r) => r.max_heart_rate,
  },
  {
    label: 'Exercise Angina',
    unit: 'flag',
    pick: (r) => (r.exercise_angina === 1 ? 'Yes (1)' : 'No (0)'),
    numeric: (r) => r.exercise_angina,
  },
  {
    label: 'ST Depression (Oldpeak)',
    unit: 'mm',
    pick: (r) => r.st_depression,
    numeric: (r) => r.st_depression,
  },
  {
    label: 'Major Vessels (Fluoroscopy)',
    unit: 'vessels',
    pick: (r) => r.major_vessels ?? 'Imputed',
    numeric: (r) => r.major_vessels ?? 0,
  },
  {
    label: 'Thallium Scintigraphy',
    unit: 'category',
    pick: (r) => r.thallium_stress ?? 'Imputed',
    numeric: (r) => r.thallium_stress ?? 1,
  },
];

export const CompareAssessmentsPage: React.FC = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const previewAssessments = usePreviewAssessmentStore((s) => s.assessments);
  const shapById = usePreviewAssessmentStore((s) => s.shapById);
  const [liveRuns, setLiveRuns] = useState<AssessmentDetailResponse[]>([]);
  const [isLoadingRuns, setIsLoadingRuns] = useState<boolean>(false);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setLiveRuns([]);
      setLoadWarning(null);
      setIsLoadingRuns(false);
      return;
    }
    let active = true;
    setIsLoadingRuns(true);
    setLoadWarning(null);
    (async () => {
      try {
        const res = await apiFetch<AssessmentDetailResponse[]>('/assessments');
        if (active && Array.isArray(res)) {
          setLiveRuns(res);
        }
      } catch (err) {
        if (active) {
          setLoadWarning(
            err instanceof ApiClientError
              ? `${err.message} Showing synthetic preview fixtures.`
              : 'Unable to fetch saved account runs; showing synthetic preview fixtures.'
          );
        }
      } finally {
        if (active) {
          setIsLoadingRuns(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const assessments = useMemo(
    () => (liveRuns.length > 0 ? [...liveRuns, ...previewAssessments] : previewAssessments),
    [liveRuns, previewAssessments]
  );

  const [runAId, setRunAId] = useState<string>(assessments[0]?.id ?? '');
  const [runBId, setRunBId] = useState<string>(assessments[2]?.id ?? assessments[1]?.id ?? '');

  const runA = assessments.find((r) => r.id === runAId) ?? assessments[0];
  const runB = assessments.find((r) => r.id === runBId) ?? assessments[1] ?? assessments[0];

  const selectOptions = useMemo(
    () =>
      assessments.map((r) => ({
        value: r.id,
        label: `${r.id} (${r.cad_likelihood_percent.toFixed(1)}% • BP ${r.resting_bp})`,
      })),
    [assessments]
  );

  const scoreDelta =
    runA && runB ? Number((runB.cad_likelihood_percent - runA.cad_likelihood_percent).toFixed(1)) : 0;

  const shapPairs = useMemo(() => {
    if (!runA || !runB) return [];
    const shapA = shapById[runA.id]?.features ?? [];
    const shapB = shapById[runB.id]?.features ?? [];
    const mapA = new Map(shapA.map((f) => [f.feature_name, f.shap_value]));
    return shapB.slice(0, 8).map((f) => {
      const valA = mapA.get(f.feature_name) ?? 0;
      const valB = f.shap_value;
      return {
        feature_name: f.feature_name,
        valA,
        valB,
        diff: Number((valB - valA).toFixed(4)),
      };
    });
  }, [runA, runB, shapById]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-display text-display text-ink">
            Multi-Assessment Comparison &amp; Summary
          </h1>
          <p className="font-sans text-body text-muted">
            Side-by-side comparison of biomarker shifts and model driver changes across synthetic
            demo runs.
          </p>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <Badge
            variant="verified"
            icon={<ArrowRightLeft className="h-4 w-4 shrink-0" aria-hidden="true" />}
          >
            Side-by-Side Diff
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            leftIcon={<Printer className="h-4 w-4" />}
          >
            Print Clinical Summary
          </Button>
        </div>
      </div>

      <Alert
        severity="info"
        title="Informational Comparison Only"
        description="Score comparisons represent differences in retrospective UCI Cleveland model outputs across synthetic profiles; never medical diagnosis."
      />

      {loadWarning && <Alert severity="warning" title="Account Run Sync Notice" description={loadWarning} />}

      <Card className="print:hidden">
        <CardHeader
          icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
          title="Select Runs to Compare"
          description="Choose any two synthetic runs from the active workbench."
        />
        <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
          <Select label="Baseline Run A" value={runA?.id} onValueChange={setRunAId} options={selectOptions} />
          <Select label="Comparison Run B" value={runB?.id} onValueChange={setRunBId} options={selectOptions} />
        </CardContent>
      </Card>

      {isLoadingRuns ? (
        <SkeletonRows rows={3} label="Loading comparison runs" />
      ) : !runA || !runB || assessments.length < 2 ? (
        <Card>
          <CardContent className="p-6">
            <SectionState
              icon={<ArrowRightLeft className="h-5 w-5" />}
              title="Two runs required for comparison"
              reason="Complete or load at least two synthetic assessments to compare biomarkers side-by-side."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardContent className="space-y-2 p-6">
                <p className="font-mono text-meta tracking-wider text-muted">
                  RUN A ({runA.id})
                </p>
                <p className="font-mono text-display tabular-clinical text-ink">
                  {runA.cad_likelihood_percent.toFixed(1)}%
                </p>
                <p className="font-mono text-meta text-muted">
                  BP {runA.resting_bp} mmHg • Chol {runA.serum_cholesterol} mg/dL
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-2 p-6">
                <p className="font-mono text-meta tracking-wider text-muted">
                  RUN B ({runB.id})
                </p>
                <p className="font-mono text-display tabular-clinical text-ink">
                  {runB.cad_likelihood_percent.toFixed(1)}%
                </p>
                <p className="font-mono text-meta text-muted">
                  BP {runB.resting_bp} mmHg • Chol {runB.serum_cholesterol} mg/dL
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-2 p-6">
                <p className="font-sans text-meta uppercase tracking-wider text-muted">
                  Model Score Shift (B − A)
                </p>
                <p className="font-mono text-display tabular-clinical text-primary">
                  {scoreDelta >= 0 ? `+${scoreDelta.toFixed(1)}` : scoreDelta.toFixed(1)}%
                </p>
                <Badge variant={scoreDelta > 0 ? 'elevated' : scoreDelta < 0 ? 'low' : 'neutral'}>
                  {scoreDelta > 0 ? 'Higher in Run B' : scoreDelta < 0 ? 'Lower in Run B' : 'Identical'}
                </Badge>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader
              icon={<TableIcon className="h-5 w-5" aria-hidden="true" />}
              title="Biomarker Delta Matrix"
              description="Side-by-side differences across clinical inputs and model scores."
            />
            <CardContent className="pt-6">
              <div className="rounded-control border border-border md:overflow-x-auto">
                <table className="hx-responsive-table w-full border-collapse text-left font-sans text-label">
                  <thead>
                    <tr className="border-b border-border bg-canvas text-ink">
                      <th className="p-3 font-sans text-meta">Biomarker</th>
                      <th className="p-3 font-sans text-meta">Run A</th>
                      <th className="p-3 font-sans text-meta">Run B</th>
                      <th className="p-3 font-sans text-meta">Delta (B − A)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {BIOMARKER_ROWS.map((row) => {
                      const valA = row.pick(runA);
                      const valB = row.pick(runB);
                      const diff =
                        row.numeric !== undefined
                          ? Number((row.numeric(runB) - row.numeric(runA)).toFixed(2))
                          : null;
                      return (
                        <tr key={row.label} className="hover:bg-canvas">
                          <td data-label="Biomarker" className="p-3 font-sans text-label text-ink">
                            {row.label}{' '}
                            <span className="font-mono text-meta text-muted">({row.unit})</span>
                          </td>
                          <td data-label="Run A" className="p-3 font-mono text-meta tabular-clinical">
                            {valA}
                          </td>
                          <td data-label="Run B" className="p-3 font-mono text-meta tabular-clinical">
                            {valB}
                          </td>
                          <td
                            data-label="Delta (B − A)"
                            className="p-3 font-mono text-meta tabular-clinical text-primary"
                          >
                            {diff === null ? '—' : diff >= 0 ? `+${diff}` : diff}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {shapPairs.length > 0 && (
            <Card>
              <CardHeader
                icon={<BarChart2 className="h-5 w-5" aria-hidden="true" />}
                title="TreeSHAP Log-Odds Attribution Comparison"
                description="Comparing statistical feature attribution shifts between Run A and Run B."
              />
              <CardContent className="pt-6">
                <div className="rounded-control border border-border md:overflow-x-auto">
                  <table className="hx-responsive-table w-full border-collapse text-left font-sans text-label">
                    <thead>
                      <tr className="border-b border-border bg-canvas text-ink">
                        <th className="p-3 font-sans text-meta">Feature</th>
                        <th className="p-3 font-sans text-meta">Run A SHAP</th>
                        <th className="p-3 font-sans text-meta">Run B SHAP</th>
                        <th className="p-3 font-sans text-meta">Shift (B − A)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {shapPairs.map((pair) => (
                        <tr key={pair.feature_name} className="hover:bg-canvas">
                          <td data-label="Feature" className="p-3 font-sans text-label text-ink">
                            {pair.feature_name}
                          </td>
                          <td data-label="Run A SHAP" className="p-3 font-mono text-meta tabular-clinical">
                            {pair.valA >= 0 ? '+' : ''}
                            {pair.valA.toFixed(4)}
                          </td>
                          <td data-label="Run B SHAP" className="p-3 font-mono text-meta tabular-clinical">
                            {pair.valB >= 0 ? '+' : ''}
                            {pair.valB.toFixed(4)}
                          </td>
                          <td data-label="Shift (B − A)" className="p-3 font-mono text-meta tabular-clinical">
                            <Badge variant={pair.diff > 0 ? 'elevated' : pair.diff < 0 ? 'low' : 'neutral'}>
                              {pair.diff >= 0 ? `+${pair.diff.toFixed(4)}` : pair.diff.toFixed(4)}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Lock, RotateCcw, Sliders } from 'lucide-react';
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
import type { AssessmentDetailResponse, ScenarioResultDto } from '@/types';

export interface CounterfactualSimulatorProps {
  readonly assessment: AssessmentDetailResponse;
}

export const CounterfactualSimulator: React.FC<CounterfactualSimulatorProps> = ({ assessment }) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const simulatePreviewScenario = usePreviewAssessmentStore((s) => s.simulatePreviewScenario);

  const baselineFbs =
    assessment.fasting_blood_sugar ?? (assessment.fasting_blood_sugar_gt_120 ? 125 : 98);

  const [bp, setBp] = useState<number>(assessment.resting_bp);
  const [chol, setChol] = useState<number>(assessment.serum_cholesterol);
  const [fbs, setFbs] = useState<number>(baselineFbs);
  const [maxHr, setMaxHr] = useState<number>(
    Math.min(210, Math.max(60, assessment.max_heart_rate))
  );
  const [result, setResult] = useState<ScenarioResultDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const runSimulation = async (
    nextBp: number,
    nextChol: number,
    nextFbs: number,
    nextHr: number
  ): Promise<void> => {
    setError(null);
    const modifiedFeatures: Record<string, number> = {
      resting_bp: nextBp,
      serum_cholesterol: nextChol,
    };
    if (nextFbs !== baselineFbs) {
      modifiedFeatures.fasting_blood_sugar = nextFbs;
    }
    if (nextHr !== assessment.max_heart_rate) {
      modifiedFeatures.max_heart_rate = nextHr;
    }

    if (!isAuthenticated || assessment.id.startsWith('preview-')) {
      setResult(simulatePreviewScenario(assessment, modifiedFeatures));
      return;
    }

    setIsSimulating(true);
    try {
      const sim = await apiFetch<ScenarioResultDto>(`/assessments/${assessment.id}/simulate`, {
        method: 'POST',
        body: JSON.stringify({
          modified_features: modifiedFeatures,
        }),
      });
      setResult(sim);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Simulation failed.');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleReset = (): void => {
    setBp(assessment.resting_bp);
    setChol(assessment.serum_cholesterol);
    setFbs(baselineFbs);
    setMaxHr(Math.min(210, Math.max(60, assessment.max_heart_rate)));
    setResult(null);
    setError(null);
  };

  const bpDelta = bp - assessment.resting_bp;
  const cholDelta = chol - assessment.serum_cholesterol;
  const fbsDelta = fbs - baselineFbs;
  const hrDelta = maxHr - assessment.max_heart_rate;

  return (
    <Card>
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle as="h2" className="flex items-center gap-2">
              <Sliders className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Hypothetical What-If Model Input Simulator</span>
            </CardTitle>
            <CardDescription className="mt-1">
              Exploratory mathematical perturbation of 4 modifiable inputs keeping immutable features
              frozen. Hypothetical model scenarios only — NEVER treatment advice or clinical
              prescriptions.
            </CardDescription>
          </div>
          <Badge variant="neutral" icon={<Lock className="h-4 w-4 shrink-0" aria-hidden="true" />}>
            Age {assessment.age} • ECG/Imaging Frozen
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {error && <Alert severity="warning" title="Simulation Notice" description={error} />}
        {result?.is_biological_clamp_violated && result.violation_message && (
          <Alert
            severity="warning"
            title="Physiological Clamp Enforced"
            description={result.violation_message}
          />
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {/* 1. Resting Systolic BP */}
          <div className="space-y-3 rounded-control border border-border bg-canvas p-4">
            <div className="flex items-center justify-between font-sans text-label">
              <label htmlFor="sim-bp-slider" className="text-ink">
                Resting Systolic BP (Floor: 90 mmHg)
              </label>
              <span className="rounded-control border border-border bg-surface px-3 py-1 font-mono text-meta tabular-clinical text-primary">
                {bp} mmHg ({bpDelta >= 0 ? `+${bpDelta}` : bpDelta})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                aria-label="Decrease simulated blood pressure by 5 mmHg"
                onClick={() => setBp((v) => Math.max(90, v - 5))}
              >
                -5
              </Button>
              <input
                id="sim-bp-slider"
                type="range"
                min={90}
                max={220}
                step={1}
                value={bp}
                onChange={(e) => setBp(Number(e.target.value))}
                className="clinical-slider w-full"
              />
              <Button
                variant="outline"
                size="sm"
                aria-label="Increase simulated blood pressure by 5 mmHg"
                onClick={() => setBp((v) => Math.min(220, v + 5))}
              >
                +5
              </Button>
            </div>
          </div>

          {/* 2. Serum Cholesterol */}
          <div className="space-y-3 rounded-control border border-border bg-canvas p-4">
            <div className="flex items-center justify-between font-sans text-label">
              <label htmlFor="sim-chol-slider" className="text-ink">
                Serum Cholesterol (Floor: 120 mg/dL)
              </label>
              <span className="rounded-control border border-border bg-surface px-3 py-1 font-mono text-meta tabular-clinical text-primary">
                {chol} mg/dL ({cholDelta >= 0 ? `+${cholDelta}` : cholDelta})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                aria-label="Decrease simulated cholesterol by 10 mg/dL"
                onClick={() => setChol((v) => Math.max(120, v - 10))}
              >
                -10
              </Button>
              <input
                id="sim-chol-slider"
                type="range"
                min={120}
                max={450}
                step={1}
                value={chol}
                onChange={(e) => setChol(Number(e.target.value))}
                className="clinical-slider w-full"
              />
              <Button
                variant="outline"
                size="sm"
                aria-label="Increase simulated cholesterol by 10 mg/dL"
                onClick={() => setChol((v) => Math.min(450, v + 10))}
              >
                +10
              </Button>
            </div>
          </div>

          {/* 3. Fasting Blood Sugar */}
          <div className="space-y-3 rounded-control border border-border bg-canvas p-4">
            <div className="flex items-center justify-between font-sans text-label">
              <label htmlFor="sim-fbs-slider" className="text-ink">
                Fasting Blood Sugar (70–350 mg/dL)
              </label>
              <span className="rounded-control border border-border bg-surface px-3 py-1 font-mono text-meta tabular-clinical text-primary">
                {fbs} mg/dL ({fbsDelta >= 0 ? `+${fbsDelta}` : fbsDelta})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                aria-label="Decrease simulated fasting blood sugar by 5 mg/dL"
                onClick={() => setFbs((v) => Math.max(70, v - 5))}
              >
                -5
              </Button>
              <input
                id="sim-fbs-slider"
                type="range"
                min={70}
                max={350}
                step={1}
                value={fbs}
                onChange={(e) => setFbs(Number(e.target.value))}
                className="clinical-slider w-full"
              />
              <Button
                variant="outline"
                size="sm"
                aria-label="Increase simulated fasting blood sugar by 5 mg/dL"
                onClick={() => setFbs((v) => Math.min(350, v + 5))}
              >
                +5
              </Button>
            </div>
          </div>

          {/* 4. Max Heart Rate Achieved */}
          <div className="space-y-3 rounded-control border border-border bg-canvas p-4">
            <div className="flex items-center justify-between font-sans text-label">
              <label htmlFor="sim-hr-slider" className="text-ink">
                Max Heart Rate (60–210 bpm)
              </label>
              <span className="rounded-control border border-border bg-surface px-3 py-1 font-mono text-meta tabular-clinical text-primary">
                {maxHr} bpm ({hrDelta >= 0 ? `+${hrDelta}` : hrDelta})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                aria-label="Decrease simulated max heart rate by 5 bpm"
                onClick={() => setMaxHr((v) => Math.max(60, v - 5))}
              >
                -5
              </Button>
              <input
                id="sim-hr-slider"
                type="range"
                min={60}
                max={210}
                step={1}
                value={maxHr}
                onChange={(e) => setMaxHr(Number(e.target.value))}
                className="clinical-slider w-full"
              />
              <Button
                variant="outline"
                size="sm"
                aria-label="Increase simulated max heart rate by 5 bpm"
                onClick={() => setMaxHr((v) => Math.min(210, v + 5))}
              >
                +5
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => runSimulation(bp, chol, fbs, maxHr)} isLoading={isSimulating}>
            Run Scenario Simulation
          </Button>
          <Button variant="outline" onClick={handleReset} leftIcon={<RotateCcw className="h-4 w-4" />}>
            Reset to Baseline
          </Button>
        </div>

        {result && !result.is_biological_clamp_violated && (
          <div
            role="status"
            aria-live="polite"
            className="space-y-4 rounded-control border border-primary bg-canvas p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-display text-heading text-ink">
                  Hypothetical Simulated Model Score:{' '}
                  {result.simulated_likelihood_percent.toFixed(1)}%
                </p>
                <p className="font-sans text-label text-muted">
                  Model delta from baseline ({result.baseline_likelihood_percent.toFixed(1)}%):{' '}
                  <span className="font-mono text-ink">
                    {result.delta_percent >= 0 ? '+' : ''}
                    {result.delta_percent.toFixed(2)}%
                  </span>
                </p>
              </div>
              <Badge variant="verified" className="font-mono">
                Feasibility: {(result.feasibility_score * 100).toFixed(0)}%
              </Badge>
            </div>

            <div className="grid gap-4 rounded-control border border-border bg-surface p-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex justify-between font-sans text-meta text-muted">
                  <span>Baseline Task A Score</span>
                  <span className="font-mono text-ink">
                    {result.baseline_likelihood_percent.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-control bg-border">
                  <div
                    className="h-full rounded-control bg-muted"
                    style={{ width: `${Math.min(100, result.baseline_likelihood_percent)}%` }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between font-sans text-meta text-primary">
                  <span>Simulated What-If Score</span>
                  <span className="font-mono text-primary">
                    {result.simulated_likelihood_percent.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-control bg-border">
                  <div
                    className="h-full rounded-control bg-primary"
                    style={{ width: `${Math.min(100, result.simulated_likelihood_percent)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

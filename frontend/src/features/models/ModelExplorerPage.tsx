import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Gauge,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CopyStatusIcon,
} from '@/components/ui';
import { AUDITED_MODEL_TELEMETRY } from '@/data/syntheticShowcase';
import { copyToClipboard } from '@/lib/clipboard';
import { cn } from '@/lib/cn';

export const ModelExplorerPage: React.FC = () => {
  const bins = AUDITED_MODEL_TELEMETRY.reliability_bins;
  const [selectedBinIdx, setSelectedBinIdx] = useState<number>(bins.length - 1);
  const [copiedSha, setCopiedSha] = useState<boolean>(false);
  const activeBin = bins[selectedBinIdx] ?? bins[0]!;

  const plotLeft = 48;
  const plotTop = 20;
  const plotW = 290;
  const plotH = 200;

  const toX = (prob: number): number => plotLeft + prob * plotW;
  const toY = (freq: number): number => plotTop + (1 - freq) * plotH;

  const curvePath = bins
    .map((b) => `${toX(b.mean_predicted_prob).toFixed(1)},${toY(b.observed_frequency).toFixed(1)}`)
    .join(' ');

  const handleCopySha = async (): Promise<void> => {
    if (await copyToClipboard(AUDITED_MODEL_TELEMETRY.artifact_sha256)) {
      setCopiedSha(true);
      window.setTimeout(() => setCopiedSha(false), 1800);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-display text-display text-ink">
            Model Calibration, Reliability &amp; Subgroup Explorer
          </h1>
          <p className="font-sans text-body text-muted">
            Audited evaluation telemetry for{' '}
            <span className="font-mono text-meta text-ink">
              {AUDITED_MODEL_TELEMETRY.model_version}
            </span>{' '}
            ({AUDITED_MODEL_TELEMETRY.task_scope}).
          </p>
        </div>
        <Badge
          variant="verified"
          icon={<Gauge className="h-4 w-4 shrink-0" aria-hidden="true" />}
          className="font-mono"
        >
          {AUDITED_MODEL_TELEMETRY.model_version} Verified Registry
        </Badge>
      </div>

      <Alert
        severity="warning"
        title="Calibration & Small-Sample Limitations"
        description={AUDITED_MODEL_TELEMETRY.holdout_test_metrics.provisional_targets_note}
      />

      {/* Training OOF vs Holdout Test Side-by-Side */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader
            icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
            title="Training Out-of-Fold (OOF)"
            description="5-fold cross-validation calibration baseline (uncontaminated)."
            action={
              <Badge variant="low" className="font-mono">
                N = {AUDITED_MODEL_TELEMETRY.training_oof_metrics.n_samples}
              </Badge>
            }
          />
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <div className="rounded-control border border-border bg-canvas p-4">
              <p className="font-sans text-meta uppercase text-muted">AUROC</p>
              <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                {AUDITED_MODEL_TELEMETRY.training_oof_metrics.auroc.toFixed(4)}
              </p>
              <p className="mt-2 font-sans text-meta text-muted">
                How often positive cases rank above negative ones.
              </p>
            </div>
            <div className="rounded-control border border-border bg-canvas p-4">
              <p className="font-sans text-meta uppercase text-muted">Brier Score</p>
              <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                {AUDITED_MODEL_TELEMETRY.training_oof_metrics.brier_score.toFixed(4)}
              </p>
              <p className="mt-2 font-sans text-meta text-muted">
                Mean squared gap between predicted probability and outcome.
              </p>
            </div>
            <div className="rounded-control border border-border bg-canvas p-4">
              <p className="font-sans text-meta uppercase text-muted">10-Bin ECE</p>
              <p className="mt-1 font-mono text-heading tabular-clinical text-primary">
                {AUDITED_MODEL_TELEMETRY.training_oof_metrics.ece.toFixed(4)}
              </p>
              <p className="mt-2 font-sans text-meta text-muted">
                Average gap between confidence and outcomes (target under 0.05).
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            icon={<Gauge className="h-5 w-5" aria-hidden="true" />}
            title="Isolated Holdout Evaluation"
            description="Strictly isolated test split; ECE (0.1120) exceeds provisional 0.05 target."
            action={
              <Badge variant="neutral" className="font-mono">
                Small test set: {AUDITED_MODEL_TELEMETRY.holdout_test_metrics.n_samples}
              </Badge>
            }
          />
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
            <div className="rounded-control border border-border bg-canvas p-4">
              <p className="font-sans text-meta uppercase text-muted">AUROC</p>
              <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                {AUDITED_MODEL_TELEMETRY.holdout_test_metrics.auroc.toFixed(4)}
              </p>
              <p className="mt-2 font-sans text-meta text-muted">
                How often positive cases rank above negative ones.
              </p>
            </div>
            <div className="rounded-control border border-border bg-canvas p-4">
              <p className="font-sans text-meta uppercase text-muted">Brier Score</p>
              <p className="mt-1 font-mono text-heading tabular-clinical text-ink">
                {AUDITED_MODEL_TELEMETRY.holdout_test_metrics.brier_score.toFixed(4)}
              </p>
              <p className="mt-2 font-sans text-meta text-muted">
                Mean squared gap between predicted probability and outcome.
              </p>
            </div>
            <div className="rounded-control border border-warning-ink bg-warning-surface p-4">
              <p className="font-sans text-meta uppercase text-warning-ink">10-Bin ECE</p>
              <p className="mt-1 font-mono text-heading tabular-clinical text-warning-ink">
                {AUDITED_MODEL_TELEMETRY.holdout_test_metrics.ece.toFixed(4)}
              </p>
              <p className="mt-2 font-sans text-meta text-warning-ink">
                Average gap between confidence and outcomes; above 0.05 target.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Calibration Reliability Curve + Selected Bin Detail */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            icon={<Activity className="h-5 w-5" aria-hidden="true" />}
            title="10-Bin Holdout Reliability Curve"
            description="Predicted probability vs. empirical holdout frequency (click any point to inspect bin count)."
          />
          <CardContent className="space-y-4 pt-6">
            <svg
              viewBox="0 0 360 250"
              className="h-64 w-full"
              role="group"
              aria-label="10-bin calibration reliability diagram"
            >
              {[0, 0.25, 0.5, 0.75, 1.0].map((v) => (
                <g key={v}>
                  <line
                    x1={plotLeft}
                    x2={plotLeft + plotW}
                    y1={toY(v)}
                    y2={toY(v)}
                    stroke="#E2E8F0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={plotLeft - 8}
                    y={toY(v) + 4}
                    textAnchor="end"
                    fontSize="12"
                    fontWeight="600"
                    fill="#475569"
                    fontFamily="JetBrains Mono Variable, monospace"
                  >
                    {(v * 100).toFixed(0)}%
                  </text>
                </g>
              ))}
              <line
                x1={toX(0)}
                y1={toY(0)}
                x2={toX(1)}
                y2={toY(1)}
                stroke="#475569"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              />
              <polyline
                fill="none"
                stroke="#0369A1"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={curvePath}
              />
              {bins.map((b, idx) => {
                const cx = toX(b.mean_predicted_prob);
                const cy = toY(b.observed_frequency);
                const active = idx === selectedBinIdx;
                return (
                  <g
                    key={b.bin_low}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect calibration bin ${b.bin_low.toFixed(1)} to ${b.bin_high.toFixed(1)}`}
                    className="cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                    onClick={() => setSelectedBinIdx(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedBinIdx(idx);
                      }
                    }}
                  >
                    <circle cx={cx} cy={cy} r={22} fill="transparent" />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={active ? 6.5 : 4.5}
                      fill={active ? '#0369A1' : '#FFFFFF'}
                      stroke="#0369A1"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
              <text
                x={plotLeft + plotW / 2}
                y={244}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill="#475569"
                fontFamily="Inter Variable, sans-serif"
              >
                Mean Predicted Probability (Bin Center)
              </text>
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-control border border-primary bg-canvas p-4">
              <div>
                <p className="font-sans text-label text-ink">
                  Selected Bin [{activeBin.bin_low.toFixed(1)} – {activeBin.bin_high.toFixed(1)}]
                </p>
                <p className="font-sans text-meta text-muted">
                  Holdout Samples in Bin: <span className="font-mono">N = {activeBin.count}</span>
                </p>
              </div>
              <div className="flex gap-4 font-mono text-meta text-ink">
                <span>
                  Pred: <strong>{(activeBin.mean_predicted_prob * 100).toFixed(1)}%</strong>
                </span>
                <span>
                  Obs: <strong>{(activeBin.observed_frequency * 100).toFixed(1)}%</strong>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Subgroup Evaluation & Hyperparameters */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader
              icon={<Scale className="h-5 w-5" aria-hidden="true" />}
              title="Subgroup Holdout Evaluation (Sex)"
              description="Descriptive small-N stratification only; not statistical fairness certification."
            />
            <CardContent className="space-y-4 pt-6">
              {[
                {
                  name: 'Female Subgroup',
                  ...AUDITED_MODEL_TELEMETRY.subgroup_fairness_sex.female,
                },
                {
                  name: 'Male Subgroup',
                  ...AUDITED_MODEL_TELEMETRY.subgroup_fairness_sex.male,
                },
              ].map((grp) => (
                <div
                  key={grp.name}
                  className="space-y-2 rounded-control border border-border bg-canvas p-4"
                >
                  <div className="flex items-center justify-between font-sans text-label text-ink">
                    <span>
                      {grp.name} (N = {grp.n})
                    </span>
                    <span className="font-mono text-meta text-primary">
                      AUROC {grp.auroc.toFixed(4)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-control bg-border">
                    <div
                      className={cn(
                        'h-full rounded-control',
                        grp.n === 20 ? 'bg-ink' : 'bg-primary'
                      )}
                      style={{ width: `${Math.round(grp.auroc * 100)}%` }}
                    />
                  </div>
                  <p className="font-mono text-meta text-muted">
                    Holdout Brier Score: {grp.brier_score.toFixed(4)}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
              title="XGBoost Model Provenance & Hyperparameters"
              description="Verified model fingerprint and training settings."
            />
            <CardContent className="space-y-4 pt-6">
              <div className="rounded-control border border-border bg-canvas p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-sans text-meta uppercase text-muted">Artifact SHA-256</p>
                  <Button
                    variant="icon"
                    size="icon"
                    onClick={() => void handleCopySha()}
                    aria-label={copiedSha ? 'SHA-256 copied' : 'Copy SHA-256 fingerprint'}
                    title={copiedSha ? 'Copied' : 'Copy SHA-256'}
                  >
                    <CopyStatusIcon copied={copiedSha} />
                  </Button>
                </div>
                <p className="mt-2 break-all font-mono text-meta text-ink">
                  {AUDITED_MODEL_TELEMETRY.artifact_sha256}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2 font-mono text-meta sm:grid-cols-2">
                {Object.entries(AUDITED_MODEL_TELEMETRY.hyperparameters).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between rounded-control border border-border bg-canvas px-3 py-2"
                  >
                    <span className="text-muted">{k}</span>
                    <span className="text-ink">{String(v)}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-start gap-2 rounded-control border border-border bg-warning-surface p-3 font-sans text-meta text-warning-ink">
                <ShieldAlert className="mt-1 h-4 w-4 shrink-0 text-warning-ink" aria-hidden="true" />
                <span>{AUDITED_MODEL_TELEMETRY.non_diagnostic_disclaimer}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4 font-sans text-meta text-muted">
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <Cpu className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              All metrics above reflect exact reproducible values from{' '}
              <code className="break-all font-mono text-ink">
                ml/registry/evaluation_report.json
              </code>
              .
            </span>
          </span>
          <span
            className="font-mono text-ink"
            title={AUDITED_MODEL_TELEMETRY.generated_at}
          >
            Evaluated {AUDITED_MODEL_TELEMETRY.generated_at.slice(0, 10)} UTC
          </span>
        </CardContent>
      </Card>
    </div>
  );
};

import React, { useState } from 'react';
import { Cpu, Gauge, Scale, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { AUDITED_MODEL_TELEMETRY } from '@/data/syntheticShowcase';
import { cn } from '@/lib/cn';

export const ModelExplorerPage: React.FC = () => {
  const bins = AUDITED_MODEL_TELEMETRY.reliability_bins;
  const [selectedBinIdx, setSelectedBinIdx] = useState<number>(bins.length - 1);
  const activeBin = bins[selectedBinIdx] ?? bins[0]!;

  // Reliability SVG plot geometry (square plot in 360x260 viewBox)
  const plotLeft = 48;
  const plotTop = 20;
  const plotW = 290;
  const plotH = 200;

  const toX = (prob: number): number => plotLeft + prob * plotW;
  const toY = (freq: number): number => plotTop + (1 - freq) * plotH;

  const curvePath = bins
    .map((b) => `${toX(b.mean_predicted_prob).toFixed(1)},${toY(b.observed_frequency).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Model Calibration, Reliability &amp; Subgroup Explorer
          </h1>
          <p className="text-sm text-slate-600">
            Audited evaluation telemetry for {AUDITED_MODEL_TELEMETRY.model_version} (
            {AUDITED_MODEL_TELEMETRY.task_scope}).
          </p>
        </div>
        <Badge variant="verified" icon={<Gauge className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}>
          {AUDITED_MODEL_TELEMETRY.model_version} Verified Registry
        </Badge>
      </div>

      <Alert
        severity="warning"
        title="Calibration & Small-N Limitations (DEC-003 Option A)"
        description={AUDITED_MODEL_TELEMETRY.holdout_test_metrics.provisional_targets_note}
      />

      {/* Training OOF vs Holdout Test Side-by-Side */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card elevated>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between gap-2">
              <CardTitle as="h2">Training Out-of-Fold (OOF)</CardTitle>
              <Badge variant="low">N = {AUDITED_MODEL_TELEMETRY.training_oof_metrics.n_samples}</Badge>
            </div>
            <CardDescription>5-fold cross-validation calibration baseline (uncontaminated).</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3 pt-5">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase text-slate-500">AUROC</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-clinical text-slate-900">
                {AUDITED_MODEL_TELEMETRY.training_oof_metrics.auroc.toFixed(4)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Brier Score</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-clinical text-slate-900">
                {AUDITED_MODEL_TELEMETRY.training_oof_metrics.brier_score.toFixed(4)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase text-slate-500">10-Bin ECE</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-clinical text-emerald-700">
                {AUDITED_MODEL_TELEMETRY.training_oof_metrics.ece.toFixed(4)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between gap-2">
              <CardTitle as="h2">Isolated Holdout Evaluation</CardTitle>
              <Badge variant="neutral">N = {AUDITED_MODEL_TELEMETRY.holdout_test_metrics.n_samples}</Badge>
            </div>
            <CardDescription>
              Strictly isolated test split; ECE (0.1120) exceeds provisional 0.05 target.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3 pt-5">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase text-slate-500">AUROC</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-clinical text-slate-900">
                {AUDITED_MODEL_TELEMETRY.holdout_test_metrics.auroc.toFixed(4)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Brier Score</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-clinical text-slate-900">
                {AUDITED_MODEL_TELEMETRY.holdout_test_metrics.brier_score.toFixed(4)}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
              <p className="text-[11px] font-semibold uppercase text-amber-800">10-Bin ECE</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-clinical text-amber-900">
                {AUDITED_MODEL_TELEMETRY.holdout_test_metrics.ece.toFixed(4)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Calibration Reliability Curve + Selected Bin Detail */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card elevated className="lg:col-span-7">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle as="h2">10-Bin Holdout Reliability Curve</CardTitle>
            <CardDescription>
              Predicted probability vs. empirical holdout frequency (click any point to inspect bin
              count).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <svg
              viewBox="0 0 360 250"
              className="h-64 w-full"
              role="img"
              aria-label="10-bin calibration reliability diagram"
            >
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1.0].map((v) => (
                <g key={v}>
                  <line
                    x1={plotLeft}
                    x2={plotLeft + plotW}
                    y1={toY(v)}
                    y2={toY(v)}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={plotLeft - 8}
                    y={toY(v) + 3}
                    textAnchor="end"
                    fontSize="9"
                    fill="#64748b"
                    fontFamily="monospace"
                  >
                    {(v * 100).toFixed(0)}%
                  </text>
                </g>
              ))}
              {/* Ideal y = x diagonal */}
              <line
                x1={toX(0)}
                y1={toY(0)}
                x2={toX(1)}
                y2={toY(1)}
                stroke="#94a3b8"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              />
              {/* Model empirical reliability curve */}
              <polyline
                fill="none"
                stroke="#0284c7"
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
                    className="cursor-pointer"
                    onClick={() => setSelectedBinIdx(idx)}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={active ? 6.5 : 4.5}
                      fill={active ? '#0284c7' : '#ffffff'}
                      stroke="#0284c7"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
              <text
                x={plotLeft + plotW / 2}
                y={242}
                textAnchor="middle"
                fontSize="10"
                fill="#475569"
              >
                Mean Predicted Probability (Bin Center)
              </text>
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs">
              <div>
                <p className="font-semibold text-slate-900">
                  Selected Bin [{activeBin.bin_low.toFixed(1)} – {activeBin.bin_high.toFixed(1)}]
                </p>
                <p className="text-slate-600">Holdout Samples in Bin: N = {activeBin.count}</p>
              </div>
              <div className="flex gap-4 font-mono">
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
          <Card elevated>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle as="h2" className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <span>Subgroup Holdout Evaluation (Sex)</span>
              </CardTitle>
              <CardDescription>
                Descriptive small-N stratification only; not statistical fairness certification.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5 text-xs">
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
                  className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>
                      {grp.name} (N = {grp.n})
                    </span>
                    <span className="font-mono text-sky-800">AUROC {grp.auroc.toFixed(4)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        grp.n === 20 ? 'bg-emerald-600' : 'bg-sky-600'
                      )}
                      style={{ width: `${Math.round(grp.auroc * 100)}%` }}
                    />
                  </div>
                  <p className="font-mono text-slate-600">
                    Holdout Brier Score: {grp.brier_score.toFixed(4)}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card elevated>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle as="h2" className="flex items-center gap-2 text-base">
                <SlidersHorizontal className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <span>XGBoost Model Provenance &amp; Hyperparameters</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 font-mono ring-1 ring-slate-200">
                <p className="text-[11px] font-sans font-semibold uppercase text-slate-500">
                  Artifact SHA-256
                </p>
                <p className="mt-1 break-all text-slate-800">
                  {AUDITED_MODEL_TELEMETRY.artifact_sha256}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono">
                {Object.entries(AUDITED_MODEL_TELEMETRY.hyperparameters).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5 ring-1 ring-slate-200/70"
                  >
                    <span className="text-slate-600">{k}</span>
                    <span className="font-semibold text-slate-900">{String(v)}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-600">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                <span>{AUDITED_MODEL_TELEMETRY.non_diagnostic_disclaimer}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardContent className="flex items-center justify-between gap-4 p-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-2 font-medium">
            <Cpu className="h-4 w-4 text-sky-600" aria-hidden="true" />
            All metrics above reflect exact reproducible values from `ml/registry/evaluation_report.json`.
          </span>
          <span className="font-mono">{AUDITED_MODEL_TELEMETRY.generated_at}</span>
        </CardContent>
      </Card>
    </div>
  );
};

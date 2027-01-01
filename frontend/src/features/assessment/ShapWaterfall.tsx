import React, { useState } from 'react';
import { BarChart2, Info, Table as TableIcon } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Tooltip,
  TooltipProvider,
} from '@/components/ui';
import type { ShapExplanationResponse } from '@/types';

export interface ShapWaterfallProps {
  readonly data: ShapExplanationResponse;
}

export const ShapWaterfall: React.FC<ShapWaterfallProps> = ({ data }) => {
  const [showTable, setShowTable] = useState(false);
  const topFeatures = data.features.slice(0, 8);
  const maxAbs = Math.max(...topFeatures.map((f) => Math.abs(f.shap_value)), 0.01);

  return (
    <Card>
      <CardHeader
        icon={<BarChart2 className="h-5 w-5" aria-hidden="true" />}
        title="Local TreeSHAP Feature Attribution"
        description="Statistical association contributions in log-odds units (not biological causation)."
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowTable((prev) => !prev)}
            leftIcon={
              showTable ? <BarChart2 className="h-4 w-4" /> : <TableIcon className="h-4 w-4" />
            }
          >
            {showTable ? 'Visual Chart View' : 'Accessible Data Table'}
          </Button>
        }
      />

      <CardContent className="space-y-6 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-border bg-canvas px-4 py-3 font-sans text-meta text-muted">
          <span>
            Cohort Baseline Margin E[f(x)]:{' '}
            <strong className="font-mono text-ink">{data.base_value.toFixed(4)}</strong>
          </span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-2 text-primary">
              <span className="h-3 w-3 rounded-control bg-primary" aria-hidden="true" />
              Decreases Likelihood
            </span>
            <span className="inline-flex items-center gap-2 text-warning-ink">
              <span className="h-3 w-3 rounded-control bg-warning-ink" aria-hidden="true" />
              Increases Likelihood
            </span>
          </div>
          <span>
            Final Margin f(x):{' '}
            <strong className="font-mono text-ink">{data.final_likelihood.toFixed(4)}</strong>
          </span>
        </div>

        {!showTable ? (
          <TooltipProvider>
            <div className="space-y-3" aria-label="TreeSHAP horizontal attribution chart">
              {topFeatures.map((feat) => {
                const halfWidthPct = Math.max(
                  6,
                  Math.round((Math.abs(feat.shap_value) / maxAbs) * 100)
                );
                const increases = feat.direction === 'increases_likelihood';
                return (
                  <div
                    key={feat.feature_name}
                    className="flex flex-col gap-2 rounded-control px-2 py-2 font-sans text-label transition-colors hover:bg-canvas sm:grid sm:grid-cols-12 sm:items-center sm:gap-3"
                  >
                    <div className="flex items-center justify-between gap-2 sm:col-span-4 sm:justify-start">
                      <span className="truncate">
                        <span className="text-ink">{feat.feature_name}</span>{' '}
                        <span className="font-mono text-meta text-muted">
                          ({feat.raw_patient_value}
                          {feat.unit && feat.unit !== 'flag' && feat.unit !== 'category'
                            ? ` ${feat.unit}`
                            : ''}
                          )
                        </span>
                      </span>
                      <Tooltip
                        content={`UCI Cleveland Cohort Mean: ${feat.cohort_average_value}. ${feat.plain_language_explanation}`}
                      >
                        <button
                          type="button"
                          aria-label={`Attribution details for ${feat.feature_name}`}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <Info className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </Tooltip>
                    </div>
                    {/* Bipolar centered divergence bar */}
                    <div className="grid grid-cols-2 items-center gap-1 rounded-control border border-border bg-canvas p-1 sm:col-span-5">
                      <div className="flex justify-end pr-1">
                        {!increases && (
                          <div
                            className="h-4 rounded-control bg-primary"
                            style={{ width: `${halfWidthPct}%` }}
                          />
                        )}
                      </div>
                      <div className="flex justify-start border-l border-border pl-1">
                        {increases && (
                          <div
                            className="h-4 rounded-control bg-warning-ink"
                            style={{ width: `${halfWidthPct}%` }}
                          />
                        )}
                      </div>
                    </div>
                    <div className="font-mono text-meta tabular-clinical sm:col-span-3 sm:text-right">
                      <span className={increases ? 'text-warning-ink' : 'text-primary'}>
                        {increases ? '▲' : '▼'} {feat.shap_value >= 0 ? '+' : ''}
                        {feat.shap_value.toFixed(4)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </TooltipProvider>
        ) : (
          <div className="rounded-control border border-border md:overflow-x-auto">
            <table className="hx-responsive-table w-full border-collapse text-left font-sans text-label">
              <caption className="bg-canvas px-4 py-3 text-left font-sans text-meta text-muted">
                Exact TreeSHAP attributions comparing patient measurements to UCI Cleveland cohort
                means.
              </caption>
              <thead>
                <tr className="border-y border-border bg-canvas text-ink">
                  <th className="p-3 font-sans text-meta">Feature</th>
                  <th className="p-3 font-sans text-meta">Value</th>
                  <th className="p-3 font-sans text-meta">Cohort Mean</th>
                  <th className="p-3 font-sans text-meta">SHAP Value</th>
                  <th className="p-3 font-sans text-meta">Association</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.features.map((feat) => (
                  <tr key={feat.feature_name} className="hover:bg-canvas">
                    <td data-label="Feature" className="p-3 font-sans text-label text-ink">
                      {feat.feature_name}
                    </td>
                    <td data-label="Value" className="p-3 font-mono text-meta tabular-clinical">
                      {feat.raw_patient_value} {feat.unit}
                    </td>
                    <td data-label="Cohort Mean" className="p-3 font-mono text-meta tabular-clinical">
                      {feat.cohort_average_value}
                    </td>
                    <td data-label="SHAP Value" className="p-3 font-mono text-meta tabular-clinical">
                      {feat.shap_value >= 0 ? '+' : ''}
                      {feat.shap_value.toFixed(4)}
                    </td>
                    <td data-label="Association" className="p-3">
                      <Badge variant={feat.direction === 'increases_likelihood' ? 'elevated' : 'low'}>
                        {feat.direction === 'increases_likelihood' ? '▲ Increases' : '▼ Decreases'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

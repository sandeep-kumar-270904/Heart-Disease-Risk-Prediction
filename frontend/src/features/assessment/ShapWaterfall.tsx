import React, { useState } from 'react';
import { BarChart2, Info, Table as TableIcon } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
    <Card elevated>
      <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle as="h2">Local TreeSHAP Feature Attribution</CardTitle>
          <CardDescription>
            Statistical association contributions in log-odds units (not biological causation).
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowTable((prev) => !prev)}
          leftIcon={showTable ? <BarChart2 className="h-4 w-4" /> : <TableIcon className="h-4 w-4" />}
        >
          {showTable ? 'Visual Chart View' : 'Accessible Data Table'}
        </Button>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-2.5 text-xs font-medium text-slate-700">
          <span>
            Cohort Baseline Margin E[f(x)]:{' '}
            <strong className="font-mono text-slate-900">{data.base_value.toFixed(4)}</strong>
          </span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-sky-700">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-600" aria-hidden="true" />
              Decreases Likelihood
            </span>
            <span className="inline-flex items-center gap-1.5 text-crimson-700">
              <span className="h-2.5 w-2.5 rounded-sm bg-crimson-600" aria-hidden="true" />
              Increases Likelihood
            </span>
          </div>
          <span>
            Final Margin f(x):{' '}
            <strong className="font-mono text-slate-900">{data.final_likelihood.toFixed(4)}</strong>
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
                  className="grid grid-cols-12 items-center gap-3 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-slate-50"
                >
                  <div className="col-span-4 flex items-center gap-1.5 truncate font-medium text-slate-800">
                    <span className="truncate">
                      <span className="font-semibold text-slate-900">{feat.feature_name}</span>{' '}
                      <span className="font-mono text-slate-500">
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
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                      >
                        <Info className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </Tooltip>
                  </div>
                  {/* Bipolar centered divergence bar */}
                  <div className="col-span-5 grid grid-cols-2 items-center gap-0.5 rounded-md bg-slate-100/90 p-1">
                    <div className="flex justify-end pr-0.5">
                      {!increases && (
                        <div
                          className="h-4 rounded-l bg-gradient-to-l from-sky-500 to-sky-600"
                          style={{ width: `${halfWidthPct}%` }}
                        />
                      )}
                    </div>
                    <div className="flex justify-start border-l border-slate-300 pl-0.5">
                      {increases && (
                        <div
                          className="h-4 rounded-r bg-gradient-to-r from-crimson-500 to-crimson-600"
                          style={{ width: `${halfWidthPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                  <div className="col-span-3 text-right font-mono font-semibold tabular-clinical">
                    <span className={increases ? 'text-crimson-700' : 'text-sky-700'}>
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
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="bg-slate-50/70 px-4 py-2.5 text-left text-slate-600">
                Exact TreeSHAP attributions comparing patient measurements to UCI Cleveland cohort
                means.
              </caption>
              <thead>
                <tr className="border-y border-slate-200 bg-slate-50 text-slate-800">
                  <th className="p-3 font-semibold">Feature</th>
                  <th className="p-3 font-semibold">Value</th>
                  <th className="p-3 font-semibold">Cohort Mean</th>
                  <th className="p-3 font-semibold">SHAP Value</th>
                  <th className="p-3 font-semibold">Association</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.features.map((feat) => (
                  <tr key={feat.feature_name} className="hover:bg-slate-50/80">
                    <td className="p-3 font-semibold text-slate-900">{feat.feature_name}</td>
                    <td className="p-3 font-mono tabular-clinical">
                      {feat.raw_patient_value} {feat.unit}
                    </td>
                    <td className="p-3 font-mono tabular-clinical">{feat.cohort_average_value}</td>
                    <td className="p-3 font-mono font-semibold tabular-clinical">
                      {feat.shap_value >= 0 ? '+' : ''}
                      {feat.shap_value.toFixed(4)}
                    </td>
                    <td className="p-3">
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

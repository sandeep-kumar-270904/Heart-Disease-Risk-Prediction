import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { FileCode2, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui';

export interface TechnicalDetailsDrawerProps {
  readonly triggerLabel?: string;
}

const TECHNICAL_DECISIONS = [
  {
    code: 'DEC-001',
    title: 'Calibrated Classifier Architecture',
    detail: 'XGBoost binary classifier with 5-fold out-of-fold probability calibration and local TreeSHAP log-odds explanations.',
  },
  {
    code: 'DEC-002',
    title: 'Fail-Closed Refresh Token Rotation',
    detail: 'Single-use Redis refresh token families with reuse detection, server-side revocation, and Argon2id password hashing.',
  },
  {
    code: 'DEC-003 Option A',
    title: 'Retrospective Research Scope',
    detail: 'Task A classification calibrated on the UCI Cleveland cohort (N=303; holdout N=61). Does not estimate 10-year prospective ASCVD risk.',
  },
  {
    code: 'DEC-004',
    title: 'Regional Unit Adapters & Directory Seed',
    detail: 'Automatic US (mg/dL), IN (mg/dL), and GB (mmol/L) biochemical unit conversions backed by seeded demonstration directory records.',
  },
  {
    code: 'DEC-005',
    title: 'Synthetic-Only Boundary & Audit Provenance',
    detail: 'Category B synthetic fixtures only; Category C real patient PHI uploads and arbitrary clinician free-text notes are rejected server-side. Demo emails follow RFC 2606 (@example.*) and records use RFC 9562 UUIDv7 keys.',
  },
] as const;

export const TechnicalDetailsDrawer: React.FC<TechnicalDetailsDrawerProps> = ({
  triggerLabel = 'Technical details',
}) => {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>
        <Button variant="secondary" size="sm" leftIcon={<FileCode2 className="h-4 w-4" />}>
          {triggerLabel}
        </Button>
      </DialogPrimitive.Trigger>

      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="hx-drawer-overlay fixed inset-0 z-backdrop bg-ink/50" />
        <DialogPrimitive.Content
          className="hx-drawer-panel fixed inset-y-0 right-0 z-modal flex w-full max-w-lg flex-col border-l border-border bg-surface shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <div className="flex items-start justify-between gap-4 border-b border-border p-6">
            <div className="space-y-1">
              <DialogPrimitive.Title className="font-display text-heading text-ink">
                Technical &amp; Governance Details
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="font-sans text-body text-muted">
                Internal architecture decision codes, dataset provenance, and security controls.
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close technical details"
              className="hx-btn-icon hx-press inline-flex shrink-0 items-center justify-center rounded-control border border-border bg-surface text-muted hover:bg-canvas hover:border-primary hover:text-ink active:scale-[0.98]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {TECHNICAL_DECISIONS.map((item) => (
              <div
                key={item.code}
                className="space-y-2 rounded-control border border-border bg-canvas p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-sans text-label text-ink">{item.title}</span>
                  <Badge variant="neutral" className="font-mono">
                    {item.code}
                  </Badge>
                </div>
                <p className="font-sans text-label text-muted">{item.detail}</p>
              </div>
            ))}

            <div className="rounded-control border border-border bg-warning-surface p-4 font-sans text-label text-warning-ink">
              Outputs remain strictly non-diagnostic research scores and are never a substitute for
              qualified medical evaluation.
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

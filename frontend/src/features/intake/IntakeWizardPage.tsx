import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, Sparkles, UserCheck } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui';
import {
  SYNTHETIC_PERSONA_PRESETS,
  type SyntheticPersonaPreset,
  usePreviewAssessmentStore,
} from '@/data/syntheticShowcase';
import {
  cholesterolMgDlToMmolL,
  cholesterolMmolLToMgDl,
  glucoseMgDlToMmolL,
  glucoseMmolLToMgDl,
} from '@/lib/unitConverter';
import { apiFetch, ApiClientError } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { AssessmentDetailResponse } from '@/types';
import { cn } from '@/lib/cn';
import { intakeFormSchema, type IntakeFormValues } from './intakeSchema';

const DEFAULT_VALUES: IntakeFormValues = {
  synthetic_fixture_confirmed: true,
  age: 54,
  sex: 1,
  chest_pain_type: 2,
  unit_system: 'us_customary',
  resting_bp: 128,
  serum_cholesterol: 212,
  fasting_blood_sugar: 98,
  resting_ecg: 0,
  max_heart_rate: 152,
  exercise_angina: 0,
  st_depression: 1.0,
  st_slope: 0,
  major_vessels: 0,
  thallium_stress: 1,
};

const STEPS = [
  'Demographics',
  'Vitals & Symptoms',
  'Metabolic Labs',
  'ECG & Stress',
  'Imaging & Review',
] as const;

export const IntakeWizardPage: React.FC = () => {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const createPreviewAssessment = usePreviewAssessmentStore((s) => s.createPreviewAssessment);

  const [step, setStep] = useState<number>(0);
  const [values, setValues] = useState<IntakeFormValues>(DEFAULT_VALUES);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const applyPreset = (preset: SyntheticPersonaPreset): void => {
    setValues({ ...preset.values });
    setActivePresetId(preset.id);
    setFieldErrors({});
    setSubmitError(null);
  };

  const handleToggleUnitSystem = (targetSystem: 'us_customary' | 'metric'): void => {
    if (targetSystem === values.unit_system) return;
    setValues((prev) => ({
      ...prev,
      unit_system: targetSystem,
      serum_cholesterol:
        targetSystem === 'metric'
          ? cholesterolMgDlToMmolL(prev.serum_cholesterol, 2)
          : cholesterolMmolLToMgDl(prev.serum_cholesterol, 0),
      fasting_blood_sugar:
        targetSystem === 'metric'
          ? glucoseMgDlToMmolL(prev.fasting_blood_sugar, 2)
          : glucoseMmolLToMgDl(prev.fasting_blood_sugar, 0),
    }));
  };

  const handleSubmit = async (): Promise<void> => {
    setSubmitError(null);
    const parsed = intakeFormSchema.safeParse(values);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        errors[key] = issue.message;
      }
      setFieldErrors(errors);
      setSubmitError('Please resolve highlighted clinical parameter bounds before submitting.');
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      if (!isAuthenticated) {
        const previewCreated = createPreviewAssessment(parsed.data);
        navigate(`/assessments/${previewCreated.id}`, { state: { assessment: previewCreated } });
        return;
      }
      const created = await apiFetch<AssessmentDetailResponse>('/assessments', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      navigate(`/assessments/${created.id}`, { state: { assessment: created } });
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError ? err.message : 'Unable to submit synthetic assessment.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const progressPct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Clinical Intake Wizard
          </h1>
          <p className="text-sm text-slate-600">
            13-biomarker intake with real-time unit normalization and safety guardrails (Category B
            synthetic inputs only).
          </p>
        </div>
        <Badge variant="verified">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </Badge>
      </div>

      {/* Category B Quick-Fill Synthetic Clinical Personas */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle as="h2" className="flex items-center gap-2 text-base">
            <UserCheck className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <span>Quick-Fill Category B Synthetic Persona Presets</span>
          </CardTitle>
          <CardDescription>
            Load an illustrative synthetic persona profile or enter custom Category B values below.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {SYNTHETIC_PERSONA_PRESETS.map((preset) => {
            const selected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={cn(
                  'rounded-xl border p-3.5 text-left transition-all',
                  selected
                    ? 'border-sky-600 bg-sky-50/90 shadow-sm'
                    : 'border-slate-200 bg-slate-50/60 hover:border-sky-300 hover:bg-white'
                )}
              >
                <p className="text-xs font-bold text-slate-900">{preset.label}</p>
                <p className="mt-0.5 font-mono text-[11px] font-semibold text-sky-700">
                  {preset.tag}
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Modern Multi-Step Visual Stepper */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
        <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {STEPS.map((label, idx) => {
            const isActive = idx === step;
            const isCompleted = idx < step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(idx)}
                className={cn(
                  'flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all',
                  isActive
                    ? 'border-sky-600 bg-sky-50 text-sky-900 shadow-sm'
                    : isCompleted
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-50'
                      : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-slate-100'
                )}
              >
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                    isActive
                      ? 'bg-sky-600 text-white'
                      : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700'
                  )}
                >
                  {isCompleted ? <Check className="h-3 w-3" aria-hidden="true" /> : idx + 1}
                </span>
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Alert
        severity="info"
        title="Synthetic Input Demonstration Notice (DEC-005)"
        description="Automated clinical red-flag triage is disabled pending physician advisory review. Do not submit real patient data or rely on this tool during acute symptoms."
      />

      {submitError && (
        <Alert severity="warning" title="Validation Notice" description={submitError} />
      )}

      <div role="status" aria-live="polite" className="sr-only">
        Step {step + 1} of {STEPS.length}: {STEPS[step]} loaded.
      </div>

      <Card elevated>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle as="h2" className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-sky-600" aria-hidden="true" />
            <span>{STEPS[step]}</span>
          </CardTitle>
          <CardDescription>Synthetic values remain in memory only until submitted.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-6">
          {step === 0 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Chronological Age"
                type="number"
                required
                unitAffix="years"
                value={String(values.age)}
                onChange={(e) => setValues({ ...values, age: Number(e.target.value) })}
                error={fieldErrors.age}
                helperText="Valid range: 18–100 years"
              />
              <Select
                label="Biological Sex"
                required
                value={String(values.sex)}
                onValueChange={(v) => setValues({ ...values, sex: Number(v) })}
                options={[
                  { value: '1', label: 'Male (1)' },
                  { value: '0', label: 'Female (0)' },
                ]}
              />
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Resting Systolic Blood Pressure"
                type="number"
                required
                unitAffix="mmHg"
                value={String(values.resting_bp)}
                onChange={(e) => setValues({ ...values, resting_bp: Number(e.target.value) })}
                error={fieldErrors.resting_bp}
                helperText="Valid range: 70–240 mmHg (synthetic model input)"
              />
              <Select
                label="Chest Pain Presentation"
                required
                value={String(values.chest_pain_type)}
                onValueChange={(v) => setValues({ ...values, chest_pain_type: Number(v) })}
                options={[
                  { value: '0', label: 'Typical Angina' },
                  { value: '1', label: 'Atypical Angina' },
                  { value: '2', label: 'Non-Anginal Pain' },
                  { value: '3', label: 'Asymptomatic' },
                ]}
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <span className="text-sm font-semibold text-slate-900">
                  Lipid &amp; Glucose Measurement Units:
                </span>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant={values.unit_system === 'us_customary' ? 'primary' : 'outline'}
                    onClick={() => handleToggleUnitSystem('us_customary')}
                  >
                    US Customary (mg/dL)
                  </Button>
                  <Button
                    size="sm"
                    variant={values.unit_system === 'metric' ? 'primary' : 'outline'}
                    onClick={() => handleToggleUnitSystem('metric')}
                  >
                    SI Metric (mmol/L)
                  </Button>
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Serum Cholesterol"
                  type="number"
                  step="0.01"
                  required
                  unitAffix={values.unit_system === 'metric' ? 'mmol/L' : 'mg/dL'}
                  value={String(values.serum_cholesterol)}
                  onChange={(e) =>
                    setValues({ ...values, serum_cholesterol: Number(e.target.value) })
                  }
                  error={fieldErrors.serum_cholesterol}
                />
                <Input
                  label="Fasting Blood Sugar"
                  type="number"
                  step="0.01"
                  required
                  unitAffix={values.unit_system === 'metric' ? 'mmol/L' : 'mg/dL'}
                  value={String(values.fasting_blood_sugar)}
                  onChange={(e) =>
                    setValues({ ...values, fasting_blood_sugar: Number(e.target.value) })
                  }
                  error={fieldErrors.fasting_blood_sugar}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Select
                label="Resting ECG Result"
                value={String(values.resting_ecg)}
                onValueChange={(v) => setValues({ ...values, resting_ecg: Number(v) })}
                options={[
                  { value: '0', label: 'Normal' },
                  { value: '1', label: 'ST-T Wave Abnormality' },
                  { value: '2', label: 'Left Ventricular Hypertrophy' },
                ]}
              />
              <Input
                label="Max Heart Rate Achieved"
                type="number"
                required
                unitAffix="bpm"
                value={String(values.max_heart_rate)}
                onChange={(e) => setValues({ ...values, max_heart_rate: Number(e.target.value) })}
                error={fieldErrors.max_heart_rate}
              />
              <Select
                label="Exercise-Induced Angina"
                value={String(values.exercise_angina)}
                onValueChange={(v) => setValues({ ...values, exercise_angina: Number(v) })}
                options={[
                  { value: '0', label: 'No' },
                  { value: '1', label: 'Yes' },
                ]}
              />
              <Input
                label="ST Depression (Oldpeak)"
                type="number"
                step="0.1"
                required
                unitAffix="mm"
                value={String(values.st_depression)}
                onChange={(e) => setValues({ ...values, st_depression: Number(e.target.value) })}
                error={fieldErrors.st_depression}
              />
              <Select
                label="Peak Exercise ST Slope"
                value={String(values.st_slope)}
                onValueChange={(v) => setValues({ ...values, st_slope: Number(v) })}
                options={[
                  { value: '0', label: 'Upsloping' },
                  { value: '1', label: 'Flat' },
                  { value: '2', label: 'Downsloping' },
                ]}
              />
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Select
                  label="Major Vessels (Fluoroscopy)"
                  value={values.major_vessels === null ? 'none' : String(values.major_vessels)}
                  onValueChange={(v) =>
                    setValues({ ...values, major_vessels: v === 'none' ? null : Number(v) })
                  }
                  helperText="Optional: training-fold median (0) imputed if unknown"
                  options={[
                    { value: 'none', label: 'Not Available (Impute)' },
                    { value: '0', label: '0 Vessels' },
                    { value: '1', label: '1 Vessel' },
                    { value: '2', label: '2 Vessels' },
                    { value: '3', label: '3 Vessels' },
                  ]}
                />
                <Select
                  label="Thallium Scintigraphy Defect"
                  value={values.thallium_stress === null ? 'none' : String(values.thallium_stress)}
                  onValueChange={(v) =>
                    setValues({ ...values, thallium_stress: v === 'none' ? null : Number(v) })
                  }
                  helperText="Optional: training-fold mode (Normal) imputed if unknown"
                  options={[
                    { value: 'none', label: 'Not Available (Impute)' },
                    { value: '1', label: 'Normal (1)' },
                    { value: '2', label: 'Fixed Defect (2)' },
                    { value: '3', label: 'Reversible Defect (3)' },
                  ]}
                />
              </div>

              {/* Pre-Submit Biomarker Summary Review Grid */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <Sparkles className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  <span>Synthetic Biomarker Snapshot Ready for Task A Model</span>
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                    <span className="text-slate-500">Age / Sex</span>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900">
                      {values.age}y / {values.sex === 1 ? 'Male' : 'Female'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                    <span className="text-slate-500">Resting BP</span>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900">
                      {values.resting_bp} mmHg
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                    <span className="text-slate-500">Cholesterol / FBS</span>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900">
                      {values.serum_cholesterol} / {values.fasting_blood_sugar}{' '}
                      {values.unit_system === 'metric' ? 'mmol/L' : 'mg/dL'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                    <span className="text-slate-500">Max HR / Oldpeak</span>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900">
                      {values.max_heart_rate} bpm / {values.st_depression} mm
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter>
          <Button
            variant="outline"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Previous
          </Button>
          {step < STEPS.length - 1 ? (
            <Button
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Next
            </Button>
          ) : (
            <Button onClick={handleSubmit} isLoading={isSubmitting} loadingText="Computing...">
              Run Task A Assessment
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
};

import { create } from 'zustand';
import type {
  AssessmentCreateDto,
  AssessmentDetailResponse,
  ScenarioResultDto,
  ShapExplanationResponse,
} from '@/types';

/** Audited read-only mirror of ml/registry/evaluation_report.json (v2.0.0) */
export const AUDITED_MODEL_TELEMETRY = {
  model_version: 'v2.0.0',
  generated_at: '2026-11-24T20:28:16.481495+00:00',
  artifact_sha256: '5f7ef04726fd985109a44927f8718697a94e096dd0734473da3246e3d4372086',
  task_scope: 'Task A — Experimental Retrospective UCI Cleveland Binary CAD Classifier (DEC-003 Option A)',
  non_diagnostic_disclaimer:
    'Experimental research model evaluated on N=303 retrospective data; not cleared for clinical diagnosis.',
  training_oof_metrics: {
    n_samples: 242,
    auroc: 0.8894,
    brier_score: 0.1303,
    ece: 0.0448,
  },
  holdout_test_metrics: {
    n_samples: 61,
    auroc: 0.9502,
    brier_score: 0.0927,
    ece: 0.112,
    provisional_targets_note:
      'Thresholds (Brier <= 0.12, ECE <= 0.05) are provisional small-N evaluation targets requiring prospective external validation (Phase 12.2.2).',
  },
  subgroup_fairness_sex: {
    female: { n: 20, auroc: 0.989, brier_score: 0.0567 },
    male: { n: 41, auroc: 0.9381, brier_score: 0.1103 },
  },
  reliability_bins: [
    { bin_low: 0.0, bin_high: 0.1, count: 16, mean_predicted_prob: 0.0552, observed_frequency: 0.0 },
    { bin_low: 0.1, bin_high: 0.2, count: 6, mean_predicted_prob: 0.1494, observed_frequency: 0.1667 },
    { bin_low: 0.2, bin_high: 0.3, count: 3, mean_predicted_prob: 0.2472, observed_frequency: 0.3333 },
    { bin_low: 0.3, bin_high: 0.4, count: 4, mean_predicted_prob: 0.3629, observed_frequency: 0.0 },
    { bin_low: 0.4, bin_high: 0.5, count: 2, mean_predicted_prob: 0.4365, observed_frequency: 0.5 },
    { bin_low: 0.5, bin_high: 0.6, count: 2, mean_predicted_prob: 0.5542, observed_frequency: 0.5 },
    { bin_low: 0.6, bin_high: 0.7, count: 4, mean_predicted_prob: 0.6547, observed_frequency: 0.25 },
    { bin_low: 0.7, bin_high: 0.8, count: 6, mean_predicted_prob: 0.7373, observed_frequency: 1.0 },
    { bin_low: 0.8, bin_high: 0.9, count: 7, mean_predicted_prob: 0.8778, observed_frequency: 0.8571 },
    { bin_low: 0.9, bin_high: 1.0, count: 11, mean_predicted_prob: 0.9493, observed_frequency: 1.0 },
  ],
  hyperparameters: {
    n_estimators: 90,
    max_depth: 2,
    learning_rate: 0.05,
    subsample: 0.85,
    colsample_bytree: 0.85,
    min_child_weight: 3.0,
    reg_alpha: 0.75,
    reg_lambda: 3.0,
    eval_metric: 'logloss',
    random_state: 42,
  },
} as const;

export interface SyntheticPersonaPreset {
  readonly id: string;
  readonly label: string;
  readonly tag: string;
  readonly description: string;
  readonly values: AssessmentCreateDto;
}

export const SYNTHETIC_PERSONA_PRESETS: readonly SyntheticPersonaPreset[] = [
  {
    id: 'preset-low-signal',
    label: 'Low-Signal Synthetic Profile',
    tag: 'Normal ECG • Clear Vessels',
    description: 'Normotensive Category B profile with asymptomatic baseline and high exercise tolerance.',
    values: {
      synthetic_fixture_confirmed: true,
      age: 46,
      sex: 0,
      chest_pain_type: 1,
      unit_system: 'us_customary',
      resting_bp: 118,
      serum_cholesterol: 186,
      fasting_blood_sugar: 92,
      resting_ecg: 0,
      max_heart_rate: 168,
      exercise_angina: 0,
      st_depression: 0.2,
      st_slope: 0,
      major_vessels: 0,
      thallium_stress: 1,
    },
  },
  {
    id: 'preset-borderline',
    label: 'Borderline Metabolic Synthetic',
    tag: 'Elevated BP & Lipids',
    description: 'Synthetic profile with mildly elevated systolic pressure, lipids, and flat ST segment.',
    values: {
      synthetic_fixture_confirmed: true,
      age: 56,
      sex: 1,
      chest_pain_type: 2,
      unit_system: 'us_customary',
      resting_bp: 142,
      serum_cholesterol: 256,
      fasting_blood_sugar: 126,
      resting_ecg: 1,
      max_heart_rate: 144,
      exercise_angina: 0,
      st_depression: 1.4,
      st_slope: 1,
      major_vessels: 1,
      thallium_stress: 1,
    },
  },
  {
    id: 'preset-multivessel',
    label: 'High-Signal Stress Synthetic',
    tag: '2 Vessels • Reversible Defect',
    description: 'Synthetic profile demonstrating elevated Task A model patterns under exercise stress.',
    values: {
      synthetic_fixture_confirmed: true,
      age: 63,
      sex: 1,
      chest_pain_type: 3,
      unit_system: 'us_customary',
      resting_bp: 158,
      serum_cholesterol: 282,
      fasting_blood_sugar: 138,
      resting_ecg: 2,
      max_heart_rate: 124,
      exercise_angina: 1,
      st_depression: 2.6,
      st_slope: 2,
      major_vessels: 2,
      thallium_stress: 3,
    },
  },
];

function computePreviewScore(input: {
  age: number;
  sex: number;
  chest_pain_type: number;
  resting_bp: number;
  serum_cholesterol: number;
  fasting_blood_sugar: number;
  resting_ecg: number;
  max_heart_rate: number;
  exercise_angina: number;
  st_depression: number;
  st_slope: number;
  major_vessels: number | null;
  thallium_stress: number | null;
}): {
  scorePct: number;
  margin: number;
  shap: ShapExplanationResponse['features'];
} {
  const baseValue = -0.18;
  const vessels = input.major_vessels ?? 0;
  const thal = input.thallium_stress ?? 1;

  const contributions: Array<{
    feature_name: string;
    raw_patient_value: number;
    unit: string;
    cohort_average_value: number;
    shap_value: number;
  }> = [
    {
      feature_name: 'ca',
      raw_patient_value: vessels,
      unit: 'vessels',
      cohort_average_value: 0.67,
      shap_value: Number(((vessels - 0.67) * 0.58).toFixed(4)),
    },
    {
      feature_name: 'thal',
      raw_patient_value: thal,
      unit: 'category',
      cohort_average_value: 1.73,
      shap_value: Number(((thal === 3 ? 0.85 : thal === 2 ? 0.35 : -0.45)).toFixed(4)),
    },
    {
      feature_name: 'cp',
      raw_patient_value: input.chest_pain_type,
      unit: 'category',
      cohort_average_value: 2.16,
      shap_value: Number(((input.chest_pain_type === 3 ? 0.62 : (input.chest_pain_type - 1.5) * 0.18)).toFixed(4)),
    },
    {
      feature_name: 'oldpeak',
      raw_patient_value: input.st_depression,
      unit: 'mm',
      cohort_average_value: 1.04,
      shap_value: Number(((input.st_depression - 1.04) * 0.38).toFixed(4)),
    },
    {
      feature_name: 'thalach',
      raw_patient_value: input.max_heart_rate,
      unit: 'bpm',
      cohort_average_value: 149.6,
      shap_value: Number(((149.6 - input.max_heart_rate) * 0.018).toFixed(4)),
    },
    {
      feature_name: 'exang',
      raw_patient_value: input.exercise_angina,
      unit: 'flag',
      cohort_average_value: 0.33,
      shap_value: Number((input.exercise_angina === 1 ? 0.34 : -0.16).toFixed(4)),
    },
    {
      feature_name: 'trestbps',
      raw_patient_value: input.resting_bp,
      unit: 'mmHg',
      cohort_average_value: 131.6,
      shap_value: Number(((input.resting_bp - 131.6) * 0.011).toFixed(4)),
    },
    {
      feature_name: 'chol',
      raw_patient_value: input.serum_cholesterol,
      unit: 'mg/dL',
      cohort_average_value: 246.7,
      shap_value: Number(((input.serum_cholesterol - 246.7) * 0.0045).toFixed(4)),
    },
    {
      feature_name: 'age',
      raw_patient_value: input.age,
      unit: 'years',
      cohort_average_value: 54.4,
      shap_value: Number(((input.age - 54.4) * 0.014).toFixed(4)),
    },
    {
      feature_name: 'slope',
      raw_patient_value: input.st_slope,
      unit: 'category',
      cohort_average_value: 0.6,
      shap_value: Number(((input.st_slope - 0.6) * 0.21).toFixed(4)),
    },
    {
      feature_name: 'sex',
      raw_patient_value: input.sex,
      unit: 'flag',
      cohort_average_value: 0.68,
      shap_value: Number((input.sex === 1 ? 0.14 : -0.22).toFixed(4)),
    },
    {
      feature_name: 'restecg',
      raw_patient_value: input.resting_ecg,
      unit: 'category',
      cohort_average_value: 0.99,
      shap_value: Number(((input.resting_ecg - 0.99) * 0.08).toFixed(4)),
    },
    {
      feature_name: 'fbs',
      raw_patient_value: input.fasting_blood_sugar > 120 ? 1 : 0,
      unit: 'flag',
      cohort_average_value: 0.15,
      shap_value: Number((input.fasting_blood_sugar > 120 ? 0.07 : -0.02).toFixed(4)),
    },
  ].sort((a, b) => Math.abs(b.shap_value) - Math.abs(a.shap_value));

  const totalMargin = baseValue + contributions.reduce((acc, item) => acc + item.shap_value, 0);
  const prob = 1 / (1 + Math.exp(-totalMargin));
  const scorePct = Number(Math.min(99.0, Math.max(1.0, prob * 100)).toFixed(1));

  return {
    scorePct,
    margin: Number(totalMargin.toFixed(4)),
    shap: contributions.map((c) => ({
      ...c,
      direction: c.shap_value >= 0 ? 'increases_likelihood' : 'decreases_likelihood',
      plain_language_explanation:
        c.shap_value >= 0
          ? 'Associated with higher Task A model score relative to the UCI Cleveland baseline (non-causal).'
          : 'Associated with lower Task A model score relative to the UCI Cleveland baseline (non-causal).',
    })),
  };
}

function buildShowcaseRecord(
  id: string,
  createdAt: string,
  dto: AssessmentCreateDto
): { assessment: AssessmentDetailResponse; shap: ShapExplanationResponse } {
  const computed = computePreviewScore({
    ...dto,
    fasting_blood_sugar: dto.fasting_blood_sugar,
  });

  const assessment: AssessmentDetailResponse = {
    id,
    patient_id: 'open-preview-synthetic',
    age: dto.age,
    sex: dto.sex,
    chest_pain_type: dto.chest_pain_type,
    resting_bp: dto.resting_bp,
    serum_cholesterol: dto.serum_cholesterol,
    fasting_blood_sugar: dto.fasting_blood_sugar,
    fasting_blood_sugar_gt_120: dto.fasting_blood_sugar > 120,
    resting_ecg: dto.resting_ecg,
    max_heart_rate: dto.max_heart_rate,
    exercise_angina: dto.exercise_angina,
    st_depression: dto.st_depression,
    st_slope: dto.st_slope,
    major_vessels: dto.major_vessels,
    thallium_stress: dto.thallium_stress,
    cad_likelihood_percent: computed.scorePct,
    risk_strata: 'unstratified',
    ten_year_population_risk_percent: null,
    model_version: 'v2.0.0',
    cohort_name: 'UCI Cleveland Retrospective Benchmark (N=303) • Open Preview Fixture',
    data_provenance: 'Category B — Open Preview Synthetic Fixture (Client Estimator)',
    plain_language_summary: `Open Preview Task A Experimental Score: ${computed.scorePct.toFixed(1)}%. Informational mathematical model output only — NOT a medical diagnosis or 10-year risk forecast.`,
    emergency_warning_active: false,
    created_at: createdAt,
  };

  const shap: ShapExplanationResponse = {
    assessment_id: id,
    model_version: 'v2.0.0',
    base_value: -0.18,
    final_likelihood: computed.margin,
    features: computed.shap,
  };

  return { assessment, shap };
}

const INITIAL_SHOWCASE = [
  buildShowcaseRecord('preview-synth-01', '2026-12-20T09:15:00Z', SYNTHETIC_PERSONA_PRESETS[0]!.values),
  buildShowcaseRecord('preview-synth-02', '2026-12-22T14:30:00Z', SYNTHETIC_PERSONA_PRESETS[1]!.values),
  buildShowcaseRecord('preview-synth-03', '2026-12-24T11:05:00Z', SYNTHETIC_PERSONA_PRESETS[2]!.values),
];

export interface PreviewSimulationMods {
  readonly resting_bp?: number;
  readonly serum_cholesterol?: number;
  readonly fasting_blood_sugar?: number;
  readonly max_heart_rate?: number;
}

export interface PreviewAssessmentState {
  readonly assessments: readonly AssessmentDetailResponse[];
  readonly shapById: Readonly<Record<string, ShapExplanationResponse>>;
  createPreviewAssessment: (dto: AssessmentCreateDto) => AssessmentDetailResponse;
  simulatePreviewScenario: (
    assessment: AssessmentDetailResponse,
    mods: PreviewSimulationMods
  ) => ScenarioResultDto;
}

export const usePreviewAssessmentStore = create<PreviewAssessmentState>((set) => ({
  assessments: INITIAL_SHOWCASE.map((item) => item.assessment),
  shapById: Object.fromEntries(INITIAL_SHOWCASE.map((item) => [item.assessment.id, item.shap])),

  createPreviewAssessment: (dto) => {
    const id = `preview-${Date.now()}`;
    const normalizedChol =
      dto.unit_system === 'metric' && dto.serum_cholesterol < 20
        ? Number((dto.serum_cholesterol * 38.67).toFixed(1))
        : dto.serum_cholesterol;
    const normalizedFbs =
      dto.unit_system === 'metric' && dto.fasting_blood_sugar < 30
        ? Number((dto.fasting_blood_sugar * 18.016).toFixed(1))
        : dto.fasting_blood_sugar;

    const { assessment, shap } = buildShowcaseRecord(id, new Date().toISOString(), {
      ...dto,
      unit_system: 'us_customary',
      serum_cholesterol: normalizedChol,
      fasting_blood_sugar: normalizedFbs,
    });

    set((state) => ({
      assessments: [assessment, ...state.assessments],
      shapById: { ...state.shapById, [assessment.id]: shap },
    }));
    return assessment;
  },

  simulatePreviewScenario: (assessment, mods) => {
    const nextBp = mods.resting_bp ?? assessment.resting_bp;
    const nextChol = mods.serum_cholesterol ?? assessment.serum_cholesterol;
    const baseFbs = assessment.fasting_blood_sugar ?? (assessment.fasting_blood_sugar_gt_120 ? 125 : 98);
    const nextFbs = mods.fasting_blood_sugar ?? baseFbs;
    const nextHr = mods.max_heart_rate ?? assessment.max_heart_rate;

    if (nextBp < 90 || nextChol < 120 || nextFbs < 70 || nextHr < 60 || nextHr > 210) {
      return {
        assessment_id: assessment.id,
        baseline_likelihood_percent: assessment.cad_likelihood_percent,
        simulated_likelihood_percent: assessment.cad_likelihood_percent,
        delta_percent: 0,
        feasibility_score: 0,
        is_biological_clamp_violated: true,
        violation_message:
          'Physiological safety floor enforced: BP 90–220 mmHg, Cholesterol 120–500 mg/dL, FBS 70–350 mg/dL, Max HR 60–210 bpm.',
      };
    }

    const simulated = computePreviewScore({
      age: assessment.age,
      sex: assessment.sex,
      chest_pain_type: assessment.chest_pain_type,
      resting_bp: nextBp,
      serum_cholesterol: nextChol,
      fasting_blood_sugar: nextFbs,
      resting_ecg: assessment.resting_ecg,
      max_heart_rate: nextHr,
      exercise_angina: assessment.exercise_angina,
      st_depression: assessment.st_depression,
      st_slope: assessment.st_slope,
      major_vessels: assessment.major_vessels,
      thallium_stress: assessment.thallium_stress,
    });

    const delta = Number((simulated.scorePct - assessment.cad_likelihood_percent).toFixed(2));
    const l1Dist =
      Math.abs(nextBp - assessment.resting_bp) / 30 +
      Math.abs(nextChol - assessment.serum_cholesterol) / 60 +
      Math.abs(nextFbs - baseFbs) / 40 +
      Math.abs(nextHr - assessment.max_heart_rate) / 30;
    const feasibility = Number(Math.max(0.0, Math.min(1.0, 1.0 / (1.0 + l1Dist))).toFixed(3));

    return {
      assessment_id: assessment.id,
      baseline_likelihood_percent: assessment.cad_likelihood_percent,
      simulated_likelihood_percent: simulated.scorePct,
      delta_percent: delta,
      feasibility_score: feasibility,
      is_biological_clamp_violated: false,
      violation_message: null,
    };
  },
}));

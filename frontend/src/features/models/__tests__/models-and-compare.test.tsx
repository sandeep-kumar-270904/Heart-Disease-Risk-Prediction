import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { CompareAssessmentsPage } from '@/features/assessment/CompareAssessmentsPage';
import { DirectoryPage } from '@/features/directory/DirectoryPage';
import { ModelExplorerPage } from '@/features/models/ModelExplorerPage';

describe('Full Workbench Modules: Calibration Explorer, Compare Runs & Care Hub', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('ModelExplorerPage displays audited OOF vs Holdout metrics, subgroup fairness, and passes axe', async () => {
    const { container } = render(
      <MemoryRouter>
        <ModelExplorerPage />
      </MemoryRouter>
    );

    expect(screen.getByText('0.8894')).toBeInTheDocument();
    expect(screen.getByText('0.9502')).toBeInTheDocument();
    expect(screen.getByText('0.1120')).toBeInTheDocument();
    expect(screen.getByText(/Female Subgroup \(N = 20\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Male Subgroup \(N = 41\)/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('CompareAssessmentsPage compares two synthetic runs side-by-side and passes axe', async () => {
    const { container } = render(
      <MemoryRouter>
        <CompareAssessmentsPage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /Multi-Assessment Comparison/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Biomarker Delta Matrix/i)).toBeInTheDocument();
    expect(screen.getByText(/TreeSHAP Log-Odds Attribution Comparison/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('DirectoryPage loads all 4 Care Hub datasets and switches tabs cleanly', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('/directory/insurance')) {
        return new Response(
          JSON.stringify([
            {
              country_code: 'US',
              regulatory_authority: 'Synthetic Preventive Care Guide',
              diagnostic_coverage_summary: 'Illustrative lipid panel and ECG screening guidance.',
              claims_checklist: ['Synthetic referral order'],
              authorized_helpline: '000-555-0199',
            },
          ]),
          { status: 200 }
        );
      }
      if (url.includes('/directory/resources')) {
        return new Response(
          JSON.stringify([
            {
              id: 'res-1',
              title: 'Understanding Systolic Blood Pressure',
              biomarker_code: 'trestbps',
              summary: 'Educational context on resting arterial pressure.',
              guideline_source: 'Synthetic Clinical Education Demo',
              diet_plan_summary: 'Balanced sodium reduction.',
              exercise_tips_summary: 'Moderate walking.',
              lifestyle_guidance: 'Regular measurement log.',
            },
          ]),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify([]), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(
      <MemoryRouter>
        <DirectoryPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/directory/insurance'),
        expect.anything()
      );
    });

    await userEvent.click(screen.getByRole('tab', { name: /Preventative Coverage/i }));
    expect(await screen.findByText(/Synthetic Preventive Care Guide/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: /Biomarker Education/i }));
    expect(await screen.findByText(/Understanding Systolic Blood Pressure/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

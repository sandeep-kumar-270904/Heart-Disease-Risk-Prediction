import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { AdminConsolePage } from '@/features/admin/AdminConsolePage';
import { useAuthStore } from '@/stores/authStore';

describe('Milestone 17: Admin Console, User Oversight & Model Registry View', () => {
  beforeEach(() => {
    useAuthStore.getState().setSession('admin-jwt', {
      id: 'usr-admin',
      email: 'admin.demo@example.com',
      full_name: 'Synthetic Admin',
      role: 'ADMINISTRATOR',
      country_code: 'GB',
      clinician_status: null,
      created_at: '2026-12-24T00:00:00Z',
    });
  });

  it('renders model registry card, toggles patient suspension, and passes axe audit', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'log-1',
              timestamp: '2026-12-24T00:00:00Z',
              role: 'PATIENT',
              action_type: 'SYNTHETIC_ASSESSMENT_CREATED',
              endpoint: '/api/v1/assessments',
              status_code: 201,
            },
          ]),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 'usr-admin',
              email: 'admin.demo@example.com',
              full_name: 'Synthetic Admin',
              role: 'ADMINISTRATOR',
              country_code: 'GB',
              clinician_status: 'N/A',
              is_active: true,
              is_synthetic: true,
            },
            {
              id: 'usr-pat-1',
              email: 'patient.demo@example.com',
              full_name: 'Synthetic Patient Alpha',
              role: 'PATIENT',
              country_code: 'US',
              clinician_status: 'N/A',
              is_active: true,
              is_synthetic: true,
            },
          ]),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            model_version: 'v2.0.0',
            artifact_sha256: '5f7ef04726fd985109a44927f8718697a94e096dd0734473da3246e3d4372086',
            task_scope: 'Task A Retrospective Binary CAD Classifier',
            holdout_test_metrics: { n_samples: 61, auroc: 0.9502, brier_score: 0.0927, ece: 0.112 },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'usr-pat-1',
            email: 'patient.demo@example.com',
            full_name: 'Synthetic Patient Alpha',
            role: 'PATIENT',
            country_code: 'US',
            clinician_status: 'N/A',
            is_active: false,
            is_synthetic: true,
          }),
          { status: 200 }
        )
      );

    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(
      <MemoryRouter>
        <AdminConsolePage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Active Model Registry \(v2\.0\.0\)/i)).toBeInTheDocument();
    expect(screen.getByText('Small test set: 61')).toBeInTheDocument();
    expect(screen.getByText(/How often positive cases rank above negative ones/i)).toBeInTheDocument();
    expect(screen.getByText(/Mean squared probability error vs actual outcomes/i)).toBeInTheDocument();
    expect(screen.getByText(/Average confidence vs outcome gap/i)).toBeInTheDocument();
    expect(screen.getByText('0.9502')).toBeInTheDocument();
    expect(screen.getByText('SYNTHETIC_ASSESSMENT_CREATED')).toBeInTheDocument();

    // Filter Audit Log -> no results state + Clear search button
    const searchInput = screen.getByLabelText(/Filter Audit Events/i);
    await userEvent.type(searchInput, 'NONEXISTENT_ACTION');
    expect(await screen.findByText(/No matching audit events/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Clear audit search/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Clear audit search/i }));
    expect(screen.getByText('SYNTHETIC_ASSESSMENT_CREATED')).toBeInTheDocument();

    const suspendButtons = screen.getAllByRole('button', { name: 'Suspend' });
    expect(suspendButtons[0]).toBeDisabled(); // Own admin account self-suspension disabled
    expect(suspendButtons[1]).toBeEnabled();

    await userEvent.click(suspendButtons[1]!);

    await waitFor(() => {
      expect(screen.getByText(/patient\.demo@example\.com is now SUSPENDED/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Reactivate' })).toBeInTheDocument();
    });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('displays Access Restricted alert for non-admin 403 responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () =>
        new Response(JSON.stringify({ detail: 'ADMINISTRATOR role required.' }), { status: 403 })
      )
    );

    render(
      <MemoryRouter>
        <AdminConsolePage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/ADMINISTRATOR role required\./i)).toBeInTheDocument();
  });

  it('orders Open Preview Admin sections, collapses Event Types, explains paused once, and opens Technical details drawer', async () => {
    useAuthStore.getState().clearSession();
    const { container } = render(
      <MemoryRouter>
        <AdminConsolePage />
      </MemoryRouter>
    );

    const statusBanner = screen.getByRole('status');
    expect(statusBanner).toHaveTextContent(/paused in Open Preview/i);
    expect(screen.getByRole('link', { name: /Open Calibration Explorer/i })).toHaveAttribute(
      'href',
      '/models'
    );

    // Ensure "paused" is explained once on the page
    const pausedMatches = container.textContent?.match(/\bpaused\b/gi) ?? [];
    expect(pausedMatches).toHaveLength(1);

    // Verify exact heading order: Model Registry -> Audit Log -> User Accounts -> Event Types
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent ?? '');
    expect(headings[0]).toMatch(/Active Model Registry/i);
    expect(headings[1]).toMatch(/Audit Log/i);
    expect(headings[2]).toMatch(/User Accounts/i);
    expect(headings[3]).toMatch(/Event Types/i);

    // Event Types starts collapsed and expands on click
    const eventToggle = screen.getByRole('button', { name: /Event Types/i });
    expect(eventToggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(eventToggle);
    expect(eventToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('SYNTHETIC_ASSESSMENT_CREATED')).toBeInTheDocument();

    // Decision codes live inside the Technical details drawer
    await userEvent.click(screen.getByRole('button', { name: /Technical details/i }));
    expect(await screen.findByRole('dialog', { name: /Technical & Governance Details/i })).toBeInTheDocument();
    expect(screen.getByText('DEC-003 Option A')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Close technical details/i }));

    // Copy SHA-256 fingerprint button copies exact hash
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    await userEvent.click(screen.getByRole('button', { name: /Copy SHA-256 fingerprint/i }));
    expect(writeText).toHaveBeenCalledWith(
      '5f7ef04726fd985109a44927f8718697a94e096dd0734473da3246e3d4372086'
    );

    // Table column headers stay rendered in preview state with no invented audit records
    expect(screen.getByRole('columnheader', { name: 'Timestamp' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Demo Email' })).toBeInTheDocument();
    expect(screen.getAllByText(/Preview mode active/i)).toHaveLength(2);
    expect(screen.getByText('Small test set: 61')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders empty table states with column headers, icon, title, reason, and single action', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              model_version: 'v2.0.0',
              holdout_test_metrics: { n_samples: 61, auroc: 0.9502, brier_score: 0.0927, ece: 0.112 },
            }),
            { status: 200 }
          )
        )
    );

    const { container } = render(
      <MemoryRouter>
        <AdminConsolePage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/No audit events yet/i)).toBeInTheDocument();
    expect(screen.getByText(/No demonstration user accounts/i)).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Timestamp' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Demo Email' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Refresh audit log/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create Demo Account/i })).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

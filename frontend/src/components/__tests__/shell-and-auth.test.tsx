import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { AppRoutes } from '@/App';
import { apiFetch, ApiClientError } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';

describe('Milestone 07: Frontend Core Shell, Routing & Silent Auth Refresh', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
    vi.restoreAllMocks();
  });

  it('opens /dashboard directly in Open Preview mode without forced login wall and passes axe', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /Cardiovascular Health Workspace/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Open Preview • Auth Paused/i)).toBeInTheDocument();
    expect(screen.getByText(/SYNTHETIC DATA ONLY/i)).toBeInTheDocument();
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders authenticated shell navigation, skip link, and emergency banner cleanly', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    useAuthStore.getState().setSession('mock-jwt', {
      id: 'usr-1',
      email: 'patient.demo@example.com',
      full_name: 'Synthetic Patient Alpha',
      role: 'PATIENT',
      country_code: 'US',
      clinician_status: null,
      created_at: new Date().toISOString(),
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/v1/assessments', expect.anything());
    });

    expect(
      screen.getByRole('heading', { name: /Cardiovascular Health Workspace/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Skip to main content/i })).toBeInTheDocument();
    expect(screen.getByText(/Medical Emergency\? Call Local EMS/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('silently refreshes access JWT once on 401 and retries original API request', async () => {
    useAuthStore.getState().setSession('expired-jwt');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: 'Expired token' }), { status: 401 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ access_token: 'fresh-jwt', token_type: 'bearer', expires_in: 900 }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    vi.stubGlobal('fetch', fetchMock);

    const data = await apiFetch<{ ok: boolean }>('/assessments');
    expect(data.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(useAuthStore.getState().accessToken).toBe('fresh-jwt');
  });

  it('breaks infinite refresh loop and clears session if silent refresh fails', async () => {
    useAuthStore.getState().setSession('expired-jwt');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ detail: 'Expired' }), { status: 401 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: 'Refresh revoked' }), { status: 401 })
      );

    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/assessments')).rejects.toBeInstanceOf(ApiClientError);
    await waitFor(() => {
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      expect(useAuthStore.getState().accessToken).toBeNull();
    });
  });

  it('attaches Authorization and X-HeartXAI-Country headers and surfaces RFC 7807 detail errors', async () => {
    useAuthStore.getState().setSession('active-jwt-123');
    useAuthStore.getState().setCountryCode('GB');

    const problemBody = {
      type: 'https://heartxai.org/errors/clinical-boundary-violation',
      title: 'Unprocessable Entity',
      status: 422,
      detail: 'Synthetic fixture confirmation required.',
      instance: '/api/v1/assessments',
      request_id: 'req_test_422',
    };
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify(problemBody), {
        status: 422,
        headers: { 'Content-Type': 'application/problem+json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/assessments')).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 422,
      message: 'Synthetic fixture confirmation required.',
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const sentHeaders = init.headers as Headers;
    expect(sentHeaders.get('Authorization')).toBe('Bearer active-jwt-123');
    expect(sentHeaders.get('X-HeartXAI-Country')).toBe('GB');
  });

  it('Sign Out invokes POST /auth/logout to revoke Redis session before clearing local state', async () => {
    useAuthStore.getState().setSession('active-jwt-signout', {
      id: 'usr-1',
      email: 'patient.demo@example.com',
      full_name: 'Synthetic Patient Alpha',
      role: 'PATIENT',
      country_code: 'IN',
      clinician_status: null,
      created_at: new Date().toISOString(),
    });
    expect(useAuthStore.getState().countryCode).toBe('IN');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'logged_out' }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await userEvent.click(screen.getByRole('button', { name: /Sign Out/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/v1/auth/logout',
        expect.objectContaining({ method: 'POST', credentials: 'include' })
      );
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      expect(useAuthStore.getState().accessToken).toBeNull();
    });
  });

  it('LoginPage clears partial session if /auth/me fails after token issuance', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ access_token: 'temp-jwt', token_type: 'bearer', expires_in: 900 }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: 'Redis unavailable' }), { status: 503 })
      );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await userEvent.type(screen.getByLabelText(/Email Address/i), 'patient.demo@example.com');
    await userEvent.type(screen.getByLabelText(/Password/i), 'SyntheticPatient!2026');
    await userEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByText(/Redis unavailable/i)).toBeInTheDocument();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it('surfaces a helpful backend-unavailable message on non-JSON 500 proxy errors', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response('Bad Gateway / ECONNREFUSED', {
        status: 500,
        headers: { 'Content-Type': 'text/plain' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/auth/register', { method: 'POST' })).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 500,
      message: expect.stringMatching(/Backend API service is unavailable.*HTTP 500/i),
    });
  });

  it('signing out from /admin clears session and lands cleanly on Open Preview /dashboard', async () => {
    useAuthStore.getState().setSession('admin-jwt', {
      id: 'usr-admin',
      email: 'admin.demo@example.com',
      full_name: 'Synthetic Admin',
      role: 'ADMINISTRATOR',
      country_code: 'GB',
      clinician_status: null,
      created_at: new Date().toISOString(),
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'logged_out' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await userEvent.click(screen.getByRole('button', { name: /Sign Out/i }));

    expect(
      await screen.findByRole('heading', { name: /Cardiovascular Health Workspace/i })
    ).toBeInTheDocument();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('opens Quick Workspace Navigator modal via Jump button and filters routes', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await userEvent.click(screen.getByRole('button', { name: /Quick Jump Navigation/i }));
    const dialog = screen.getByRole('dialog', { name: /Quick Workspace Navigator/i });
    expect(dialog).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/Search Routes/i), 'Calibration');
    expect(screen.getByText(/10-bin reliability curve & fairness/i)).toBeInTheDocument();
  });

  it('hides the unit selector on Audit Console (/admin) and shows OS-matching shortcut key', () => {
    const origPlatform = navigator.platform;
    Object.defineProperty(navigator, 'platform', {
      value: 'MacIntel',
      configurable: true,
    });
    try {
      render(
        <MemoryRouter initialEntries={['/admin']}>
          <AppRoutes />
        </MemoryRouter>
      );

      expect(screen.queryByLabelText(/Select Region/i)).not.toBeInTheDocument();
      expect(screen.getByText('⌘ K')).toBeInTheDocument();
    } finally {
      Object.defineProperty(navigator, 'platform', {
        value: origPlatform,
        configurable: true,
      });
    }
  });

  it('toggles small-screen navigation menu with Escape support and updates route page titles', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(document.title).toBe('Workspace — HeartXAI 2.0');

    const menuToggle = screen.getByRole('button', { name: /Open navigation menu/i });
    expect(menuToggle).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(menuToggle);
    expect(screen.getByRole('button', { name: /Close navigation menu/i })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    const mobileNav = screen.getByRole('navigation', { name: /Mobile Navigation Menu/i });
    expect(mobileNav).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(
      screen.queryByRole('navigation', { name: /Mobile Navigation Menu/i })
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Open navigation menu/i }));
    const calibrationItem = screen
      .getByRole('navigation', { name: /Mobile Navigation Menu/i })
      .querySelector('a[href="/models"]')!;
    await userEvent.click(calibrationItem);
    expect(document.title).toBe('Calibration Explorer — HeartXAI 2.0');
  });
});

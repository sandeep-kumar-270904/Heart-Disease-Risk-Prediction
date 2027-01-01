import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { AppRoutes } from '@/App';
import { useAuthStore } from '@/stores/authStore';

const ALL_ROUTES = [
  '/login',
  '/register',
  '/dashboard',
  '/intake',
  '/compare',
  '/directory',
  '/models',
  '/doctor',
  '/admin',
] as const;

const MOUNT_FETCH_ROUTES = new Set<string>(['/dashboard', '/compare', '/directory', '/doctor', '/admin']);

describe('Milestone 19: Whole-Application WCAG 2.2 AA Route Accessibility Audit', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify([]), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  it.each(ALL_ROUTES)('route %s passes automated axe-core WCAG audit with zero violations', async (route) => {
    if (route === '/login' || route === '/register') {
      useAuthStore.getState().clearSession();
    } else {
      useAuthStore.getState().setSession('mock-jwt', {
        id: 'usr-a11y',
        email: 'a11y.demo@example.com',
        full_name: 'A11y Audit User',
        role: route === '/admin' ? 'ADMINISTRATOR' : route === '/doctor' ? 'CLINICIAN' : 'PATIENT',
        country_code: 'US',
        clinician_status: null,
        created_at: new Date().toISOString(),
      });
    }

    const { container } = render(
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>
    );

    if (MOUNT_FETCH_ROUTES.has(route)) {
      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalled();
      });
    }

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

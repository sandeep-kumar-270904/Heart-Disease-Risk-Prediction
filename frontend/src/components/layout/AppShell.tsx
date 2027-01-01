import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Eye, Globe, HeartPulse, LogOut, ShieldAlert, Sparkles } from 'lucide-react';
import { Badge, Button, TooltipProvider } from '@/components/ui';
import { apiFetch } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/cn';

export interface AppShellProps {
  readonly children: React.ReactNode;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Workspace' },
  { to: '/intake', label: 'New Intake' },
  { to: '/compare', label: 'Compare Runs' },
  { to: '/directory', label: 'Care Hub' },
  { to: '/models', label: 'Calibration & Fairness' },
  { to: '/doctor', label: 'Consent Portal' },
  { to: '/admin', label: 'Audit Console' },
] as const;

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { user, isAuthenticated, countryCode, setCountryCode, clearSession } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async (): Promise<void> => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session cleanly even if backend revocation store is temporarily unreachable
    } finally {
      clearSession(true);
      navigate('/dashboard', { replace: true, state: null });
    }
  };

  return (
    <TooltipProvider>
      <div className="bg-clinical-mesh flex min-h-screen flex-col text-slate-900">
        {/* WCAG 2.2 Bypass Blocks Skip Link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-tooltip focus:rounded-xl focus:bg-sky-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>

        {/* Mandatory Synthetic Environment Watermark (DEC-005 / Phase 10 Isolation Rule) */}
        <div
          role="status"
          className="border-b border-amber-300/80 bg-gradient-to-r from-amber-50 via-amber-100/70 to-amber-50 px-4 py-1.5 text-center text-xs font-semibold tracking-wide text-amber-900"
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
            <span>[TEST ENVIRONMENT — SYNTHETIC DATA ONLY — NOT FOR REAL CLINICAL USE]</span>
          </span>
        </div>

        <header
          role="banner"
          className="sticky top-0 z-header border-b border-slate-200/80 bg-white/85 backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-4">
              <Link
                to="/dashboard"
                className="group flex items-center gap-2.5 rounded-xl pr-1 text-lg font-bold tracking-tight text-slate-900"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-emerald-600 text-white shadow-sm transition-transform duration-150 group-hover:scale-105">
                  <HeartPulse className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex flex-col leading-none">
                  <span>HeartXAI 2.0</span>
                  <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-sky-700">
                    Explainable CDS
                  </span>
                </span>
              </Link>

              <nav
                aria-label="Main Navigation"
                className="hidden items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 xl:flex"
              >
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex min-h-[36px] items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all duration-150',
                        isActive
                          ? 'bg-white text-sky-800 shadow-sm'
                          : 'text-slate-700 hover:bg-white/60 hover:text-slate-900'
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div
                role="note"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-crimson-200 bg-crimson-50/90 px-3 py-1.5 text-xs font-semibold text-crimson-700 shadow-sm"
              >
                <ShieldAlert className="h-4 w-4 shrink-0 text-crimson-600" aria-hidden="true" />
                <span>Demo Only — Medical Emergency? Call Local EMS</span>
              </div>

              <div className="relative flex items-center">
                <Globe
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
                <label htmlFor="global-country-select" className="sr-only">
                  Select Region
                </label>
                <select
                  id="global-country-select"
                  aria-label="Select Region"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value as 'US' | 'IN' | 'GB')}
                  className="min-h-[40px] rounded-xl border border-slate-300/90 bg-white py-1.5 pl-8 pr-3 text-xs font-semibold text-slate-800 shadow-sm transition-colors hover:border-slate-400"
                >
                  <option value="US">US (mg/dL)</option>
                  <option value="IN">IN (mg/dL)</option>
                  <option value="GB">UK (mmol/L)</option>
                </select>
              </div>

              {isAuthenticated ? (
                <div className="flex items-center gap-2.5 border-l border-slate-200 pl-2.5">
                  <div className="hidden flex-col items-end sm:flex">
                    <span className="text-xs font-semibold text-slate-900">
                      {user?.full_name ?? 'Synthetic User'}
                    </span>
                    {user?.role && (
                      <Badge
                        variant="verified"
                        hideDefaultIcon
                        className="mt-0.5 min-h-[18px] px-2 text-[10px]"
                      >
                        {user.role}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    leftIcon={<LogOut className="h-3.5 w-3.5" />}
                  >
                    Sign Out
                  </Button>
                </div>
              ) : (
                <Badge
                  variant="verified"
                  icon={<Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                >
                  Open Preview • Auth Paused
                </Badge>
              )}
            </div>
          </div>

          {/* Responsive mobile/compact navigation strip */}
          <nav
            aria-label="Compact Navigation"
            className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-200/70 bg-slate-50/80 px-4 py-2 xl:hidden"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'inline-flex min-h-[36px] shrink-0 items-center rounded-lg px-3 py-1 text-xs font-semibold transition-colors',
                    isActive
                      ? 'bg-sky-700 text-white shadow-sm'
                      : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:text-slate-900'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>

        <footer
          role="contentinfo"
          className="border-t border-slate-200/80 bg-white/90 px-4 py-6 text-xs text-slate-600 backdrop-blur sm:px-6"
        >
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <p className="font-medium text-slate-700">
              Educational Decision-Support Platform — Non-diagnostic informational outputs only. Not
              a substitute for qualified clinical evaluation.
            </p>
            <div className="flex flex-wrap items-center gap-2 font-mono text-slate-600">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                Task A Retrospective CAD Model
              </span>
              <span>•</span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                DEC-005 Safe
              </span>
            </div>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
};

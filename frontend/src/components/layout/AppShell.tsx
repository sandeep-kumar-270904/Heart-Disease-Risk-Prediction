import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Command,
  Eye,
  Globe,
  HeartPulse,
  LogOut,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { Badge, Button, Input, Modal, Tooltip, TooltipProvider } from '@/components/ui';
import { apiFetch } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/cn';

export interface AppShellProps {
  readonly children: React.ReactNode;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Workspace', hint: 'Analytics, telemetry & recent runs' },
  { to: '/intake', label: 'New Intake', hint: '13-biomarker wizard & persona presets' },
  { to: '/compare', label: 'Compare Runs', hint: 'Side-by-side biomarkers & TreeSHAP diff' },
  { to: '/directory', label: 'Care Hub', hint: 'Providers, insurance & biomarker guides' },
  { to: '/models', label: 'Calibration', hint: '10-bin reliability curve & fairness' },
  { to: '/doctor', label: 'Consents', hint: '72-hour UTC patient sharing grants' },
  { to: '/admin', label: 'Audit Console', hint: 'Model registry & append-only logs' },
] as const;

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { user, isAuthenticated, countryCode, setCountryCode, clearSession } = useAuthStore();
  const navigate = useNavigate();
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuickOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredRoutes = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.to.toLowerCase().includes(q)
    );
  }, [quickQuery]);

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

        {/* Top Governance & EMS Utility Strip */}
        <div
          role="status"
          className="border-b border-slate-800 bg-slate-950 px-4 py-1.5 text-slate-200 sm:px-6 lg:px-8 xl:px-10 print:hidden"
        >
          <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-2 text-[11px] font-medium tracking-wide">
            <span className="inline-flex items-center gap-2 text-slate-300">
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 ring-2 ring-emerald-400/20"
                aria-hidden="true"
              />
              <span>[TEST ENVIRONMENT — SYNTHETIC DATA ONLY — NOT FOR REAL CLINICAL USE]</span>
            </span>
            <Tooltip content="Educational synthetic workspace only. Never enter real patient symptoms or delay urgent medical care.">
              <span
                role="note"
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200 ring-1 ring-slate-700/80"
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-crimson-500" aria-hidden="true" />
                <span>Demo Only — Medical Emergency? Call Local EMS</span>
              </span>
            </Tooltip>
          </div>
        </div>

        <header
          role="banner"
          className="sticky top-0 z-header border-b border-slate-200/80 bg-white/90 backdrop-blur-md print:hidden"
        >
          <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-2 px-4 py-2.5 sm:px-6 2xl:gap-4 2xl:px-10">
            <div className="flex items-center gap-2.5 2xl:gap-5">
              <Link
                to="/dashboard"
                className="group flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl pr-1 font-display text-base font-bold tracking-tight text-slate-900 2xl:text-lg"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-sky-800 text-white shadow-sm ring-1 ring-inset ring-white/15 transition-transform duration-150 group-hover:scale-105 2xl:h-9 2xl:w-9">
                  <HeartPulse className="h-4 w-4 2xl:h-5 2xl:w-5" aria-hidden="true" />
                </span>
                <span className="flex flex-col leading-none">
                  <span>HeartXAI 2.0</span>
                  <span className="mt-0.5 hidden font-sans text-[10px] font-semibold uppercase tracking-widest text-sky-700 sm:inline">
                    Explainable CDS
                  </span>
                </span>
              </Link>

              <nav
                aria-label="Main Navigation"
                className="hidden items-center gap-0.5 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 xl:flex 2xl:gap-1"
              >
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex min-h-[34px] items-center whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold transition-colors duration-150 2xl:px-3',
                        isActive
                          ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/70'
                          : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 2xl:gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuickQuery('');
                  setQuickOpen(true);
                }}
                aria-label="Quick Jump Navigation"
                className="min-h-[34px] shrink-0 gap-1.5 whitespace-nowrap rounded-xl border-slate-200 bg-slate-50/80 px-2 text-xs font-medium text-slate-600 hover:bg-white 2xl:px-2.5"
              >
                <Command className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                <span className="hidden sm:inline">Jump</span>
                <kbd className="hidden whitespace-nowrap rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200 sm:inline">
                  Ctrl K
                </kbd>
              </Button>

              <div className="relative flex shrink-0 items-center">
                <Globe
                  className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-slate-500"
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
                  className="min-h-[34px] shrink-0 whitespace-nowrap rounded-xl border border-slate-200 bg-white py-1 pl-7 pr-1.5 text-xs font-semibold text-slate-800 shadow-sm transition-colors hover:border-slate-300"
                >
                  <option value="US">US (mg/dL)</option>
                  <option value="IN">IN (mg/dL)</option>
                  <option value="GB">UK (mmol/L)</option>
                </select>
              </div>

              {isAuthenticated ? (
                <div className="flex items-center gap-2 border-l border-slate-200 pl-2">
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
                  className="hidden shrink-0 whitespace-nowrap px-2 sm:inline-flex 2xl:px-2.5"
                >
                  <span className="hidden md:inline">Open Preview • Auth Paused</span>
                  <span className="md:hidden" aria-hidden="true">
                    Preview
                  </span>
                </Badge>
              )}
            </div>
          </div>

          {/* Responsive compact navigation strip for mobile & laptops (<1280px) */}
          <nav
            aria-label="Compact Navigation"
            className="mx-auto flex w-full max-w-[1600px] items-center gap-1.5 overflow-x-auto border-t border-slate-200/70 bg-slate-50/80 px-4 py-2 sm:px-6 lg:px-8 xl:hidden"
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

        <Modal
          open={quickOpen}
          onOpenChange={setQuickOpen}
          title="Quick Workspace Navigator"
          description="Jump directly to any HeartXAI 2.0 clinical module."
        >
          <div className="space-y-4">
            <Input
              label="Search Routes"
              placeholder="Type workspace, intake, compare, calibration, care hub..."
              leftIcon={<Search className="h-4 w-4" />}
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
            />
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/60">
              {filteredRoutes.map((route) => (
                <button
                  key={route.to}
                  type="button"
                  onClick={() => {
                    setQuickOpen(false);
                    navigate(route.to);
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-white"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{route.label}</p>
                    <p className="text-xs text-slate-500">{route.hint}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                </button>
              ))}
              {filteredRoutes.length === 0 && (
                <p className="p-4 text-center text-xs text-slate-500">
                  No matching workspace routes found.
                </p>
              )}
            </div>
          </div>
        </Modal>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8 xl:px-10 2xl:px-12"
        >
          {children}
        </main>

        <footer
          role="contentinfo"
          className="border-t border-slate-200/80 bg-white/90 px-4 py-6 text-xs text-slate-600 backdrop-blur sm:px-6 lg:px-8 xl:px-10 2xl:px-12 print:hidden"
        >
          <div className="mx-auto flex w-full max-w-[1600px] flex-col justify-between gap-3 sm:flex-row sm:items-center">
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

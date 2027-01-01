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
      <div className="flex min-h-screen flex-col bg-canvas font-sans text-body text-ink">
        {/* WCAG 2.2 Bypass Blocks Skip Link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-tooltip focus:rounded-control focus:bg-primary focus:px-4 focus:py-2 focus:font-sans focus:text-label focus:text-surface"
        >
          Skip to main content
        </a>

        {/* Top Governance & EMS Utility Strip */}
        <div
          role="status"
          className="border-b border-border bg-warning-surface px-4 py-2 text-warning-ink sm:px-6 lg:px-8 xl:px-10 print:hidden"
        >
          <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-2 font-sans text-meta">
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-warning-ink" aria-hidden="true" />
              <span>[TEST ENVIRONMENT — SYNTHETIC DATA ONLY — NOT FOR REAL CLINICAL USE]</span>
            </span>
            <Tooltip content="Educational synthetic workspace only. Never enter real patient symptoms or delay urgent medical care.">
              <span
                role="note"
                className="inline-flex items-center gap-2 rounded-control border border-warning-ink bg-surface px-3 py-1 font-sans text-meta text-warning-ink"
              >
                <ShieldAlert className="h-4 w-4 shrink-0 text-warning-ink" aria-hidden="true" />
                <span>Demo Only — Medical Emergency? Call Local EMS</span>
              </span>
            </Tooltip>
          </div>
        </div>

        <header
          role="banner"
          className="sticky top-0 z-header border-b border-border bg-surface print:hidden"
        >
          <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-2 px-4 py-3 sm:px-6 2xl:gap-4 2xl:px-10">
            <div className="flex items-center gap-3 2xl:gap-5">
              <Link
                to="/dashboard"
                className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-control pr-1 font-display text-heading text-ink"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-control bg-primary text-surface">
                  <HeartPulse className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>HeartXAI 2.0</span>
              </Link>

              <nav
                aria-label="Main Navigation"
                className="hidden items-center gap-1 rounded-control border border-border bg-canvas p-1 xl:flex"
              >
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex h-8 items-center whitespace-nowrap rounded-control px-2 font-sans text-meta transition-colors duration-150 2xl:px-3',
                        isActive
                          ? 'border border-border bg-surface text-primary'
                          : 'text-muted hover:bg-surface hover:text-ink'
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuickQuery('');
                  setQuickOpen(true);
                }}
                aria-label="Quick Jump Navigation"
                className="h-8 shrink-0 gap-2 whitespace-nowrap rounded-control border-border bg-canvas px-2 text-meta text-muted hover:bg-surface hover:text-ink"
              >
                <Command className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <span className="hidden sm:inline">Jump</span>
                <kbd className="hidden whitespace-nowrap rounded-control border border-border bg-surface px-2 py-1 font-mono text-meta text-muted sm:inline">
                  Ctrl K
                </kbd>
              </Button>

              <div className="relative flex shrink-0 items-center">
                <Globe
                  className="pointer-events-none absolute left-2 h-4 w-4 text-muted"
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
                  className="h-8 shrink-0 whitespace-nowrap rounded-control border border-border bg-surface py-1 pl-8 pr-2 font-sans text-meta text-ink transition-colors hover:border-primary"
                >
                  <option value="US">US (mg/dL)</option>
                  <option value="IN">IN (mg/dL)</option>
                  <option value="GB">UK (mmol/L)</option>
                </select>
              </div>

              {isAuthenticated ? (
                <div className="flex items-center gap-2 border-l border-border pl-2">
                  <div className="hidden flex-col items-end sm:flex">
                    <span className="font-sans text-meta text-ink">
                      {user?.full_name ?? 'Synthetic User'}
                    </span>
                    {user?.role && (
                      <Badge variant="verified" hideDefaultIcon>
                        {user.role}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    leftIcon={<LogOut className="h-4 w-4" />}
                  >
                    Sign Out
                  </Button>
                </div>
              ) : (
                <Badge
                  variant="verified"
                  icon={<Eye className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  className="hidden shrink-0 whitespace-nowrap sm:inline-flex"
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
            className="mx-auto flex w-full max-w-[1600px] items-center gap-2 overflow-x-auto border-t border-border bg-canvas px-4 py-2 sm:px-6 lg:px-8 xl:hidden"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'inline-flex h-8 shrink-0 items-center rounded-control border px-3 py-1 font-sans text-meta transition-colors',
                    isActive
                      ? 'border-primary bg-primary text-surface'
                      : 'border-border bg-surface text-muted hover:text-ink'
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
            <div className="divide-y divide-border rounded-control border border-border bg-canvas">
              {filteredRoutes.map((route) => (
                <button
                  key={route.to}
                  type="button"
                  onClick={() => {
                    setQuickOpen(false);
                    navigate(route.to);
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors first:rounded-t-control last:rounded-b-control hover:bg-surface"
                >
                  <div>
                    <p className="font-sans text-label text-ink">{route.label}</p>
                    <p className="font-sans text-meta text-muted">{route.hint}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                </button>
              ))}
              {filteredRoutes.length === 0 && (
                <p className="p-4 text-center font-sans text-meta text-muted">
                  No matching workspace routes found.
                </p>
              )}
            </div>
          </div>
        </Modal>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-8 sm:px-6 lg:px-8 xl:px-10 2xl:px-12"
        >
          {children}
        </main>

        <footer
          role="contentinfo"
          className="border-t border-border bg-surface px-4 py-6 sm:px-6 lg:px-8 xl:px-10 2xl:px-12 print:hidden"
        >
          <div className="mx-auto flex w-full max-w-[1600px] flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <p className="font-sans text-meta text-muted">
              Educational Decision-Support Platform — Non-diagnostic informational outputs only. Not
              a substitute for qualified clinical evaluation.
            </p>
            <div className="flex flex-wrap items-center gap-2 font-mono text-meta text-muted">
              <span className="rounded-control border border-border bg-canvas px-2 py-1 text-ink">
                Task A Retrospective CAD Model
              </span>
              <span>•</span>
              <span className="rounded-control border border-border bg-canvas px-2 py-1 text-primary">
                DEC-005 Safe
              </span>
            </div>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
};

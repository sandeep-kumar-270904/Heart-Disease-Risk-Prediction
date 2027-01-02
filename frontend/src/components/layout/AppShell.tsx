import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Command,
  Eye,
  Globe,
  LogOut,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { Badge, Button, Input, Modal, TooltipProvider } from '@/components/ui';
import { apiFetch } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/cn';
import { slideTabIndicator } from '@/lib/motion';
import { BrandLogo } from './BrandLogo';
import { TechnicalDetailsDrawer } from './TechnicalDetailsDrawer';

export interface AppShellProps {
  readonly children: React.ReactNode;
}

const CONTAINER_CLASS = 'mx-auto w-full max-w-[1540px] px-4 sm:px-6';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Workspace', hint: 'Analytics, summary metrics & recent runs' },
  { to: '/intake', label: 'New Intake', hint: 'Guided 13-measurement form & sample profiles' },
  { to: '/compare', label: 'Compare Runs', hint: 'Side-by-side measurements & feature drivers' },
  { to: '/directory', label: 'Care Hub', hint: 'Specialists, hospitals, coverage & health guides' },
  { to: '/models', label: 'Calibration', hint: '10-bin reliability curve & fairness' },
  { to: '/doctor', label: 'Consents', hint: 'Time-limited clinician sharing access' },
  { to: '/admin', label: 'Audit Console', hint: 'Model registry, audit trail & demo accounts' },
] as const;

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Workspace — HeartXAI 2.0',
  '/intake': 'New Intake — HeartXAI 2.0',
  '/compare': 'Compare Runs — HeartXAI 2.0',
  '/directory': 'Care Hub & Directory — HeartXAI 2.0',
  '/models': 'Calibration Explorer — HeartXAI 2.0',
  '/doctor': 'Patient Consents — HeartXAI 2.0',
  '/admin': 'Audit Console — HeartXAI 2.0',
  '/login': 'Sign In — HeartXAI 2.0',
  '/register': 'Create Demo Account — HeartXAI 2.0',
};

function resolvePageTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) {
    return ROUTE_TITLES[pathname];
  }
  if (pathname.startsWith('/assessments/')) {
    return 'Assessment Results — HeartXAI 2.0';
  }
  return 'HeartXAI 2.0 — Cardiovascular Decision Support';
}

export function getOsShortcutLabel(): string {
  if (typeof navigator === 'undefined') return 'Ctrl K';
  const navWithUAData = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  const platformString =
    navWithUAData.userAgentData?.platform ?? navigator.platform ?? navigator.userAgent ?? '';
  return /mac|iphone|ipad|ipod/i.test(platformString) ? '⌘ K' : 'Ctrl K';
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { user, isAuthenticated, countryCode, setCountryCode, clearSession } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showUnitSelector = location.pathname !== '/admin';
  const shortcutLabel = useMemo(() => getOsShortcutLabel(), []);

  const desktopNavRef = useRef<HTMLElement | null>(null);
  const desktopIndicatorRef = useRef<HTMLSpanElement | null>(null);
  const desktopMeasuredRef = useRef<boolean>(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    document.title = resolvePageTitle(location.pathname);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const syncNav = (
      navEl: HTMLElement | null,
      indicatorEl: HTMLSpanElement | null,
      measuredRef: React.MutableRefObject<boolean>,
      immediateResize = false
    ): (() => void) => {
      if (!navEl || !indicatorEl) return () => undefined;
      const activeLink = navEl.querySelector<HTMLElement>('[aria-current="page"]');
      const cancel = slideTabIndicator(indicatorEl, activeLink, {
        immediate: immediateResize || !measuredRef.current,
      });
      if (activeLink && activeLink.offsetWidth > 0) {
        measuredRef.current = true;
      }
      return cancel;
    };

    const cancelDesktop = syncNav(
      desktopNavRef.current,
      desktopIndicatorRef.current,
      desktopMeasuredRef
    );

    const onResize = () => {
      syncNav(desktopNavRef.current, desktopIndicatorRef.current, desktopMeasuredRef, true);
    };

    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelDesktop();
    };
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuickOpen((prev) => !prev);
      } else if (event.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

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

        {/* Merged Single Top Warning Bar */}
        <div
          role="status"
          className="border-b border-border bg-warning-surface py-2 text-warning-ink print:hidden"
        >
          <div className={cn(CONTAINER_CLASS, 'flex items-center gap-2 font-sans text-meta')}>
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning-ink" aria-hidden="true" />
            <span>
              Test environment — SYNTHETIC DATA ONLY (not for real clinical use). Medical
              Emergency? Call Local EMS.
            </span>
          </div>
        </div>

        <header
          role="banner"
          className="sticky top-0 z-header border-b border-border bg-surface print:hidden"
        >
          <div className={cn(CONTAINER_CLASS, 'flex flex-wrap items-center justify-between gap-2 py-2 xl:flex-nowrap')}>
            <div className="flex items-center gap-3 2xl:gap-5">
              <BrandLogo />

              {/* Quiet Header Navigation Tabs with Clear Sliding Active Indicator (220ms) */}
              <nav
                ref={desktopNavRef}
                aria-label="Main Navigation"
                className="relative hidden items-center gap-0.5 xl:flex 2xl:gap-1"
              >
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex min-h-[44px] items-center whitespace-nowrap border-b-2 border-transparent px-2 font-sans text-label hx-press 2xl:px-3',
                        isActive ? 'text-primary' : 'text-muted hover:text-ink'
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <span
                  ref={desktopIndicatorRef}
                  data-testid="nav-active-indicator"
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-0 h-0.5 bg-primary will-change-[transform,width]"
                  style={{ opacity: 0 }}
                />
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuickQuery('');
                  setQuickOpen(true);
                }}
                aria-label="Quick Jump Navigation"
                className="min-w-[44px] shrink-0 whitespace-nowrap px-2 sm:px-3"
              >
                <Command className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <span className="hidden sm:inline">Jump</span>
                <kbd className="hidden whitespace-nowrap rounded-control border border-border bg-canvas px-2 py-1 font-mono text-meta text-muted sm:inline xl:hidden min-[1420px]:inline">
                  {shortcutLabel}
                </kbd>
              </Button>

              <Button
                ref={menuButtonRef}
                variant="icon"
                size="icon"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation-menu"
                className="xl:hidden"
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </Button>
            </div>

            <div
              className={cn(
                'items-center gap-2',
                mobileMenuOpen
                  ? 'order-3 flex w-full flex-wrap justify-between border-t border-border pt-3 sm:order-none sm:w-auto sm:border-t-0 sm:pt-0'
                  : 'hidden sm:flex'
              )}
            >
              {showUnitSelector && (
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
                    className="hx-btn shrink-0 whitespace-nowrap rounded-control border border-border bg-surface py-2 pl-7 pr-1.5 font-sans text-label text-ink transition-colors hover:border-primary 2xl:pl-8 2xl:pr-2"
                  >
                    <option value="US">US (mg/dL)</option>
                    <option value="IN">IN (mg/dL)</option>
                    <option value="GB">UK (mmol/L)</option>
                  </select>
                </div>
              )}

              {isAuthenticated ? (
                <div className="flex items-center gap-2 sm:border-l sm:border-border sm:pl-2">
                  <div className="hidden flex-col items-end lg:flex">
                    <span className="font-sans text-meta text-ink">
                      {user?.full_name ?? 'Demo User'}
                    </span>
                    {user?.role && (
                      <Badge variant="verified" hideDefaultIcon>
                        {user.role}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="secondary"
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
                  className="shrink-0 whitespace-nowrap"
                >
                  <span className="hidden md:inline xl:hidden min-[1420px]:inline">
                    Open Preview • Auth Paused
                  </span>
                  <span className="md:hidden xl:inline min-[1420px]:hidden" aria-hidden="true">
                    Preview
                  </span>
                </Badge>
              )}
            </div>
          </div>

          {/* Responsive collapsible menu drawer for mobile (360px) and tablet (768px) */}
          {mobileMenuOpen && (
            <div
              id="mobile-navigation-menu"
              className="border-t border-border bg-surface xl:hidden"
            >
              <nav
                aria-label="Mobile Navigation Menu"
                className={cn(CONTAINER_CLASS, 'grid gap-1 py-3 sm:grid-cols-2')}
              >
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-[44px] items-center justify-between rounded-control border px-3 py-2 font-sans text-label hx-press',
                        isActive
                          ? 'border-primary bg-canvas text-primary'
                          : 'border-transparent text-ink hover:bg-canvas'
                      )
                    }
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  </NavLink>
                ))}
              </nav>
            </div>
          )}
        </header>

        <Modal
          open={quickOpen}
          onOpenChange={setQuickOpen}
          title="Quick Workspace Navigator"
          description="Jump directly to any HeartXAI module."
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
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors first:rounded-t-control last:rounded-b-control hover:bg-surface"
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

        <main id="main-content" className={cn(CONTAINER_CLASS, 'flex-1 py-8')}>
          {children}
        </main>

        <footer role="contentinfo" className="border-t border-border bg-surface py-6 print:hidden">
          <div
            className={cn(
              CONTAINER_CLASS,
              'flex flex-col justify-between gap-3 sm:flex-row sm:items-center'
            )}
          >
            <p className="font-sans text-meta text-muted">
              Informational and educational model outputs only — not a medical diagnosis or
              substitute for qualified clinical evaluation.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-sans text-meta text-muted">Retrospective Research Model</span>
              <TechnicalDetailsDrawer />
            </div>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
};

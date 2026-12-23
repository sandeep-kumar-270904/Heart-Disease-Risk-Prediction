import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui';
import { apiFetch, ApiClientError } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type { TokenResponse, UserProfileResponse } from '@/types';

const DEMO_IDENTITIES = [
  { role: 'Patient Demo', email: 'patient.demo@example.com' },
  { role: 'Clinician Demo', email: 'clinician.demo@example.com' },
  { role: 'Administrator Demo', email: 'admin.demo@example.com' },
] as const;

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);
  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = (location.state as { from?: string } | null)?.from;
  const redirectTarget =
    typeof rawFrom === 'string' && rawFrom.startsWith('/') && !rawFrom.startsWith('//')
      ? rawFrom
      : '/dashboard';

  const handleSubmit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const tokenRes = await apiFetch<TokenResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(tokenRes.access_token);
      const profile = await apiFetch<UserProfileResponse>('/auth/me');
      setSession(tokenRes.access_token, profile);
      const safeDestination =
        redirectTarget === '/admin' && profile.role !== 'ADMINISTRATOR'
          ? '/dashboard'
          : redirectTarget;
      navigate(safeDestination, { replace: true });
    } catch (err) {
      clearSession();
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to reach authentication server.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-6 py-4 md:grid-cols-12">
      {/* Architecture & Safety Showcase Panel */}
      <aside className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 p-8 text-white shadow-xl md:col-span-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-sky-500/15 blur-2xl"
        />
        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Explainable Cardiovascular CDS</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Transparent Model Intelligence for Clinical Review
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Built with calibrated XGBoost classification, exact TreeSHAP biomarker attributions,
              and 72-hour zero-trust patient consent governance.
            </p>
          </div>

          <ul className="space-y-3 text-xs text-slate-200">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>Category B synthetic workspace — real PHI (Category C) strictly blocked.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
              <span>Task A retrospective Cleveland cohort scoring (non-diagnostic).</span>
            </li>
          </ul>
        </div>

        <div className="relative mt-8 space-y-2 rounded-xl border border-white/10 bg-white/5 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-200">
            Seeded Synthetic Demo Accounts
          </p>
          <div className="space-y-1.5">
            {DEMO_IDENTITIES.map((demo) => (
              <div key={demo.email} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-300">{demo.role}</span>
                <button
                  type="button"
                  onClick={() => setEmail(demo.email)}
                  className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] text-sky-200 transition-colors hover:bg-white/20 hover:text-white"
                  title={`Use ${demo.email}`}
                >
                  {demo.email}
                </button>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Sign-In Form Card */}
      <Card elevated className="flex flex-col justify-center md:col-span-7">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="verified">Zero-Trust Session</Badge>
            <span className="font-mono text-xs text-slate-500">Argon2id + Redis Rotation</span>
          </div>
          <CardTitle as="h1" className="text-2xl">
            Sign In to HeartXAI 2.0
          </CardTitle>
          <CardDescription>
            Use synthetic demonstration credentials (password copy/paste supported per WCAG 3.3.8).
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <Alert severity="emergency" title="Sign-in Failed" description={error} />}

            <Input
              label="Email Address"
              type="email"
              required
              autoComplete="username"
              placeholder="patient.demo@example.com"
              leftIcon={<Mail className="h-4 w-4" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Input
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              leftIcon={<Lock className="h-4 w-4" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <Button
              type="submit"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
              loadingText="Signing in..."
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Sign In
            </Button>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-center text-xs text-slate-600">
              Need a synthetic demo account?{' '}
              <Link
                to="/register"
                className="font-semibold text-sky-700 underline decoration-sky-400 underline-offset-2 hover:text-sky-800"
              >
                Register here
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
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
      <aside className="flex flex-col justify-between rounded-card border border-border bg-surface p-8 shadow-card md:col-span-5">
        <div className="space-y-6">
          <Badge variant="verified" icon={<Activity className="h-4 w-4" aria-hidden="true" />}>
            Explainable Cardiovascular CDS
          </Badge>

          <div className="space-y-2">
            <h2 className="font-display text-heading text-ink">
              Transparent Model Intelligence for Clinical Review
            </h2>
            <p className="font-sans text-body text-muted">
              Built with calibrated XGBoost classification, exact TreeSHAP biomarker attributions,
              and 72-hour zero-trust patient consent governance.
            </p>
          </div>

          <ul className="space-y-3 font-sans text-label text-ink">
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Synthetic demonstration workspace — real patient health records are blocked.</span>
            </li>
            <li className="flex items-start gap-2">
              <Activity className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Retrospective research model scoring only (non-diagnostic).</span>
            </li>
          </ul>
        </div>

        <div className="mt-8 space-y-3 rounded-control border border-border bg-canvas p-4">
          <p className="font-sans text-meta uppercase tracking-wider text-primary">
            Seeded Synthetic Demo Accounts
          </p>
          <div className="space-y-2">
            {DEMO_IDENTITIES.map((demo) => (
              <div key={demo.email} className="flex items-center justify-between gap-2">
                <span className="font-sans text-meta text-muted">{demo.role}</span>
                <button
                  type="button"
                  onClick={() => setEmail(demo.email)}
                  className="hx-press min-h-[44px] rounded-control border border-border bg-surface px-3 py-2 font-mono text-meta text-primary hover:border-primary"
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
      <Card className="flex flex-col justify-center md:col-span-7">
        <CardHeader
          icon={<Lock className="h-5 w-5" aria-hidden="true" />}
          title="Sign In to HeartXAI 2.0"
          titleAs="h1"
          description="Use synthetic demonstration credentials (password copy/paste supported per WCAG 3.3.8)."
          action={<Badge variant="verified">Protected Session</Badge>}
        />

        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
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

            <div className="rounded-control border border-border bg-canvas px-4 py-3 text-center font-sans text-label text-muted">
              Need a synthetic demo account?{' '}
              <Link to="/register" className="font-sans text-label text-primary underline">
                Register here
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, ShieldAlert, ShieldCheck, User as UserIcon } from 'lucide-react';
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
  Select,
} from '@/components/ui';
import { apiFetch, ApiClientError } from '@/services/apiClient';
import type { UserProfileResponse } from '@/types';

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [countryCode, setCountryCode] = useState('US');
  const [consentGiven, setConsentGiven] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    if (!consentGiven) {
      setError('You must confirm the educational non-diagnostic boundary notice to register.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await apiFetch<UserProfileResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          country_code: countryCode,
          consent_given: true,
          synthetic_persona_acknowledged: true,
        }),
      });
      navigate('/login');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-6 py-4 md:grid-cols-12">
      {/* Data Governance & Synthetic Scope Panel */}
      <aside className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-sky-950 to-emerald-950 p-8 text-white shadow-xl md:col-span-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-16 h-60 w-60 rounded-full bg-emerald-500/15 blur-2xl"
        />
        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DEC-005 Synthetic MVP Boundary</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Controlled Synthetic Persona Provisioning
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Create an isolated Category B persona account to test biomarker unit normalization,
              TreeSHAP waterfall visualizations, counterfactual scenarios, and 72h doctor grants.
            </p>
          </div>

          <div className="space-y-3 rounded-xl border border-amber-300/25 bg-amber-500/10 p-4 text-xs text-amber-100">
            <div className="flex items-center gap-2 font-semibold text-amber-200">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Category C Real PHI Prohibited</span>
            </div>
            <p className="leading-relaxed text-amber-100/90">
              Registration accepts only non-routable RFC 2606 demonstration domains (
              <code className="font-mono text-white">@example.com</code>,{' '}
              <code className="font-mono text-white">@example.org</code>,{' '}
              <code className="font-mono text-white">@example.net</code>).
            </p>
          </div>
        </div>

        <p className="relative mt-8 font-mono text-[11px] text-slate-400">
          PostgreSQL 16 UUIDv7 • Argon2id • Localized US/IN/UK Units
        </p>
      </aside>

      {/* Registration Card */}
      <Card elevated className="flex flex-col justify-center md:col-span-7">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="low">Category B Demo</Badge>
            <span className="font-mono text-xs text-slate-500">RFC 2606 Domain Enforced</span>
          </div>
          <CardTitle as="h1" className="text-2xl">
            Create Synthetic Demo Account
          </CardTitle>
          <CardDescription>
            Do NOT enter real patient health information (Category C prohibited).
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <Alert severity="warning" title="Registration Issue" description={error} />}

            <Input
              label="Synthetic Persona Name"
              required
              placeholder="e.g., Synthetic Persona Alpha"
              leftIcon={<UserIcon className="h-4 w-4" />}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <Input
              label="Synthetic Demo Email Address"
              type="email"
              required
              autoComplete="username"
              placeholder="persona@example.com"
              leftIcon={<Mail className="h-4 w-4" />}
              helperText="Restricted to RFC 2606 synthetic domains (@example.com, @example.org, @example.net)."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Password (min 12 chars)"
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                leftIcon={<Lock className="h-4 w-4" />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <Select
                label="Country Adapter Profile"
                value={countryCode}
                onValueChange={setCountryCode}
                options={[
                  { value: 'US', label: 'United States (US)' },
                  { value: 'IN', label: 'India (IN)' },
                  { value: 'GB', label: 'United Kingdom (GB)' },
                ]}
              />
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs text-slate-700 transition-colors hover:bg-slate-100/70">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span className="leading-relaxed">
                I acknowledge HeartXAI 2.0 is a non-diagnostic educational decision-support tool
                operating strictly on synthetic data.
              </span>
            </label>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
              loadingText="Creating..."
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Create Account
            </Button>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-center text-xs text-slate-600">
              Already registered?{' '}
              <Link
                to="/login"
                className="font-semibold text-sky-700 underline decoration-sky-400 underline-offset-2 hover:text-sky-800"
              >
                Sign in
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

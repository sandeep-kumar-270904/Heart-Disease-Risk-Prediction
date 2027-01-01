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
      <aside className="flex flex-col justify-between rounded-card border border-border bg-surface p-8 shadow-card md:col-span-5">
        <div className="space-y-6">
          <Badge variant="verified" icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}>
            DEC-005 Synthetic MVP Boundary
          </Badge>

          <div className="space-y-2">
            <h2 className="font-display text-heading text-ink">
              Controlled Synthetic Persona Provisioning
            </h2>
            <p className="font-sans text-body text-muted">
              Create an isolated Category B persona account to test biomarker unit normalization,
              TreeSHAP waterfall visualizations, counterfactual scenarios, and 72h doctor grants.
            </p>
          </div>

          <div className="space-y-2 rounded-control border border-warning-ink bg-warning-surface p-4 text-warning-ink">
            <div className="flex items-center gap-2 font-sans text-label text-warning-ink">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Category C Real PHI Prohibited</span>
            </div>
            <p className="font-sans text-label text-warning-ink">
              Registration accepts only non-routable RFC 2606 demonstration domains (
              <code className="font-mono">@example.com</code>,{' '}
              <code className="font-mono">@example.org</code>,{' '}
              <code className="font-mono">@example.net</code>).
            </p>
          </div>
        </div>

        <p className="mt-8 font-mono text-meta text-muted">
          PostgreSQL 16 UUIDv7 • Argon2id • Localized US/IN/UK Units
        </p>
      </aside>

      {/* Registration Card */}
      <Card className="flex flex-col justify-center md:col-span-7">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="low">Category B Demo</Badge>
            <span className="font-mono text-meta text-muted">RFC 2606 Domain Enforced</span>
          </div>
          <CardTitle as="h1">Create Synthetic Demo Account</CardTitle>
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

            <label className="flex cursor-pointer items-start gap-3 rounded-control border border-border bg-canvas p-4 font-sans text-label text-ink transition-colors hover:bg-surface">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 rounded-control border-border text-primary focus:ring-primary"
              />
              <span>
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

            <div className="rounded-control border border-border bg-canvas px-4 py-3 text-center font-sans text-label text-muted">
              Already registered?{' '}
              <Link to="/login" className="font-sans text-label text-primary underline">
                Sign in
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

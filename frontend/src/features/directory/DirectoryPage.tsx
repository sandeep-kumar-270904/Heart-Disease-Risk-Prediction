import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Globe,
  HeartHandshake,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import {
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
import { apiFetch } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import type {
  DoctorProfileDto,
  EducationalResourceDto,
  HospitalFacilityDto,
  InsuranceGuidanceDto,
} from '@/types';
import { cn } from '@/lib/cn';

type DirectoryTab = 'providers' | 'insurance' | 'education';

const TAB_ORDER: readonly DirectoryTab[] = ['providers', 'insurance', 'education'];

function getDoctorInitials(fullName: string): string {
  const cleaned = fullName.replace(/^(dr\.?|prof\.?)\s+/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MD';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export const DirectoryPage: React.FC = () => {
  const defaultCountry = useAuthStore((s) => s.countryCode);
  const [activeTab, setActiveTab] = useState<DirectoryTab>('providers');
  const [country, setCountry] = useState<string>(defaultCountry);
  const [city, setCity] = useState<string>('');
  const [biomarkerFilter, setBiomarkerFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [doctors, setDoctors] = useState<DoctorProfileDto[]>([]);
  const [hospitals, setHospitals] = useState<HospitalFacilityDto[]>([]);
  const [insuranceList, setInsuranceList] = useState<InsuranceGuidanceDto[]>([]);
  const [resources, setResources] = useState<EducationalResourceDto[]>([]);

  useEffect(() => {
    setCountry(defaultCountry);
  }, [defaultCountry]);

  const loadDirectory = async (
    selectedCountry: string,
    cityQuery: string,
    biomarkerQuery: string
  ): Promise<void> => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (selectedCountry) params.set('country_code', selectedCountry);
    if (cityQuery.trim()) params.set('city', cityQuery.trim());

    const insParams = new URLSearchParams();
    if (selectedCountry) insParams.set('country_code', selectedCountry);

    const resParams = new URLSearchParams();
    if (biomarkerQuery) resParams.set('biomarker_code', biomarkerQuery);

    try {
      const [docs, hosps, ins, edu] = await Promise.all([
        apiFetch<DoctorProfileDto[]>(`/directory/doctors?${params.toString()}`),
        apiFetch<HospitalFacilityDto[]>(`/directory/hospitals?${params.toString()}`),
        apiFetch<InsuranceGuidanceDto[]>(`/directory/insurance?${insParams.toString()}`),
        apiFetch<EducationalResourceDto[]>(`/directory/resources?${resParams.toString()}`),
      ]);
      setDoctors(Array.isArray(docs) ? docs : []);
      setHospitals(Array.isArray(hosps) ? hosps : []);
      setInsuranceList(Array.isArray(ins) ? ins : []);
      setResources(Array.isArray(edu) ? edu : []);
    } catch {
      setDoctors([]);
      setHospitals([]);
      setInsuranceList([]);
      setResources([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDirectory(country, city, biomarkerFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country, biomarkerFilter]);

  const handleCopyPhone = async (key: string, phone: string): Promise<void> => {
    try {
      await navigator.clipboard?.writeText(phone);
      setCopiedId(key);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable in restricted browser context; ignore gracefully
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentId: DirectoryTab) => {
    const idx = TAB_ORDER.indexOf(currentId);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length]!);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab(TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length]!);
    }
  };

  const hasActiveFilter = city.trim().length > 0 || country !== defaultCountry;

  return (
    <div className="space-y-8 xl:space-y-10">
      {/* Compact Page Header with Inline Governance Metadata (Above-the-Fold Priority) */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Complete Care Hub &amp; Regional Directory
            </h1>
          </div>
          <p className="max-w-2xl text-sm text-slate-600">
            Curated synthetic specialists, emergency cardiac facilities, preventative coverage
            checklists, and biomarker literacy guides for region{' '}
            <span className="font-mono font-semibold text-slate-800">{country}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">Synthetic Seeded Registry (DEC-004)</Badge>
          <Badge
            variant="verified"
            icon={<Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          >
            Region Adapter: {country}
          </Badge>
        </div>
      </div>

      {/* WAI-ARIA Segmented Control Tab Bar */}
      <div
        role="tablist"
        aria-label="Care Hub Sections"
        className="inline-flex w-full flex-wrap gap-1 rounded-2xl border border-slate-200/90 bg-slate-100/85 p-1.5 sm:w-auto"
      >
        {[
          {
            id: 'providers' as const,
            label: 'Providers & Hospitals',
            count: doctors.length + hospitals.length,
            icon: <Stethoscope className="h-4 w-4" aria-hidden="true" />,
          },
          {
            id: 'insurance' as const,
            label: 'Preventative Coverage',
            count: insuranceList.length,
            icon: <FileCheck2 className="h-4 w-4" aria-hidden="true" />,
          },
          {
            id: 'education' as const,
            label: 'Biomarker Education',
            count: resources.length,
            icon: <BookOpen className="h-4 w-4" aria-hidden="true" />,
          },
        ].map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, tab.id)}
              className={cn(
                'inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-150 sm:flex-initial',
                isSelected
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80'
                  : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
              )}
            >
              <span className={cn(isSelected ? 'text-sky-600' : 'text-slate-500')}>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-clinical',
                  isSelected
                    ? 'bg-sky-50 text-sky-800 ring-1 ring-sky-200/80'
                    : 'bg-slate-200/70 text-slate-700'
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === 'providers' && (
        <div
          id="panel-providers"
          role="tabpanel"
          aria-labelledby="tab-providers"
          className="space-y-7"
        >
          {/* Compact Single-Row Toolbar Filter */}
          <Card>
            <CardContent className="p-4 sm:p-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadDirectory(country, city, biomarkerFilter);
                }}
                className="grid gap-4 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-4">
                  <Select
                    label="Country Adapter"
                    value={country}
                    onValueChange={setCountry}
                    options={[
                      { value: 'US', label: 'United States (US)' },
                      { value: 'IN', label: 'India (IN)' },
                      { value: 'GB', label: 'United Kingdom (GB)' },
                    ]}
                  />
                </div>
                <div className="sm:col-span-5">
                  <Input
                    label="City / Region"
                    placeholder="Filter by city (e.g., Boston, New Delhi, London)"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    leftIcon={<MapPin className="h-4 w-4 text-slate-400" />}
                  />
                </div>
                <div className="flex items-center gap-2 sm:col-span-3 sm:justify-end">
                  <Button
                    type="submit"
                    className="flex-1 sm:flex-initial"
                    isLoading={isLoading}
                    leftIcon={<Search className="h-4 w-4" />}
                  >
                    Search
                  </Button>
                  {hasActiveFilter && (
                    <Button
                      type="button"
                      variant="outline"
                      aria-label="Reset directory filters"
                      onClick={() => {
                        setCity('');
                        setCountry(defaultCountry);
                        void loadDirectory(defaultCountry, '', biomarkerFilter);
                      }}
                      leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    >
                      Reset
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2 xl:gap-8">
            {/* Specialist Directory */}
            <Card elevated>
              <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 border-b border-slate-100 pb-4">
                <div className="min-w-0 space-y-0.5">
                  <CardTitle as="h2" className="flex items-center gap-2 text-base">
                    <Stethoscope className="h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                    <span>Cardiology Specialists</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Synthetic clinical reviewers synced to region {country}.
                  </CardDescription>
                </div>
                <Badge variant="neutral" className="shrink-0 whitespace-nowrap font-mono tabular-clinical">
                  {doctors.length} listed
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                {isLoading ? (
                  <div className="space-y-3" aria-label="Loading specialists">
                    {[1, 2].map((n) => (
                      <div
                        key={n}
                        className="h-24 animate-pulse rounded-xl border border-slate-200/70 bg-slate-50"
                      />
                    ))}
                  </div>
                ) : doctors.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      No specialists matched current filters.
                    </p>
                    {city.trim() && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-3"
                        onClick={() => {
                          setCity('');
                          void loadDirectory(country, '', biomarkerFilter);
                        }}
                      >
                        Clear City Filter
                      </Button>
                    )}
                  </div>
                ) : (
                  doctors.map((doc) => (
                    <article
                      key={doc.id}
                      className="group rounded-xl border border-slate-200/90 bg-white p-4 transition-all duration-150 hover:border-sky-300/90 hover:shadow-sm"
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-sky-200/80 bg-sky-50 font-display text-xs font-bold text-sky-800"
                        >
                          {getDoctorInitials(doc.full_name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate font-display text-sm font-semibold text-slate-900">
                              {doc.full_name}
                            </p>
                            <Badge variant="verified" hideDefaultIcon className="shrink-0">
                              {doc.country_code}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-sky-700">
                            {doc.specialization}
                          </p>
                          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600">
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0 text-slate-400"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {doc.hospital_affiliation} • {doc.city}
                            </span>
                          </p>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Cardiac Facilities */}
            <Card elevated>
              <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 border-b border-slate-100 pb-4">
                <div className="min-w-0 space-y-0.5">
                  <CardTitle as="h2" className="flex items-center gap-2 text-base">
                    <Building2 className="h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                    <span>Cardiac Emergency Hospitals</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Accredited synthetic emergency facilities for region {country}.
                  </CardDescription>
                </div>
                <Badge variant="neutral" className="shrink-0 whitespace-nowrap font-mono tabular-clinical">
                  {hospitals.length} listed
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                {isLoading ? (
                  <div className="space-y-3" aria-label="Loading facilities">
                    {[1, 2].map((n) => (
                      <div
                        key={n}
                        className="h-24 animate-pulse rounded-xl border border-slate-200/70 bg-slate-50"
                      />
                    ))}
                  </div>
                ) : hospitals.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      No facilities matched current filters.
                    </p>
                  </div>
                ) : (
                  hospitals.map((hosp) => {
                    const copyKey = `hosp-${hosp.id}`;
                    const isCopied = copiedId === copyKey;
                    return (
                      <article
                        key={hosp.id}
                        className="rounded-xl border border-slate-200/90 bg-white p-4 transition-all duration-150 hover:border-sky-300/90 hover:shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <p className="font-display text-sm font-semibold text-slate-900">
                              {hosp.name}
                            </p>
                            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{hosp.accreditation}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopyPhone(copyKey, hosp.emergency_phone)}
                            title="Copy facility emergency helpline"
                            className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-100"
                          >
                            <Phone
                              className="h-3 w-3 shrink-0 text-crimson-600"
                              aria-hidden="true"
                            />
                            <span>{hosp.emergency_phone}</span>
                            {isCopied ? (
                              <Check
                                className="h-3 w-3 shrink-0 text-emerald-600"
                                aria-hidden="true"
                              />
                            ) : (
                              <Copy
                                className="h-3 w-3 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </div>
                        <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-slate-600">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                          <span>
                            {hosp.address}, {hosp.city} ({hosp.country_code})
                          </span>
                        </p>
                      </article>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'insurance' && (
        <div
          id="panel-insurance"
          role="tabpanel"
          aria-labelledby="tab-insurance"
          className="grid gap-6 md:grid-cols-2 xl:gap-8"
        >
          {insuranceList.length === 0 ? (
            <Card className="md:col-span-2">
              <CardContent className="p-8 text-center text-sm text-slate-500">
                No coverage guidance records loaded for {country}.
              </CardContent>
            </Card>
          ) : (
            insuranceList.map((policy) => (
              <Card key={`${policy.country_code}-${policy.regulatory_authority}`} elevated>
                <CardHeader className="border-b border-slate-100 pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle as="h2" className="text-base">
                      {policy.regulatory_authority}
                    </CardTitle>
                    <Badge variant="verified" hideDefaultIcon>
                      {policy.country_code}
                    </Badge>
                  </div>
                  <CardDescription>{policy.diagnostic_coverage_summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-5 text-xs">
                  <div>
                    <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Documentation Checklist
                    </p>
                    <ul className="space-y-2">
                      {policy.claims_checklist.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-slate-700">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-slate-600">Reference Helpline</span>
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {policy.authorized_helpline}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === 'education' && (
        <div
          id="panel-education"
          role="tabpanel"
          aria-labelledby="tab-education"
          className="space-y-5"
        >
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/85 bg-white px-4 py-3 shadow-sm">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Biomarker Scope:
            </span>
            {[
              { code: '', label: 'All Guides' },
              { code: 'trestbps', label: 'Blood Pressure (trestbps)' },
              { code: 'chol', label: 'Cholesterol (chol)' },
              { code: 'fbs', label: 'Fasting Glucose (fbs)' },
            ].map((chip) => {
              const selected = biomarkerFilter === chip.code;
              return (
                <button
                  key={chip.code || 'all'}
                  type="button"
                  onClick={() => setBiomarkerFilter(chip.code)}
                  className={cn(
                    'inline-flex min-h-[34px] items-center rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors',
                    selected
                      ? 'border-sky-600 bg-sky-700 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 md:grid-cols-2 xl:gap-8">
            {resources.length === 0 ? (
              <Card className="md:col-span-2">
                <CardContent className="p-8 text-center text-sm text-slate-500">
                  No educational resources found for the selected filter.
                </CardContent>
              </Card>
            ) : (
              resources.map((res) => (
                <Card key={res.id} elevated>
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <CardTitle as="h2" className="text-base">
                          {res.title}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          {res.guideline_source}
                        </CardDescription>
                      </div>
                      <Badge variant="neutral" className="shrink-0 font-mono">
                        {res.biomarker_code}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-5 text-xs">
                    <p className="text-sm leading-relaxed text-slate-700">{res.summary}</p>
                    <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
                      <div className="space-y-1 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                        <p className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                          <HeartHandshake
                            className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                          <span>Nutrition Note</span>
                        </p>
                        <p className="leading-relaxed text-slate-600">{res.diet_plan_summary}</p>
                      </div>
                      <div className="space-y-1 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                        <p className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                          <Activity
                            className="h-3.5 w-3.5 shrink-0 text-sky-600"
                            aria-hidden="true"
                          />
                          <span>Activity Context</span>
                        </p>
                        <p className="leading-relaxed text-slate-600">
                          {res.exercise_tips_summary} {res.lifestyle_guidance}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

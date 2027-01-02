import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  FileCheck2,
  Globe,
  HeartHandshake,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CopyStatusIcon,
  Input,
  SectionState,
  Select,
  SkeletonRows,
} from '@/components/ui';
import { apiFetch, ApiClientError } from '@/services/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { copyToClipboard } from '@/lib/clipboard';
import { slideTabIndicator } from '@/lib/motion';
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabIndicatorRef = useRef<HTMLSpanElement | null>(null);
  const tabMeasuredRef = useRef<boolean>(false);
  const [hasSliderGeometry, setHasSliderGeometry] = useState<boolean>(false);

  const [doctors, setDoctors] = useState<DoctorProfileDto[]>([]);
  const [hospitals, setHospitals] = useState<HospitalFacilityDto[]>([]);
  const [insuranceList, setInsuranceList] = useState<InsuranceGuidanceDto[]>([]);
  const [resources, setResources] = useState<EducationalResourceDto[]>([]);

  useEffect(() => {
    const syncTab = (immediateResize = false): (() => void) => {
      const listEl = tabListRef.current;
      const indicatorEl = tabIndicatorRef.current;
      if (!listEl || !indicatorEl) return () => undefined;
      const activeBtn = listEl.querySelector<HTMLElement>(`#tab-${activeTab}`);
      const measured = Boolean(activeBtn && activeBtn.offsetWidth > 0);
      setHasSliderGeometry(measured);
      const cancel = slideTabIndicator(indicatorEl, activeBtn, {
        includeY: true,
        immediate: immediateResize || !tabMeasuredRef.current,
      });
      if (measured) {
        tabMeasuredRef.current = true;
      }
      return cancel;
    };

    const cancel = syncTab();
    const onResize = () => {
      syncTab(true);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancel();
    };
  }, [activeTab, doctors.length, hospitals.length, insuranceList.length, resources.length]);

  useEffect(() => {
    setCountry(defaultCountry);
  }, [defaultCountry]);

  const loadDirectory = async (
    selectedCountry: string,
    cityQuery: string,
    biomarkerQuery: string
  ): Promise<void> => {
    setIsLoading(true);
    setLoadError(null);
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
    } catch (err) {
      setDoctors([]);
      setHospitals([]);
      setInsuranceList([]);
      setResources([]);
      setLoadError(
        err instanceof ApiClientError ? err.message : 'Unable to reach directory service.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDirectory(country, city, biomarkerFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country, biomarkerFilter]);

  const handleCopyPhone = async (key: string, phone: string): Promise<void> => {
    if (await copyToClipboard(phone)) {
      setCopiedId(key);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === key ? null : prev));
      }, 1800);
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
    <div className="space-y-8">
      {/* Compact Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-2">
          <h1 className="font-display text-display text-ink">
            Complete Care Hub &amp; Regional Directory
          </h1>
          <p className="max-w-2xl font-sans text-body text-muted">
            Curated synthetic specialists, emergency cardiac facilities, preventative coverage
            checklists, and biomarker literacy guides for region{' '}
            <span className="font-mono text-meta text-ink">{country}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">Demo Provider Registry</Badge>
          <Badge
            variant="verified"
            icon={<Globe className="h-4 w-4 shrink-0" aria-hidden="true" />}
          >
            Region: {country}
          </Badge>
        </div>
      </div>

      {/* WAI-ARIA Segmented Control Tab Bar with Sliding Indicator (220ms) */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-label="Care Hub Sections"
        className="relative inline-flex w-full flex-wrap gap-1 rounded-control border border-border bg-surface p-1 sm:w-auto"
      >
        <span
          ref={tabIndicatorRef}
          data-testid="directory-tab-indicator"
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-0 rounded-control bg-primary will-change-[transform,width]"
          style={{ opacity: 0 }}
        />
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
                'relative z-[1] inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-control px-4 py-2 font-sans text-label hx-press sm:flex-initial',
                isSelected
                  ? hasSliderGeometry
                    ? 'bg-transparent text-surface'
                    : 'bg-primary text-surface'
                  : 'bg-transparent text-muted hover:text-ink'
              )}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className={cn(
                  'rounded-control border px-2 py-1 font-mono text-meta tabular-clinical',
                  isSelected
                    ? 'border-surface bg-surface text-primary'
                    : 'border-border bg-canvas text-ink'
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
          className="space-y-8"
        >
          {/* Compact Single-Row Toolbar Filter */}
          <Card>
            <CardHeader
              icon={<SlidersHorizontal className="h-5 w-5" aria-hidden="true" />}
              title="Filter Providers & Hospitals"
              description="Narrow demonstration specialists and emergency cardiac centers by region or city."
              action={
                hasActiveFilter ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Reset directory filters"
                    onClick={() => {
                      setCity('');
                      setCountry(defaultCountry);
                      void loadDirectory(defaultCountry, '', biomarkerFilter);
                    }}
                    leftIcon={<RotateCcw className="h-4 w-4" />}
                  >
                    Reset
                  </Button>
                ) : undefined
              }
            />
            <CardContent className="pt-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadDirectory(country, city, biomarkerFilter);
                }}
                className="grid gap-4 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-4">
                  <Select
                    label="Region"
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
                    leftIcon={<MapPin className="h-4 w-4 text-muted" />}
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
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2 xl:gap-8">
            {/* Specialist Directory */}
            <Card>
              <CardHeader
                icon={<Stethoscope className="h-5 w-5" aria-hidden="true" />}
                title="Cardiology Specialists"
                description={`Synthetic clinical reviewers synced to region ${country}.`}
                action={
                  <Badge variant="neutral" className="shrink-0 whitespace-nowrap font-mono tabular-clinical">
                    {doctors.length} listed
                  </Badge>
                }
              />
              <CardContent className="space-y-4 pt-6">
                {isLoading ? (
                  <SkeletonRows rows={2} label="Loading specialists" />
                ) : loadError ? (
                  <SectionState
                    tone="warning"
                    icon={<AlertTriangle className="h-5 w-5" />}
                    title="Specialists unavailable"
                    reason={loadError}
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void loadDirectory(country, city, biomarkerFilter)}
                      >
                        Retry
                      </Button>
                    }
                  />
                ) : doctors.length === 0 ? (
                  <SectionState
                    icon={<Stethoscope className="h-5 w-5" />}
                    title={city.trim() ? 'No matching specialists' : 'No specialists listed'}
                    reason={
                      city.trim()
                        ? `No cardiology specialists matched "${city}" in region ${country}.`
                        : `No demonstration specialists are seeded for region ${country}.`
                    }
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setCity('');
                          void loadDirectory(country, '', biomarkerFilter);
                        }}
                      >
                        {city.trim() ? 'Clear City Filter' : 'Refresh directory'}
                      </Button>
                    }
                  />
                ) : (
                  doctors.map((doc) => (
                    <article
                      key={doc.id}
                      className="rounded-control border border-border bg-canvas p-4"
                    >
                      <div className="flex items-start gap-4">
                        <div
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-border bg-surface font-mono text-meta text-primary"
                        >
                          {getDoctorInitials(doc.full_name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate font-sans text-label text-ink">
                              {doc.full_name}
                            </p>
                            <Badge variant="verified" hideDefaultIcon className="shrink-0 font-mono">
                              {doc.country_code}
                            </Badge>
                          </div>
                          <p className="mt-1 font-sans text-meta text-primary">
                            {doc.specialization}
                          </p>
                          <p className="mt-2 flex min-w-0 items-start gap-2 font-sans text-meta text-muted">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                            <span className="min-w-0 break-words">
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
            <Card>
              <CardHeader
                icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
                title="Cardiac Emergency Hospitals"
                description={`Accredited synthetic emergency facilities for region ${country}.`}
                action={
                  <Badge variant="neutral" className="shrink-0 whitespace-nowrap font-mono tabular-clinical">
                    {hospitals.length} listed
                  </Badge>
                }
              />
              <CardContent className="space-y-4 pt-6">
                {isLoading ? (
                  <SkeletonRows rows={2} label="Loading facilities" />
                ) : loadError ? (
                  <SectionState
                    tone="warning"
                    icon={<AlertTriangle className="h-5 w-5" />}
                    title="Facilities unavailable"
                    reason={loadError}
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void loadDirectory(country, city, biomarkerFilter)}
                      >
                        Retry
                      </Button>
                    }
                  />
                ) : hospitals.length === 0 ? (
                  <SectionState
                    icon={<Building2 className="h-5 w-5" />}
                    title={city.trim() ? 'No matching hospitals' : 'No facilities listed'}
                    reason={
                      city.trim()
                        ? `No emergency cardiac facilities matched "${city}" in region ${country}.`
                        : `No demonstration facilities are seeded for region ${country}.`
                    }
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setCity('');
                          void loadDirectory(country, '', biomarkerFilter);
                        }}
                      >
                        {city.trim() ? 'Clear City Filter' : 'Refresh directory'}
                      </Button>
                    }
                  />
                ) : (
                  hospitals.map((hosp) => {
                    const copyKey = `hosp-${hosp.id}`;
                    const isCopied = copiedId === copyKey;
                    return (
                      <article
                        key={hosp.id}
                        className="rounded-control border border-border bg-canvas p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <p className="font-sans text-label text-ink">{hosp.name}</p>
                            <p className="inline-flex items-center gap-2 font-sans text-meta text-primary">
                              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{hosp.accreditation}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopyPhone(copyKey, hosp.emergency_phone)}
                            title={isCopied ? 'Helpline copied' : 'Copy facility emergency helpline'}
                            aria-label={
                              isCopied
                                ? `Copied ${hosp.emergency_phone}`
                                : `Copy ${hosp.emergency_phone}`
                            }
                            className="hx-press inline-flex min-h-[44px] items-center gap-2 rounded-control border border-warning-ink bg-warning-surface px-3 py-2 font-mono text-meta text-warning-ink hover:bg-surface active:scale-[0.98]"
                          >
                            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{hosp.emergency_phone}</span>
                            <CopyStatusIcon copied={isCopied} copiedClassName="text-warning-ink" />
                          </button>
                        </div>
                        <p className="mt-3 flex min-w-0 items-start gap-2 font-sans text-meta text-muted">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                          <span className="min-w-0 break-words">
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
          {isLoading ? (
            <div className="md:col-span-2">
              <SkeletonRows rows={2} label="Loading coverage guidance" />
            </div>
          ) : loadError ? (
            <Card className="md:col-span-2">
              <CardContent className="p-6">
                <SectionState
                  tone="warning"
                  icon={<AlertTriangle className="h-5 w-5" />}
                  title="Coverage guidance unavailable"
                  reason={loadError}
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void loadDirectory(country, city, biomarkerFilter)}
                    >
                      Retry
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          ) : insuranceList.length === 0 ? (
            <Card className="md:col-span-2">
              <CardContent className="p-6">
                <SectionState
                  icon={<FileCheck2 className="h-5 w-5" />}
                  title="No coverage records listed"
                  reason={`No preventative coverage records loaded for region ${country}.`}
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void loadDirectory(country, city, biomarkerFilter)}
                    >
                      Refresh directory
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          ) : (
            insuranceList.map((policy) => (
              <Card key={`${policy.country_code}-${policy.regulatory_authority}`}>
                <CardHeader
                  icon={<FileCheck2 className="h-5 w-5" aria-hidden="true" />}
                  title={policy.regulatory_authority}
                  description={policy.diagnostic_coverage_summary}
                  action={
                    <Badge variant="verified" hideDefaultIcon className="font-mono">
                      {policy.country_code}
                    </Badge>
                  }
                />
                <CardContent className="space-y-4 pt-6">
                  <div>
                    <p className="mb-3 font-sans text-meta uppercase tracking-wider text-muted">
                      Documentation Checklist
                    </p>
                    <ul className="space-y-2">
                      {policy.claims_checklist.map((item) => (
                        <li key={item} className="flex items-start gap-2 font-sans text-label text-ink">
                          <CheckCircle2
                            className="mt-1 h-4 w-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-control border border-border bg-canvas px-4 py-3">
                    <span className="font-sans text-meta text-muted">Reference Helpline</span>
                    <span className="font-mono text-meta text-ink">{policy.authorized_helpline}</span>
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
          className="space-y-6"
        >
          <div className="flex flex-wrap items-center gap-2 rounded-control border border-border bg-surface px-4 py-3">
            <span className="mr-2 font-sans text-meta uppercase tracking-wider text-muted">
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
                    'hx-press inline-flex min-h-[44px] items-center rounded-control border px-3 py-2 font-sans text-meta',
                    selected
                      ? 'border-primary bg-primary text-surface'
                      : 'border-border bg-canvas text-ink hover:bg-surface'
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 md:grid-cols-2 xl:gap-8">
            {isLoading ? (
              <div className="md:col-span-2">
                <SkeletonRows rows={2} label="Loading biomarker guides" />
              </div>
            ) : loadError ? (
              <Card className="md:col-span-2">
                <CardContent className="p-6">
                  <SectionState
                    tone="warning"
                    icon={<AlertTriangle className="h-5 w-5" />}
                    title="Biomarker guides unavailable"
                    reason={loadError}
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void loadDirectory(country, city, biomarkerFilter)}
                      >
                        Retry
                      </Button>
                    }
                  />
                </CardContent>
              </Card>
            ) : resources.length === 0 ? (
              <Card className="md:col-span-2">
                <CardContent className="p-6">
                  <SectionState
                    icon={<BookOpen className="h-5 w-5" />}
                    title={biomarkerFilter ? 'No matching biomarker guides' : 'No education guides listed'}
                    reason={
                      biomarkerFilter
                        ? `No educational guides matched biomarker "${biomarkerFilter}".`
                        : 'No biomarker literacy guides were loaded.'
                    }
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setBiomarkerFilter('')}
                      >
                        {biomarkerFilter ? 'Show all guides' : 'Refresh guides'}
                      </Button>
                    }
                  />
                </CardContent>
              </Card>
            ) : (
              resources.map((res) => (
                <Card key={res.id}>
                  <CardHeader
                    icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
                    title={res.title}
                    description={res.guideline_source}
                    action={
                      <Badge variant="neutral" className="shrink-0 font-mono">
                        {res.biomarker_code}
                      </Badge>
                    }
                  />
                  <CardContent className="space-y-4 pt-6">
                    <p className="font-sans text-body text-ink">{res.summary}</p>
                    <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                      <div className="space-y-2 rounded-control border border-border bg-canvas p-4">
                        <p className="inline-flex items-center gap-2 font-sans text-label text-ink">
                          <HeartHandshake
                            className="h-4 w-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>Nutrition Note</span>
                        </p>
                        <p className="font-sans text-label text-muted">{res.diet_plan_summary}</p>
                      </div>
                      <div className="space-y-2 rounded-control border border-border bg-canvas p-4">
                        <p className="inline-flex items-center gap-2 font-sans text-label text-ink">
                          <Activity className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          <span>Activity Context</span>
                        </p>
                        <p className="font-sans text-label text-muted">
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

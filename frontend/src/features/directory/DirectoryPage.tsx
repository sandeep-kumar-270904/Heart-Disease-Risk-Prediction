import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  FileCheck2,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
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

export const DirectoryPage: React.FC = () => {
  const defaultCountry = useAuthStore((s) => s.countryCode);
  const [activeTab, setActiveTab] = useState<DirectoryTab>('providers');
  const [country, setCountry] = useState<string>(defaultCountry);
  const [city, setCity] = useState<string>('');
  const [biomarkerFilter, setBiomarkerFilter] = useState<string>('');

  const [doctors, setDoctors] = useState<DoctorProfileDto[]>([]);
  const [hospitals, setHospitals] = useState<HospitalFacilityDto[]>([]);
  const [insuranceList, setInsuranceList] = useState<InsuranceGuidanceDto[]>([]);
  const [resources, setResources] = useState<EducationalResourceDto[]>([]);

  const loadDirectory = async (
    selectedCountry: string,
    cityQuery: string,
    biomarkerQuery: string
  ): Promise<void> => {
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
    }
  };

  useEffect(() => {
    void loadDirectory(country, '', biomarkerFilter);
  }, [country, biomarkerFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Complete Care Hub &amp; Regional Directory
          </h1>
          <p className="text-sm text-slate-600">
            Demonstration providers, emergency cardiac facilities, preventative coverage guidance,
            and biomarker education (DEC-004 synthetic data).
          </p>
        </div>
        <div
          role="note"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-crimson-200 bg-crimson-50/90 px-4 py-2 text-xs font-semibold text-crimson-700 shadow-sm"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-crimson-600" aria-hidden="true" />
          <span>Synthetic Demo ({country}) — Medical Emergency? Call Local EMS</span>
        </div>
      </div>

      <Alert
        severity="info"
        title="Synthetic Regional Care Hub"
        description="External commercial provider APIs are disabled. Directory, coverage, and educational entries come directly from verified synthetic seed records."
      />

      {/* Interactive Care Hub Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Care Hub Sections"
        className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-sm"
      >
        {[
          {
            id: 'providers' as const,
            label: `Providers & Hospitals (${doctors.length + hospitals.length})`,
            icon: <Stethoscope className="h-4 w-4" aria-hidden="true" />,
          },
          {
            id: 'insurance' as const,
            label: `Preventative Coverage (${insuranceList.length})`,
            icon: <FileCheck2 className="h-4 w-4" aria-hidden="true" />,
          },
          {
            id: 'education' as const,
            label: `Biomarker Education (${resources.length})`,
            icon: <BookOpen className="h-4 w-4" aria-hidden="true" />,
          },
        ].map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all',
                isSelected
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'providers' && (
        <>
          <Card elevated>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle as="h2">Filter Care Providers</CardTitle>
              <CardDescription>
                Filter cardiologists and emergency facilities by country adapter and city.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 pt-5 sm:grid-cols-3">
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
              <Input
                label="City / Region"
                placeholder="e.g., Boston, New Delhi, London"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <div className="flex items-end">
                <Button
                  className="w-full sm:w-auto"
                  onClick={() => void loadDirectory(country, city, biomarkerFilter)}
                  leftIcon={<Search className="h-4 w-4" />}
                >
                  Search Directory
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card elevated>
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle as="h2" className="flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-sky-600" aria-hidden="true" />
                  <span>Cardiology Specialists ({doctors.length})</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-5">
                {doctors.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                    No providers matched current filters.
                  </p>
                ) : (
                  doctors.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-all hover:border-sky-300 hover:bg-white hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-slate-900">{doc.full_name}</p>
                        <Badge variant="verified">{doc.country_code}</Badge>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-sky-800">
                        {doc.specialization}
                      </p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>
                          {doc.hospital_affiliation} • {doc.city}
                        </span>
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card elevated>
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle as="h2" className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-crimson-600" aria-hidden="true" />
                  <span>Cardiac Emergency Hospitals ({hospitals.length})</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-5">
                {hospitals.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
                    No facilities matched current filters.
                  </p>
                ) : (
                  hospitals.map((hosp) => (
                    <div
                      key={hosp.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-all hover:border-sky-300 hover:bg-white hover:shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="font-semibold text-slate-900">{hosp.name}</p>
                        <Badge
                          variant="elevated"
                          icon={<Phone className="h-3 w-3 shrink-0" aria-hidden="true" />}
                        >
                          Emergency: {hosp.emergency_phone}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-emerald-700">
                        {hosp.accreditation}
                      </p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-600">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>
                          {hosp.address}, {hosp.city} ({hosp.country_code})
                        </span>
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {activeTab === 'insurance' && (
        <div className="grid gap-5 md:grid-cols-2">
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
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle as="h2">{policy.regulatory_authority}</CardTitle>
                    <Badge variant="verified">{policy.country_code}</Badge>
                  </div>
                  <CardDescription>{policy.diagnostic_coverage_summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-5 text-xs">
                  <div>
                    <p className="mb-2 font-semibold uppercase tracking-wider text-slate-500">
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
                  <div className="rounded-lg bg-slate-50 p-3 font-mono text-slate-700 ring-1 ring-slate-200">
                    Reference Helpline: {policy.authorized_helpline}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === 'education' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Filter by Biomarker:
            </span>
            {[
              { code: '', label: 'All Guides' },
              { code: 'trestbps', label: 'Blood Pressure (trestbps)' },
              { code: 'chol', label: 'Cholesterol (chol)' },
              { code: 'fbs', label: 'Fasting Glucose (fbs)' },
            ].map((chip) => (
              <Button
                key={chip.code || 'all'}
                size="sm"
                variant={biomarkerFilter === chip.code ? 'primary' : 'outline'}
                onClick={() => setBiomarkerFilter(chip.code)}
              >
                {chip.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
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
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle as="h2">{res.title}</CardTitle>
                      <Badge variant="neutral">{res.biomarker_code}</Badge>
                    </div>
                    <CardDescription>{res.guideline_source}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-5 text-xs text-slate-700">
                    <p className="text-sm leading-relaxed text-slate-800">{res.summary}</p>
                    <div className="rounded-lg bg-emerald-50/70 p-3 ring-1 ring-emerald-200/70">
                      <p className="font-semibold text-emerald-900">Nutrition Note</p>
                      <p className="mt-0.5 text-emerald-800">{res.diet_plan_summary}</p>
                    </div>
                    <div className="rounded-lg bg-sky-50/70 p-3 ring-1 ring-sky-200/70">
                      <p className="font-semibold text-sky-900">Activity &amp; Lifestyle Context</p>
                      <p className="mt-0.5 text-sky-800">
                        {res.exercise_tips_summary} {res.lifestyle_guidance}
                      </p>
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

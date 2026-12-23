import React, { useEffect, useState } from 'react';
import { Building2, MapPin, Phone, Search, ShieldAlert, Stethoscope } from 'lucide-react';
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
import type { DoctorProfileDto, HospitalFacilityDto } from '@/types';

export const DirectoryPage: React.FC = () => {
  const defaultCountry = useAuthStore((s) => s.countryCode);
  const [country, setCountry] = useState<string>(defaultCountry);
  const [city, setCity] = useState<string>('');
  const [doctors, setDoctors] = useState<DoctorProfileDto[]>([]);
  const [hospitals, setHospitals] = useState<HospitalFacilityDto[]>([]);

  const loadDirectory = async (selectedCountry: string, cityQuery: string): Promise<void> => {
    const params = new URLSearchParams();
    if (selectedCountry) params.set('country_code', selectedCountry);
    if (cityQuery.trim()) params.set('city', cityQuery.trim());
    try {
      const [docs, hosps] = await Promise.all([
        apiFetch<DoctorProfileDto[]>(`/directory/doctors?${params.toString()}`),
        apiFetch<HospitalFacilityDto[]>(`/directory/hospitals?${params.toString()}`),
      ]);
      setDoctors(Array.isArray(docs) ? docs : []);
      setHospitals(Array.isArray(hosps) ? hosps : []);
    } catch {
      setDoctors([]);
      setHospitals([]);
    }
  };

  useEffect(() => {
    void loadDirectory(country, '');
  }, [country]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Localized Healthcare Directory &amp; Care Reference
          </h1>
          <p className="text-sm text-slate-600">
            Demonstration directory profiles aligned with DEC-004 (synthetic seed records only).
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
        title="Synthetic Regional Directory"
        description="External commercial provider APIs are disabled. Results reflect verified synthetic seed entries."
      />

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
              onClick={() => void loadDirectory(country, city)}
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
                  <p className="mt-0.5 text-xs font-medium text-sky-800">{doc.specialization}</p>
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
                    <Badge variant="elevated" icon={<Phone className="h-3 w-3 shrink-0" aria-hidden="true" />}>
                      Emergency: {hosp.emergency_phone}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-emerald-700">{hosp.accreditation}</p>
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
    </div>
  );
};

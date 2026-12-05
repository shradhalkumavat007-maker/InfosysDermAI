import { useState, useEffect, type FormEvent } from 'react';
import {
  Calendar,
  Clock,
  Stethoscope,
  Video,
  Building,
  CheckCircle2,
  Search,
  Plus,
  AlertCircle,
  X,
  Phone,
  Mail,
  Star,
  Award
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { useMockAuth } from '@/hooks/useMockAuth';
import {
  fetchDoctors,
  fetchAppointments,
  bookAppointment,
  type BookAppointmentPayload,
} from '@/services/api';
import type { DoctorProfile, Appointment } from '@/types';

export function AppointmentsPage() {
  const { user } = useMockAuth();
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchDoctor, setSearchDoctor] = useState('');
  const [bookingDoctor, setBookingDoctor] = useState<DoctorProfile | null>(null);

  // Booking Form State
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [selectedSlot, setSelectedSlot] = useState('10:30 AM');
  const [symptoms, setSymptoms] = useState('');
  const [mode, setMode] = useState('Tele-Derm Video Consultation');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [bookingError, setBookingError] = useState('');

  const loadData = async () => {
    try {
      const [docs, apts] = await Promise.all([
        fetchDoctors().catch(() => []),
        fetchAppointments(user?.role === 'patient' ? { patient_id: user.id } : undefined).catch(() => []),
      ]);
      setDoctors(docs);
      setAppointments(apts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id, user?.role]);

  const handleOpenBooking = (doc: DoctorProfile) => {
    setBookingDoctor(doc);
    setSelectedSlot(doc.available_slots[0] || '10:00 AM');
    setBookingSuccess('');
    setBookingError('');
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!bookingDoctor || !user) return;
    if (!symptoms.trim()) {
      setBookingError('Please briefly describe your skin symptoms or lesion concern.');
      return;
    }

    setBookingLoading(true);
    setBookingError('');

    const payload: BookAppointmentPayload = {
      patient_id: user.id,
      patient_name: user.name,
      patient_age: user.age || 32,
      patient_gender: user.gender || 'Not specified',
      patient_contact: user.contact || '+1 (555) 234-5678',
      doctor_id: bookingDoctor.id,
      doctor_name: bookingDoctor.name,
      appointment_date: selectedDate,
      appointment_time_slot: selectedSlot,
      symptoms_description: symptoms,
      preferred_mode: mode,
    };

    try {
      await bookAppointment(payload);
      setBookingSuccess(`Appointment successfully booked with ${bookingDoctor.name} on ${selectedDate} at ${selectedSlot}!`);
      await loadData();
      setTimeout(() => {
        setBookingDoctor(null);
        setSymptoms('');
      }, 1800);
    } catch (err: unknown) {
      setBookingError(err instanceof Error ? err.message : 'Booking failed.');
    } finally {
      setBookingLoading(false);
    }
  };

  const filteredDoctors = doctors.filter(
    (d) =>
      d.name.toLowerCase().includes(searchDoctor.toLowerCase()) ||
      d.specialty.toLowerCase().includes(searchDoctor.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dermatology Appointments & Doctor Directory"
        description="Schedule a certified tele-dermatology video consultation or in-clinic lesion check with an accredited specialist."
      />

      {/* Doctor Directory Section */}
      <div>
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-navy-900">Available Board-Certified Dermatologists</h3>
            <p className="text-xs text-cool-500">Select a specialist below to book a convenient consultation slot</p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cool-400" />
            <input
              type="text"
              placeholder="Search by specialty or doctor..."
              value={searchDoctor}
              onChange={(e) => setSearchDoctor(e.target.value)}
              className="input py-1.5 pl-8 text-xs sm:w-64"
            />
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {filteredDoctors.map((doc) => (
            <Card key={doc.id} className="flex flex-col justify-between hover:shadow-md transition">
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-sm font-bold text-primary-800 shadow-xs">
                      {doc.avatar_initials}
                    </div>
                    <div>
                      <h4 className="font-bold text-navy-900">{doc.name}</h4>
                      <p className="text-xs font-medium text-primary-700">{doc.specialty}</p>
                    </div>
                  </div>
                  <span className="flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 border border-amber-200">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> {doc.rating}
                  </span>
                </div>

                <p className="mt-3 text-xs text-cool-600 line-clamp-2">{doc.bio}</p>

                <div className="mt-4 space-y-1.5 border-t border-cool-100 pt-3 text-xs text-cool-500">
                  <div className="flex items-center justify-between">
                    <span>Experience:</span>
                    <strong className="text-navy-900">{doc.experience_years} years</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Tele-Derm Fee:</span>
                    <strong className="text-mint-700">{doc.consultation_fee}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Available:</span>
                    <span className="text-navy-800">{doc.available_days.slice(0, 3).join(', ')}</span>
                  </div>
                </div>

                <div className="mt-3">
                  <p className="text-[11px] font-semibold text-cool-400 uppercase tracking-wider">Slots</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {doc.available_slots.map((slot) => (
                      <span key={slot} className="rounded bg-cool-100 px-2 py-0.5 text-[11px] font-medium text-cool-700">
                        {slot}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-cool-100 bg-cool-50/50 p-4">
                <button
                  onClick={() => handleOpenBooking(doc)}
                  className="btn-primary w-full justify-center text-xs py-2"
                >
                  <Calendar className="h-3.5 w-3.5" /> Book Consultation
                </button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Booked Appointments Section */}
      <Card>
        <CardHeader
          title={user?.role === 'clinician' ? 'Clinic Consultation Log' : 'My Scheduled Consultations'}
          subtitle="Real-time appointment records and doctor notes"
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cool-50 text-cool-500">
              <tr>
                <th className="px-4 py-3 font-medium">ID</th>
                <th className="px-4 py-3 font-medium">{user?.role === 'clinician' ? 'Patient' : 'Specialist'}</th>
                <th className="px-4 py-3 font-medium">Date & Time</th>
                <th className="px-4 py-3 font-medium">Consultation Type</th>
                <th className="px-4 py-3 font-medium">Symptoms / Reason</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Clinical Notes & Follow-up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cool-200">
              {appointments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-cool-400">
                    No appointments booked yet. Choose a doctor above to reserve your slot!
                  </td>
                </tr>
              ) : (
                appointments.map((a) => (
                  <tr key={a.id} className="hover:bg-cool-50/70 transition">
                    <td className="px-4 py-3 font-mono font-medium text-navy-900">{a.id}</td>
                    <td className="px-4 py-3 font-semibold text-navy-900">
                      {user?.role === 'clinician' ? a.patient_name : a.doctor_name}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-medium text-navy-800">{a.appointment_date}</p>
                      <p className="text-[11px] text-cool-500">{a.appointment_time_slot}</p>
                    </td>
                    <td className="px-4 py-3 text-cool-600">{a.preferred_mode}</td>
                    <td className="px-4 py-3 max-w-xs truncate text-cool-700" title={a.symptoms_description}>
                      {a.symptoms_description}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={a.status === 'completed' ? 'success' : a.status === 'confirmed' ? 'primary' : 'warning'}>
                        {a.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      {a.doctor_notes ? (
                        <div className="rounded bg-mint-50 p-2 text-[11px] text-mint-900 border border-mint-200">
                          <p className="font-semibold">{a.doctor_notes}</p>
                          {a.follow_up_recommended && (
                            <p className="text-mint-700 font-medium">Next check: {a.follow_up_recommended}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-cool-400 italic">Pending doctor visit</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Booking Modal */}
      {bookingDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-cool-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-cool-200 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-800 font-bold">
                  {bookingDoctor.avatar_initials}
                </div>
                <div>
                  <h3 className="text-base font-bold text-navy-900">Book with {bookingDoctor.name}</h3>
                  <p className="text-xs text-cool-500">{bookingDoctor.specialty} · {bookingDoctor.consultation_fee}</p>
                </div>
              </div>
              <button
                onClick={() => setBookingDoctor(null)}
                className="text-cool-400 hover:text-navy-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4 text-xs">
              {/* Patient info */}
              <div className="rounded-lg bg-cool-50 p-3 border border-cool-200">
                <p className="font-semibold text-navy-900">Patient: {user?.name}</p>
                <p className="text-cool-500">{user?.age || 32} yrs · {user?.gender || 'Patient'} · Contact: {user?.contact || '+1 (555) 234-5678'}</p>
              </div>

              {/* Date & Mode */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label text-xs">Consultation Date *</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="input text-xs"
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>

                <div>
                  <label className="label text-xs">Consultation Mode *</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                    className="input text-xs"
                  >
                    <option value="Tele-Derm Video Consultation">Tele-Derm Video Consultation</option>
                    <option value="In-Clinic Visit">In-Clinic Dermatological Check</option>
                  </select>
                </div>
              </div>

              {/* Time Slots */}
              <div>
                <label className="label text-xs">Select Available Time Slot *</label>
                <div className="flex flex-wrap gap-2">
                  {bookingDoctor.available_slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition ${
                        selectedSlot === slot
                          ? 'border-primary-600 bg-primary-600 text-white shadow-xs'
                          : 'border-cool-200 bg-white text-navy-800 hover:border-primary-300'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* Symptoms */}
              <div>
                <label className="label text-xs">Reason for Visit & Lesion Symptoms *</label>
                <textarea
                  rows={3}
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="Describe the lesion location (e.g. left shoulder), duration, changes in size/color, itching, or previous biopsy history..."
                  className="input text-xs"
                  required
                />
              </div>

              {bookingError && (
                <div className="rounded-lg bg-red-50 p-2.5 text-red-700 border border-red-200">
                  {bookingError}
                </div>
              )}

              {bookingSuccess && (
                <div className="rounded-lg bg-mint-50 p-2.5 text-mint-800 border border-mint-200 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-mint-600 shrink-0" />
                  <span>{bookingSuccess}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-cool-200">
                <button
                  type="button"
                  onClick={() => setBookingDoctor(null)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="btn-primary text-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {bookingLoading ? 'Reserving Slot...' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MedicalDisclaimer />
    </div>
  );
}


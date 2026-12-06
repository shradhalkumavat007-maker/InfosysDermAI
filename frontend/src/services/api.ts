/**
 * DermAI Frontend API Client
 * Connects frontend to the FastAPI backend API with comprehensive error handling and real authentication.
 */

import type {
  DoctorProfile,
  Appointment,
  SkinAnalysisRecord,
  ClinicalReport,
  DiseaseInfo,
  Notification,
  AdminStats,
  UserProfile,
  UserRole,
  PredictionResult,
  HeatmapData,
} from '@/types';

const RAW_API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1').trim();
const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '') || '/api/v1';

export const AUTH_TOKEN_KEY = 'dermai.auth.token';

let memoryAuthToken: string | null = null;

function sanitizeToken(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return null;
  return trimmed;
}

function safeStorageGet(store: Storage | undefined, key: string): string | null {
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(store: Storage | undefined, key: string, value: string): boolean {
  if (!store) return false;
  try {
    store.setItem(key, value);
    return store.getItem(key) === value;
  } catch {
    return false;
  }
}

function safeStorageRemove(store: Storage | undefined, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // Ignore storage access errors in restricted mobile WebViews or private browsing
  }
}

export function getAuthToken(): string | null {
  const fromMemory = sanitizeToken(memoryAuthToken);
  if (fromMemory) return fromMemory;

  if (typeof window === 'undefined') return null;

  const fromLocal = sanitizeToken(safeStorageGet(window.localStorage, AUTH_TOKEN_KEY));
  if (fromLocal) {
    memoryAuthToken = fromLocal;
    return fromLocal;
  }

  const fromSession = sanitizeToken(safeStorageGet(window.sessionStorage, AUTH_TOKEN_KEY));
  if (fromSession) {
    memoryAuthToken = fromSession;
    return fromSession;
  }

  return null;
}

export function setAuthToken(token: string | null, persist = true): void {
  const cleaned = sanitizeToken(token);
  memoryAuthToken = cleaned;

  if (typeof window === 'undefined') return;

  safeStorageRemove(window.localStorage, AUTH_TOKEN_KEY);
  safeStorageRemove(window.sessionStorage, AUTH_TOKEN_KEY);

  if (cleaned) {
    if (persist) {
      // Persist to localStorage and mirror to sessionStorage so mobile tab reloads
      // or camera app switches never lose the session token even if one store is restricted.
      safeStorageSet(window.localStorage, AUTH_TOKEN_KEY, cleaned);
      safeStorageSet(window.sessionStorage, AUTH_TOKEN_KEY, cleaned);
    } else {
      safeStorageSet(window.sessionStorage, AUTH_TOKEN_KEY, cleaned);
    }
  }
}

export function getAuthHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export function getMultipartAuthHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Robustly parses backend error responses, unpacking FastAPI 422 arrays and nested messages
 * so the UI never displays "[object Object]".
 */
export function formatApiError(errorData: any, fallback = 'Operation failed. Please try again.'): string {
  if (!errorData) return fallback;
  if (typeof errorData === 'string') return errorData;
  if (typeof errorData.detail === 'string') return errorData.detail;
  if (typeof errorData.message === 'string') return errorData.message;

  // Handle FastAPI 422 Unprocessable Entity error arrays:
  if (Array.isArray(errorData.detail)) {
    const messages = errorData.detail.map((item: any) => {
      const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : '';
      const cleanField = field && field !== 'body' ? `${field.charAt(0).toUpperCase() + field.slice(1).replace(/_/g, ' ')}: ` : '';
      let msg = item.msg || 'Invalid value provided';
      if (typeof msg === 'string' && msg.startsWith('Value error, ')) {
        msg = msg.replace('Value error, ', '');
      }
      return `${cleanField}${msg}`;
    });
    return messages.filter(Boolean).join('. ') || fallback;
  }

  if (errorData.detail && typeof errorData.detail === 'object') {
    return Object.values(errorData.detail).map(String).join(', ') || fallback;
  }

  return fallback;
}

export interface HealthCheckResponse {
  status: string;
  app: string;
  version: string;
  message: string;
}

export interface ImageMetadata {
  filename: string;
  content_type: string;
  width: number;
  height: number;
  size_bytes: number;
}

export interface QualityMetrics {
  blur_score: number;
  is_blurry: boolean;
  brightness_score: number;
  brightness_status: 'too_dark' | 'optimal' | 'overexposed' | string;
  contrast_score: number;
  clarity_status: 'poor' | 'acceptable' | 'sharp' | string;
  overall_quality: 'pass' | 'warning' | 'fail' | string;
  recommendations: string[];
}

export interface PreprocessingDetails {
  target_size: number[];
  color_space: string;
  normalized: boolean;
}

export interface ImageAnalysisResponse {
  success: boolean;
  message: string;
  metadata: ImageMetadata;
  quality: QualityMetrics;
  preprocessing: PreprocessingDetails;
  preview_base64?: string;
}

export interface DiseasePredictionResponse {
  success: boolean;
  message: string;
  metadata: ImageMetadata;
  quality: QualityMetrics;
  prediction: PredictionResult;
  heatmap?: HeatmapData | null;
  preview_base64?: string;
  analysis_id?: string;
}

export interface DirectLoginPayload {
  name: string;
  age: number;
  email: string;
  password: string;
  role: UserRole;
}

/**
 * 1. Health check
 */
export async function checkBackendHealth(): Promise<HealthCheckResponse> {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error(`Health check failed with status: ${response.status}`);
  }
  return response.json();
}

/**
 * 2. Auth: Direct 3-Role Login (Patient / Doctor / Admin)
 */
export async function loginUser(
  payload: DirectLoginPayload,
  rememberMe = true
): Promise<{ success: boolean; user: UserProfile; message: string; token?: string }> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: payload.name.trim(),
      age: Number(payload.age),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      role: payload.role,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Sign in failed.' }));
    throw new Error(formatApiError(errorData, 'Sign in failed. Please check your Name, Age, Email, and Password.'));
  }
  const data = await response.json();
  if (!data?.token) {
    throw new Error('Sign in succeeded, but no session token was returned by the server.');
  }
  setAuthToken(data.token, rememberMe);
  return data;
}

export async function fetchCurrentUserProfile(): Promise<UserProfile> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Session expired.' }));
    throw new Error(formatApiError(err, 'Session expired. Please sign in again.'));
  }
  return response.json();
}

export async function fetchUsers(role?: string): Promise<UserProfile[]> {
  const url = role ? `${API_BASE_URL}/auth/users?role=${encodeURIComponent(role)}` : `${API_BASE_URL}/auth/users`;
  const response = await fetch(url, { headers: getAuthHeaders() });
  if (!response.ok) throw new Error('Failed to fetch user directory.');
  return response.json();
}

/**
 * 3. Doctors Directory
 */
export async function fetchDoctors(): Promise<DoctorProfile[]> {
  const response = await fetch(`${API_BASE_URL}/doctors`);
  if (!response.ok) throw new Error('Failed to load doctors list.');
  return response.json();
}

export async function fetchDoctorById(doctorId: string): Promise<DoctorProfile> {
  const response = await fetch(`${API_BASE_URL}/doctors/${encodeURIComponent(doctorId)}`);
  if (!response.ok) throw new Error('Failed to load doctor details.');
  return response.json();
}

/**
 * 4. Appointments
 */
export interface BookAppointmentPayload {
  patient_id: string;
  patient_name: string;
  patient_age: number;
  patient_gender: string;
  patient_contact: string;
  doctor_id: string;
  doctor_name: string;
  appointment_date: string;
  appointment_time_slot: string;
  symptoms_description: string;
  preferred_mode?: string;
}

export async function bookAppointment(payload: BookAppointmentPayload): Promise<Appointment> {
  const response = await fetch(`${API_BASE_URL}/appointments`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Booking failed.' }));
    throw new Error(formatApiError(err, 'Appointment booking failed.'));
  }
  return response.json();
}

export async function fetchAppointments(filters?: { patient_id?: string; doctor_id?: string; status?: string }): Promise<Appointment[]> {
  const params = new URLSearchParams();
  if (filters?.patient_id) params.append('patient_id', filters.patient_id);
  if (filters?.doctor_id) params.append('doctor_id', filters.doctor_id);
  if (filters?.status) params.append('status', filters.status);

  const response = await fetch(`${API_BASE_URL}/appointments?${params.toString()}`, { headers: getAuthHeaders() });
  if (!response.ok) throw new Error('Failed to load appointments.');
  return response.json();
}

export async function updateAppointmentNotes(
  aptId: string,
  doctorNotes: string,
  followUpRecommended?: string,
  status = 'completed'
): Promise<Appointment> {
  const response = await fetch(`${API_BASE_URL}/appointments/${encodeURIComponent(aptId)}/notes`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      doctor_notes: doctorNotes,
      follow_up_recommended: followUpRecommended,
      status,
    }),
  });
  if (!response.ok) throw new Error('Failed to save consultation notes.');
  return response.json();
}

/**
 * 5. Disease Guide & Safe Care
 */
export async function fetchDiseaseCatalog(search?: string, category?: string): Promise<DiseaseInfo[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (category && category !== 'all') params.append('category', category);

  const response = await fetch(`${API_BASE_URL}/disease-info?${params.toString()}`);
  if (!response.ok) throw new Error('Failed to load disease guide catalog.');
  return response.json();
}

/**
 * 6. AI Skin Analysis & Disease Prediction
 */
export async function analyzeSkinImage(file: File): Promise<ImageAnalysisResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/images/analyze`, {
    method: 'POST',
    headers: getMultipartAuthHeaders(),
    body: formData,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Analysis failed.' }));
    throw new Error(formatApiError(err, 'Image quality assessment failed.'));
  }
  return response.json();
}

export async function predictSkinCondition(
  file: File,
  patientId?: string,
  patientName?: string,
  bodyLocation = 'Skin Lesion'
): Promise<DiseasePredictionResponse> {
  const token = getAuthToken();
  if (!token) {
    throw new Error('Authentication required. Your session token is missing — please sign in again.');
  }

  const formData = new FormData();
  formData.append('file', file);

  const params = new URLSearchParams();
  if (patientId) params.append('patient_id', patientId);
  if (patientName) params.append('patient_name', patientName);
  if (bodyLocation) params.append('body_location', bodyLocation);

  const url = `${API_BASE_URL}/images/predict?${params.toString()}`;
  const headers = new Headers(getMultipartAuthHeaders());
  headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'AI prediction failed.' }));
    throw new Error(formatApiError(err, 'AI skin lesion prediction failed.'));
  }
  return response.json();
}

export async function fetchPatientAnalyses(patientId?: string): Promise<SkinAnalysisRecord[]> {
  const url = patientId ? `${API_BASE_URL}/analyses?patient_id=${encodeURIComponent(patientId)}` : `${API_BASE_URL}/analyses`;
  const response = await fetch(url, { headers: getAuthHeaders() });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Failed to load analyses.' }));
    throw new Error(formatApiError(err, 'Failed to load analyses.'));
  }
  return response.json();
}

export async function fetchAnalysisById(analysisId: string): Promise<SkinAnalysisRecord> {
  const response = await fetch(`${API_BASE_URL}/analyses/${encodeURIComponent(analysisId)}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Failed to load analysis record.' }));
    throw new Error(formatApiError(err, 'Failed to load analysis record.'));
  }
  return response.json();
}

export async function generateAnalysisHeatmap(analysisId: string): Promise<HeatmapData> {
  const response = await fetch(`${API_BASE_URL}/analyses/${encodeURIComponent(analysisId)}/heatmap`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Heatmap generation request failed.' }));
    throw new Error(formatApiError(err, 'Heatmap generation request failed.'));
  }
  return response.json();
}

/**
 * 7. Reports & Downloadable PDF
 */
export async function fetchReports(patientId?: string): Promise<ClinicalReport[]> {
  const url = patientId ? `${API_BASE_URL}/reports?patient_id=${encodeURIComponent(patientId)}` : `${API_BASE_URL}/reports`;
  const response = await fetch(url, { headers: getAuthHeaders() });
  if (!response.ok) throw new Error('Failed to load reports.');
  return response.json();
}

export async function fetchReportById(reportId: string): Promise<ClinicalReport> {
  const response = await fetch(`${API_BASE_URL}/reports/${encodeURIComponent(reportId)}`, { headers: getAuthHeaders() });
  if (!response.ok) throw new Error('Failed to load report detail.');
  return response.json();
}

export function getReportPdfUrl(reportId: string): string {
  return `${API_BASE_URL}/reports/${encodeURIComponent(reportId)}/pdf`;
}

export async function downloadReportPdf(reportId: string, filename?: string): Promise<void> {
  const response = await fetch(getReportPdfUrl(reportId), {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to download report PDF (Status: ${response.status})`);
  }
  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename || `DermAI_Report_${reportId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

/**
 * 8. Notifications
 */
export async function fetchNotifications(userId?: string, role?: string): Promise<Notification[]> {
  const params = new URLSearchParams();
  if (userId) params.append('user_id', userId);
  if (role) params.append('role', role);

  const response = await fetch(`${API_BASE_URL}/notifications?${params.toString()}`, { headers: getAuthHeaders() });
  if (!response.ok) throw new Error('Failed to load notifications.');
  return response.json();
}

export async function markNotificationAsRead(notifId: string): Promise<void> {
  await fetch(`${API_BASE_URL}/notifications/${encodeURIComponent(notifId)}/read`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  });
}

/**
 * 9. Admin Stats
 */
export async function fetchAdminStats(): Promise<AdminStats> {
  const response = await fetch(`${API_BASE_URL}/admin/stats`, { headers: getAuthHeaders() });
  if (!response.ok) throw new Error('Failed to load admin stats.');
  return response.json();
}

export { API_BASE_URL };

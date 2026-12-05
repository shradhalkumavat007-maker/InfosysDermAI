export type UserRole =
  | 'patient'
  | 'clinician'
  | 'researcher'
  | 'ml_engineer'
  | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  status?: string;
  email_verified?: boolean;
  dob?: string;
  age?: number;
  gender?: string;
  contact?: string;
  mobile?: string;
  medical_history?: string;
  allergies?: string;
  sun_sensitivity?: string;
  specialty?: string;
  medical_registration_number?: string;
  qualification?: string;
  experience_years?: number;
  created_at?: string;
}

export interface DemoUser extends UserProfile { }

export interface DoctorProfile {
  id: string;
  name: string;
  email?: string;
  role: string;
  status?: string;
  specialty: string;
  qualifications: string;
  experience_years: number;
  rating: number;
  consultation_fee: string;
  bio: string;
  avatar_initials: string;
  available_days: string[];
  available_slots: string[];
  medical_registration_number?: string;
  mobile?: string;
  admin_notes?: string;
}

export interface Appointment {
  id: string;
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
  preferred_mode: string;
  status: 'confirmed' | 'pending' | 'completed' | 'cancelled';
  doctor_notes?: string;
  follow_up_recommended?: string;
  created_at?: string;
  updated_at?: string;
}

export interface AbcdCriterion {
  score?: number;
  estimated_mm?: number;
  status: string;
  description: string;
}

export interface HeatmapData {
  available: boolean;
  status: string;
  model_type: string;
  method?: string | null;
  target_layer?: string | null;
  target_class_index?: number | null;
  target_class_name?: string | null;
  reason?: string | null;
  original_base64?: string | null;
  heatmap_base64?: string | null;
  overlay_base64?: string | null;
  generated_at?: string | null;
}

export interface PredictionResult {
  predicted_class: string;
  confidence: number;
  confidence_percentage: string;
  risk_level: 'low' | 'moderate' | 'high';
  is_demonstration: boolean;
  execution_mode: string;
  model_version: string;
  recommendation: string;
  medical_disclaimer: string;
  summary?: string;
  abcd_breakdown?: {
    asymmetry: AbcdCriterion;
    border: AbcdCriterion;
    color: AbcdCriterion;
    diameter: AbcdCriterion;
  };
  heatmap?: HeatmapData | null;
}

export interface SkinAnalysisRecord {
  id: string;
  patient_id: string;
  patient_name: string;
  body_location?: string;
  image_filename: string;
  image_preview_base64?: string;
  artifact_paths?: Record<string, string>;
  quality_metrics: {
    blur_score: number;
    is_blurry: boolean;
    brightness_score: number;
    brightness_status: string;
    contrast_score: number;
    clarity_status: string;
    overall_quality: string;
    recommendations: string[];
  };
  prediction: PredictionResult;
  heatmap?: HeatmapData | null;
  created_at: string;
}

export interface ClinicalReport {
  id: string;
  analysis_id?: string;
  patient_id?: string;
  patient_name: string;
  body_location?: string;
  primary_diagnosis: string;
  confidence: number;
  risk_level: string;
  status: string;
  clinician_notes?: string;
  summary?: string;
  created_at?: string;
  generated_at?: string;
}

export interface DiseaseInfo {
  id: string;
  name: string;
  category: string;
  risk_level: string;
  overview: string;
  symptoms: string[];
  risk_factors: string[];
  safe_precautions: string[];
  when_to_see_doctor: string[];
  medical_disclaimer: string;
}

export interface NavLinkItem {
  label: string;
  to: string;
  icon: string;
  roles: UserRole[];
  description?: string;
  badge?: string;
}

export interface Notification {
  id: string;
  user_id?: string;
  role?: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface AdminStats {
  total_users: number;
  total_patients: number;
  total_doctors: number;
  total_appointments: number;
  completed_appointments: number;
  pending_appointments: number;
  total_analyses: number;
  total_reports: number;
  system_status: string;
  database_backend: string;
  server_time: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  patient: 'Patient',
  clinician: 'Dermatologist',
  researcher: 'Researcher',
  ml_engineer: 'ML Engineer',
  admin: 'Administrator',
};

export const ROLE_BADGE_CLASSES: Record<UserRole, string> = {
  patient: 'bg-primary-100 text-primary-800',
  clinician: 'bg-mint-100 text-mint-800',
  researcher: 'bg-sky-100 text-sky-800',
  ml_engineer: 'bg-violet-100 text-violet-800',
  admin: 'bg-amber-100 text-amber-800',
};

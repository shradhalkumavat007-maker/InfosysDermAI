import type { NavLinkItem, UserRole } from '@/types';

/**
 * Central navigation configuration.
 * Each item lists the roles permitted to see it.
 * The sidebar renders only items the current user's role allows.
 */
export const NAV_LINKS: NavLinkItem[] = [
  {
    label: 'Dashboard',
    to: '/dashboard',
    icon: 'LayoutDashboard',
    roles: ['patient', 'clinician', 'researcher', 'ml_engineer', 'admin'],
  },
  {
    label: 'AI Skin Analysis',
    to: '/upload',
    icon: 'ScanLine',
    roles: ['patient', 'clinician', 'researcher'],
    description: 'Upload lesion photo for CV quality & AI prediction',
  },
  {
    label: 'Doctor Appointments',
    to: '/appointments',
    icon: 'Calendar',
    roles: ['patient', 'clinician', 'admin'],
    description: 'Book or manage specialist consultation slots',
  },
  {
    label: 'Disease Guide',
    to: '/disease-info',
    icon: 'BookOpen',
    roles: ['patient', 'clinician', 'researcher', 'ml_engineer', 'admin'],
    description: 'Symptoms, precautions & safe non-prescriptive care',
  },
  {
    label: 'Scan History & Compare',
    to: '/history',
    icon: 'History',
    roles: ['patient', 'clinician', 'researcher'],
    description: 'Past predictions & side-by-side evolution comparisons',
  },
  {
    label: 'Medical Reports',
    to: '/reports',
    icon: 'FileText',
    roles: ['patient', 'clinician', 'researcher'],
    description: 'Downloadable clinical PDF reports & findings',
  },
  {
    label: 'Doctor Review Queue',
    to: '/clinician',
    icon: 'Stethoscope',
    roles: ['clinician'],
    description: 'Patient queue, consultation notes & follow-up',
  },
  {
    label: 'Administration',
    to: '/admin',
    icon: 'ShieldCheck',
    roles: ['admin'],
    description: 'Patient, doctor & appointment roster',
  },
  {
    label: 'Research Center',
    to: '/research',
    icon: 'FlaskConical',
    roles: ['researcher'],
    description: 'Dataset & aggregate dermoscopy statistics',
  },
  {
    label: 'ML Model Registry',
    to: '/ml-dashboard',
    icon: 'Cpu',
    roles: ['ml_engineer'],
    description: 'Evaluation metrics, weights & validation runs',
  },
  {
    label: 'Notifications',
    to: '/notifications',
    icon: 'Bell',
    roles: ['patient', 'clinician', 'researcher', 'ml_engineer', 'admin'],
  },
  {
    label: 'Settings & Profile',
    to: '/settings',
    icon: 'Settings',
    roles: ['patient', 'clinician', 'researcher', 'ml_engineer', 'admin'],
  },
];

export function navLinksForRole(role: UserRole): NavLinkItem[] {
  return NAV_LINKS.filter((link) => link.roles.includes(role));
}

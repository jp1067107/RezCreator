export interface ResumeData {
  id?: string;
  userId: string;
  title: string; // Document title, e.g., "John Doe - Software Engineer"
  personalInfo: PersonalInfo;
  summary: string;
  experiences: Experience[];
  education: Education[];
  skills: Skill[];
  courses: Course[];
  keywords: string[]; // Keywords highlighted by AI for ATS
  templateType: 'executivo' | 'tecnico' | 'criativo';
  coverLetter?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedIn?: string;
  portfolio?: string;
  jobTitle: string; // Target job title
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description?: string;
}

export interface Skill {
  id: string;
  name: string;
  level?: 'Iniciante' | 'Intermediário' | 'Avançado' | 'Especialista';
}

export interface Course {
  id: string;
  name: string;
  institution: string;
  completionDate?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  subscriptionStatus: 'active' | 'inactive';
  stripeCustomerId?: string;
  createdAt: number;
}

/**
 * Frontend copy of the content shapes. Kept in sync with the server's
 * server/src/types/portfolio.ts — same fields, no backend-only bits.
 */

export interface ContactInfo {
  email: string;
  phone: string;
  linkedin: string;
  github: string;
}

export interface Profile {
  name: string;
  role: string;
  tagline: string;
  location: string;
  openToRemote: boolean;
  headshotUrl: string;
  contact: ContactInfo;
  achievements: string[];
}

export interface Experience {
  slug: string;
  role: string;
  org: string;
  meta: string;
  period: string;
  kind: 'work' | 'education';
  points: string[];
  order: number;
}

export interface Project {
  slug: string;
  name: string;
  period: string;
  description: string;
  stack: string[];
  liveUrl?: string;
  repoUrl?: string;
  order: number;
}

export interface SkillGroup {
  slug: string;
  group: string;
  items: string[];
  order: number;
}

export interface Stat {
  value: string;
  label: string;
}

export interface PortfolioContent {
  profile: Profile;
  experience: Experience[];
  projects: Project[];
  skills: SkillGroup[];
  stats: Stat[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  answer: string;
  source: 'anthropic' | 'fallback';
}

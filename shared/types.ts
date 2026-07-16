/**
 * Shared shapes for all portfolio content and the chat agent.
 *
 * The single contract used by BOTH sides of the app:
 *   - the React frontend (imports the content in shared/portfolio.ts)
 *   - the /api/chat serverless function (builds the agent's system prompt)
 * Edit the shapes here to add new fields to any section.
 */

export interface Profile {
  /** Full name, shown in the hero and nav. */
  name: string;
  /** Short role/tagline under the name, e.g. "Software Engineer · Full-Stack & AI Agents". */
  role: string;
  /** One-line hero subtitle. */
  tagline: string;
  /** Where you're based, e.g. "Sirsa, Haryana, India". */
  location: string;
  /** True if open to remote work — surfaced to the agent. */
  openToRemote: boolean;
  /** Optional URL/path to a headshot shown inside the orb. Empty => initials placeholder. */
  headshotUrl: string;
  /** Contact details, reused by the Contact page and the agent. */
  contact: ContactInfo;
  /** Free-form highlights the agent can mention (achievements, etc.). */
  achievements: string[];
}

export interface ContactInfo {
  email: string;
  phone: string;
  linkedin: string; // full URL
  github: string; // full URL
}

export interface Experience {
  /** Stable identifier used as the React key and for ordering. */
  slug: string;
  role: string;
  org: string;
  /** Sub-line next to the org, e.g. "Rockville, MD, USA · Remote" or "CGPA 8.80 / 10". */
  meta: string;
  period: string;
  /** "work" or "education" — lets the UI/agent distinguish the two. */
  kind: 'work' | 'education';
  /** Bullet points describing what you did. */
  points: string[];
  /** Lower numbers sort first. */
  order: number;
}

export interface Project {
  slug: string;
  name: string;
  period: string;
  description: string;
  /** Tech tags rendered as chips. */
  stack: string[];
  /** Optional links. */
  liveUrl?: string;
  repoUrl?: string;
  order: number;
}

export interface SkillGroup {
  slug: string;
  /** Group label, e.g. "LANGUAGES". */
  group: string;
  items: string[];
  order: number;
}

export interface Stat {
  /** Big number/label, e.g. "500+". */
  value: string;
  /** Supporting text. */
  label: string;
  /** Optional sort order (assigned automatically at seed time). */
  order?: number;
}

/** The full content bundle — one object to rule them all. */
export interface PortfolioContent {
  profile: Profile;
  experience: Experience[];
  projects: Project[];
  skills: SkillGroup[];
  stats: Stat[];
}

/* ------------------------------------------------------------------ */
/*  Chat agent                                                         */
/* ------------------------------------------------------------------ */

/** How verbose the agent should be. Drives max_tokens + prompt style. */
export type AnswerLength = 'Concise' | 'Detailed';

/** One turn in the conversation, sent to and returned from /api/chat. */
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Response shape of POST /api/chat. */
export interface ChatResponse {
  answer: string;
  /** 'anthropic' when the live model answered, 'fallback' when offline. */
  source: 'anthropic' | 'fallback';
}

/**
 * ============================================================================
 *  PORTFOLIO CONTENT — THE SINGLE SOURCE OF TRUTH
 * ============================================================================
 *
 *  Edit THIS file to change anything on the site — no rebuild step, no
 *  database. The change flows to both consumers automatically:
 *    1. The React pages (imported via src/context/PortfolioContext.tsx)
 *    2. The AI agent's system prompt (api/_lib/persona.ts)
 *
 *  So you only ever describe yourself in one place.
 * ============================================================================
 */

import type { PortfolioContent } from './types';

export const portfolio: PortfolioContent = {
  profile: {
    name: 'Jatin Bansal',
    role: 'Software Engineer · Full-Stack & AI Agents',
    tagline: 'Ask my agent anything — it speaks for me.',
    location: 'Sirsa, Haryana, India',
    openToRemote: true,
    headshotUrl: '', // put an image in public/ and set e.g. '/headshot.jpg'
    contact: {
      email: 'jatinbansal686@gmail.com',
      phone: '+91 8708991138',
      linkedin: 'https://linkedin.com/in/jatinbansal686',
      github: 'https://github.com/jatinbansal686',
    },
    achievements: [
      'Solved 500+ coding problems on LeetCode & Coding Ninjas.',
      'Top 10 finalist at the HackIndia Web3 Hackathon (national event, 1000+ participants).',
    ],
  },

  experience: [
    {
      slug: 'omnipractise-intern',
      role: 'Software Engineer Intern',
      org: 'omniPractise (EHR SaaS Platform)',
      meta: 'Rockville, MD, USA · Remote',
      period: 'Mar 2026 – Jun 2026',
      kind: 'work',
      order: 1,
      points: [
        'Built and debugged AI agents for a US mental-health EHR platform (NestJS, React, TypeScript, MongoDB) — shipped 3+ agent features to production.',
        'Benchmarked Claude Opus, Sonnet & Haiku on quality, latency and cost; recommended a model switch that cut per-request API costs ~20–30% with no quality loss.',
        'Built AI-powered billing reports (insurance payment tracking, invoice floor checks, contracted-rate variance) using ClickHouse and SQL across high-volume claims data.',
        'Integrated Typesense full-text search and Redis caching for ~2× faster search, and applied offset & keyset (cursor) pagination on large patient datasets.',
        'Authored 100+ Playwright E2E tests (caught a NOT_AN_AGGREGATE production bug), fixed 100+ user-reported bugs, and joined 60+ production deploys using Cursor & Claude Code.',
      ],
    },
    {
      slug: 'chitkara-be-cse',
      role: 'B.E. Computer Science',
      org: 'Chitkara University',
      meta: 'CGPA 8.80 / 10',
      period: '2022 – 2026',
      kind: 'education',
      order: 2,
      points: [
        'Core coursework: Operating Systems, Computer Networks, DBMS, Object-Oriented Programming.',
        'Solved 500+ coding problems on LeetCode & Coding Ninjas — strong DSA fundamentals in Java and C++.',
        'Top 10 finalist at the HackIndia Web3 Hackathon (national event, 1000+ participants).',
      ],
    },
  ],

  projects: [
    {
      slug: 'ai-finance-manager',
      name: 'AI Finance Manager',
      period: 'Mar–Apr 2025',
      order: 1,
      description:
        'AI-powered expense tracker: log spending with natural-language text or voice instead of forms. An LLM parses commands into structured records at ~85% accuracy, and a CSV bank-statement pipeline cut manual entry ~70%.',
      stack: ['React', 'Node.js', 'Supabase', 'LLM / AI Agents'],
    },
    {
      slug: 'flex-it-out',
      name: 'Flex It Out',
      period: 'Jan–Mar 2025',
      order: 2,
      description:
        'Real-time exercise-detection app using MediaPipe Pose to count reps and give live form feedback (~90% accuracy), plus a 1-vs-1 challenge mode over WebRTC & Socket.IO at <200ms latency with a MongoDB aggregation leaderboard.',
      stack: ['React', 'MediaPipe', 'WebRTC', 'Socket.IO', 'MongoDB'],
    },
    {
      slug: 'chattify',
      name: 'ChattiFy',
      period: 'Oct–Dec 2024',
      order: 3,
      description:
        'Real-time chat platform with WebSocket instant messaging, RESTful CRUD, 28 switchable UI themes, JWT-based auth with protected routes, and Multer-backed file/image uploads with persistent MongoDB storage.',
      stack: ['Node.js', 'React', 'Socket.IO', 'MongoDB', 'JWT'],
    },
  ],

  skills: [
    {
      slug: 'languages',
      group: 'LANGUAGES',
      order: 1,
      items: ['Java', 'C++', 'C', 'JavaScript', 'TypeScript'],
    },
    {
      slug: 'frameworks',
      group: 'FRAMEWORKS',
      order: 2,
      items: ['React.js', 'Node.js', 'NestJS', 'Express.js', 'REST APIs'],
    },
    {
      slug: 'data-search',
      group: 'DATA & SEARCH',
      order: 3,
      items: ['MongoDB', 'SQL', 'Supabase', 'Redis', 'Typesense', 'ClickHouse'],
    },
    {
      slug: 'realtime-ai',
      group: 'REAL-TIME & AI',
      order: 4,
      items: ['WebRTC', 'Socket.IO', 'MediaPipe', 'LLMs', 'AI Agents', 'Anthropic API'],
    },
    {
      slug: 'testing-tools',
      group: 'TESTING & TOOLS',
      order: 5,
      items: ['Jest', 'Playwright', 'Git', 'Postman', 'Figma', 'Cursor', 'Claude Code'],
    },
    {
      slug: 'methodologies',
      group: 'METHODOLOGIES',
      order: 6,
      items: ['Agile / Scrum', 'SDLC', 'Unit & E2E testing', 'CI/CD'],
    },
  ],

  stats: [
    { value: '500+', label: 'Coding problems solved on LeetCode & Coding Ninjas' },
    { value: 'Top 10', label: 'Finalist · HackIndia Web3 Hackathon (1000+ participants)' },
    { value: '8.80', label: 'CGPA · B.E. Computer Science, Chitkara University' },
  ],
};

import type { PortfolioContent } from '../../types/portfolio.js';

/**
 * Offline answer generator used when no ANTHROPIC_API_KEY is configured.
 * It keyword-matches the visitor's question against the portfolio content so
 * the agent still gives useful, on-brand replies without any API calls.
 */
export function fallbackAnswer(question: string, content: PortfolioContent): string {
  const q = question.toLowerCase();
  const { profile, experience, projects, skills } = content;
  const first = profile.name.split(' ')[0];

  const has = (...terms: string[]) => terms.some((t) => q.includes(t));

  if (has('hire', 'why should', 'why you', 'reason to')) {
    return `I ship real, production-grade work — at omniPractise I built and debugged AI agents, cut API costs 20 to 30 percent by benchmarking Claude models, and fixed over 100 user-reported bugs. I move fast, care about quality, and I'm comfortable across the full stack and with AI agents. You can reach me at ${profile.contact.email}.`;
  }

  if (has('omnipractise', 'internship', 'intern', 'work experience', 'job')) {
    const job = experience.find((e) => e.kind === 'work');
    return job
      ? `At ${job.org} I ${lower(job.points[0])} I also ${lower(job.points[1])} Ask me about any of it in more detail.`
      : `Ask me about my projects or my stack.`;
  }

  if (has('project', 'built', 'build', 'finance', 'flex', 'chattify')) {
    const named = projects.find((p) => q.includes(p.name.toLowerCase().split(' ')[0]));
    const p = named ?? projects[0];
    return `${p.name} — ${p.description} Built with ${p.stack.join(', ')}. Want to hear about another one?`;
  }

  if (has('skill', 'stack', 'tech', 'language', 'framework', 'tools')) {
    const langs = skills.find((s) => /language/i.test(s.group))?.items.join(', ');
    const fw = skills.find((s) => /framework/i.test(s.group))?.items.join(', ');
    return `My core stack is ${fw} on the frontend and backend, in ${langs}. I also work with MongoDB, SQL, Redis, Typesense and ClickHouse, plus real-time and AI tools like Socket.IO, WebRTC and the Anthropic API.`;
  }

  if (has('contact', 'email', 'reach', 'phone', 'linkedin', 'github')) {
    return `You can reach me by email at ${profile.contact.email} or by phone at ${profile.contact.phone}. I'm also on LinkedIn and GitHub — the links are on my contact page.`;
  }

  if (has('who are you', 'about you', 'tell me about', 'yourself', 'introduce')) {
    return `I'm ${first} — ${lower(profile.role)}. ${profile.tagline} I love building full-stack products and AI agents, and I'm based in ${profile.location}${profile.openToRemote ? ', open to remote roles' : ''}.`;
  }

  return `Great question. Ask me about my omniPractise internship, my projects like AI Finance Manager or Flex It Out, or my tech stack — or reach me directly at ${profile.contact.email}.`;
}

/** Lowercase the first character of a sentence for smooth mid-sentence joins. */
function lower(text = ''): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

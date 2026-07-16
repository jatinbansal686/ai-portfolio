import { ProfileModel } from '../models/Profile.js';
import { ExperienceModel } from '../models/Experience.js';
import { ProjectModel } from '../models/Project.js';
import { SkillGroupModel } from '../models/SkillGroup.js';
import { StatModel } from '../models/Stat.js';
import { portfolio as seedContent } from '../data/portfolio.js';
import type { PortfolioContent } from '../types/portfolio.js';

/**
 * Assemble the full portfolio from MongoDB. If the database hasn't been
 * seeded yet (or a section is empty), we fall back to the static seed file
 * so the site never renders blank. Run `npm run seed` to populate the DB.
 */
export async function getPortfolio(): Promise<PortfolioContent> {
  const [profileDoc, experience, projects, skills, stats] = await Promise.all([
    ProfileModel.findOne().lean(),
    ExperienceModel.find().sort({ order: 1 }).lean(),
    ProjectModel.find().sort({ order: 1 }).lean(),
    SkillGroupModel.find().sort({ order: 1 }).lean(),
    StatModel.find().sort({ order: 1 }).lean(),
  ]);

  return {
    profile: profileDoc ?? seedContent.profile,
    experience: experience.length ? experience : seedContent.experience,
    projects: projects.length ? projects : seedContent.projects,
    skills: skills.length ? skills : seedContent.skills,
    stats: stats.length ? stats : seedContent.stats,
  } as PortfolioContent;
}

/**
 * Seed script — wipes the content collections and reloads them from
 * src/data/portfolio.ts. Safe to run repeatedly (idempotent).
 *
 *   npm run seed            # from repo root
 *   npm run seed -w server  # explicit workspace
 */

import { connectDb, disconnectDb } from '../db/connect.js';
import { portfolio } from '../data/portfolio.js';
import { ProfileModel } from '../models/Profile.js';
import { ExperienceModel } from '../models/Experience.js';
import { ProjectModel } from '../models/Project.js';
import { SkillGroupModel } from '../models/SkillGroup.js';
import { StatModel } from '../models/Stat.js';
import { env } from '../config/env.js';

async function seed(): Promise<void> {
  console.log(`→ Connecting to ${env.mongoUri}`);
  await connectDb();

  console.log('→ Clearing existing content…');
  await Promise.all([
    ProfileModel.deleteMany({}),
    ExperienceModel.deleteMany({}),
    ProjectModel.deleteMany({}),
    SkillGroupModel.deleteMany({}),
    StatModel.deleteMany({}),
  ]);

  console.log('→ Inserting fresh content…');
  await Promise.all([
    ProfileModel.create(portfolio.profile),
    ExperienceModel.insertMany(portfolio.experience),
    ProjectModel.insertMany(portfolio.projects),
    SkillGroupModel.insertMany(portfolio.skills),
    StatModel.insertMany(portfolio.stats.map((s, i) => ({ ...s, order: i + 1 }))),
  ]);

  const counts = {
    profile: await ProfileModel.countDocuments(),
    experience: await ExperienceModel.countDocuments(),
    projects: await ProjectModel.countDocuments(),
    skills: await SkillGroupModel.countDocuments(),
    stats: await StatModel.countDocuments(),
  };

  console.log('✓ Seed complete:', counts);
  await disconnectDb();
}

seed().catch((err) => {
  console.error('✗ Seed failed:', err);
  process.exitCode = 1;
  void disconnectDb();
});

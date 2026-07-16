import { Schema, model } from 'mongoose';
import type { Project } from '../types/portfolio.js';

const projectSchema = new Schema<Project>(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    period: { type: String, default: '' },
    description: { type: String, required: true },
    stack: { type: [String], default: [] },
    liveUrl: { type: String },
    repoUrl: { type: String },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const ProjectModel = model<Project>('Project', projectSchema);

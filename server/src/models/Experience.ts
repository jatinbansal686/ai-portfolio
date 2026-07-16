import { Schema, model } from 'mongoose';
import type { Experience } from '../types/portfolio.js';

const experienceSchema = new Schema<Experience>(
  {
    slug: { type: String, required: true, unique: true },
    role: { type: String, required: true },
    org: { type: String, required: true },
    meta: { type: String, default: '' },
    period: { type: String, required: true },
    kind: { type: String, enum: ['work', 'education'], required: true },
    points: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const ExperienceModel = model<Experience>('Experience', experienceSchema);

import { Schema, model } from 'mongoose';
import type { SkillGroup } from '../types/portfolio.js';

const skillGroupSchema = new Schema<SkillGroup>(
  {
    slug: { type: String, required: true, unique: true },
    group: { type: String, required: true },
    items: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const SkillGroupModel = model<SkillGroup>('SkillGroup', skillGroupSchema);

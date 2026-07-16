import { Schema, model } from 'mongoose';
import type { Stat } from '../types/portfolio.js';

const statSchema = new Schema<Stat>(
  {
    value: { type: String, required: true },
    label: { type: String, required: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const StatModel = model<Stat>('Stat', statSchema);

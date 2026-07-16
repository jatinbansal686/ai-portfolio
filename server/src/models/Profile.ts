import { Schema, model } from 'mongoose';
import type { Profile } from '../types/portfolio.js';

/**
 * There is exactly one profile document. We store it as a single-doc collection
 * so it can be edited in the DB just like the other sections.
 */
const contactSchema = new Schema(
  {
    email: { type: String, required: true },
    phone: { type: String, required: true },
    linkedin: { type: String, required: true },
    github: { type: String, required: true },
  },
  { _id: false },
);

const profileSchema = new Schema<Profile>(
  {
    name: { type: String, required: true },
    role: { type: String, required: true },
    tagline: { type: String, required: true },
    location: { type: String, required: true },
    openToRemote: { type: Boolean, default: true },
    headshotUrl: { type: String, default: '' },
    contact: { type: contactSchema, required: true },
    achievements: { type: [String], default: [] },
  },
  { timestamps: true, collection: 'profile' },
);

export const ProfileModel = model<Profile>('Profile', profileSchema);

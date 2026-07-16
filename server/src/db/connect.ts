import mongoose from 'mongoose';
import { env } from '../config/env.js';

/**
 * Connect to MongoDB. Called once at startup (and by the seed script).
 * Throws on failure so the caller can decide how to handle it.
 */
export async function connectDb(uri: string = env.mongoUri): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose;
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}

import mongoose from 'mongoose';
import env from './env.js';

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as typeof globalThis & {
  _mongooseCache?: MongooseCache;
};

const cached: MongooseCache = globalForMongoose._mongooseCache ?? {
  conn: null,
  promise: null,
};

globalForMongoose._mongooseCache = cached;

const connectDB = async (): Promise<typeof mongoose> => {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing in environment variables');
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(env.DATABASE_URL, {
      dbName: 'pantrypop',
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      // Small pool per serverless instance; see src/auth.ts.
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 10000,
    });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    console.error('MongoDB connection failed:', error);
    throw error;
  }
};

export default connectDB;

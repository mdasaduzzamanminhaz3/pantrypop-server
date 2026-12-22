import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { jwt } from 'better-auth/plugins';
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

// Vercel does not guarantee NODE_ENV=production inside functions (and a
// NODE_ENV env var can override it), so also treat Vercel production
// deployments as production. Relying on NODE_ENV alone made baseURL fall
// back to BETTER_AUTH_URL (the backend domain), so Google redirected to
// the backend while the state cookie was set on the frontend domain.
const isProduction =
  process.env.NODE_ENV === 'production' ||
  process.env.VERCEL_ENV === 'production';

const mongoUri = process.env.DATABASE_URL || process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error('DATABASE_URL or MONGODB_URI is missing in .env');
}

// Serverless instances each create their own pool, and this app runs two
// clients (Mongoose + Better Auth). Keep pools small so concurrent Vercel
// instances do not exhaust the Atlas connection limit, which previously
// caused server-selection timeouts and a permanently closed topology
// ("MongoTopologyClosedError: Topology is closed") that made Google
// sign-in fail with HTTP 500 until the instance restarted.
const createAuthInstance = () => {
  const client = new MongoClient(mongoUri, {
    maxPoolSize: 5,
    minPoolSize: 0,
    maxIdleTimeMS: 10000,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });
  const db = client.db('pantrypop');

  const auth = betterAuth({
    database: mongodbAdapter(db, { client }),
  // Auth requests are proxied through the frontend (Next.js rewrites
  // /api/* to this server), so the public auth origin is the frontend
  // domain. Google's redirect URI is therefore
  // https://pantrypop-client.vercel.app/api/auth/callback/google and the
  // state/session cookies are first-party there. Using the backend
  // domain here causes "state_mismatch" after Google account selection.
  baseURL:
    isProduction
      ? 'https://pantrypop-client.vercel.app'
      : process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  trustedOrigins: [
    process.env.CLIENT_URL || 'http://localhost:3000',
    'https://pantrypop-client.vercel.app',
    'http://localhost:3000',
    'http://localhost:8000',
  ],
  advanced: {
    // Cookies are first-party on the frontend domain (proxied), so Lax
    // is correct and safer than SameSite=None.
    defaultCookieAttributes:
      isProduction
        ? { sameSite: 'lax' as const, secure: true, httpOnly: true }
        : { sameSite: 'lax' as const, httpOnly: true },
  },
  secret: process.env.BETTER_AUTH_SECRET,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
  },
  user: {
    modelName: 'users',
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'customer',
        input: true,
      },
      isActive: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const requestedRole = (user as { role?: string }).role;
          const safeRole =
            requestedRole === 'store_manager' ? 'store_manager' : 'customer';

          return {
            data: {
              ...user,
              role: safeRole,
              isActive: true,
            },
          };
        },
      },
    },
  },
  plugins: [
    jwt({
      jwt: {
        definePayload: ({ user }) => ({
          id: user.id,
          email: user.email,
          role: (user as { role?: string }).role ?? 'customer',
          isActive: (user as { isActive?: boolean }).isActive ?? true,
        }),
      },
    }),
  ],
  });

  return { auth, client };
};

type AuthInstance = ReturnType<typeof createAuthInstance>;

const globalForAuth = globalThis as typeof globalThis & {
  _authInstance?: AuthInstance;
  _authLastVerifiedAt?: number;
};

if (!globalForAuth._authInstance) {
  globalForAuth._authInstance = createAuthInstance();
}

export const auth = globalForAuth._authInstance.auth;

// A MongoClient whose topology has closed can never reconnect; the only
// recovery is a fresh client (and a fresh Better Auth instance, so its
// adapter retries index creation). Verify the connection periodically
// and rebuild the instance when it is no longer usable.
export const getAuth = async (): Promise<AuthInstance['auth']> => {
  const instance = globalForAuth._authInstance as AuthInstance;
  const lastVerifiedAt = globalForAuth._authLastVerifiedAt ?? 0;

  if (Date.now() - lastVerifiedAt < 30000) {
    return instance.auth;
  }

  try {
    await instance.client.db('pantrypop').command({ ping: 1 });
    globalForAuth._authLastVerifiedAt = Date.now();
    return instance.auth;
  } catch (error) {
    console.error(
      'Better Auth MongoDB connection is unusable, recreating it:',
      error
    );
    await instance.client.close(true).catch(() => undefined);
    const fresh = createAuthInstance();
    globalForAuth._authInstance = fresh;
    await fresh.client.connect();
    await fresh.client.db('pantrypop').command({ ping: 1 });
    globalForAuth._authLastVerifiedAt = Date.now();
    return fresh.auth;
  }
};

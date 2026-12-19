import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { jwt } from 'better-auth/plugins';
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
dotenv.config();
const mongoUri = process.env.DATABASE_URL || process.env.MONGODB_URI;
if (!mongoUri) {
    throw new Error('DATABASE_URL or MONGODB_URI is missing in .env');
}
const client = new MongoClient(mongoUri);
const db = client.db('pantrypop');
export const auth = betterAuth({
    database: mongodbAdapter(db, { client }),
    baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:8000',
    trustedOrigins: [
        process.env.CLIENT_URL || 'http://localhost:3000',
        'http://localhost:8000',
    ],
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
                    const requestedRole = user.role;
                    const safeRole = requestedRole === 'store_manager' ? 'store_manager' : 'customer';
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
                    role: user.role ?? 'customer',
                    isActive: user.isActive ?? true,
                }),
            },
        }),
    ],
});

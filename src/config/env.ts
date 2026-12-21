import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  CLIENT_URL: string;
  JWT_ACCESS_SECRET: string;
  JWT_ACCESS_EXPIRES_IN: string;
}
const env: EnvConfig = {
  PORT: Number(process.env.PORT) || 8000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL as string,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET as string,
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '7d',
};

const getEnvValue = (key:string) => {
  const value = process.env[key];
  return value
}
 
export const getGeminiKey = () => {
  const values = {
    gemini_api_key: getEnvValue('GEMINI_API_KEY'),
    gemini_model: getEnvValue('GEMINI_AI_MODEL')
  }
  return values;
}
export default env;
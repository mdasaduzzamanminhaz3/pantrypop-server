import { GoogleGenAI } from '@google/genai';
import { Router, Request, Response } from 'express';
import { getGeminiKey } from '../../config/env.js';
import { Product } from '../products/product.model.js';

export const chatRouter = Router();

const env = getGeminiKey();
const ai = new GoogleGenAI({ apiKey: env.gemini_api_key });

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT = `
You are Pantrypop AI Assistant, a helpful grocery shopping assistant for Bangladesh (prices in BDT ৳).
Help customers with:
- Weekly grocery lists
- Meal-based ingredients
- Product alternatives when an item is out of stock
- Units & quantities (kg, g, L, ml, pcs, dozen)
- General grocery questions
Keep answers concise, practical, and easy to read. Match the user's language (Bangla, Banglish, or English).
`.trim();

const buildPrompt = (message: string, history: ChatHistoryItem[] = []) => {
  const recentHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  return [
    SYSTEM_PROMPT,
    recentHistory ? `\nRecent conversation:\n${recentHistory}` : '',
    `\nUser: ${message}`,
  ]
    .filter(Boolean)
    .join('\n');
};

const findSuggestedProducts = async (message: string) => {
  try {
    const keywords = message
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
      .slice(0, 3);

    if (keywords.length === 0) return [];

    const regex = new RegExp(keywords.join('|'), 'i');
    return await Product.find({
      $or: [{ name: regex }, { category: regex }, { description: regex }],
    })
      .select('_id name price unit category image')
      .limit(3)
      .lean();
  } catch {
    return [];
  }
};

chatRouter.post('/', async (req: Request, res: Response) => {
  try {
    const message =
      typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history: ChatHistoryItem[] = Array.isArray(req.body?.history)
      ? req.body.history
      : [];

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'message is required',
      });
    }

    const response = await ai.interactions.create({
      model: env.gemini_model,
      input: buildPrompt(message, history),
    });

    const reply =
      response.output_text?.trim() ||
      'Sorry, I could not generate a response right now.';

    const products = await findSuggestedProducts(message);

    return res.status(200).json({
      success: true,
      data: {
        reply,
        products,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'AI service error';
    return res.status(500).json({
      success: false,
      message: msg,
    });
  }
});

// Existing debug routes kept intact
chatRouter.get('/general', async (_req, res) => {
  const interactions = await ai.interactions.create({
    model: env.gemini_model,
    input: 'how earth rotates?',
  });
  res.send({ message: interactions.output_text });
});

chatRouter.get('/stream', async (_req, res) => {
  const stream = await ai.interactions.create({
    model: env.gemini_model,
    input: 'explain in one line: potato fries good for health or not',
    stream: true,
  });
  for await (const event of stream) {
    console.log(event);
  }
  res.end();
});
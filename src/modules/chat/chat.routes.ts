import { GoogleGenAI } from '@google/genai';
import { Router, Request, Response } from 'express';
import { getGeminiKey } from '../../config/env.js';
import { Product } from '../products/product.model.js';

export const chatRouter = Router();

const env = getGeminiKey();
const ai = new GoogleGenAI({ apiKey: env.gemini_api_key });
const geminiModel = env.gemini_model || 'gemini-2.5-flash';

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

interface CatalogProduct {
  _id: unknown;
  name: string;
  price: number;
  discountedPrice?: number;
  unit: string;
  category: string;
  stock?: number;
  quantity?: number;
  images?: string[];
  image?: string;
}

const getStockCount = (p: CatalogProduct): number => {
  if (typeof p.stock === 'number') return p.stock;
  if (typeof p.quantity === 'number') return p.quantity;
  return 1; // assume available if schema doesn't track stock numerically
};

const getMatchedProducts = async (message: string): Promise<CatalogProduct[]> => {
  const stopWords = new Set([
    'what', 'when', 'where', 'which', 'with', 'from', 'that', 'this', 'have',
    'will', 'would', 'could', 'should', 'need', 'want', 'give', 'tell', 'about',
    'make', 'some', 'list', 'for', 'and', 'the', 'are', 'you', 'how', 'can',
    'amar', 'amake', 'koro', 'daw', 'dao', 'jonno', 'niye', 'lagbe', 'ki',
  ]);

  const keywords = message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w))
    .slice(0, 5);

  if (keywords.length > 0) {
    const regex = new RegExp(keywords.join('|'), 'i');
    const matched = await Product.find({
      $or: [{ name: regex }, { category: regex }, { description: regex }],
    })
      .select('_id name price discountedPrice unit category stock quantity images image')
      .limit(6)
      .lean<CatalogProduct[]>();

    if (matched.length > 0) return matched;
  }

  // Fallback: provide a sample of catalog items so Gemini can still recommend real products
  return Product.find()
    .select('_id name price discountedPrice unit category stock quantity images image')
    .limit(6)
    .lean<CatalogProduct[]>();
};

const buildCatalogContext = (products: CatalogProduct[]): string => {
  if (!products.length) return 'No catalog products found right now.';

  return products
    .map((p) => {
      const stock = getStockCount(p);
      const status = stock > 0 ? `In Stock (${stock})` : 'Out of Stock';
      const displayPrice =
        p.discountedPrice && p.discountedPrice < p.price
          ? `৳${p.discountedPrice} (Regular ৳${p.price})`
          : `৳${p.price}`;
      return `- ${p.name} | Category: ${p.category} | Price: ${displayPrice} | Unit: ${p.unit} | Status: ${status}`;
    })
    .join('\n');
};

const SYSTEM_PROMPT = `
You are Pantrypop AI Grocery Assistant, a smart shopping helper for Bangladesh (currency: BDT ৳).

You MUST help customers with:
1. Answering general grocery-related questions (storage, freshness, cooking tips, nutrition).
2. Suggesting grocery products from our AVAILABLE CATALOG based on customer needs.
3. Recommending practical alternatives if a requested item is out of stock or unavailable.
4. Creating structured weekly shopping lists (grouped by Vegetables, Fruits, Protein, Staples, Dairy).
5. Providing meal-based grocery ingredient lists with realistic quantities for the asked number of servings.
6. Explaining product units and quantities clearly (kg, g, L, ml, pcs, dozen).

Rules:
- Match the user's language (English, Bangla, or Banglish).
- Keep answers clean, well-structured (short bullet points), and practical.
- When recommending products from the catalog below, mention the exact product name, unit, and price in ৳.
- If an item is marked "Out of Stock", explicitly suggest a similar in-stock alternative.
- Do not invent fake store products that are not in the catalog.
`.trim();

const buildPrompt = (
  message: string,
  history: ChatHistoryItem[],
  catalogContext: string
): string => {
  const recentHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  return [
    SYSTEM_PROMPT,
    `\nAvailable Catalog Products:\n${catalogContext}`,
    recentHistory ? `\nRecent Conversation:\n${recentHistory}` : '',
    `\nUser: ${message}`,
  ]
    .filter(Boolean)
    .join('\n');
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

    const catalogProducts = await getMatchedProducts(message);
    const catalogContext = buildCatalogContext(catalogProducts);

    const response = await ai.interactions.create({
      model: geminiModel,
      input: buildPrompt(message, history, catalogContext),
    });

    const reply =
      response.output_text?.trim() ||
      'Sorry, I could not generate a response right now.';

    const suggestedProducts = catalogProducts.slice(0, 4).map((p) => ({
      _id: String(p._id),
      name: p.name,
      price:
        p.discountedPrice && p.discountedPrice < p.price
          ? p.discountedPrice
          : p.price,
      unit: p.unit,
      category: p.category,
      image: p.images?.[0] || p.image || '',
      inStock: getStockCount(p) > 0,
    }));

    return res.status(200).json({
      success: true,
      data: {
        reply,
        products: suggestedProducts,
      },
    });
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : 'AI service error';
    const isRateLimit =
      rawMsg.includes('429') ||
      rawMsg.toLowerCase().includes('quota') ||
      rawMsg.toLowerCase().includes('rate limit');

    return res.status(isRateLimit ? 429 : 500).json({
      success: false,
      message: isRateLimit
        ? 'AI usage limit reached right now. Please try again in a minute.'
        : rawMsg,
    });
  }
});
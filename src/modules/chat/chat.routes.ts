import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import { getGeminiKey } from "../../config/env.js";


export const chatRouter = Router();
const env = getGeminiKey(); 
const ai = new GoogleGenAI({apiKey:env.gemini_api_key})
chatRouter.get('/general', async(req,res)=> {
    const interactions = await ai.interactions.create({
        model:env.gemini_model,
        input:"how earth rotates?"
    })
    console.log(interactions.output_text);
    res.send({
        message:interactions.output_text
    })
})


chatRouter.get('/stream', async(req,res)=> {
    const stream = await ai.interactions.create({
        model:env.gemini_model,
        input:'explain in one line: potato fries got for health or not',
        stream:true
    })
    for await (const event of stream){
        console.log(event);
    }
    console.log("steaming completed");
    res.end()
})

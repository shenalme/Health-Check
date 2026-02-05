
import { GoogleGenAI } from "@google/genai";
import { GlucoseReading } from "../types";

export const analyzeHealthData = async (readings: GlucoseReading[]): Promise<string> => {
  if (!process.env.API_KEY) {
    return "API Key is missing. Please check your configuration.";
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Format data for the model
  const formattedData = readings.map(r => ({
    date: r.date,
    readings: r.readings,
    notes: r.notes
  })).slice(0, 30); // Last 30 days only

  const prompt = `
    Analyze the following glucose data for a home user. 
    Look for patterns, potential issues, and suggest lifestyle adjustments.
    Data: ${JSON.stringify(formattedData)}
    
    Structure your response with:
    1. Summary of glycemic control
    2. Notable patterns (e.g. "Spikes after dinner" or "High fasting levels")
    3. Actionable tips (diet, activity, timing)
    
    Keep it encouraging, concise, and professional. 
    DISCLAIMER: Always start with "I am an AI, not a doctor. Please consult your physician for medical advice."
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        topP: 0.95,
      }
    });

    return response.text || "I was able to process the data but couldn't generate a clear insight.";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};

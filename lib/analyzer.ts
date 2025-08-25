import { GoogleGenerativeAI } from "@google/generative-ai";

if (!process.env.GOOGLE_API_KEY) {
  throw new Error("Missing GOOGLE_API_KEY environment variable");
}

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

const analysisJsonSchemaString = `{
  "interviewee": { "wentWell": ["string"], "toImprove": ["string"], "tips": ["string"] },
  "recruiter": { "missed": ["string"], "questions": ["string"], "process": ["string"] },
  "metrics": { "fillerRate": "number", "sentimentLabel": "string", "sentiment": "number", "topicCoverage": "number" }
}`;

export async function getLLMAnalysis(transcript: string) {
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `
    You are an expert interview coach. Analyze the following interview transcript and provide structured feedback.
    Your response MUST be a valid JSON object that conforms exactly to this structure, with no extra text or explanations:
    ${analysisJsonSchemaString}

    Here is the interview transcript:
    ---
    ${transcript}
    ---
  `;

  const result = await model.generateContent(prompt);
  const response = result.response;
  const text = response.text();
  
  // Clean the response to ensure it's valid JSON
  const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim();

  try {
    return JSON.parse(cleanedText);
  } catch (e) {
    console.error("Failed to parse LLM response as JSON:", cleanedText);
    throw new Error("Failed to get a valid analysis from the LLM.");
  }
}
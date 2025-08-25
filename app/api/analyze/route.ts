import { NextResponse } from "next/server";
import { getLLMAnalysis } from "@/lib/analyzer";
import { createClient, DeepgramClient } from "@deepgram/sdk";

if (!process.env.DEEPGRAM_API_KEY) {
  throw new Error("Missing DEEPGRAM_API_KEY environment variable");
}

const deepgram: DeepgramClient = createClient(process.env.DEEPGRAM_API_KEY);

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const transcriptFromForm = (form.get("transcript") as string) || undefined;
    const file = form.get("file") as File | null;

    let transcriptToAnalyze = transcriptFromForm;

    if (!transcriptToAnalyze && !file) {
      return NextResponse.json(
        { error: "No transcript or audio file provided." },
        { status: 400 }
      );
    }

    if (!transcriptToAnalyze && file) {
      const buffer = await file.arrayBuffer();
      const { result, error } = await deepgram.listen.prerecorded.transcribeFile(
        Buffer.from(buffer),
        { model: "nova-2", smart_format: true }
      );

      if (error) throw error;
      transcriptToAnalyze = result.results.channels[0].alternatives[0].transcript;
    }

    if (!transcriptToAnalyze) {
      return NextResponse.json(
        { error: "Could not generate transcript from the provided file." },
        { status: 500 }
      );
    }
    
    const result = await getLLMAnalysis(transcriptToAnalyze);

    return NextResponse.json(result);
  } catch (e: any) {
    console.error("Error in analysis route:", e);
    const errorMessage = e.message || "Unknown error occurred during analysis.";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
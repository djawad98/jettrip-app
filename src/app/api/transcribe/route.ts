import { OpenAI } from "openai";
import { NextResponse } from "next/server";

const openai = new OpenAI({
  baseURL: process.env.LLM_BASE_URL || "http://localhost:20128/v1",
  apiKey: process.env.LLM_API_KEY || "local-development-placeholder",
});

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const response = await openai.audio.transcriptions.create({
      file,
      model: "dg/nova-3",
      language: "fa",
    });

    return NextResponse.json({ text: response.text });
  } catch (error: any) {
    console.error("Transcription error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

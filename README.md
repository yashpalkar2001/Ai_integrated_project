# Interview Insights — Next.js Demo

A small Next.js app that accepts audio/video files (`webm`, `m4a`, `mp4`, `wav`) or a pasted transcript and returns structured feedback for **Interviewees** and **Recruiters**.

- **UI**: Next.js App Router + Tailwind (shadcn-like minimal components included).
- **State**: React Query.
- **Forms**: React Hook Form + Zod.
- **API**: REST route `/api/analyze`.
- **Recording**: In-browser audio recording via `MediaRecorder` to WebM.

> This project ships **without external AI** to be self-contained. It uses a rule-based analyzer. You can plug an actual Speech-to-Text (STT) and LLM in the marked section of `/app/api/analyze/route.ts`.

## Quickstart

```bash
pnpm i      # or npm i / yarn
pnpm dev    # http://localhost:3000
```

## Optional: Real AI integration

Inside `app/api/analyze/route.ts`, replace the placeholder with calls to your provider (Deepgram/Whisper/OpenAI/Groq/etc.). Example sketch:

```ts
// 1) If 'file' exists, stream to STT -> transcript
// const dg = new Deepgram(process.env.DEEPGRAM_API_KEY!);
// const transcript = await dg.listen.prerecorded.transcribeFile(await file.arrayBuffer(), { model: "nova-2" });

// 2) Send structured prompt to your LLM for the two perspectives
// const llm = await openai.chat.completions.create({ ... });
```

## Tech decisions

- The analyzer computes filler-word rate, naive sentiment, topic coverage, and suggests improvements.
- No file persists on the server; form data is processed in memory.
- Minimal shadcn-like components are provided in `components/ui.tsx` to keep the repo self-contained. You can replace them with real shadcn UI:

```bash
npx shadcn@latest init
npx shadcn@latest add button card tabs textarea input select
```

## File types

- Accepts `.webm, .m4a, .mp4, .wav` plus any `audio/*, video/*` from the browser.
- If no transcript is provided, you still get generalized feedback.

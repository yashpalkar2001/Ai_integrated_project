"use client";
import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Card, Button, Tabs } from "@/components/ui";

const schema = z.object({
  role: z.enum(["interviewee", "recruiter"]).default("interviewee"),
  transcript: z.string().optional(),
  file: z
    .any()
    .refine(
      (f) => !f || (f instanceof File && /(webm|m4a|mp4|wav)$/i.test(f.name)),
      "Accepted: webm, m4a, mp4, wav"
    )
    .optional(),
});

type FormValues = z.infer<typeof schema>;

export default function Page() {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: "interviewee" },
  });

  const [activeTab, setActiveTab] = useState("Interviewee");
  const [recording, setRecording] = useState(false);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);

  const mutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const fd = new FormData();
      fd.append("role", data.role);
      if (data.transcript) fd.append("transcript", data.transcript);
      const fileInput: any = watch("file");
      const f =
        fileInput instanceof File ? fileInput : fileInput && fileInput[0];
      if (f) fd.append("file", f);
      const res = await fetch("/api/analyze", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Failed to analyze");
      return res.json();
    },
  });

  const onSubmit = (vals: FormValues) => mutation.mutate(vals);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      setMediaStream(stream);
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunks.current, { type: "audio/webm" });
        const file = new File([blob], `recording-${Date.now()}.webm`, {
          type: "audio/webm",
        });
        setValue("file", file as any, { shouldValidate: true });
        stream.getTracks().forEach((t) => t.stop());
        setMediaStream(null);
      };
      mr.start();
      mediaRecorder.current = mr;
      setRecording(true);
    } catch (err) {
      console.error(err);
      if (err instanceof Error) {
        setError(
          `Could not start recording: ${err.message}. Please grant microphone permissions.`
        );
      }
    }
  };

  const stopRecording = () => {
    mediaRecorder.current?.stop();
    setRecording(false);
  };

  return (
    <main className="container-nice py-12 space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Interview Insights</h1>
        <p className="text-slate-300">
          Upload your recording or paste a transcript. Get instant, structured
          feedback for both interviewees and recruiters.
        </p>
      </header>

      <Card className="space-y-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="label">Role (for tone & tips)</label>
              <select
                className="input"
                defaultValue="interviewee"
                {...register("role")}
              >
                <option value="interviewee">Interviewee</option>
                <option value="recruiter">Recruiter</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="label">
                Upload recording (webm/m4a/mp4/wav)
              </label>
              <input
                type="file"
                accept=".webm,.m4a,.mp4,.wav,audio/*,video/*"
                className="input"
                {...register("file")}
              />
              {errors.file && (
                <p className="text-red-400 text-sm">
                  {String(errors.file.message)}
                </p>
              )}
              <div className="flex gap-2 pt-2">
                {!recording ? (
                  <Button type="button" onClick={startRecording}>
                    🎙️ Record
                  </Button>
                ) : (
                  <Button type="button" onClick={stopRecording}>
                    ⏹ Stop
                  </Button>
                )}
                {recording && (
                  <span className="badge animate-pulse">Recording…</span>
                )}
              </div>
              {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <label className="label">
              Transcript (optional but recommended)
            </label>
            <textarea
              rows={6}
              className="input"
              placeholder="Paste the interview transcript here to get better feedback."
              {...register("transcript")}
            />
          </div>

          <div className="flex items-center gap-3">
            <Button disabled={mutation.isPending} type="submit">
              ⚡ Analyze
            </Button>
            {mutation.isPending && (
              <span className="text-slate-400 text-sm">Crunching signals…</span>
            )}
            {mutation.isError && (
              <span className="text-red-400 text-sm">
                Something went wrong. Try again.
              </span>
            )}
          </div>
        </form>
      </Card>

      {mutation.data && (
        <Card className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Results</h2>
            <Tabs
              tabs={["Interviewee", "Recruiter"]}
              active={activeTab}
              onChange={setActiveTab}
            />
          </div>

          {activeTab === "Interviewee" ? (
            <div className="space-y-3">
              <Section
                title="What went well"
                items={mutation.data.interviewee.wentWell}
              />
              <Section
                title="What could improve"
                items={mutation.data.interviewee.toImprove}
              />
              <Section
                title="Actionable tips"
                items={mutation.data.interviewee.tips}
              />
              <Metrics m={mutation.data.metrics} />
            </div>
          ) : (
            <div className="space-y-3">
              <Section
                title="What you may have missed"
                items={mutation.data.recruiter.missed}
              />
              <Section
                title="Questions to consider next time"
                items={mutation.data.recruiter.questions}
              />
              <Section
                title="Process improvements"
                items={mutation.data.recruiter.process}
              />
              <Metrics m={mutation.data.metrics} />
            </div>
          )}
        </Card>
      )}

      {/* <footer className="text-sm text-slate-400">
        This demo uses rule-based analysis locally (no external API). You can
        connect real STT/LLM in <code>/app/api/analyze/route.ts</code>.
      </footer> */}
    </main>
  );
}

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h3 className="text-lg font-medium mb-2">{title}</h3>
      <ul className="list-disc pl-5 space-y-1 text-slate-300">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </section>
  );
}

function Metrics({ m }: { m: any }) {
  return (
    <div className="grid md:grid-cols-3 gap-3 pt-3">
      <div className="card p-4">
        <div className="text-sm text-slate-400">Filler word rate</div>
        <div className="text-2xl font-semibold">{m.fillerRate.toFixed(1)}%</div>
      </div>
      <div className="card p-4">
        <div className="text-sm text-slate-400">Sentiment</div>
        <div className="text-2xl font-semibold">
          {m.sentimentLabel} ({m.sentiment.toFixed(2)})
        </div>
      </div>
      <div className="card p-4">
        <div className="text-sm text-slate-400">Coverage</div>
        <div className="text-2xl font-semibold">
          {m.topicCoverage.toFixed(0)}%
        </div>
      </div>
    </div>
  );
}

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Independent voice configuration per language.
 * Each entry is self-contained: editing one language cannot affect another.
 */
type VoiceConfig = {
  locale: string;
  langName: string;
  voiceName: string;
  script: string;
};

const VOICE_CONFIG: Record<string, VoiceConfig> = {
  en: {
    locale: "en-IN",
    langName: "Indian English",
    voiceName: "Puck",
    script: "Latin",
  },
  hi: {
    locale: "hi-IN",
    langName: "Hindi",
    voiceName: "Kore",
    script: "Devanagari (देवनागरी)",
  },
  kn: {
    locale: "kn-IN",
    langName: "Kannada",
    voiceName: "Aoede",
    script: "Kannada (ಕನ್ನಡ)",
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { text, language = "en" } = await req.json();
    if (!text || typeof text !== "string" || !text.trim()) {
      return new Response(JSON.stringify({ error: "text is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const cfg = VOICE_CONFIG[language as string] ?? VOICE_CONFIG.en;

    const direction = `You are a professional ${cfg.langName} news-reader (locale ${cfg.locale}). Read the following ${cfg.langName} legal explanation aloud entirely in ${cfg.langName} with authentic native ${cfg.langName} pronunciation, correct word stress and natural rhythm. The text is written in ${cfg.script} script — pronounce every word exactly as a native ${cfg.langName} speaker from India would. Speak calmly and clearly at a slightly slow pace so a common citizen can follow. Pronounce numbers and IPC section numbers naturally in ${cfg.langName}. Never switch to any other language or accent. Do not translate, add, comment on, or omit anything. Text:\n\n`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro-tts",
        contents: [{ role: "user", parts: [{ text: direction + text.slice(0, 4000) }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            languageCode: cfg.locale,
            voiceConfig: { prebuiltVoiceConfig: { voiceName: cfg.voiceName } },
          },
        },
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      console.error(`TTS failed [${response.status}] lang=${language}: ${details}`);
      return new Response(JSON.stringify({ error: "TTS failed", status: response.status, details }), {
        status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const buf = new Uint8Array(await response.arrayBuffer());
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < buf.length; i += chunk) {
      binary += String.fromCharCode(...buf.subarray(i, i + chunk));
    }
    const audioBase64 = btoa(binary);

    return new Response(JSON.stringify({ audioBase64, mimeType: "audio/wav", language, voice: cfg.voiceName }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("tts error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

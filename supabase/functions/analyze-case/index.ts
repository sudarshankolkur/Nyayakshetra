import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const langInstructions: Record<string, string> = {
  en: `
Respond entirely in clear, professional Indian English.

Use simple language that an ordinary Indian citizen can understand.

Do not use Hindi or Kannada words unless they are part of an official legal name.
`,

  kn: `
Respond entirely in natural, grammatically correct Kannada.

Use Kannada script for all user-facing text.

Use understandable Kannada legal terminology suitable for a common citizen.

Do not mix English or Hindi unnecessarily.

IPC/BNS section numbers may remain as numbers.
`,

  hi: `
Respond entirely in natural, grammatically correct Hindi.

Use Devanagari script for all user-facing text.

Use understandable Hindi legal terminology suitable for a common citizen.

Do not mix English or Kannada unnecessarily.

IPC/BNS section numbers may remain as numbers.
`,
};

serve(async (req) => {
  // ---------------------------------------------------------
  // CORS
  // ---------------------------------------------------------

  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }

  try {
    // ---------------------------------------------------------
    // 1. Check Supabase environment variables
    // ---------------------------------------------------------

    const sbUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!sbUrl || !anonKey) {
      throw new Error(
        "Supabase environment variables are not configured.",
      );
    }

    // ---------------------------------------------------------
    // 2. Check user authentication
    // ---------------------------------------------------------

    const token = (
      req.headers.get("Authorization") || ""
    ).replace(/^Bearer\s+/i, "");

    const authRes = token
      ? await fetch(`${sbUrl}/auth/v1/user`, {
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${token}`,
          },
        })
      : null;

    if (!authRes || !authRes.ok) {
      return new Response(
        JSON.stringify({
          error: "Please sign in to analyze a case.",
        }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // ---------------------------------------------------------
    // 3. Read request
    // ---------------------------------------------------------

    const {
      caseText,
      language = "en",
      attachment,
    } = await req.json();

    // ---------------------------------------------------------
    // 4. Validate language
    // ---------------------------------------------------------

    if (!["en", "hi", "kn"].includes(language)) {
      return new Response(
        JSON.stringify({
          error: "Unsupported language.",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // ---------------------------------------------------------
    // 5. Validate attachment
    // ---------------------------------------------------------

    if (attachment?.dataBase64) {
      const allowedMimeTypes = [
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/jpg",
        "image/webp",
      ];

      if (
        typeof attachment.dataBase64 !== "string" ||
        attachment.dataBase64.length > 14_000_000 ||
        !allowedMimeTypes.includes(attachment.mimeType)
      ) {
        return new Response(
          JSON.stringify({
            error: "Unsupported or too large attachment.",
          }),
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
            },
          },
        );
      }
    }

    const hasText =
      typeof caseText === "string" &&
      caseText.trim().length >= 10;

    const hasAttachment =
      !!attachment?.dataBase64 &&
      !!attachment?.mimeType;

    if (!hasText && !hasAttachment) {
      return new Response(
        JSON.stringify({
          error:
            "Please provide a case description of at least 10 characters or attach a file.",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        },
      );
    }

    // ---------------------------------------------------------
    // 6. Gemini API key
    // ---------------------------------------------------------

    const GEMINI_API_KEY =
      Deno.env.get("GEMINI_API_KEY");

    if (!GEMINI_API_KEY) {
      throw new Error(
        "GEMINI_API_KEY is not configured.",
      );
    }

    // ---------------------------------------------------------
    // 7. Retrieve relevant legal provisions
    // ---------------------------------------------------------

    let references = "";

    if (hasText) {
      try {
        const serviceRoleKey = Deno.env.get(
          "SUPABASE_SERVICE_ROLE_KEY",
        );

        const words = caseText
          .replace(/[^\p{L}\p{N}\s]/gu, " ")
          .split(/\s+/)
          .filter((word: string) => word.length > 3)
          .slice(0, 30)
          .join(" OR ");

        if (serviceRoleKey && words) {
          const searchResponse = await fetch(
            `${sbUrl}/rest/v1/rpc/keyword_search_provisions`,
            {
              method: "POST",
              headers: {
                apikey: serviceRoleKey,
                Authorization: `Bearer ${serviceRoleKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                q: words,
                match_count: 8,
              }),
            },
          );

          if (searchResponse.ok) {
            const rows = await searchResponse.json();

            if (Array.isArray(rows) && rows.length > 0) {
              references =
                "\n\nRelevant legal provisions from the application's database. " +
                "Use these provisions when they are applicable:\n" +
                rows
                  .map(
                    (section: any) =>
                      `- ${section.act_code} ${section.section_number}: ${section.title} — ${String(
                        section.description ?? "",
                      ).slice(0, 300)} | Punishment: ${String(
                        section.punishment ?? "",
                      ).slice(0, 200)}`,
                  )
                  .join("\n");
            }
          }
        }
      } catch (error) {
        console.error(
          "Legal database grounding failed:",
          error,
        );
      }
    }

    // ---------------------------------------------------------
    // 8. System prompt
    // ---------------------------------------------------------

    const systemPrompt = `
You are an expert Indian legal information assistant.

Your task is to analyze the user's legal situation using Indian law.

${langInstructions[language] || langInstructions.en}

IMPORTANT LEGAL ACCURACY RULES:

1. Only discuss Indian law.

2. Do not use laws from other countries.

3. Be careful about the distinction between the Indian Penal Code (IPC)
   and the Bharatiya Nyaya Sanhita (BNS).

4. BNS came into force on 1 July 2024. Where the timing of an alleged
   offence matters, explain that the applicable law can depend on when
   the alleged conduct occurred.

5. Do not invent section numbers, legal provisions, punishments,
   court decisions, or legal facts.

6. If you are uncertain about a legal provision, clearly say that
   verification by a qualified advocate is required.

7. The analysis is informational and is NOT legal advice.

8. Do not claim that the user will definitely win or lose a case.

9. Do not make a definitive determination of guilt or innocence.

10. Keep explanations understandable for an ordinary citizen.

The application may provide relevant provisions retrieved from its
legal database. Prefer those provisions when they are applicable,
but do not blindly use irrelevant provisions.

You MUST return ONLY valid JSON.

Do not use markdown.

Do not use code fences.

The JSON must have this structure:

{
  "translated_input": "...",
  "case_summary": "...",
  "ipc_sections": [
    {
      "section": "...",
      "title": "...",
      "description": "...",
      "punishment": "...",
      "example": "..."
    }
  ],
  "law_explanation": "...",
  "possible_punishment": "...",
  "legal_precautions": ["..."],
  "next_legal_steps": ["..."],
  "recommended_lawyer_type": "...",
  "recommended_lawyer_type_display": "...",
  "disclaimer": "..."
}

FIELD REQUIREMENTS:

translated_input:

Translate or faithfully restate the user's case description
in the requested response language.

case_summary:

Give a simple summary of what appears to have happened.

ipc_sections:

List the relevant Indian legal provisions.

Use the section number and act correctly.

Do not invent provisions.

If there are no confidently identifiable provisions, return an empty array.

law_explanation:

Explain the relevant law in simple language and explain how
it may relate to the facts provided.

possible_punishment:

Explain possible statutory consequences only when sufficiently
supported by the applicable law.

Do not guarantee a punishment.

legal_precautions:

Provide practical and lawful precautions.

next_legal_steps:

Provide useful next steps in priority order.

recommended_lawyer_type:

Must be exactly ONE of:

Criminal
Civil
Corporate
Family
Cyber
Constitutional
Tax
Labour
Property
Consumer

recommended_lawyer_type_display:

Translate the selected lawyer type into the requested response language.

disclaimer:

Always include a clear statement that the result is informational
and not a substitute for advice from a qualified advocate.

${references}
`;

    // ---------------------------------------------------------
    // 9. Build user content
    // ---------------------------------------------------------

    const userText = hasText
      ? `Analyze the following legal case under Indian law:

${caseText.trim().slice(0, 5000)}`
      : `Analyze the attached legal document under Indian law.`;

    const parts: any[] = [
      {
        text: userText,
      },
    ];

    // ---------------------------------------------------------
    // 10. Add PDF/image if provided
    // ---------------------------------------------------------

    if (hasAttachment) {
      parts.push({
        inlineData: {
          mimeType: attachment.mimeType,
          data: attachment.dataBase64,
        },
      });
    }

    // ---------------------------------------------------------
    // 11. Gemini models
    // ---------------------------------------------------------
    //
    // Try the lower-demand / efficient model first.
    // If it is unavailable or overloaded, try the next model.
    //

    const models = [
      "gemini-3.5-flash-lite",
      "gemini-3.6-flash",
      "gemini-3.8-flash",
    ];

    let response: Response | null = null;
    let lastError = "";

    // ---------------------------------------------------------
    // 12. Try Gemini models with retry
    // ---------------------------------------------------------

    for (const model of models) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const geminiUrl =
            `https://generativelanguage.googleapis.com/v1beta/models/` +
            `${model}:generateContent?key=${encodeURIComponent(
              GEMINI_API_KEY,
            )}`;

          const currentResponse = await fetch(
            geminiUrl,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                systemInstruction: {
                  parts: [
                    {
                      text: systemPrompt,
                    },
                  ],
                },

                contents: [
                  {
                    role: "user",
                    parts,
                  },
                ],

                generationConfig: {
                  responseMimeType:
                    "application/json",
                },
              }),
            },
          );

          if (currentResponse.ok) {
            response = currentResponse;

            console.log(
              `Gemini ${model} succeeded on attempt ${attempt}`,
            );

            break;
          }

          const errorText =
            await currentResponse.text();

          console.error(
            `Gemini ${model} attempt ${attempt}: ${currentResponse.status}`,
            errorText,
          );

          lastError =
            `Gemini ${model} returned ${currentResponse.status}.`;

          // Authentication / request errors should not
          // waste time retrying the same request.
          if (
            currentResponse.status === 400 ||
            currentResponse.status === 401 ||
            currentResponse.status === 403
          ) {
            response = currentResponse;
            break;
          }

          // Retry overloaded / rate-limited / temporarily
          // unavailable models.
          if (
            currentResponse.status === 429 ||
            currentResponse.status === 503 ||
            currentResponse.status === 500 ||
            currentResponse.status === 502
          ) {
            await new Promise((resolve) =>
              setTimeout(resolve, 1500),
            );

            continue;
          }

          // For model-not-found or other errors,
          // move to the next model.
          break;
        } catch (error) {
          console.error(
            `Gemini ${model} attempt ${attempt} exception:`,
            error,
          );

          lastError =
            error instanceof Error
              ? error.message
              : "Gemini request failed.";

          await new Promise((resolve) =>
            setTimeout(resolve, 1000),
          );
        }
      }

      if (response?.ok) {
        break;
      }

      // If response is a permanent auth/request error,
      // stop trying other models.
      if (
        response &&
        [400, 401, 403].includes(
          response.status,
        )
      ) {
        break;
      }

      response = null;
    }

    // ---------------------------------------------------------
    // 13. Check Gemini response
    // ---------------------------------------------------------

    if (!response || !response.ok) {
      throw new Error(
        lastError ||
          "Gemini AI analysis failed. Please try again.",
      );
    }

    // ---------------------------------------------------------
    // 14. Read Gemini response
    // ---------------------------------------------------------

    const aiData = await response.json();

    const content =
      aiData?.candidates?.[0]?.content?.parts
        ?.map((part: any) => part?.text || "")
        .join("")
        .trim();

    if (!content) {
      console.error(
        "Unexpected Gemini response:",
        JSON.stringify(aiData),
      );

      throw new Error(
        "Gemini returned no analysis.",
      );
    }

    // ---------------------------------------------------------
    // 15. Parse JSON
    // ---------------------------------------------------------

    let analysis: any;

    try {
      const cleaned = content
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      analysis = JSON.parse(cleaned);
    } catch (error) {
      console.error(
        "Failed to parse Gemini JSON:",
        content,
      );

      analysis = {
        translated_input:
          language === "en"
            ? caseText || "Attached document"
            : "",

        case_summary: content,

        ipc_sections: [],

        law_explanation:
          "The AI response could not be converted into the expected structured format.",

        possible_punishment:
          "Please consult a qualified advocate for a legal assessment.",

        legal_precautions: [
          "Keep all relevant documents and evidence safely.",
          "Consult a qualified advocate before taking important legal action.",
        ],

        next_legal_steps: [
          "Seek advice from a qualified advocate.",
        ],

        recommended_lawyer_type: "Criminal",

        recommended_lawyer_type_display:
          language === "kn"
            ? "ಕ್ರಿಮಿನಲ್"
            : language === "hi"
              ? "आपराधिक"
              : "Criminal",

        disclaimer:
          "This analysis is for informational purposes only and does not constitute legal advice. Please consult a qualified advocate for advice specific to your situation.",
      };
    }

    // ---------------------------------------------------------
    // 16. Compatibility fields for existing frontend
    // ---------------------------------------------------------

    if (
      !analysis.summary &&
      analysis.case_summary
    ) {
      analysis.summary =
        analysis.case_summary;
    }

    if (
      !analysis.possible_punishments &&
      analysis.possible_punishment
    ) {
      analysis.possible_punishments = [
        analysis.possible_punishment,
      ];
    }

    if (
      !analysis.precautions &&
      analysis.legal_precautions
    ) {
      analysis.precautions =
        analysis.legal_precautions;
    }

    if (
      !analysis.next_actions &&
      analysis.next_legal_steps
    ) {
      analysis.next_actions =
        analysis.next_legal_steps;
    }

    // ---------------------------------------------------------
    // 17. Return successful response
    // ---------------------------------------------------------

    return new Response(
      JSON.stringify({
        analysis,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  } catch (error) {
    console.error(
      "analyze-case error:",
      error,
    );

    return new Response(
      JSON.stringify({
        error:
          error instanceof Error
            ? error.message
            : "Unknown error",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      },
    );
  }
});
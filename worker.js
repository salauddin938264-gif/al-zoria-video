// AL ZORIA AI VIDEO REMAKER — Free-Tier Cloudflare Worker Proxy for Gemini API
// Secrets required (set via `npx wrangler secret put GEMINI_API_KEY`):
//   GEMINI_API_KEY = your free Google AI Studio Gemini API key

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || "*";
    const corsHeaders = {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed. Use POST." }, 405, corsHeaders);
    }

    if (!env.GEMINI_API_KEY) {
      return jsonResponse(
        { error: "Server missing GEMINI_API_KEY secret. Run: npx wrangler secret put GEMINI_API_KEY" },
        500,
        corsHeaders
      );
    }

    try {
      const payload = await request.json();
      const {
        broadcastStyle = "BREAKING",
        userAngle = "",
        durationSec = 15,
        videoName = "uploaded-video.mp4",
        regenerateOnly = false,
        keyframes = [],
      } = payload || {};

      if (!Array.isArray(keyframes) || keyframes.length === 0) {
        return jsonResponse({ error: "At least one video keyframe is required." }, 400, corsHeaders);
      }

      const styleGuidance = {
        BREAKING: "Urgent international breaking news desk tone with crisp short Hindi sentences.",
        INVESTIGATIVE: "Analytical, authoritative special report tone in formal broadcast Hindi.",
        GLOBAL_ECONOMY: "Global business and policy newsroom style in clear Hindi.",
        TECH_SCIENCE: "Modern science, innovation, and technology correspondent style in Hindi.",
      }[broadcastStyle] || "International broadcast newsroom style in crisp Hindi.";

      const parts = [
        {
          text: [
            "You are the senior Hindi news producer at AL ZORIA International News Desk.",
            "Analyze the attached video keyframes chronologically to understand the real visual story.",
            `Broadcast style: ${styleGuidance}`,
            userAngle ? `Editorial context from producer: ${userAngle}` : "",
            `Source file: ${videoName}, Duration: ${Math.round(durationSec)} seconds.`,
            regenerateOnly
              ? "Write a fresh, newly phrased original Hindi news script from a different broadcast angle."
              : "Understand the full story and produce a completely original Hindi news report, headline, ticker, scene breakdown, and timed subtitle cues.",
            "Rules:",
            "1. Write completely original journalism in natural Devanagari Hindi suitable for broadcast voiceover.",
            "2. Never claim that re-editing or translating removes copyright.",
            "3. Ensure subtitleCues cover 0 to durationSec cleanly without overlapping.",
            "4. Return valid JSON strictly matching the requested schema.",
          ]
            .filter(Boolean)
            .join("\n"),
        },
      ];

      for (const frame of keyframes.slice(0, 6)) {
        if (!frame?.dataBase64) continue;
        parts.push({
          text: `Keyframe at ${frame.timestampLabel || "00:00"}:`,
        });
        parts.push({
          inline_data: {
            mime_type: frame.mimeType || "image/jpeg",
            data: frame.dataBase64,
          },
        });
      }

      const geminiBody = {
        contents: [{ role: "user", parts }],
        generationConfig: {
          temperature: regenerateOnly ? 0.85 : 0.55,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              categoryTag: { type: "STRING" },
              storySummaryEnglish: { type: "STRING" },
              storySummaryHindi: { type: "STRING" },
              headlineHindi: { type: "STRING" },
              tickerHindi: { type: "STRING" },
              scriptHindi: { type: "STRING" },
              sceneBeats: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    timeRange: { type: "STRING" },
                    descriptionEn: { type: "STRING" },
                    descriptionHi: { type: "STRING" },
                  },
                  required: ["timeRange", "descriptionEn", "descriptionHi"],
                },
              },
              subtitleCues: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    startSec: { type: "NUMBER" },
                    endSec: { type: "NUMBER" },
                    text: { type: "STRING" },
                  },
                  required: ["startSec", "endSec", "text"],
                },
              },
            },
            required: [
              "categoryTag",
              "storySummaryEnglish",
              "storySummaryHindi",
              "headlineHindi",
              "tickerHindi",
              "scriptHindi",
              "sceneBeats",
              "subtitleCues",
            ],
          },
        },
      };

      const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        env.GEMINI_API_KEY
      )}`;

      const upstream = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(geminiBody),
      });

      const upstreamJson = await upstream.json();
      if (!upstream.ok) {
        const msg = upstreamJson?.error?.message || `Gemini HTTP ${upstream.status}`;
        return jsonResponse({ error: msg }, upstream.status, corsHeaders);
      }

      const textOutput = upstreamJson?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textOutput) {
        return jsonResponse({ error: "Gemini returned an empty response." }, 502, corsHeaders);
      }

      const parsed = JSON.parse(textOutput);
      return jsonResponse(parsed, 200, corsHeaders);
    } catch (err) {
      return jsonResponse({ error: err?.message || "Worker execution failed" }, 500, corsHeaders);
    }
  },
};

function jsonResponse(obj, status, headers) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    },
  });
}

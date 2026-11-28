export const config = {
  runtime: 'edge',
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default async function handler(req) {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return new Response(
      JSON.stringify({ error: 'Server GEMINI_API_KEY is not configured' }),
      {
        status: 501,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    const { systemPrompt, userPrompt, stream = true } = await req.json();
    const payload = {
      systemInstruction: { parts: [{ text: systemPrompt || '' }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt || '' }] }],
      generationConfig: { temperature: 0.72 },
    };

    const models = ['gemini-3-flash-preview', 'gemini-3.1-flash-lite-preview'];

    for (const modelName of models) {
      if (stream) {
        const sseUrl =
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent` +
          `?alt=sse&key=${encodeURIComponent(geminiKey)}`;

        const upstream = await fetch(sseUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (upstream.ok && upstream.body) {
          return new Response(upstream.body, {
            status: 200,
            headers: {
              ...CORS_HEADERS,
              'Content-Type': 'text/event-stream; charset=utf-8',
              'Cache-Control': 'no-cache, no-transform',
            },
          });
        }
      } else {
        const stdUrl =
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent` +
          `?key=${encodeURIComponent(geminiKey)}`;

        const upstream = await fetch(stdUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (upstream.ok) {
          const data = await upstream.json();
          return new Response(JSON.stringify(data), {
            status: 200,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
          });
        }
      }
    }

    return new Response(
      JSON.stringify({ error: 'All upstream Gemini models returned busy/quota error' }),
      {
        status: 503,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Internal proxy error' }),
      {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  }
}

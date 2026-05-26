import fs from 'fs';
import path from 'path';

const MODELS = [
  'gemini-3.1-flash-image-preview',
  'gemini-2.5-flash-image',
];

export async function generateImage(prompt, outputPath, apiKey) {
  let lastError;

  for (const model of MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['IMAGE', 'TEXT'],
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        lastError = `${model}: HTTP ${res.status} - ${errText.slice(0, 200)}`;
        continue;
      }

      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imagePart = parts.find(p => p.inlineData?.mimeType?.startsWith('image/'));

      if (!imagePart) {
        lastError = `${model}: No image in response`;
        continue;
      }

      const buffer = Buffer.from(imagePart.inlineData.data, 'base64');
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(outputPath, buffer);
      return { success: true, model, size: buffer.length };
    } catch (err) {
      lastError = `${model}: ${err.message}`;
    }
  }

  return { success: false, error: lastError };
}

export function loadApiKey() {
  const envPaths = [
    path.resolve('agents/.env'),
    path.resolve('.env'),
  ];
  for (const envPath of envPaths) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf-8');
      const match = content.match(/^GEMINI_API_KEY=(.+)$/m);
      if (match) return match[1].trim();
    }
  }
  return process.env.GEMINI_API_KEY || null;
}

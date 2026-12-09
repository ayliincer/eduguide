
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-flash-latest';
const FALLBACK_MODEL = 'gemini-2.5-flash';
const endpointFor = (model: string) =>
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

const isRetryable = (status: number) => status === 429 || status >= 500;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function detectMimeType(base64: string): string {
    if (base64.startsWith('JVBER')) return 'application/pdf';
    if (base64.startsWith('iVBOR')) return 'image/png';
    if (base64.startsWith('UklGR')) return 'image/webp';
    if (base64.startsWith('R0lGOD')) return 'image/gif';
    return 'image/jpeg';
}

export async function analyzeImageWithGemini(
    base64Data: string,
    prompt: string,
    mimeType?: string,
): Promise<string> {
    if (!API_KEY) {
        throw new Error('EXPO_PUBLIC_GEMINI_API_KEY tanımlı değil (.env dosyasını kontrol edin).');
    }

    let data = base64Data;
    let type = mimeType;
    const dataUrl = /^data:([^;]+);base64,/.exec(data);
    if (dataUrl) {
        type = type || dataUrl[1];
        data = data.slice(dataUrl[0].length);
    }

    const body = JSON.stringify({
        contents: [
            {
                role: 'user',
                parts: [
                    { inline_data: { mime_type: type || detectMimeType(data), data } },
                    { text: prompt },
                ],
            },
        ],
        generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
        },
    });

    const attempts = [MODEL, MODEL, MODEL];
    if (FALLBACK_MODEL !== MODEL) attempts.push(FALLBACK_MODEL);

    let json: any = null;
    let lastError = '';
    for (let i = 0; i < attempts.length; i++) {
        if (i > 0 && attempts[i] === attempts[i - 1]) await sleep(1000 * i);

        const response = await fetch(endpointFor(attempts[i]), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
            body,
        });
        json = await response.json().catch(() => null);

        if (response.ok) {
            lastError = '';
            break;
        }
        lastError = json?.error?.message || `HTTP ${response.status}`;
        if (!isRetryable(response.status)) break;
    }

    if (lastError) {
        throw new Error(`Gemini isteği başarısız: ${lastError}`);
    }

    const text: string = (json?.candidates?.[0]?.content?.parts ?? [])
        .map((p: { text?: string }) => p.text ?? '')
        .join('')
        .trim();

    if (!text) {
        const reason = json?.promptFeedback?.blockReason || json?.candidates?.[0]?.finishReason;
        throw new Error(`Gemini boş cevap döndürdü${reason ? ` (${reason})` : ''}.`);
    }

    return text;
}

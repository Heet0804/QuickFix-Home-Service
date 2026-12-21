import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.1';

const SARVAM_API_KEY = Deno.env.get('SARVAM_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const TRANSLATION_VERSION = 3;
type DetectedLanguage = 'en' | 'hinglish' | 'other' | 'und';

type SarvamFailureReason =
  | 'credits'
  | 'auth'
  | 'rate_limit'
  | 'transient';

class SarvamError extends Error {
  constructor(
    public reason: SarvamFailureReason,
    public retryAfterSeconds: number
  ) {
    super(`Sarvam API unavailable: ${reason}`);
    this.name = 'SarvamError';
  }
}

let sarvamPausedUntil = 0;
let sarvamPauseReason: SarvamFailureReason = 'transient';

function checkSarvamAvailability(): void {
  const remaining = Math.ceil(
    (sarvamPausedUntil - Date.now()) / 1000
  );

  if (remaining > 0) {
    throw new SarvamError(
      sarvamPauseReason,
      remaining
    );
  }
}

async function classifySarvamError(
  response: Response
): Promise<SarvamError> {
  let code = '';

  try {
    const body = await response.json();
    code = String(
      body?.error?.code ?? body?.code ?? ''
    ).toLowerCase();
  } catch {
    // HTTP status remains available.
  }

  let reason: SarvamFailureReason = 'transient';
  let retryAfterSeconds = 60;

  if (
    response.status === 402 ||
    code === 'insufficient_quota_error'
  ) {
    reason = 'credits';
    retryAfterSeconds = 1800;
  } else if (
    response.status === 401 ||
    response.status === 403
  ) {
    reason = 'auth';
    retryAfterSeconds = 1800;
  } else if (response.status === 429) {
    reason = 'rate_limit';

    const header = response.headers.get('Retry-After');
    const seconds = Number(header);

    if (header && Number.isFinite(seconds)) {
      retryAfterSeconds = Math.max(60, Math.ceil(seconds));
    } else if (header) {
      const retryDate = Date.parse(header);

      if (Number.isFinite(retryDate)) {
        retryAfterSeconds = Math.max(
          60,
          Math.ceil((retryDate - Date.now()) / 1000)
        );
      }
    }
  }

  if (reason !== 'transient') {
    const pauseUntil =
      Date.now() + retryAfterSeconds * 1000;

    if (pauseUntil >= sarvamPausedUntil) {
      sarvamPausedUntil = pauseUntil;
      sarvamPauseReason = reason;
    }
  }

  return new SarvamError(reason, retryAfterSeconds);
}

async function detectInputLanguage(
  text: string,
  apiKey: string
): Promise<DetectedLanguage> {
  const input = text.trim();
  if (!input) return 'und';

  // Native-script and mixed-script input must be converted.
  const hasNonLatinLetters = Array.from(input).some(
    char =>
      /\p{L}/u.test(char) &&
      !/\p{Script=Latin}/u.test(char)
  );

  if (hasNonLatinLetters) return 'other';

  checkSarvamAvailability();

  try {
    const response = await fetch(
      'https://api.sarvam.ai/text-lid',
      {
        method: 'POST',
        signal: AbortSignal.timeout(8000),
        headers: {
          'Content-Type': 'application/json',
          'api-subscription-key': apiKey,
        },
        body: JSON.stringify({
          input: input.slice(0, 1000),
        }),
      }
    );

    if (!response.ok) {
      throw await classifySarvamError(response);
    }

    const result = await response.json();
    if (
      result.language_code === 'en-IN' &&
      result.script_code === 'Latn'
    ) {
      return 'en';
    }

    if (
      result.language_code === 'hi-IN' &&
      result.script_code === 'Latn'
    ) {
      return 'hinglish';
    }

    if (result.language_code && result.script_code) {
      return 'other';
    }

    return 'und';
  } catch (error) {
    if (error instanceof SarvamError) {
      throw error;
    }

    console.warn('[QuickFix] Language detection unavailable');

    throw new SarvamError('transient', 60);
  }
}

function qfCors(req: Request): Record<string, string> | null {
  const origin = req.headers.get('Origin');
  const extra = (Deno.env.get('QUICKFIX_ALLOWED_ORIGINS') || '').split(',').map(s => s.trim()).filter(Boolean);
  const origins = new Set([
    'https://quickfix-phi-bice.vercel.app',
    'http://localhost:5500', 'http://127.0.0.1:5500',
    'http://localhost:3000', 'http://127.0.0.1:3000',
    ...extra.filter(s => {
      try { const u = new URL(s); return ['http:', 'https:'].includes(u.protocol) && u.origin === s; } catch { return false; }
    }),
  ]);
  if (origin !== null && !origins.has(origin)) return null;
  return {
    'Vary': 'Origin',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    ...(origin !== null ? { 'Access-Control-Allow-Origin': origin } : {}),
  };
}

type Target = {
  code: string;
  mode?: string;
  script?: string;
};

const LANGS: Record<string, Target> = {
  en: {
    code: 'en-IN',
    mode: 'modern-colloquial'
  },
  hinglish: {
    code: 'hi-IN',
    mode: 'code-mixed',
    script: 'roman'
  },
};

async function translate(text: string, t: Target): Promise<string> {
  const body: Record<string, unknown> = {
    input: text.slice(0, 1000),
    source_language_code: 'auto',
    target_language_code: t.code,
    model: 'mayura:v1',
    mode: t.mode ?? 'modern-colloquial',
    numerals_format: 'international',
  };
  if (t.script) body.output_script = t.script;

  checkSarvamAvailability();

  let r: Response;

  try {
    r = await fetch('https://api.sarvam.ai/translate', {
      method: 'POST',
      signal: AbortSignal.timeout(12000),
      headers: { 'api-subscription-key': SARVAM_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new SarvamError('transient', 60);
  }

  if (!r.ok) {
    throw await classifySarvamError(r);
  }

  const result = await r.json();
  const translatedText =
    typeof result.translated_text === 'string'
      ? result.translated_text.trim()
      : '';

  if (!translatedText) {
    throw new Error('Sarvam returned an empty translation');
  }

  // All worker descriptions must use Roman script.
  const nonRomanLetters = [...translatedText].some(
    char => /\p{L}/u.test(char) && !/\p{Script=Latin}/u.test(char)
  );

  if (nonRomanLetters) {
    throw new Error('Translation contains non-Roman letters');
  }

  return translatedText;
}

Deno.serve(async (req) => {
  const corsHeaders = qfCors(req);
  if (!corsHeaders) return new Response(null, { status: 403, headers: { Vary: "Origin" } });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Missing Authorization header' }, 401);

  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: authErr } = await userClient.auth.getUser();
  if (authErr || !user) return json({ error: 'Unauthorized' }, 401);

  let requestId = '';
  try { requestId = String((await req.json()).request_id || ''); } catch { /* ignore */ }
  if (!/^[0-9a-f-]{36}$/i.test(requestId)) return json({ error: 'Invalid request_id' }, 400);
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
  const { data: sr } = await admin.from('service_requests')
  .select('id,user_id,category,description_original,description_lang,status')
  .eq('id', requestId).maybeSingle();
  if (!sr) {
    return json({ error: 'Request not found' }, 404);
  }

  if (sr.status !== 'open') {
    return json({ error: 'Request is not open' }, 400);
  }

  const isOwner = sr.user_id === user.id;
  let wanted: string[] = [];

  if (isOwner) {
    return json({
      success: true,
      translated: [],
      failed: []
    });
  } else {
    // Worker: verify access using the authenticated RPC.
    const { data: allowedRequests, error: accessErr } =
      await userClient.rpc('get_worker_requests');

    if (accessErr) {
      return json({
        error: 'Unable to verify request access'
      }, 500);
    }

    const allowed = (allowedRequests ?? []).some(
      (r: { id: string }) => r.id === requestId
    );

    if (!allowed) {
      return json({ error: 'Request not found' }, 404);
    }

    const { data: worker, error: workerErr } = await admin
      .from('workers')
      .select('preferred_language')
      .eq('id', user.id)
      .eq('verification_status', 'approved')
      .maybeSingle();

    if (workerErr || !worker) {
      return json({
        error: 'Worker access denied'
      }, 403);
    }

    // Workers can generate only their own preferred language.
    wanted = [String(worker.preferred_language || 'en')];
  }

  wanted = wanted.filter(
    lang => Object.prototype.hasOwnProperty.call(LANGS, lang)
  );

  // Reuse only current Roman-script translations
  const { data: have, error: cacheErr } = await admin
    .from('request_translations')
    .select('lang')
    .eq('request_id', requestId)
    .eq('translation_version', TRANSLATION_VERSION);

  if (cacheErr) {
    console.error('Translation cache lookup failed:', cacheErr.message);
    return json({ error: 'Unable to read translation cache' }, 500);
  }

  const done = new Set((have ?? []).map((h) => h.lang as string));
  const todo = wanted.filter((l) => !done.has(l));
  let sourceLanguage: DetectedLanguage = 'und';
  if (
    sr.description_lang === 'en' ||
    sr.description_lang === 'hinglish' ||
    sr.description_lang === 'other'
  ) {
    sourceLanguage = sr.description_lang;
  }

  // Detect only when a translation is needed
  // and the source language is still unknown.
  if (todo.length > 0 && sourceLanguage === 'und') {
    try {
      sourceLanguage = await detectInputLanguage(
        sr.description_original,
        SARVAM_API_KEY
      );
    } catch (error) {
      const failure = error instanceof SarvamError
        ? error
        : new SarvamError('transient', 60);

      return json({
        success: false,
        translated: [],
        failed: todo,
        reason: failure.reason,
        retry_after_s: failure.retryAfterSeconds
      });
    }

    // Save successful detection for future reuse.
    if (sourceLanguage !== 'und') {
      const { error: languageUpdateError } = await admin
        .from('service_requests')
        .update({
          description_lang: sourceLanguage
        })
        .eq('id', requestId)
        .eq('description_lang', 'und');

      if (languageUpdateError) {
        console.warn(
          '[QuickFix] Unable to save detected language:',
          languageUpdateError.message
        );
      }
    }
  }

  const results = await Promise.allSettled(
    todo.map(async (lang) => {
      // Same language: preserve the exact stored description.
      if (sourceLanguage === lang) {
        return {
          lang,
          text: sr.description_original
        };
      }

      // Different or unknown language: translate normally.
      return {
        lang,
        text: await translate(
          sr.description_original,
          LANGS[lang]
        )
      };
    }),
  );

  const rows: {
    request_id: string;
    lang: string;
    translated_text: string;
    translation_version: number;
  }[] = [];
  const failed: string[] = [];
  let failureReason: SarvamFailureReason | null = null;
  let retryAfterSeconds = 0;

  results.forEach((r, i) => {
    if (r.status === 'fulfilled' && r.value.text) {
      rows.push({
        request_id: requestId,
        lang: r.value.lang,
        translated_text: r.value.text,
        translation_version: TRANSLATION_VERSION,
      });
    } else {
      failed.push(todo[i]);

      const failure =
        r.status === 'rejected' &&
        r.reason instanceof SarvamError
          ? r.reason
          : new SarvamError('transient', 60);

      if (
        failureReason === null ||
        failure.retryAfterSeconds > retryAfterSeconds
      ) {
        failureReason = failure.reason;
        retryAfterSeconds = failure.retryAfterSeconds;
      }

      console.warn(
        '[QuickFix] Translation failed:',
        todo[i],
        failure.reason
      );
    }
  });

  if (rows.length) {
    const { error: upErr } = await admin.from('request_translations')
      .upsert(rows, { onConflict: 'request_id,lang' });
    if (upErr) {
      console.error(
        '[QuickFix] Translation cache write failed'
      );

      return json({
        error: 'Unable to save translation cache'
      }, 500);
    }
  }

  return json({
    success: failed.length === 0,
    translated: rows.map((r) => r.lang),
    failed,
    reason: failureReason,
    retry_after_s: retryAfterSeconds
  });
});
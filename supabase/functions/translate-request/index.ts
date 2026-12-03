import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SARVAM_API_KEY = Deno.env.get('SARVAM_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const TRANSLATION_VERSION = 3;
type DetectedLanguage = 'en' | 'hinglish' | 'other' | 'und';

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
  try {
    const response = await fetch(
      'https://api.sarvam.ai/text-lid',
      {
        method: 'POST',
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
      console.warn(
        '[QuickFix] Language detection failed:',
        response.status
      );

      return 'und';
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
  } catch {
    console.warn('[QuickFix] Language detection unavailable');
    return 'und';
  }
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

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

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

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
  const r = await fetch('https://api.sarvam.ai/translate', {
    method: 'POST',
    headers: { 'api-subscription-key': SARVAM_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    console.error('Sarvam translation failed:', r.status);

    throw new Error(
      `Translation API failed with status ${r.status}`
    );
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
    // Customer: generate translations for category languages.
    const { data: ws, error: workersErr } = await admin
      .from('workers')
      .select('preferred_language')
      .ilike('skill', sr.category.trim())
      .eq('verification_status', 'approved');

    if (workersErr) {
      return json({
        error: 'Unable to load worker languages'
      }, 500);
    }

    wanted = [...new Set(
      (ws ?? []).map(
        w => String(w.preferred_language || 'en')
      )
    )];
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
    sourceLanguage = await detectInputLanguage(
      sr.description_original,
      SARVAM_API_KEY
    );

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
      if (r.status === 'rejected') console.error('translate failed', todo[i], String(r.reason));
    }
  });

  if (rows.length) {
    const { error: upErr } = await admin.from('request_translations')
      .upsert(rows, { onConflict: 'request_id,lang' });
    if (upErr) return json({ error: upErr.message }, 500);
  }

  return json({ success: true, translated: rows.map((r) => r.lang), failed });
});
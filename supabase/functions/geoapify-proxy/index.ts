import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.1';

const GEOAPIFY_API_KEY = Deno.env.get('GEOAPIFY_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } }
  });
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const url = new URL(req.url);
  const type = url.searchParams.get('type');
  let geoapifyUrl;
  if (type === 'quotation-routing') {
    const respond = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), {
        status,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      });

    const quoteId = url.searchParams.get('quote_id');
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!quoteId || !uuidPattern.test(quoteId)) {
      return respond({ error: 'Invalid quotation ID' }, 400);
    }

    try {
      const adminClient = createClient(
        SUPABASE_URL,
        SUPABASE_SERVICE_ROLE_KEY,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
        }
      );

      const { data: points, error: pointsError } =
        await adminClient.rpc(
          'get_private_quote_route_points',
          {
            p_quote_id: quoteId,
            p_customer_id: user.id,
          }
        );

      if (pointsError) {
        return respond(
          { error: 'Unable to retrieve quotation route' },
          500
        );
      }

      const point = points?.[0];
      if (!point) {
        return respond(
          { error: 'Quotation route unavailable' },
          404
        );
      }

      const routeUrl = new URL(
        'https://api.geoapify.com/v1/routing'
      );

      routeUrl.searchParams.set(
        'waypoints',
        `${point.worker_lat},${point.worker_lng}|${point.customer_lat},${point.customer_lng}`
      );

      routeUrl.searchParams.set('mode', 'drive');
      routeUrl.searchParams.set(
        'apiKey',
        GEOAPIFY_API_KEY
      );

      const routeResponse = await fetch(
        routeUrl.toString(),
        {
          signal: AbortSignal.timeout(15000),
        }
      );

      if (!routeResponse.ok) {
        return respond(
          { error: 'Routing service unavailable' },
          502
        );
      }

      const routeData = await routeResponse.json();
      const properties =
        routeData?.features?.[0]?.properties;

      const distance = properties?.distance;
      const duration = properties?.time;

      if (
        typeof distance !== 'number' ||
        typeof duration !== 'number' ||
        !Number.isFinite(distance) ||
        !Number.isFinite(duration) ||
        distance < 0 ||
        duration < 0
      ) {
        return respond(
          { error: 'Invalid routing result' },
          502
        );
      }

      // Return only approximate route metrics.
      // Never return coordinates or route geometry.

      return respond({
        distance: Math.round(distance / 100) * 100,
        duration: Math.round(duration / 60) * 60,
      });
    } catch {
      return respond(
        { error: 'Quotation routing unavailable' },
        502
      );
    }
  } else if (type === 'reverse') {
    const lat = url.searchParams.get('lat');
    const lon = url.searchParams.get('lon');
    if (!lat || !lon) {
      return new Response(JSON.stringify({ error: 'Missing lat/lon' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) {
      return new Response(JSON.stringify({ error: 'lat/lon must be numbers' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    geoapifyUrl = `https://api.geoapify.com/v1/geocode/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&apiKey=${GEOAPIFY_API_KEY}`;
  } else if (type === 'routing') {
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    const mode = url.searchParams.get('mode') || 'drive';
    if (!from || !to) {
      return new Response(JSON.stringify({ error: 'Missing from/to' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const point = /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/;
    const modes = ['drive', 'walk', 'bicycle', 'motorcycle'];
    if (!point.test(from) || !point.test(to) || !modes.includes(mode)) {
      return new Response(JSON.stringify({ error: 'Invalid from/to/mode' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    geoapifyUrl = `https://api.geoapify.com/v1/routing?waypoints=${from}|${to}&mode=${mode}&apiKey=${GEOAPIFY_API_KEY}`;
  } else {
    return new Response(JSON.stringify({ error: 'Invalid or missing type param (expected reverse|routing|quotation-routing)' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const geoRes = await fetch(geoapifyUrl);
  const body = await geoRes.text();

  return new Response(body, {
    status: geoRes.status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
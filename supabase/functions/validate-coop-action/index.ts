// Supabase Edge Function: Authoritative validation for cooperative puzzle & quest actions
// Deploy with: supabase functions deploy validate-coop-action

interface CoopActionPayload {
  roomCode: string;
  puzzleId: string;
  state: string;
  actorId: string;
}

const ALLOWED_STATES = new Set(['dormant', 'illuminated', 'resonating', 'unlocked', 'completed']);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    const body = (await req.json()) as CoopActionPayload;
    const valid =
      Boolean(body.roomCode && /^[A-Z0-9]{6}$/.test(body.roomCode)) &&
      Boolean(body.puzzleId) &&
      Boolean(body.actorId) &&
      ALLOWED_STATES.has(body.state);

    return new Response(
      JSON.stringify({
        valid,
        verifiedAt: new Date().toISOString(),
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ valid: false, error: String(err) }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

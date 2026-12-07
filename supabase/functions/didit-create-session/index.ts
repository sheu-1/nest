// Supabase Edge Function: didit-create-session
// Creates a Didit KYC verification session for the authenticated user.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DIDIT_SESSION_URL = 'https://verification.didit.me/v3/session/';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return json({ error: 'Missing Authorization header' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authErr } = await supabaseUser.auth.getUser();
    if (authErr || !user) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const diditApiKey = Deno.env.get('DIDIT_API_KEY');
    const workflowId = Deno.env.get('DIDIT_WORKFLOW_ID');
    if (!diditApiKey || !workflowId) {
      return json({ error: 'Didit verification is not configured on the server.' }, 500);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Prevent unnecessary sessions if already verified
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('verification_status, name, email')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.verification_status === 'verified') {
      return json({ status: 'verified', message: 'Your identity is already verified.' });
    }

    let body: { callback?: string; documentType?: string } = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const defaultCallback = `${supabaseUrl}/functions/v1/didit-webhook?callback=1`;
    const callbackUrl = body.callback && body.callback.startsWith('http')
      ? body.callback
      : defaultCallback;

    const diditRes = await fetch(DIDIT_SESSION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': diditApiKey,
      },
      body: JSON.stringify({
        workflow_id: workflowId,
        vendor_data: user.id,
        callback: callbackUrl,
        metadata: {
          user_id: user.id,
          email: user.email ?? profile?.email ?? null,
        },
      }),
    });

    const diditData = await diditRes.json();
    if (!diditRes.ok) {
      console.error('Didit create-session error:', diditRes.status, diditData);
      return json(
        { error: diditData?.detail || diditData?.message || 'Could not start verification session.' },
        400,
      );
    }

    const sessionId = diditData.session_id || diditData.id;
    const verificationUrl = diditData.url;

    if (!verificationUrl) {
      return json({ error: 'Didit did not return a verification URL.' }, 502);
    }

    // Record session on id_verifications so webhook can always match it
    await supabaseAdmin
      .from('id_verifications')
      .upsert(
        {
          user_id: user.id,
          document_type: body.documentType || 'national_id',
          status: 'pending',
          rejection_reason: null,
          raw_response: {
            provider: 'didit',
            session_id: sessionId,
            workflow_id: workflowId,
            didit_status: diditData.status ?? 'Not Started',
            created_at: new Date().toISOString(),
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    return json({
      url: verificationUrl,
      session_id: sessionId,
      status: diditData.status ?? 'Not Started',
    });
  } catch (err: any) {
    console.error('didit-create-session unhandled error:', err);
    return json({ error: err?.message || 'Internal error' }, 500);
  }
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

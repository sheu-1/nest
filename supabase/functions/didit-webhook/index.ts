// Supabase Edge Function: didit-webhook
// Receives Didit KYC webhook updates (and handles the HTTPS redirect callback back into Nest).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-signature, x-signature-v2, x-signature-simple, x-timestamp',
};

const APP_CALLBACK_URL = 'nest-app://(landlord)/verify-id?didit=done';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  // Handle browser return from Didit back to the mobile app
  if (req.method === 'GET') {
    const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Returning to Nest...</title>
    <meta http-equiv="refresh" content="0;url=${APP_CALLBACK_URL}" />
    <style>
      body { font-family: system-ui, sans-serif; background: #F5F7F2; color: #0F3D2E; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; text-align: center; }
      .card { background: #fff; padding: 28px 24px; border-radius: 16px; max-width: 360px; box-shadow: 0 6px 24px rgba(0,0,0,0.08); }
      a { display: inline-block; margin-top: 16px; background: #0B6B4F; color: #fff; text-decoration: none; padding: 12px 20px; border-radius: 10px; font-weight: 600; }
    </style>
  </head>
  <body>
    <div class="card">
      <h2>Verification Submitted</h2>
      <p>Returning you to the Nest app now...</p>
      <a href="${APP_CALLBACK_URL}">Open Nest App</a>
    </div>
    <script>window.location.href = "${APP_CALLBACK_URL}";</script>
  </body>
</html>`;
    return new Response(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  try {
    const rawBody = await req.text();
    let payload: any = {};
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return json({ error: 'Invalid JSON payload' }, 400);
    }

    const webhookSecret = Deno.env.get('DIDIT_WEBHOOK_SECRET');
    const diditApiKey = Deno.env.get('DIDIT_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // 1. Verify HMAC signature if DIDIT_WEBHOOK_SECRET is configured
    if (webhookSecret) {
      const simpleSig = req.headers.get('x-signature-simple');
      const rawSig = req.headers.get('x-signature');

      let verified = false;
      if (simpleSig && payload.session_id && payload.status != null && payload.created_at != null) {
        const simpleData = `${payload.session_id}|${payload.status}|${payload.created_at}`;
        verified = await verifyHmacHex(webhookSecret, simpleData, simpleSig);
      }
      if (!verified && rawSig) {
        verified = await verifyHmacHex(webhookSecret, rawBody, rawSig);
      }
      if (!verified) {
        console.warn('Didit webhook signature mismatch');
        return json({ error: 'Invalid webhook signature' }, 401);
      }
    }

    const sessionId: string | undefined = payload.session_id || payload.id;
    let vendorData: string | undefined = payload.vendor_data || payload.metadata?.user_id;
    let diditStatus: string = payload.status || payload.decision?.status || '';
    let decision: any = payload.decision || {};

    // 2. If DIDIT_WEBHOOK_SECRET is not set yet, verify status authoritatively via Didit API
    if (!webhookSecret && diditApiKey && sessionId) {
      try {
        const checkRes = await fetch(`https://verification.didit.me/v3/session/${sessionId}/decision/`, {
          headers: { 'x-api-key': diditApiKey },
        });
        if (checkRes.ok) {
          const authoritative = await checkRes.json();
          diditStatus = authoritative.status || diditStatus;
          vendorData = authoritative.vendor_data || vendorData;
          decision = authoritative;
        } else {
          console.warn('Didit authoritative check returned:', checkRes.status);
        }
      } catch (err) {
        console.warn('Didit authoritative check error:', err);
      }
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Resolve user ID via vendor_data or stored session_id
    let userId = vendorData;
    if (!userId && sessionId) {
      const { data: existing } = await supabaseAdmin
        .from('id_verifications')
        .select('user_id')
        .contains('raw_response', { session_id: sessionId })
        .maybeSingle();
      userId = existing?.user_id;
    }

    if (!userId) {
      console.warn('Didit webhook received without resolvable userId:', sessionId);
      return json({ ok: true, ignored: 'No matching user_id' });
    }

    // Map Didit session status to Nest verification status
    const normalized = (diditStatus || '').toLowerCase();
    let mappedStatus: 'verified' | 'rejected' | 'pending' | null = null;
    if (normalized === 'approved') {
      mappedStatus = 'verified';
    } else if (normalized === 'declined') {
      mappedStatus = 'rejected';
    } else if (normalized === 'in review' || normalized === 'in progress') {
      mappedStatus = 'pending';
    } else if (normalized === 'abandoned' || normalized === 'expired') {
      // Only move to rejected/unverified if not already verified
      mappedStatus = null;
    }

    if (!mappedStatus) {
      return json({ ok: true, status: diditStatus, ignored: 'Intermediate status' });
    }

    const idInfo = decision?.id_verification || decision?.id_verifications?.[0] || {};
    const extractedName =
      idInfo.full_name ||
      [idInfo.first_name, idInfo.last_name].filter(Boolean).join(' ') ||
      null;
    const extractedIdNumber = idInfo.document_number || idInfo.personal_number || null;
    const extractedDob = idInfo.date_of_birth || null;
    const extractedExpiry = idInfo.expiration_date || null;

    let rejectionReason: string | null = null;
    if (mappedStatus === 'rejected') {
      const warnings = decision?.warnings || idInfo?.warnings || [];
      rejectionReason = Array.isArray(warnings) && warnings.length > 0
        ? warnings.map((w: any) => w?.short_description || w?.risk || String(w)).join('; ')
        : 'Identity verification was declined. Please retry with a clear, valid ID document.';
    }

    await supabaseAdmin
      .from('id_verifications')
      .upsert(
        {
          user_id: userId,
          document_type: mapDocType(idInfo.document_type),
          status: mappedStatus,
          extracted_name: extractedName,
          extracted_id_number: extractedIdNumber,
          extracted_dob: extractedDob,
          extracted_expiry: extractedExpiry,
          rejection_reason: rejectionReason,
          raw_response: {
            provider: 'didit',
            session_id: sessionId,
            workflow_id: payload.workflow_id ?? null,
            didit_status: diditStatus,
            webhook_type: payload.webhook_type ?? 'status.updated',
            updated_at: new Date().toISOString(),
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    const profileUpdates: Record<string, any> = { verification_status: mappedStatus };
    if (mappedStatus === 'verified' && extractedIdNumber) {
      profileUpdates.id_number = extractedIdNumber;
    }

    await supabaseAdmin
      .from('profiles')
      .update(profileUpdates)
      .eq('id', userId);

    return json({ ok: true, user_id: userId, status: mappedStatus });
  } catch (err: any) {
    console.error('didit-webhook error:', err);
    return json({ error: err?.message || 'Internal error' }, 500);
  }
});

function mapDocType(raw?: string): 'national_id' | 'passport' | 'drivers_license' {
  const s = (raw || '').toLowerCase();
  if (s.includes('passport')) return 'passport';
  if (s.includes('driver') || s.includes('license')) return 'drivers_license';
  return 'national_id';
}

async function verifyHmacHex(secret: string, message: string, signatureHex: string): Promise<boolean> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  const computedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (computedHex.length !== signatureHex.length) return false;
  let diff = 0;
  for (let i = 0; i < computedHex.length; i++) {
    diff |= computedHex.charCodeAt(i) ^ signatureHex.toLowerCase().charCodeAt(i);
  }
  return diff === 0;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

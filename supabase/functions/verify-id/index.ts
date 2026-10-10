// Supabase Edge Function: verify-id
// Deno runtime — deploy with: supabase functions deploy verify-id
// Required secret: supabase secrets set IDANALYZER_API_KEY=<your_key>

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ── ID Analyzer v2 API base URL ────────────────────────────────────────────
const IDA_SCAN_URL = 'https://api2.idanalyzer.com/scan';

// ── Document type → human label mapping ────────────────────────────────────
const DOC_TYPE_LABELS: Record<string, string> = {
  national_id:      'Kenya National ID',
  passport:         'Passport',
  drivers_license:  "Driver's License",
};

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  try {
    // ── 1. Authenticate the caller via Supabase JWT ─────────────────────────
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonError('Missing Authorization header', 401);
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return jsonError('Unauthorized', 401);
    }

    // ── 2. Parse request body ────────────────────────────────────────────────
    const body = await req.json();
    const { imageBase64, documentType } = body as {
      imageBase64: string;
      documentType: 'national_id' | 'passport' | 'drivers_license';
    };

    if (!imageBase64 || !documentType) {
      return jsonError('imageBase64 and documentType are required', 400);
    }

    if (!['national_id', 'passport', 'drivers_license'].includes(documentType)) {
      return jsonError('Invalid documentType', 400);
    }

    // ── 3. Check for existing verified record (prevent re-verification abuse) ─
    const { data: existingVerification } = await supabaseAdmin
      .from('id_verifications')
      .select('status')
      .eq('user_id', user.id)
      .eq('status', 'verified')
      .maybeSingle();

    if (existingVerification) {
      return jsonResponse({ status: 'verified', message: 'Identity already verified.' });
    }

    // ── 4. Get API key from Supabase secrets ────────────────────────────────
    const apiKey = Deno.env.get('IDANALYZER_API_KEY');
    if (!apiKey || apiKey === 'YOUR_IDANALYZER_API_KEY_HERE') {
      console.error('IDANALYZER_API_KEY secret not configured');
      return jsonError('Verification service temporarily unavailable. Please try again later.', 503);
    }

    // ── 5. Call ID Analyzer v2 /scan ─────────────────────────────────────────
    let idaResponse: Response;
    try {
      idaResponse = await fetch(IDA_SCAN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': apiKey,
        },
        body: JSON.stringify({
          document:  imageBase64,      // base64 encoded image
          saveFile:  false,            // IMPORTANT: data protection — don't store image on IDA servers
          outputImage: false,          // don't return image in response
          region:    'KE',             // Kenya — optimises OCR for KE documents
        }),
      });
    } catch (networkErr) {
      console.error('ID Analyzer network error:', networkErr);
      return jsonError('Could not reach verification service. Check your internet connection and try again.', 502);
    }

    const idaBody = await idaResponse.json();
    console.log('IDA response status:', idaResponse.status);

    // ── 6. Handle API-level errors ───────────────────────────────────────────
    if (!idaResponse.ok) {
      // Handle quota exceeded
      if (idaResponse.status === 429 || idaBody?.code === 9) {
        console.warn('ID Analyzer quota exceeded');
        await logUsageWarning(supabaseAdmin, 'quota_exceeded');
        return jsonError(
          'Our monthly verification quota has been reached. Please contact support or try again next month.',
          429
        );
      }
      // Handle invalid image
      if (idaBody?.code === 4 || idaBody?.code === 5) {
        return jsonError('Image quality is too low. Please take a clearer photo in good lighting.', 422);
      }
      // Handle unsupported document
      if (idaBody?.code === 11) {
        return jsonError('Document type not supported. Please use a Kenyan National ID, Passport, or Driver\'s License.', 422);
      }

      console.error('ID Analyzer error:', idaBody);
      return jsonError(`Verification failed. ID Analyzer responded with status ${idaResponse.status}: ${JSON.stringify(idaBody)}`, 422);
    }

    // ── 7. Parse the IDA response ────────────────────────────────────────────
    const decision     = idaBody?.decision ?? 'reject';          // 'accept' | 'reject' | 'review'
    const data         = idaBody?.data ?? {};
    const authentication = idaBody?.authentication ?? {};

    const extractedName     = data.fullName       ?? data.firstName ?? null;
    const extractedIdNumber = data.documentNumber ?? data.idNumber  ?? null;
    const extractedDob      = data.dob            ?? null;
    const extractedExpiry   = data.expiry         ?? null;
    const authScore         = authentication.score ?? 0;

    // Map IDA decision → our internal status
    let status: 'verified' | 'rejected' | 'pending';
    let rejectionReason: string | null = null;

    if (decision === 'accept') {
      status = 'verified';
    } else if (decision === 'review') {
      // Low confidence — mark pending for admin review
      status = 'pending';
    } else {
      status = 'rejected';
      // Build a user-friendly rejection reason
      const warnings = idaBody?.warning ?? [];
      if (warnings.includes('DOCUMENT_EXPIRED')) {
        rejectionReason = 'The document appears to be expired.';
      } else if (warnings.includes('IMAGE_LOW_QUALITY') || authScore < 30) {
        rejectionReason = 'Image quality too low. Please photograph the ID in good lighting on a flat surface.';
      } else if (warnings.includes('DOCUMENT_FRAUD') || warnings.includes('TAMPERED')) {
        rejectionReason = 'The document could not be authenticated. Please use an original, unedited document.';
      } else {
        rejectionReason = 'Verification was unsuccessful. Please ensure the document is a valid Kenyan ID, Passport, or Driver\'s License.';
      }
    }

    // ── 8. Write to id_verifications table (raw image never stored) ──────────
    const { error: insertError } = await supabaseAdmin
      .from('id_verifications')
      .upsert({
        user_id:             user.id,
        document_type:       documentType,
        status,
        extracted_name:      extractedName,
        extracted_id_number: extractedIdNumber,
        extracted_dob:       extractedDob,
        extracted_expiry:    extractedExpiry,
        rejection_reason:    rejectionReason,
        api_credits_used:    1,
        // Store only the structured data fields in raw_response, NOT the image
        raw_response: {
          decision,
          authScore,
          documentType: data.documentType ?? null,
          nationality:  data.nationality  ?? null,
          warnings:     idaBody?.warning  ?? [],
          timestamp:    new Date().toISOString(),
        },
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',   // update existing row for same user
      });

    if (insertError) {
      console.error('DB insert error:', insertError);
      return jsonError('Failed to save verification result.', 500);
    }

    // ── 9. Update profiles.verification_status ───────────────────────────────
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ verification_status: status })
      .eq('id', user.id);

    if (profileError) {
      console.error('Profile update error:', profileError);
      // Non-fatal — verification record saved, profile will sync on next load
    }

    // ── 10. Return simplified response (never leak raw API response) ─────────
    const message =
      status === 'verified' ? 'Identity verified successfully!' :
      status === 'pending'  ? 'Your document is under review. We\'ll notify you shortly.' :
      rejectionReason ?? 'Verification unsuccessful.';

    return jsonResponse({
      status,
      extractedName,
      message,
      ...(status === 'rejected' ? { rejectionReason } : {}),
    });

  } catch (err) {
    console.error('Unhandled error in verify-id:', err);
    return jsonError('An unexpected error occurred. Please try again.', 500);
  }
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

function jsonError(message: string, _status: number): Response {
  // Always return 200 so supabase-js doesn't throw a generic FunctionsHttpError
  // which hides our custom error message from the frontend.
  return new Response(JSON.stringify({ status: 'rejected', message }), {
    status: 200,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

async function logUsageWarning(supabaseAdmin: ReturnType<typeof createClient>, type: string) {
  try {
    await supabaseAdmin.from('id_verifications').insert({
      user_id: '00000000-0000-0000-0000-000000000000', // system entry
      document_type: 'national_id',
      status: 'rejected',
      rejection_reason: `system:${type}`,
      raw_response: { event: type, timestamp: new Date().toISOString() },
    });
  } catch (_) {
    // Best effort logging
  }
}

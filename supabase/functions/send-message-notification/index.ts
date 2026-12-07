// Supabase Edge Function: send-message-notification
// Sends an Expo push notification to the recipient when a new in-app chat message is sent.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotifyBody {
  conversationId: string;
  recipientId?: string;
  senderName?: string;
  messageText: string;
  listingTitle?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return json({ error: 'Missing Authorization header' }, 401);
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: authErr } = await supabaseUser.auth.getUser();
    if (authErr || !user) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const body = (await req.json()) as NotifyBody;
    const { conversationId, recipientId: bodyRecipientId, senderName, messageText, listingTitle } = body;

    if (!conversationId || !messageText) {
      return json({ error: 'conversationId and messageText are required' }, 400);
    }

    // Verify sender is a participant in this conversation and resolve the recipient
    const { data: conv, error: convErr } = await supabaseAdmin
      .from('conversations')
      .select('id, tenant_id, landlord_id, listing_title')
      .eq('id', conversationId)
      .single();

    if (convErr || !conv) {
      return json({ error: 'Conversation not found' }, 404);
    }

    if (conv.tenant_id !== user.id && conv.landlord_id !== user.id) {
      return json({ error: 'Forbidden' }, 403);
    }

    const recipientId = conv.tenant_id === user.id ? conv.landlord_id : conv.tenant_id;
    if (!recipientId || (bodyRecipientId && bodyRecipientId !== recipientId)) {
      return json({ error: 'Invalid recipient' }, 400);
    }

    // Look up recipient Expo push token
    const { data: tokenRows } = await supabaseAdmin
      .from('push_tokens')
      .select('token')
      .eq('user_id', recipientId);

    const tokens = (tokenRows || [])
      .map((r: { token: string }) => r.token)
      .filter((t: string) => t && (t.startsWith('ExponentPushToken[') || t.startsWith('ExpoPushToken[')));

    if (tokens.length === 0) {
      return json({ sent: 0, reason: 'No registered push token for recipient' });
    }

    // Resolve sender display name if not provided
    let displaySender = senderName;
    if (!displaySender) {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('name')
        .eq('id', user.id)
        .maybeSingle();
      displaySender = profile?.name || user.user_metadata?.name || 'New Message';
    }

    const propertyLabel = listingTitle || conv.listing_title;
    const title = propertyLabel ? `${displaySender} · ${propertyLabel}` : displaySender;
    const trimmedBody = messageText.length > 160 ? `${messageText.slice(0, 157)}...` : messageText;

    const messages = tokens.map((to: string) => ({
      to,
      sound: 'default',
      channelId: 'messages',
      title,
      body: trimmedBody,
      data: {
        conversationId,
        senderName: displaySender,
        listingTitle: propertyLabel || '',
      },
    }));

    const expoRes = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(messages),
    });

    const expoJson = await expoRes.json();
    return json({ sent: tokens.length, expo: expoJson });
  } catch (err: any) {
    console.error('send-message-notification error:', err);
    return json({ error: err?.message || 'Internal error' }, 500);
  }
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

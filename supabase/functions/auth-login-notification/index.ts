import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const notificationAddress = 'flauntberriesbykajal@gmail.com';

function getSessionId(accessToken: string): string | null {
  const encodedPayload = accessToken.split('.')[1];
  if (!encodedPayload) return null;

  const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
  const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  const claims = JSON.parse(atob(paddedBase64)) as { session_id?: unknown };
  return typeof claims.session_id === 'string' ? claims.session_id : null;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

async function sendEmail({
  apiKey,
  from,
  to,
  subject,
  html,
  idempotencyKey,
  label,
}: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
  idempotencyKey: string;
  label: string;
}): Promise<boolean> {
  let response: Response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
  } catch (error) {
    console.error(`The email provider could not be reached for the ${label} email.`, error);
    return false;
  }

  if (!response.ok) {
    console.error(`The email provider rejected the ${label} email.`, await response.text());
    return false;
  }

  return true;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed.' }, { status: 405, headers: corsHeaders });
  }

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return Response.json({ error: 'Authentication required.' }, { status: 401, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const senderAddress = Deno.env.get('RESEND_FROM_EMAIL');
  if (!supabaseUrl || !serviceRoleKey || !resendApiKey || !senderAddress) {
    console.error('The sign-in notification function is missing required environment variables.');
    return Response.json({ error: 'Sign-in notifications are not configured.' }, { status: 500, headers: corsHeaders });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const accessToken = authorization.slice('Bearer '.length);
  const { data: { user }, error: userError } = await adminClient.auth.getUser(accessToken);
  if (userError || !user) {
    return Response.json({ error: 'Invalid authentication.' }, { status: 401, headers: corsHeaders });
  }

  let sessionId: string | null;
  try {
    sessionId = getSessionId(accessToken);
  } catch (error) {
    console.error('Could not read the authenticated session identifier.', error);
    return Response.json({ error: 'Invalid session.' }, { status: 401, headers: corsHeaders });
  }
  if (!sessionId) {
    return Response.json({ error: 'Session identifier is missing.' }, { status: 401, headers: corsHeaders });
  }

  const { error: insertError } = await adminClient
    .from('auth_login_notification_sessions')
    .insert({ session_id: sessionId, user_id: user.id });
  if (insertError?.code === '23505') {
    return Response.json({ ok: true, duplicate: true }, { headers: corsHeaders });
  }
  if (insertError) {
    console.error('Could not record the sign-in notification session.', insertError);
    return Response.json({ error: 'Could not prepare the sign-in notification.' }, { status: 500, headers: corsHeaders });
  }

  let welcomeEmailRequired = Boolean(user.email);
  if (user.email) {
    const { error: welcomeClaimError } = await adminClient
      .from('auth_welcome_email_users')
      .insert({ user_id: user.id });
    if (welcomeClaimError?.code === '23505') {
      welcomeEmailRequired = false;
    } else if (welcomeClaimError) {
      console.error('Could not prepare the new-account welcome email.', welcomeClaimError);
      const { error: deleteError } = await adminClient
        .from('auth_login_notification_sessions')
        .delete()
        .eq('session_id', sessionId);
      if (deleteError) {
        console.error('Could not release the sign-in notification session for retry.', deleteError);
      }
      return Response.json({ error: 'Could not prepare the welcome email.' }, { status: 500, headers: corsHeaders });
    }
  }

  const metadata = user.user_metadata ?? {};
  const fullName = String(
    metadata.full_name
    ?? metadata.name
    ?? [metadata.first_name, metadata.last_name].filter(Boolean).join(' ')
    ?? '',
  ).trim();
  const phone = typeof metadata.phone === 'string' ? metadata.phone : '';
  const provider = typeof user.app_metadata?.provider === 'string' ? user.app_metadata.provider : 'unknown';
  const details = [
    `<p><strong>Email:</strong> ${escapeHtml(user.email ?? 'Not provided')}</p>`,
    fullName ? `<p><strong>Name:</strong> ${escapeHtml(fullName)}</p>` : '',
    phone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : '',
    `<p><strong>Sign-in method:</strong> ${escapeHtml(provider)}</p>`,
    `<p><strong>Time:</strong> ${escapeHtml(new Date().toISOString())} (UTC)</p>`,
  ].filter(Boolean).join('');

  const adminEmailSent = await sendEmail({
    apiKey: resendApiKey,
    from: senderAddress,
    to: notificationAddress,
    subject: 'Flaunt Berries account sign-in',
    html: `<h2>Account sign-in</h2>${details}<p>This notification does not contain the user's password or access token.</p>`,
    idempotencyKey: `${sessionId}-admin`,
    label: 'admin notification',
  });
  const welcomeEmailSent = welcomeEmailRequired && user.email
    ? await sendEmail({
        apiKey: resendApiKey,
        from: senderAddress,
        to: user.email,
        subject: 'Welcome to Flaunt Berries!',
        html: [
          `<h1>Welcome to Flaunt Berries${fullName ? `, ${escapeHtml(fullName)}` : ''}!</h1>`,
          '<p>We’re delighted to have you with us.</p>',
          '<p>Explore fashion, health and wellness, and Aatmic Healing at your own pace.</p>',
          '<p>Your account is ready whenever you are. We look forward to being part of your journey.</p>',
          '<p>With warmth,<br>The Flaunt Berries Team</p>',
        ].join(''),
        idempotencyKey: `${user.id}-welcome`,
        label: 'welcome',
      })
    : !welcomeEmailRequired;

  if (!adminEmailSent || !welcomeEmailSent) {
    const { error: deleteError } = await adminClient
      .from('auth_login_notification_sessions')
      .delete()
      .eq('session_id', sessionId);
    if (deleteError) {
      console.error('Could not release the sign-in notification session for retry.', deleteError);
    }
  }
  if (!welcomeEmailSent) {
    const { error: deleteError } = await adminClient
      .from('auth_welcome_email_users')
      .delete()
      .eq('user_id', user.id);
    if (deleteError) {
      console.error('Could not release the welcome email for retry.', deleteError);
    }
  }
  if (!adminEmailSent || !welcomeEmailSent) {
    return Response.json({ error: 'The sign-in notification email could not be sent.' }, { status: 502, headers: corsHeaders });
  }

  return Response.json({ ok: true }, { headers: corsHeaders });
});

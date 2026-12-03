// Daily digest of new rows in the shared `feedback` table.
//
// One Supabase project (sqsqkspbwlvplbrypgpe) and one table serve every site:
// CapiModel, budget-fr, policyengine-fr, lvtshift. Each widget prefixes the
// `page` column with its app name ("budget-fr | intro | #..."), which is used
// here to group the email. Rows without a known prefix are CapiModel's (its
// widget predates the convention).
//
// Required secrets (Supabase dashboard → Edge Functions → Secrets):
//   RESEND_API_KEY  Resend API key (sending access is enough)
//   NOTIFY_EMAIL    where the digest goes. With the default sender
//                   (onboarding@resend.dev) Resend only delivers to the
//                   address of the Resend account that owns the key.
//   CRON_SECRET     shared secret; the scheduler sends it as `x-cron-secret`
// Optional:
//   FEEDBACK_FROM   sender, e.g. "Feedback <feedback@your-verified-domain>"
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected by Supabase.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0'

const env = (k: string) => Deno.env.get(k) ?? ''

const RESEND_API_KEY = env('RESEND_API_KEY')
const NOTIFY_EMAIL = env('NOTIFY_EMAIL')
const CRON_SECRET = env('CRON_SECRET')
const FEEDBACK_FROM = env('FEEDBACK_FROM') || 'Feedback <onboarding@resend.dev>'
const SUPABASE_URL = env('SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = env('SUPABASE_SERVICE_ROLE_KEY')

const KNOWN_APPS = ['capimodel', 'budget-fr', 'policyengine-fr', 'lvtshift']

// Cap per email: a flood of spam rows must not make every run fail (Resend
// size limit, over-long `in (...)` URL). Older rows go first; the rest wait
// for the next run.
const MAX_ROWS = 200

type Row = {
  id: number | string
  message: string | null
  name: string | null
  email: string | null
  page: string | null
  created_at: string
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function appOf(page: string | null): string {
  const head = (page ?? '').split(' | ')[0].trim().toLowerCase()
  return KNOWN_APPS.includes(head) ? head : 'capimodel'
}

function plural(n: number, one: string, many: string) {
  return n > 1 ? many : one
}

Deno.serve(async (req) => {
  // An unset CRON_SECRET must not mean "anyone may trigger the digest".
  if (!CRON_SECRET || req.headers.get('x-cron-secret') !== CRON_SECRET) {
    return new Response('Unauthorized', { status: 401 })
  }

  const missing = ['RESEND_API_KEY', 'NOTIFY_EMAIL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']
    .filter((k) => !env(k))
  if (missing.length) {
    console.error('Missing secrets:', missing.join(', '))
    return new Response(`Missing secrets: ${missing.join(', ')}`, { status: 500 })
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

  const { data, error } = await supabase
    .from('feedback')
    .select('*')
    .is('notified_at', null)
    .order('created_at', { ascending: true })
    .limit(MAX_ROWS)

  if (error) {
    console.error('DB error:', error)
    return new Response(`DB error: ${error.message}`, { status: 500 })
  }

  const rows = (data ?? []) as Row[]
  if (rows.length === 0) {
    return new Response('No new feedback', { status: 200 })
  }

  const groups = new Map<string, Row[]>()
  for (const r of rows) {
    const app = appOf(r.page)
    if (!groups.has(app)) groups.set(app, [])
    groups.get(app)!.push(r)
  }

  const count = rows.length
  const apps = [...groups.keys()]
  const subject =
    `Feedback — ${count} ${plural(count, 'nouveau commentaire', 'nouveaux commentaires')}` +
    ` (${apps.join(', ')})`

  const item = (r: Row) => `
    <div style="border-left:3px solid #05c1ad;padding:12px 16px;margin:12px 0;background:#f8fafc;border-radius:0 6px 6px 0;">
      <p style="margin:0 0 8px;font-size:15px;color:#1e293b;white-space:pre-wrap;">${esc(r.message ?? '')}</p>
      <p style="margin:0;font-size:12px;color:#64748b;">
        ${r.name ? `<strong>${esc(r.name)}</strong>` : '<em>Anonyme</em>'}
        ${r.email ? ` · <a href="mailto:${esc(r.email)}" style="color:#05c1ad;">${esc(r.email)}</a>` : ''}
        · page : <code>${esc(r.page ?? '—')}</code>
        · ${new Date(r.created_at).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}
      </p>
    </div>`

  const sections = apps.map((app) => {
    const list = groups.get(app)!
    return `
      <h3 style="margin:24px 0 4px;font-size:16px;color:#1e293b;">${esc(app)} — ${list.length}</h3>
      ${list.map(item).join('')}`
  }).join('')

  const projectRef = new URL(SUPABASE_URL).hostname.split('.')[0]

  const html = `<!DOCTYPE html>
    <html lang="fr">
    <head><meta charset="utf-8" /></head>
    <body style="font-family:Inter,Arial,sans-serif;max-width:620px;margin:0 auto;color:#1e293b;padding:24px;">
      <h2 style="color:#05c1ad;margin:0 0 4px;">Retours des sites — résumé</h2>
      <p style="color:#64748b;margin:0 0 8px;font-size:14px;">
        ${count} ${plural(count, 'commentaire reçu', 'commentaires reçus')} depuis le dernier envoi
        ${count === MAX_ROWS ? ` (plafond de ${MAX_ROWS} atteint : la suite au prochain envoi)` : ''}
      </p>
      ${sections}
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" />
      <p style="font-size:12px;color:#94a3b8;">
        Tous les retours :
        <a href="https://supabase.com/dashboard/project/${projectRef}/editor" style="color:#05c1ad;">dashboard Supabase</a>
      </p>
    </body>
    </html>`

  const emailRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: FEEDBACK_FROM, to: [NOTIFY_EMAIL], subject, html }),
  })

  if (!emailRes.ok) {
    // Surface Resend's reason (invalid key, unverified sender, recipient not
    // allowed in testing mode…) in the response so a manual test shows it.
    const detail = await emailRes.text()
    console.error('Resend error:', emailRes.status, detail)
    return new Response(`Resend error ${emailRes.status}: ${detail}`, { status: 502 })
  }

  const { error: updErr } = await supabase
    .from('feedback')
    .update({ notified_at: new Date().toISOString() })
    .in('id', rows.map((r) => r.id))

  if (updErr) {
    // Email went out but rows stay unmarked: they would be re-sent tomorrow.
    console.error('Could not mark rows as notified:', updErr)
    return new Response(`Digest sent but rows not marked: ${updErr.message}`, { status: 500 })
  }

  return new Response(`Digest sent — ${count} item(s)`, { status: 200 })
})

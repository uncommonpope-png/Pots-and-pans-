// Pots and Pans Catering Bible — Cloudflare Worker API.
// Saves Porsha's answers to D1 and serves the owner read-back.
// No secrets in this file: ADMIN_TOKEN is set as a Worker secret via the API.
const ALLOWED_ORIGINS = [
  'https://pots-and-pans-catering-bible.pages.dev',
  'https://uncommonpope-png.github.io',
  'http://localhost:8000',
];

const ANSWER_TYPES = new Set(['text', 'pick', 'game', 'menu', 'journal', 'calendar', 'progress']);

function cors(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json', ...cors(origin) },
  });
}

function isAuthed(request, env) {
  const h = request.headers.get('Authorization') || '';
  return env.ADMIN_TOKEN && h === 'Bearer ' + env.ADMIN_TOKEN;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const path = url.pathname;

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors(origin) });
    }

    if (path === '/api/health') {
      return json({ ok: true, service: 'pots-pans-bible-api' }, 200, origin);
    }

    // Save one answer (upsert). Body: {visitor_id, question_key, answer_type, answer_text, score}
    if (path === '/api/answers' && request.method === 'POST') {
      let body;
      try {
        const raw = await request.text();
        if (raw.length > 20000) return json({ ok: false, error: 'body too large' }, 413, origin);
        body = JSON.parse(raw);
      } catch (e) {
        return json({ ok: false, error: 'bad json' }, 400, origin);
      }
      const visitor_id = String(body.visitor_id || '').slice(0, 64);
      const question_key = String(body.question_key || '').slice(0, 80);
      const answer_type = String(body.answer_type || 'text').slice(0, 20);
      const answer_text = body.answer_text == null ? '' : String(body.answer_text).slice(0, 10000);
      const score = typeof body.score === 'number' ? body.score : null;
      if (!/^[A-Za-z0-9][A-Za-z0-9_\-.]{0,63}$/.test(visitor_id)) {
        return json({ ok: false, error: 'bad visitor_id' }, 400, origin);
      }
      if (!/^[A-Za-z0-9][A-Za-z0-9_\-.]{0,79}$/.test(question_key)) {
        return json({ ok: false, error: 'bad question_key' }, 400, origin);
      }
      if (!ANSWER_TYPES.has(answer_type)) {
        return json({ ok: false, error: 'bad answer_type' }, 400, origin);
      }
      try {
        await env.DB.prepare(
          `INSERT INTO visitors (visitor_id) VALUES (?) ON CONFLICT(visitor_id) DO NOTHING`
        ).bind(visitor_id).run();
        await env.DB.prepare(
          `INSERT INTO answers (visitor_id, question_key, answer_type, answer_text, score)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(visitor_id, question_key) DO UPDATE SET
             answer_type=excluded.answer_type, answer_text=excluded.answer_text,
             score=excluded.score, updated_at=CURRENT_TIMESTAMP`
        ).bind(visitor_id, question_key, answer_type, answer_text, score).run();
        return json({ ok: true }, 200, origin);
      } catch (e) {
        return json({ ok: false, error: 'db error' }, 500, origin);
      }
    }

    // Resume: fetch one visitor's answers (visitor_id is their private key).
    if (path === '/api/answers' && request.method === 'GET') {
      const visitor_id = String(url.searchParams.get('visitor_id') || '').slice(0, 64);
      if (!/^[A-Za-z0-9][A-Za-z0-9_\-.]{0,63}$/.test(visitor_id)) {
        return json({ ok: false, error: 'bad visitor_id' }, 400, origin);
      }
      try {
        const res = await env.DB.prepare(
          `SELECT question_key, answer_type, answer_text, score, updated_at
           FROM answers WHERE visitor_id = ? ORDER BY question_key`
        ).bind(visitor_id).all();
        return json({ ok: true, answers: res.results || [] }, 200, origin);
      } catch (e) {
        return json({ ok: false, error: 'db error' }, 500, origin);
      }
    }

    // Owner read-back (secret-gated): all visitors with progress + answers.
    if (path === '/api/admin/answers' && request.method === 'GET') {
      if (!isAuthed(request, env)) {
        return json({ ok: false, error: 'unauthorized' }, 401, origin);
      }
      const limit = Math.min(500, Math.max(1, parseInt(url.searchParams.get('limit') || '200', 10) || 200));
      const offset = Math.max(0, parseInt(url.searchParams.get('offset') || '0', 10) || 0);
      const onlyVisitor = String(url.searchParams.get('visitor_id') || '');
      try {
        const visitors = await env.DB.prepare(
          `SELECT v.visitor_id, v.label, v.created_at,
                  (SELECT COUNT(*) FROM answers a WHERE a.visitor_id = v.visitor_id) AS answered
           FROM visitors v ORDER BY v.created_at DESC LIMIT 100`
        ).all();
        let rows;
        if (onlyVisitor) {
          rows = await env.DB.prepare(
            `SELECT visitor_id, question_key, answer_type, answer_text, score, updated_at
             FROM answers WHERE visitor_id = ? ORDER BY question_key LIMIT ? OFFSET ?`
          ).bind(onlyVisitor, limit, offset).all();
        } else {
          rows = await env.DB.prepare(
            `SELECT visitor_id, question_key, answer_type, answer_text, score, updated_at
             FROM answers ORDER BY updated_at DESC, visitor_id LIMIT ? OFFSET ?`
          ).bind(limit, offset).all();
        }
        return json({ ok: true, visitors: visitors.results || [], answers: rows.results || [] }, 200, origin);
      } catch (e) {
        return json({ ok: false, error: 'db error' }, 500, origin);
      }
    }

    return json({ ok: false, error: 'not found' }, 404, origin);
  },
};

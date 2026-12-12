/**
 * Local "Supabase" for end-to-end tests: a small gateway in front of a real
 * PostgREST + Postgres (with all our migrations), plus in-memory storage,
 * a JWT-based auth endpoint and fake Gemini / Gmail endpoints.
 *
 *   /rest/v1/*            → PostgREST (valid JWT forwarded, anything else = anon)
 *   /auth/v1/user         → user from auth.users for the JWT's `sub`
 *   /storage/v1/object/*  → in-memory files; access checked by the real RLS
 *                           policies on storage.objects
 *   /gemini/...           → fake Gemini (validates the JSON body it receives)
 *   /gmail/send           → fake Gmail upload endpoint
 *   /__test/*             → inspection helpers for the tests
 *
 * Env: PORT, POSTGREST_URL, DATABASE_URL, JWT_SECRET
 */
import http from 'node:http';
import crypto from 'node:crypto';
import pg from 'pg';

const PORT = Number(process.env.PORT ?? 54321);
const POSTGREST = process.env.POSTGREST_URL ?? 'http://127.0.0.1:3001';
const SECRET = process.env.JWT_SECRET ?? 'test-secret-test-secret-test-secret-0123';
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const files = new Map(); // `${bucket}/${path}` → { body: Buffer, type }
const sentMail = [];
const geminiCalls = [];

// --- helpers ---------------------------------------------------------------

const b64url = (b) => Buffer.from(b).toString('base64url');
export function signJwt(payload) {
	const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
	const body = b64url(JSON.stringify(payload));
	const sig = crypto.createHmac('sha256', SECRET).update(`${head}.${body}`).digest('base64url');
	return `${head}.${body}.${sig}`;
}
function verifyJwt(token) {
	const parts = (token ?? '').split('.');
	if (parts.length !== 3) return null;
	const sig = crypto.createHmac('sha256', SECRET).update(`${parts[0]}.${parts[1]}`).digest('base64url');
	if (sig !== parts[2]) return null;
	const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
	if (claims.exp && claims.exp * 1000 < Date.now()) return null;
	return claims;
}
const bearer = (req) => (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
const readBody = (req) =>
	new Promise((resolve) => {
		const chunks = [];
		req.on('data', (c) => chunks.push(c));
		req.on('end', () => resolve(Buffer.concat(chunks)));
	});
const json = (res, status, data) => {
	res.writeHead(status, { 'content-type': 'application/json' });
	res.end(JSON.stringify(data));
};

/** Run SQL as the request's role, with the same claims PostgREST would set. */
async function asUser(claims, sql, params) {
	const client = await db.connect();
	try {
		await client.query('begin');
		await client.query(`select set_config('role', $1, true), set_config('request.jwt.claims', $2, true)`, [
			claims ? 'authenticated' : 'anon',
			JSON.stringify(claims ?? { role: 'anon' })
		]);
		const r = await client.query(sql, params);
		await client.query('commit');
		return { ok: true, rows: r.rows };
	} catch (e) {
		await client.query('rollback').catch(() => {});
		return { ok: false, error: e.message };
	} finally {
		client.release();
	}
}

// --- storage ---------------------------------------------------------------

async function storage(req, res, url) {
	const claims = verifyJwt(bearer(req));
	const rest = url.pathname.replace(/^\/storage\/v1\/object\//, '');

	if (req.method === 'GET' && rest.startsWith('public/')) {
		const key = decodeURIComponent(rest.slice('public/'.length));
		const bucket = key.split('/')[0];
		const { rows } = await db.query('select public from storage.buckets where id = $1', [bucket]);
		const f = files.get(key);
		if (!rows[0]?.public || !f) return json(res, 404, { error: 'not_found' });
		res.writeHead(200, { 'content-type': f.type });
		return res.end(f.body);
	}

	if (req.method === 'POST' && rest.startsWith('list/')) {
		const bucket = rest.slice('list/'.length);
		const { prefix = '' } = JSON.parse((await readBody(req)).toString() || '{}');
		const r = await asUser(claims, 'select name from storage.objects where bucket_id = $1 and name like $2', [
			bucket,
			`${prefix.replace(/\/$/, '')}/%`
		]);
		if (!r.ok) return json(res, 400, { error: r.error });
		return json(res, 200, r.rows.map((x) => ({ name: x.name.split('/').pop(), id: x.name })));
	}

	if (req.method === 'DELETE') {
		const bucket = rest.replace(/\/$/, '');
		const { prefixes = [] } = JSON.parse((await readBody(req)).toString() || '{}');
		const r = await asUser(claims, 'delete from storage.objects where bucket_id = $1 and name = any($2) returning name', [
			bucket,
			prefixes
		]);
		if (!r.ok) return json(res, 400, { error: r.error });
		r.rows.forEach((x) => files.delete(`${bucket}/${x.name}`));
		return json(res, 200, r.rows.map((x) => ({ name: x.name })));
	}

	const key = decodeURIComponent(rest);
	const [bucket, ...pathParts] = key.split('/');
	const path = pathParts.join('/');

	if (req.method === 'POST' || req.method === 'PUT') {
		const raw = await readBody(req);
		let body = raw;
		let type = req.headers['content-type'] ?? 'application/octet-stream';
		if (type.startsWith('multipart/form-data')) {
			const form = await new Request('http://x', { method: 'POST', headers: { 'content-type': type }, body: raw }).formData();
			const file = [...form.values()].find((v) => typeof v !== 'string');
			body = Buffer.from(await file.arrayBuffer());
			type = file.type || 'application/octet-stream';
		}
		const { rows: b } = await db.query('select file_size_limit, allowed_mime_types from storage.buckets where id = $1', [bucket]);
		if (!b[0]) return json(res, 404, { statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' });
		if (b[0].file_size_limit && body.length > Number(b[0].file_size_limit)) {
			return json(res, 413, { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' });
		}
		if (b[0].allowed_mime_types && !b[0].allowed_mime_types.includes(type.split(';')[0])) {
			return json(res, 415, { statusCode: '415', error: 'invalid_mime_type', message: `mime type ${type} is not supported` });
		}
		const r = await asUser(claims, 'insert into storage.objects (bucket_id, name) values ($1, $2) returning id', [bucket, path]);
		if (!r.ok) return json(res, 403, { statusCode: '403', error: 'Unauthorized', message: r.error });
		files.set(key, { body, type });
		return json(res, 200, { Key: key, Id: r.rows[0].id });
	}

	if (req.method === 'GET') {
		const r = await asUser(claims, 'select 1 from storage.objects where bucket_id = $1 and name = $2', [bucket, path]);
		const f = files.get(key);
		if (!r.ok || !r.rows.length || !f) return json(res, 400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
		res.writeHead(200, { 'content-type': f.type });
		return res.end(f.body);
	}
	json(res, 405, { error: 'method' });
}

// --- fake Gemini -------------------------------------------------------------

function fakeGemini(body) {
	const schema = body.generationConfig?.responseSchema ?? {};
	const parts = body.contents?.[0]?.parts ?? [];
	const images = parts.filter((p) => p.inline_data).length;
	geminiCalls.push({ images, keys: Object.keys(schema.properties ?? {}) });
	let answer;
	if (schema.properties?.listings) {
		// Fixture for 5+ images: a job (1–2), a room with two photos (3 + 4–5), a suspicious room (6).
		answer = {
			listings: [
				{
					type: 'job', screenshots: [1, 2], photos: [],
					listing: { title: 'Kitchen Hand', job_category: 'hospitality', suburb: 'Fremantle', pay_amount: 29, pay_unit: 'hour', employment_type: 'casual', contact_email: 'chef@example-cafe.com.au', summary: 'Busy cafe needs a kitchen hand for weekends.' },
					uncertain: ['pay_amount'], warnings: []
				},
				{
					type: 'room', screenshots: [3], photos: images >= 5 ? [4, 5] : [],
					listing: { title: 'Sunny room in Scarborough', suburb: 'Scarborough', rent_week: 230, bills: 'included', room_type: 'single', contact_phone: '0400 111 222' },
					uncertain: [], warnings: []
				},
				...(images >= 6
					? [{ type: 'room', screenshots: [6], photos: [], listing: { title: 'Cheap room in Perth CBD', suburb: 'Perth', rent_week: 90, contact_phone: '0411 000 000' }, uncertain: [], warnings: ['Asks for bond before viewing; price far below market'] }]
					: [])
			],
			unused: []
		};
	} else {
		answer = {
			subject: 'Labourer – Osborne Park – Test Member',
			email: 'Hi Mark,\n\nI saw your ad for the Labourer role and I would like to apply.\n\n- Trade Assistant, Perth (2026)\n\nMy CV is attached.\n\nKind regards,\nTest Member',
			message: 'Hi Mark, I saw your ad for the Labourer job. I have experience as a trade assistant and can send my CV right away. Thanks!',
			notes: []
		};
	}
	return { candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] };
}

// --- server ----------------------------------------------------------------

http
	.createServer(async (req, res) => {
		const url = new URL(req.url, 'http://x');
		try {
			if (url.pathname.startsWith('/rest/v1/')) {
				const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await readBody(req);
				const headers = { ...req.headers };
				delete headers.host;
				delete headers['content-length'];
				delete headers.apikey;
				if (!verifyJwt(bearer(req))) delete headers.authorization;
				const r = await fetch(POSTGREST + url.pathname.replace('/rest/v1', '') + url.search, {
					method: req.method,
					headers,
					body
				});
				const out = Buffer.from(await r.arrayBuffer());
				const h = {};
				r.headers.forEach((v, k) => {
					if (!['content-encoding', 'transfer-encoding', 'content-length'].includes(k)) h[k] = v;
				});
				res.writeHead(r.status, h);
				return res.end(out);
			}

			if (url.pathname === '/auth/v1/user') {
				const claims = verifyJwt(bearer(req));
				if (!claims) return json(res, 401, { code: 401, msg: 'invalid JWT' });
				const { rows } = await db.query('select id, email, raw_user_meta_data from auth.users where id = $1', [claims.sub]);
				if (!rows[0]) return json(res, 401, { code: 401, msg: 'user not found' });
				return json(res, 200, {
					id: rows[0].id, aud: 'authenticated', role: 'authenticated', email: rows[0].email,
					user_metadata: rows[0].raw_user_meta_data, app_metadata: { provider: 'google' }, created_at: new Date().toISOString()
				});
			}
			if (url.pathname.startsWith('/auth/v1/logout')) {
				res.writeHead(204);
				return res.end();
			}
			if (url.pathname.startsWith('/storage/v1/object/')) return storage(req, res, url);

			if (url.pathname.includes(':generateContent')) {
				const raw = await readBody(req);
				let body;
				try {
					body = JSON.parse(raw.toString('utf8'));
				} catch (e) {
					return json(res, 400, { error: { message: 'Invalid JSON payload: ' + e.message } });
				}
				return json(res, 200, fakeGemini(body));
			}
			if (url.pathname === '/gmail/send') {
				const raw = await readBody(req);
				sentMail.push({ auth: req.headers.authorization, type: req.headers['content-type'], raw: raw.toString('utf8') });
				return json(res, 200, { id: `msg-${sentMail.length}` });
			}

			// Test helpers
			if (url.pathname === '/__test/mail') return json(res, 200, sentMail);
			if (url.pathname === '/__test/gemini') return json(res, 200, geminiCalls);
			if (url.pathname === '/__test/files') return json(res, 200, [...files.keys()]);
			if (url.pathname === '/__test/jwt') {
				const sub = url.searchParams.get('sub');
				const now = Math.floor(Date.now() / 1000);
				return json(res, 200, { token: signJwt({ sub, role: 'authenticated', aud: 'authenticated', iat: now, exp: now + 3600 }) });
			}
			if (url.pathname === '/__test/seed-file' && req.method === 'POST') {
				const key = url.searchParams.get('key');
				files.set(key, { body: await readBody(req), type: url.searchParams.get('type') ?? 'application/pdf' });
				return json(res, 200, { ok: true });
			}
			json(res, 404, { error: 'not found', path: url.pathname });
		} catch (e) {
			console.error(e);
			json(res, 500, { error: String(e) });
		}
	})
	.listen(PORT, () => console.log(`test gateway on :${PORT}`));

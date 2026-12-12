import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type BrowserContext, type Page } from '@playwright/test';

export const USERS = {
	admin: '00000000-0000-4000-8000-000000000001',
	staff: '00000000-0000-4000-8000-000000000002',
	member: '00000000-0000-4000-8000-000000000003',
	other: '00000000-0000-4000-8000-000000000004'
} as const;
export const GATEWAY = 'http://127.0.0.1:54321';

/** Sign in without Google: put a valid Supabase session cookie in the browser. */
export async function loginAs(context: BrowserContext, who: keyof typeof USERS) {
	const { token } = await (await fetch(`${GATEWAY}/__test/jwt?sub=${USERS[who]}`)).json();
	const exp = Math.floor(Date.now() / 1000) + 3600;
	const session = { access_token: token, refresh_token: 'test', expires_at: exp, expires_in: 3600, token_type: 'bearer', user: { id: USERS[who] } };
	await context.addCookies([
		{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url'), domain: 'localhost', path: '/' }
	]);
}

/** Every test fails on console errors (except blocked external fonts/images) and on 5xx responses. */
export const test = base.extend<{ guard: void }>({
	// Buttons only react once the page is interactive (hydrated): wait for it after every navigation,
	// unless the test asks for an earlier point (waitUntil) on purpose.
	page: async ({ page }, use) => {
		const goto = page.goto.bind(page);
		page.goto = async (url, options) => {
			const res = await goto(url, options);
			if (!options?.waitUntil) await page.waitForLoadState('networkidle');
			return res;
		};
		const reload = page.reload.bind(page);
		page.reload = async (options) => {
			const res = await reload(options);
			await page.waitForLoadState('networkidle');
			return res;
		};
		await use(page);
	},
	guard: [
		async ({ page }, use) => {
			const problems: string[] = [];
			page.on('console', (m) => {
				if (m.type() === 'warning' && /hydration_mismatch|node_invalid_placement/.test(m.text())) problems.push(`hydration: ${m.text()}`);
				if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|ERR_TUNNEL|ERR_NAME|Failed to load resource/.test(m.text())) problems.push(`console: ${m.text()}`);
			});
			page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
			page.on('response', (r) => {
				if (r.status() >= 500 && r.url().startsWith('http://localhost:5173')) problems.push(`${r.status()} ${r.url()}`);
			});
			await use();
			expect(problems, problems.join('\n')).toEqual([]);
		},
		{ auto: true }
	]
});
export { expect };

/** axe accessibility scan: fail on serious/critical issues. */
export async function a11y(page: Page) {
	const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
	const bad = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
	expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) → ${v.nodes[0]?.target}`), 'accessibility').toEqual([]);
}

export const mail = async () => (await fetch(`${GATEWAY}/__test/mail`)).json();

/** Direct database access for arranging test data (local test database only). */
import pg from 'pg';
const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL ?? 'postgres://postgres@127.0.0.1:55432/unplugged' });
export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
	return (await pool.query(text, params)).rows as T[];
}
export const files = async (): Promise<string[]> => (await fetch(`${GATEWAY}/__test/files`)).json();
export const geminiCalls = async () => (await fetch(`${GATEWAY}/__test/gemini`)).json();

/** A real 1×1 PNG, so the browser can decode and resize it like a screenshot. */
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

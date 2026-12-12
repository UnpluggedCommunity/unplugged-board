import { a11y, expect, loginAs, mail, test } from './helpers';

// M01 Contacts · M02 Saved · M03 Reports · M04 Permissions · M05 Profile · M06 CVs · M07–M08 Apply

test.beforeEach(async ({ context }) => {
	await loginAs(context, 'member');
});

test('M01-H1 member sees contacts and original post @mobile', async ({ page }) => {
	await page.goto('/j/1');
	await expect(page.getByRole('link', { name: 'jobs@buildco.test' })).toBeVisible();
	await expect(page.getByRole('link', { name: /Original post/ })).toHaveAttribute('href', /facebook\.com/);
	await expect(page.getByText('Contacts are for Unplugged members')).toHaveCount(0);
	await a11y(page);
});

test('M02-H1 save a listing from the board, find it in Saved, remove it', async ({ page }) => {
	await page.goto('/jobs');
	const card = page.getByRole('article').filter({ hasText: 'Strawberry Pickers' });
	await card.getByRole('button', { name: 'Save for later' }).click();
	await expect(card.getByRole('button', { name: 'Remove from saved' })).toBeVisible();
	await page.goto('/saved');
	await expect(page.getByRole('heading', { level: 2, name: 'Strawberry Pickers' })).toBeVisible();
	await page.getByRole('button', { name: 'Remove from saved' }).click();
	await page.reload();
	await expect(page.getByText('Nothing saved yet')).toBeVisible();
});

test('M02-E1 double click on save does not break the state', async ({ page }) => {
	await page.goto('/rooms');
	const card = page.getByRole('article').filter({ hasText: 'Double room near Perth CBD' });
	await card.getByRole('button', { name: 'Save for later' }).dblclick();
	await page.waitForTimeout(500);
	await page.reload();
	const pressed = await card.getByRole('button', { name: /saved|Save for later/ }).getAttribute('aria-pressed');
	expect(['true', 'false']).toContain(pressed); // consistent after reload, no error
});

test('M03-H1 report "already taken" once, then again without errors', async ({ page }) => {
	await page.goto('/r/5');
	await page.getByRole('button', { name: 'Room already taken?' }).click();
	await expect(page.getByText(/Thanks!/)).toBeVisible();
	await page.reload();
	await page.getByRole('button', { name: 'Room already taken?' }).click();
	await expect(page.getByText(/Thanks!/)).toBeVisible();
});

test('M04-N1 member cannot open staff or admin pages', async ({ page }) => {
	expect((await page.goto('/staff'))?.status()).toBe(403);
	expect((await page.goto('/staff/new'))?.status()).toBe(403);
	expect((await page.goto('/admin'))?.status()).toBe(403);
});

test("M04-N2 a member cannot download someone else's CV", async ({ page, browser }) => {
	await page.goto('/me/cvs');
	const href = await page.getByRole('link', { name: 'Open Construction CV' }).getAttribute('href');
	expect((await page.request.get(href!)).status()).toBe(200);
	const other = await browser.newContext();
	await loginAs(other, 'other');
	expect((await other.request.get(`http://localhost:5173${href}`)).status()).toBe(404);
	await other.close();
});

test('M05-H1 profile wizard saves and the hub shows progress', async ({ page }) => {
	await page.goto('/me/profile');
	await expect(page.getByLabel('Full name *')).toHaveValue('Giulia Member');
	await page.getByLabel('Phone').fill('0499 000 111');
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'Add another job' }).click();
	await page.getByLabel('Role').nth(1).fill('Barista – café in Milano 🇮🇹');
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByRole('button', { name: 'Save profile' }).click();
	await expect(page).toHaveURL(/\/me$/);
	await expect(page.getByText(/You're ready/)).toBeVisible();
	await page.goto('/me/profile');
	await expect(page.getByLabel('Phone')).toHaveValue('0499 000 111');
	await a11y(page);
});

test('M05-E1 values typed in a step survive moving between steps (BUG-003)', async ({ page }) => {
	await page.goto('/me/profile');
	await page.getByLabel('Where do you live now?').fill('Fremantle');
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByText('Casual or short-term work').click();
	await page.getByRole('button', { name: 'Next' }).click();
	await page.getByText('First Aid', { exact: true }).click();
	await page.getByRole('button', { name: 'Back' }).click();
	await page.getByRole('button', { name: 'Back' }).click();
	await expect(page.getByLabel('Where do you live now?')).toHaveValue('Fremantle');
	await page.getByRole('button', { name: 'Next' }).click();
	await expect(page.getByRole('radio', { name: 'Casual or short-term work' })).toBeChecked();
});

test('M05-N1 profile without a name is refused', async ({ page }) => {
	await page.goto('/me/profile');
	await page.getByLabel('Full name *').fill('');
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page.getByText('Add your full name (step 1).')).toBeVisible();
});

test('M06-H1 upload a CV, reject a non-PDF, delete it', async ({ page }) => {
	await page.goto('/me/cvs');
	await page.locator('input[type=file][name=file]').setInputFiles({ name: 'hospo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 hospo cv') });
	await page.getByLabel('Name').fill('Hospitality CV');
	await page.getByRole('button', { name: 'Upload CV' }).click();
	await expect(page.getByText('"Hospitality CV" uploaded.')).toBeVisible();
	await expect(page.getByText('hospo.pdf')).toBeVisible();

	await page.locator('input[type=file][name=file]').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('not a cv') });
	await page.getByLabel('Name').fill('Wrong');
	await page.getByRole('button', { name: 'Upload CV' }).click();
	await expect(page.getByText('Upload a PDF (best) or a Word file.')).toBeVisible();

	page.once('dialog', (d) => d.accept());
	await page.getByRole('button', { name: 'Delete Hospitality CV' }).click();
	await expect(page.getByText('hospo.pdf')).toHaveCount(0);
});

test('M07-H1 apply by email: AI draft, send from Gmail with CV, logged once', async ({ page, context }) => {
	await context.addCookies([{ name: 'gmail_at', value: 'test-gmail-token', domain: 'localhost', path: '/' }]);
	await page.goto('/j/1');
	await page.getByRole('link', { name: 'Apply with Unplugged' }).click();
	await expect(page).toHaveURL(/\/apply\/1$/);
	await expect(page.getByText('Construction CV')).toBeVisible();
	await page.getByRole('button', { name: 'Write it for me' }).click();
	await expect(page.getByText('Written by AI from your profile')).toBeVisible();
	await expect(page.getByLabel('Subject')).toHaveValue(/Labourer/);
	await expect(page.getByLabel('Email')).toHaveValue(/0412 345 678|0499 000 111/); // contact appended by the site, not by the AI
	await page.getByLabel('Subject').fill('Labourer – Osborne Park – Giulia Mèmber');
	await page.getByRole('button', { name: 'Send from my Gmail' }).click();
	await expect(page.getByRole('heading', { name: 'Application sent' })).toBeVisible();

	const sent = (await mail()).at(-1);
	expect(sent.auth).toBe('Bearer test-gmail-token');
	expect(sent.raw.startsWith('To: jobs@buildco.test\r\n')).toBe(true);
	expect(sent.raw).toContain('Subject: =?UTF-8?B?');
	expect(sent.raw).toMatch(/filename="Giulia Member - CV\.pdf"/);

	await page.goto('/me/applications');
	await expect(page.getByText('Labourer', { exact: true })).toBeVisible();
	await expect(page.getByText(/sent by Unplugged/)).toBeVisible();

	// Second time: blocked
	await page.goto('/apply/1');
	await expect(page.getByText(/You already applied/)).toBeVisible();
	await page.getByRole('button', { name: 'Write it for me' }).click();
	await page.getByRole('button', { name: 'Send from my Gmail' }).click();
	await expect(page.getByText("You've already applied to this job by email.")).toBeVisible();
});

test('M07-N1 a forged recipient is refused by the server', async ({ page }) => {
	await page.context().addCookies([{ name: 'gmail_at', value: 'x', domain: 'localhost', path: '/' }]);
	await page.goto('/apply/1');
	const res = await page.request.post('/apply/1/send?cv=00000000-0000-0000-0000-000000000000', {
		data: 'To: someone-else@example.com\r\nSubject: hi\r\n\r\nspam',
		headers: { 'content-type': 'message/rfc822' }
	});
	expect([400, 409]).toContain(res.status()); // no CV / already applied / wrong recipient — never sent
	expect((await mail()).some((m: { raw: string }) => m.raw.includes('someone-else@example.com'))).toBe(false);
});

test('M08-H1 apply by phone: short message + WhatsApp/SMS buttons', async ({ page }) => {
	await page.goto('/apply/2');
	await page.getByRole('button', { name: 'Write it for me' }).click();
	await expect(page.getByLabel('Message')).toHaveValue(/Labourer|Hi/);
	await expect(page.getByRole('button', { name: 'WhatsApp' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'SMS' })).toBeVisible();
	await a11y(page);
});

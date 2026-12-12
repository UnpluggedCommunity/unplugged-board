import { a11y, expect, files, geminiCalls, loginAs, PNG, sql, test } from './helpers';

// S01 Dashboard · S02 Manual listing · S03 Batch Quick Add · S04 Drafts · S05 Manage · S06 Reports · S07 Digest

// Listings created here must not leak into the visitor/member specs, which count the seed data.
test.afterAll(async () => {
	await sql('delete from listings where id > 8');
});

test.beforeEach(async ({ context }) => {
	await loginAs(context, 'staff');
});

test('S01-H1 staff dashboard @mobile', async ({ page }) => {
	await page.goto('/staff');
	await expect(page.getByRole('heading', { name: 'Staff' })).toBeVisible();
	await expect(page.getByRole('link', { name: /New listings — from screenshots/ })).toBeVisible();
	await a11y(page);
});

test('S02-H1 create a job by hand: zone from suburb, share card stored', async ({ page }) => {
	await page.goto('/staff/new');
	await page.getByLabel('Title *').fill('Warehouse Picker');
	await page.getByLabel('Suburb / town').fill('Osborne Park');
	await page.getByLabel('Pay (AUD)', { exact: true }).fill('$32');
	await page.getByLabel('Pay unit').selectOption({ label: 'per hour' });
	await page.getByLabel('Email').fill('hr@warehouse.test');
	await page.getByRole('button', { name: 'Publish' }).click();
	await expect(page).toHaveURL(/\/j\/\d+$/);
	const id = page.url().split('/').pop();
	await expect(page.getByRole('heading', { level: 1, name: 'Warehouse Picker' })).toBeVisible();
	await expect(page.getByText('Osborne Park · Northern Suburbs')).toBeVisible();
	await expect(page.getByText('$32/h').first()).toBeVisible();
	await expect.poll(async () => (await files()).some((f) => f.startsWith(`listing-photos/${id}/share-`))).toBe(true);
	const [row] = await sql<{ og_image: string; apply_channel: string }>('select og_image, apply_channel from listings where id = $1', [id]);
	expect(row.og_image).toMatch(/share-/);
	expect(row.apply_channel).toBe('email');
});

test('S02-N1 the form refuses a listing without a title', async ({ page }) => {
	await page.goto('/staff/new');
	await page.getByRole('button', { name: 'Publish' }).click();
	await expect(page).toHaveURL(/\/staff\/new/);
	await expect(page.getByLabel('Title *')).toBeVisible();
});

test('S03-H1 Quick Add: 6 images → 3 listings, photos on the right room, risky one as draft', async ({ page }) => {
	await page.goto('/staff/new');
	await page.locator('.quick input[type=file]').setInputFiles(
		Array.from({ length: 6 }, (_, i) => ({ name: `shot-${i + 1}.png`, mimeType: 'image/png', buffer: PNG }))
	);
	await page.getByRole('button', { name: 'Read 6 with AI' }).click();
	await expect(page.getByRole('heading', { name: 'Found 3 listings' })).toBeVisible();
	expect((await geminiCalls()).at(-1)).toMatchObject({ images: 6 });

	const risky = page.getByRole('article').filter({ hasText: 'Cheap room in Perth CBD' });
	await expect(risky.getByRole('radio', { name: 'Draft' })).toBeChecked();
	await expect(risky.getByText(/Asks for bond before viewing/)).toBeVisible();
	await page.getByRole('article').filter({ hasText: 'Kitchen Hand' }).getByText('Publish', { exact: true }).click();
	await page.getByRole('article').filter({ hasText: 'Sunny room in Scarborough' }).getByText('Publish', { exact: true }).click();

	await page.getByRole('button', { name: 'Publish 2 · draft 1' }).click();
	await expect(page.getByText('Published')).toHaveCount(2);
	await expect(page.getByText('Saved as draft')).toHaveCount(1);

	const [room] = await sql<{ id: number; photos: string[]; status: string }>(
		"select id, photos, status from listings where title = 'Sunny room in Scarborough'"
	);
	expect(room.status).toBe('published');
	expect(room.photos).toHaveLength(2);
	const [draft] = await sql<{ status: string }>("select status from listings where title = 'Cheap room in Perth CBD'");
	expect(draft.status).toBe('draft');
	await page.goto('/jobs');
	await expect(page.getByRole('heading', { level: 2, name: 'Kitchen Hand' })).toBeVisible();
});

test('S03-E1 Quick Add: remove and reorder images before reading', async ({ page }) => {
	await page.goto('/staff/new');
	await page.locator('.quick input[type=file]').setInputFiles(
		Array.from({ length: 3 }, (_, i) => ({ name: `s${i}.png`, mimeType: 'image/png', buffer: PNG }))
	);
	await page.getByRole('button', { name: 'Remove image 2' }).click();
	await page.getByRole('button', { name: 'Move image 2 left' }).click();
	await expect(page.getByRole('button', { name: 'Read 2 with AI' })).toBeEnabled();
});

test('S04-H1 publish a draft from the Drafts tab', async ({ page }) => {
	await sql("insert into listings (type, title, suburb, zone, status) values ('job', 'Draft Dishwasher', 'Perth', 'cbd', 'draft')");
	await page.goto('/staff?view=draft');
	const row = page.locator('.row').filter({ hasText: 'Draft Dishwasher' });
	await row.getByRole('button', { name: 'Publish' }).click();
	await expect(row).toHaveCount(0);
	const [l] = await sql<{ status: string; og_image: string | null }>("select status, og_image from listings where title = 'Draft Dishwasher'");
	expect(l.status).toBe('published');
	expect(l.og_image).toMatch(/share-/);
});

test('S05-H1 edit, archive, renew and delete a listing', async ({ page }) => {
	const [{ id }] = await sql<{ id: number }>(
		"insert into listings (type, title, suburb, zone) values ('job', 'Temp Cleaner', 'Perth', 'cbd') returning id"
	);
	await page.goto(`/staff/edit/${id}`);
	await page.getByLabel('Title *').fill('Temp Cleaner – nights');
	await page.getByRole('button', { name: 'Save changes' }).click();
	await expect(page.getByRole('heading', { level: 1, name: 'Temp Cleaner – nights' })).toBeVisible();

	await page.goto('/staff');
	const row = page.locator('.row').filter({ hasText: 'Temp Cleaner – nights' });
	await row.getByRole('button', { name: 'Archive' }).click();
	await expect(row).toHaveCount(0);
	await page.goto('/staff?view=archived');
	await page.locator('.row').filter({ hasText: 'Temp Cleaner – nights' }).getByRole('button', { name: 'Renew' }).click();
	await expect
		.poll(async () => (await sql<{ status: string }>('select status from listings where id = $1', [id]))[0].status)
		.toBe('published');

	await page.goto('/staff');
	page.once('dialog', (d) => d.accept());
	await page.locator('.row').filter({ hasText: 'Temp Cleaner – nights' }).getByRole('button', { name: 'Delete' }).click();
	await expect(page.locator('.row').filter({ hasText: 'Temp Cleaner – nights' })).toHaveCount(0);
	expect(await sql('select 1 from listings where id = $1', [id])).toHaveLength(0);
});

test('S06-H1 two "taken" reports hide a listing; staff can put it back', async ({ page }) => {
	const [{ id }] = await sql<{ id: number }>(
		"insert into listings (type, title, suburb, zone) values ('room', 'Report Test Room', 'Perth', 'cbd') returning id"
	);
	await sql("insert into listing_reports (listing_id, user_id, kind) values ($1, '00000000-0000-4000-8000-000000000003', 'taken'), ($1, '00000000-0000-4000-8000-000000000004', 'taken')", [id]);
	expect((await sql<{ status: string }>('select status from listings where id = $1', [id]))[0].status).toBe('hidden');
	await page.goto('/staff');
	const panel = page.locator('.panel').filter({ hasText: 'Reports' });
	await expect(panel.getByText('Report Test Room')).toBeVisible();
	await expect(panel.getByText('2 × already taken')).toBeVisible();
	await panel.locator('.item').filter({ hasText: 'Report Test Room' }).getByRole('button', { name: 'Keep live' }).click();
	await expect(panel.getByText('Report Test Room')).toHaveCount(0);
	expect((await sql<{ status: string }>('select status from listings where id = $1', [id]))[0].status).toBe('published');
});

test('S07-H1 WhatsApp digest lists what was published today', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await sql("insert into listings (type, title, suburb, zone, job_category, pay_amount, pay_unit) values ('job', 'Digest Test Bartender', 'Perth', 'cbd', 'hospitality', 31, 'hour')");
	await page.goto('/staff');
	await page.getByText(/WhatsApp daily digest/).click();
	await page.locator('.item').filter({ hasText: 'Jobs Board' }).getByRole('button', { name: 'Copy' }).click();
	const text = await page.evaluate(() => navigator.clipboard.readText());
	expect(text).toContain('*Unplugged Jobs Board');
	expect(text).toContain('*Digest Test Bartender* — Perth · $31/h');
	expect(text).toMatch(/👉 localhost:5173\/j\/\d+/);
});

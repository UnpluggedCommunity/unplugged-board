import { a11y, expect, test } from './helpers';

// F01 Browse jobs · F02 Browse rooms · F03 Listing page · F04 Removal request · F05 Protected pages

test('F01-H1 jobs board shows only live jobs @mobile', async ({ page }) => {
	await page.goto('/jobs');
	await expect(page.getByRole('heading', { name: 'Find work' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Labourer' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Strawberry Pickers' })).toBeVisible();
	await expect(page.getByText('Old expired job')).toHaveCount(0);
	await expect(page.getByText('Secret draft job')).toHaveCount(0);
	await expect(page.getByText('3 jobs live')).toBeVisible();
	await a11y(page);
});

test('F01-H2 zone chip filters by zone', async ({ page }) => {
	await page.goto('/jobs');
	await page.getByRole('link', { name: 'Fremantle & Coast' }).click();
	await expect(page).toHaveURL(/zone=freo/);
	await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Barista & Floor Staff']);
});

test('F01-H3 search finds by title', async ({ page }) => {
	await page.goto('/jobs');
	await page.getByRole('searchbox').fill('picker');
	await page.getByRole('searchbox').press('Enter');
	await expect(page).toHaveURL(/q=picker/);
	await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Strawberry Pickers']);
});

test('F01-E1 search with accents/emoji/symbols does not break', async ({ page }) => {
	await page.goto('/jobs?q=' + encodeURIComponent('café 🚀 (50%), ok:'));
	await expect(page.getByText('Nothing here yet')).toBeVisible();
});

test('F01-H4 filter sheet: category + sort by pay', async ({ page }) => {
	await page.goto('/jobs');
	await page.getByRole('button', { name: 'Filters and sort' }).click();
	const sheet = page.getByRole('dialog');
	await sheet.getByText('Highest pay').click();
	await sheet.getByRole('button', { name: 'Show results' }).click();
	await expect(page).toHaveURL(/sort=price/);
	await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('Labourer');
	await page.getByRole('button', { name: 'Filters and sort' }).click();
	await page.getByRole('dialog').getByText('Farm & Regional').click();
	await page.getByRole('dialog').getByRole('button', { name: 'Show results' }).click();
	await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Strawberry Pickers']);
});

test('F02-H1 rooms: Fremantle & Coast under $250/week @mobile', async ({ page }) => {
	await page.goto('/rooms?zone=freo&max=250');
	await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Single room in Scarborough', 'Room in Fremantle share house']);
	await a11y(page);
});

test('F03-H1 listing page: details visible, contact hidden for visitors @mobile', async ({ page }) => {
	await page.goto('/jobs');
	await page.getByRole('heading', { level: 2, name: 'Labourer' }).click();
	await expect(page).toHaveURL(/\/j\/\d+/);
	await expect(page.getByRole('heading', { level: 1, name: 'Labourer' })).toBeVisible();
	await expect(page.getByText('$35/h').first()).toBeVisible();
	await expect(page.getByText('Contacts are for Unplugged members')).toBeVisible();
	await expect(page.getByText('jobs@buildco.test')).toHaveCount(0);
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og-default\.png|share-/);
	await a11y(page);
	await page.getByRole('link', { name: 'Apply with Unplugged' }).click();
	await expect(page).toHaveURL(/\/login\?next=%2Fapply%2F/);
});

test('F03-N1 expired and draft listings are not reachable', async ({ page }) => {
	for (const id of [7, 8]) {
		const res = await page.goto(`/j/${id}`);
		expect(res?.status()).toBe(404);
		await expect(page.getByText(/This listing is gone/)).toBeVisible();
	}
});

test('F03-N2 wrong type or bad id → 404', async ({ page }) => {
	expect((await page.goto('/r/1'))?.status()).toBe(404); // 1 is a job
	expect((await page.goto('/j/abc'))?.status()).toBe(404);
});

test('F04-H1 visitor can request removal', async ({ page }) => {
	await page.goto('/r/4');
	await page.getByText('Request removal', { exact: true }).first().click();
	await page.getByLabel('Reason').fill('This is my room and it is already rented, please remove.');
	await page.getByRole('button', { name: 'Send request' }).click();
	await expect(page.getByText('Thanks — the staff will review')).toBeVisible();
});

test('F05-N1 protected pages send visitors to login', async ({ page }) => {
	for (const path of ['/me', '/me/profile', '/saved', '/staff', '/admin', '/apply/1']) {
		await page.goto(path);
		await expect(page, path).toHaveURL(/\/login\?next=/);
	}
});

test('F06 static pages render and pass a11y', async ({ page }) => {
	for (const path of ['/login', '/privacy', '/about']) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		await a11y(page);
	}
});

test('F01-E2 text typed in search before the page finishes loading is kept (BUG-004)', async ({ page }) => {
	// Slow down the app's scripts like a cheap phone on 3G, and type while they load.
	await page.route(/\.(js|ts|svelte)(\?|$)/, async (route) => {
		await new Promise((r) => setTimeout(r, 300));
		await route.continue();
	});
	await page.goto('/jobs', { waitUntil: 'domcontentloaded' });
	await page.getByRole('searchbox').fill('picker');
	await page.waitForLoadState('networkidle');
	await expect(page.getByRole('searchbox')).toHaveValue('picker');
});

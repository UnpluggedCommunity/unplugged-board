import { expect, loginAs, test } from './helpers';

// A01 Staff management · A02 Community Access Code

test('A01-H1 invite and remove a staff member', async ({ page, context }) => {
	await loginAs(context, 'admin');
	await page.goto('/admin');
	await page.getByPlaceholder('Google email of the new staff').fill('New.Helper@Test.Local');
	await page.getByRole('button', { name: 'Add' }).click();
	await expect(page.getByText('new.helper@test.local is now staff')).toBeVisible();
	const item = page.getByRole('listitem').filter({ hasText: 'new.helper@test.local' });
	await expect(item.getByText('waiting for first login')).toBeVisible();
	await item.getByRole('button', { name: 'Cancel' }).click();
	await expect(page.getByRole('listitem').filter({ hasText: 'new.helper@test.local' })).toHaveCount(0);
});

test('A02-H1 access code on: members need it for contacts; off again', async ({ page, context, browser }) => {
	await loginAs(context, 'admin');
	await page.goto('/admin');
	page.once('dialog', (d) => d.accept());
	await page.getByPlaceholder('New code').fill('perth2026');
	await page.getByRole('button', { name: 'Set code' }).click();
	await expect(page.getByText('New code: PERTH2026')).toBeVisible();

	const member = await browser.newContext();
	await loginAs(member, 'other');
	const m = await member.newPage();
	await m.goto('http://localhost:5173/j/1');
	await expect(m.getByText('Contacts are for Unplugged members')).toBeVisible();
	await m.getByRole('link', { name: 'Enter the access code' }).click();
	await m.getByLabel('Code').fill('wrong');
	await m.getByRole('button', { name: 'Unlock contacts' }).click();
	await expect(m.getByText("That code isn't right")).toBeVisible();
	await m.getByLabel('Code').fill(' Perth2026 ');
	await m.getByRole('button', { name: 'Unlock contacts' }).click();
	await expect(m).toHaveURL(/\/j\/1$/);
	await expect(m.getByRole('link', { name: 'jobs@buildco.test' })).toBeVisible();
	await member.close();

	await page.reload();
	page.once('dialog', (d) => d.accept());
	await page.getByRole('button', { name: 'Turn the code off' }).click();
	await expect(page.getByText('Code turned off.')).toBeVisible();
});

test('A03-N1 staff (not admin) cannot open admin', async ({ page, context }) => {
	await loginAs(context, 'staff');
	expect((await page.goto('/admin'))?.status()).toBe(403);
});

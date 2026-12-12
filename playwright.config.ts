import { defineConfig, devices } from '@playwright/test';

// Start the backend first: tests/support/test-env.sh up (see README → Test).
const chromium = process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: false,
	workers: 1, // tests share one database
	reporter: [['list']],
	timeout: 45_000,
	use: { baseURL: 'http://localhost:5173', trace: 'retain-on-failure', launchOptions: chromium },
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 } } },
		{ name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ }
	],
	webServer: {
		command: 'npx vite dev --port 5173 --strictPort',
		url: 'http://localhost:5173/jobs',
		reuseExistingServer: true,
		timeout: 60_000,
		env: {
			PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
			PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
			GEMINI_API_KEY: 'test',
			GEMINI_ENDPOINT: 'http://127.0.0.1:54321/gemini/v1beta/models',
			GOOGLE_CLIENT_ID: 'test-client.apps.googleusercontent.com',
			GOOGLE_CLIENT_SECRET: 'test',
			GMAIL_SEND_URL: 'http://127.0.0.1:54321/gmail/send'
		}
	}
});

import { defineConfig, devices } from '@playwright/test';
import type { Options } from './tests/e2e/replay.ts';

// only for the WebGL project: with these, Chrome also reads 2D canvases back at a second per call
const gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const desktop = { viewport: { width: 1440, height: 810 } };

export default defineConfig<Options>({
	testDir: 'tests/e2e',
	testMatch: '**/*.test.ts',
	timeout: 60_000,
	workers: process.env.CI ? 2 : 6,
	fullyParallel: true,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure', serviceWorkers: 'block' },
	webServer: {
		command: 'npm run build:test && npx vite preview --mode test --port 4173 --strictPort',
		url: 'http://localhost:4173',
		timeout: 180_000,
		reuseExistingServer: false
	},
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'], ...desktop } },
		{ name: 'phone', use: { ...devices['Desktop Chrome'], ...phone } },
		{
			name: 'webgl',
			grep: /@webgl/,
			workers: 1, // software WebGL takes every core, so two at once starve each other
			timeout: 180_000,
			expect: { timeout: 40_000 },
			use: { ...devices['Desktop Chrome'], ...desktop, gl: true, launchOptions: { args: gl } }
		},
		{ name: 'firefox', grep: /@every/, use: { ...devices['Desktop Firefox'], ...desktop } },
		{ name: 'safari', grep: /@every/, use: { ...devices['Desktop Safari'], ...desktop } },
		{ name: 'iphone', grep: /@every/, use: { ...devices['iPhone 15'] } }
	]
});

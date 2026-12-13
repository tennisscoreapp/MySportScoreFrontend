import { expect, Page, test } from '@playwright/test'

export const e2eConfig = {
	base: process.env.GO_E2E_BASE_URL,
	email: process.env.GO_E2E_EMAIL,
	password: process.env.GO_E2E_PASSWORD,
	tournamentId: process.env.GO_E2E_TOURNAMENT_ID || '1',
	groupId: process.env.GO_E2E_GROUP_ID || '1',
}

export function requireLocalE2E() {
	test.skip(
		!e2eConfig.base || !e2eConfig.email || !e2eConfig.password,
		'Requires the Go demo API and GO_E2E_* variables'
	)
	expect(new URL(e2eConfig.base!).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/)
}

export function groupURL(locale = 'en') {
	return `${e2eConfig.base}/${locale}/tournaments/${e2eConfig.tournamentId}/groups/${e2eConfig.groupId}`
}

export async function signIn(page: Page) {
	await page.goto(`${e2eConfig.base}/en/auth/login`)
	await page.getByLabel('Email', { exact: true }).fill(e2eConfig.email!)
	await page.getByLabel('Password', { exact: true }).fill(e2eConfig.password!)
	const loginResponse = page.waitForResponse(
		response =>
			response.request().method() === 'POST' &&
			response.url().endsWith('/api/v1/login')
	)
	await page.locator('button[type="submit"]').click()
	expect((await loginResponse).status()).toBe(200)
	await page.waitForURL(url => !url.pathname.includes('/auth/login'))
}

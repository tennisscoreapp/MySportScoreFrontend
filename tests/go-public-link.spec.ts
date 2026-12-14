import { expect, test } from '@playwright/test'
import { e2eConfig, groupURL, requireLocalE2E, signIn } from './helpers'

test('Public link: read-only standings and unknown token handling', async ({
	page,
	browser,
}) => {
	requireLocalE2E()
	test.setTimeout(120_000)

	const pageErrors: string[] = []
	page.on('pageerror', error => pageErrors.push(error.message))

	await signIn(page)

	const tournamentResponsePromise = page.waitForResponse(
		response =>
			response.request().method() === 'GET' &&
			response.url().endsWith(`/api/v2/tournaments/${e2eConfig.tournamentId}`)
	)
	await page.goto(groupURL())
	const tournamentResponse = await tournamentResponsePromise
	expect(tournamentResponse.status()).toBe(200)
	const { tournament } = await tournamentResponse.json()
	const token: string = tournament.public_token
	expect(token).toBeTruthy()

	const publicToggle = page.getByLabel('Public page')
	await expect(publicToggle).toBeVisible()
	if (!(await publicToggle.isChecked())) {
		const saved = page.waitForResponse(
			response =>
				response.request().method() === 'PUT' &&
				response.url().endsWith(`/api/v1/groups/${e2eConfig.groupId}/settings`)
		)
		await publicToggle.check()
		expect((await saved).status()).toBe(200)
	}
	await expect(
		page.getByRole('button', { name: 'Copy public link' })
	).toBeVisible()

	// Visit the public links with a fresh unauthenticated context (no session cookie).
	const anonymous = await browser.newContext()
	const publicPage = await anonymous.newPage()
	const publicErrors: string[] = []
	publicPage.on('pageerror', error => publicErrors.push(error.message))

	try {
		await publicPage.goto(`${e2eConfig.base}/en/public/${token}`)
		await expect(
			publicPage.getByRole('heading', { name: tournament.name })
		).toBeVisible()
		await publicPage.getByRole('link', { name: /Group A/i }).click()
		await publicPage.waitForURL(url =>
			url.pathname.endsWith(`/public/${token}/groups/${e2eConfig.groupId}`)
		)

		// Standings render read-only without organizer controls or contact details.
		await expect(publicPage.getByText('Alex', { exact: true }).first()).toBeVisible()
		await expect(
			publicPage.getByRole('button', { name: 'Add match' })
		).toHaveCount(0)
		await expect(
			publicPage.getByRole('button', { name: 'Add players' })
		).toHaveCount(0)
		await expect(
			publicPage.getByRole('button', { name: 'Export to PDF' })
		).toHaveCount(0)
		await expect(publicPage.getByLabel('Public page')).toHaveCount(0)
		await expect(publicPage.getByText('@example.test')).toHaveCount(0)

		// Unknown tokens show the unavailable message.
		await publicPage.goto(`${e2eConfig.base}/en/public/nonexistent-token-0000`)
		await expect(
			publicPage.getByRole('heading', { name: "This page isn't available" })
		).toBeVisible()
	} finally {
		await anonymous.close()
	}

	expect(pageErrors).toEqual([])
	expect(publicErrors).toEqual([])
})

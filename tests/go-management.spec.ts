import { expect, test } from '@playwright/test'

const base = process.env.GO_E2E_BASE_URL
const email = process.env.GO_E2E_EMAIL
const password = process.env.GO_E2E_PASSWORD

for (const sportCase of [
	{
		label: 'Tennis',
		scores: [
			['6', '4'],
			['6', '3'],
		],
	},
	{
		label: 'Table tennis',
		scores: [
			['11', '7'],
			['11', '9'],
			['11', '5'],
		],
	},
] as const) {
	test(`Go management creates a ${sportCase.label} tournament, group, players and result`, async ({
		page,
	}) => {
		test.skip(
			!base || !email || !password,
			'Requires local demo servers and GO_E2E_* variables'
		)
		test.setTimeout(120_000)
		expect(new URL(base!).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/)
		await page.goto(`${base}/en/auth/login`)
		await page.getByLabel('Email', { exact: true }).fill(email!)
		await page.getByLabel('Password', { exact: true }).fill(password!)
		await page.locator('button[type="submit"]').click()
		await page.waitForURL(url => !url.pathname.includes('/auth/login'))
		await page.goto(`${base}/en/tournaments/create`)
		await page
			.getByRole('button', { name: sportCase.label, exact: true })
			.click()
		await page
			.locator('#name')
			.fill(`Browser ${sportCase.label} ${Date.now()}`)
		const year = new Date().getFullYear()
		await page.locator('#start_date').fill(`${year}-09-23`)
		await page.locator('#end_date').fill(`${year}-09-24`)
		const created = page.waitForResponse(
			r =>
				r.request().method() === 'POST' &&
				r.url().endsWith('/api/v2/tournaments')
		)
		await page.locator('button[type="submit"]').click()
		const createdResponse = await created
		expect(createdResponse.status()).toBe(201)
		const { id: tournament } = await createdResponse.json()
		await page.waitForURL(url => url.pathname.endsWith(`/tournaments/${tournament}`))

		await page.goto(`${base}/en/tournaments/${tournament}/creategroup`)
		await page.locator('#name').fill('Browser group')
		const grouped = page.waitForResponse(
			r =>
				r.request().method() === 'POST' && r.url().endsWith('/api/v2/groups')
		)
		await page.locator('button[type="submit"]').click()
		const groupResponse = await grouped
		expect(groupResponse.status()).toBe(201)
		const { id: group } = await groupResponse.json()
		await page.waitForURL(url =>
			url.pathname.endsWith(`/tournaments/${tournament}`)
		)

		const groupURL = `${base}/en/tournaments/${tournament}/groups/${group}`
		await page.goto(`${groupURL}/addplayers`)
		for (const name of ['Browser One', 'Browser Two']) {
			await page
				.getByRole('button', { name: 'Add player', exact: true })
				.click()
			await page.locator('#first_player').fill(name)
			await page
				.locator('#email')
				.fill(`${name.replaceAll(' ', '-')}@example.test`)
			const player = page.waitForResponse(
				r =>
					r.request().method() === 'POST' &&
					r.url().endsWith(`/api/v2/groups/${group}/entries`)
			)
			await page.locator('button[type="submit"]').click()
			expect((await player).status()).toBe(201)
			await expect(page.locator('#first_player')).toHaveCount(0)
			await expect(page.getByText(name, { exact: true })).toBeVisible()
		}

		await page.goto(`${groupURL}/addmatch`)
		await page.locator('#side1_entry_id').selectOption({ label: 'Browser One' })
		await page.locator('#side2_entry_id').selectOption({ label: 'Browser Two' })
		for (let i = 0; i < sportCase.scores.length; i++) {
			await page.locator(`#seg-${i}-score1`).fill(sportCase.scores[i][0])
			await page.locator(`#seg-${i}-score2`).fill(sportCase.scores[i][1])
		}
		const saved = page.waitForResponse(
			r =>
				r.request().method() === 'POST' && r.url().endsWith('/api/v2/matches')
		)
		await page
			.getByRole('button', { name: 'Create match', exact: true })
			.click()
		expect((await saved).status()).toBe(201)
		await page.waitForURL(url => url.pathname.endsWith(`/groups/${group}`))
		await expect(
			page.getByText('Browser One', { exact: true }).first()
		).toBeVisible()
	})
}

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { e2eConfig, groupURL, requireLocalE2E, signIn } from './helpers'

test('Mobile crosstable renders a single unified scrollable table (no duplicate bottom table)', async ({
	page,
}) => {
	requireLocalE2E()
	test.setTimeout(90_000)

	await page.setViewportSize({ width: 393, height: 852 })
	await signIn(page)
	await page.goto(groupURL())
	await expect(page.locator('.xt table')).toHaveCount(1)
	await expect(page.locator('.xt .totals-narrow')).toHaveCount(0)
	await expect(page.locator('.xt th.h-tot').first()).toBeVisible()
})

test('Phase 3: merge groups into category, create playoff, fill from groups, and export playoff PDF', async ({
	page,
}) => {
	requireLocalE2E()
	test.setTimeout(120_000)

	const pageErrors: string[] = []
	page.on('pageerror', error => pageErrors.push(error.message))

	await signIn(page)

	// Create a fresh tennis tournament via UI
	await page.goto(`${e2eConfig.base}/en/tournaments/create`)
	const tName = `Playoff E2E ${Date.now()}`
	await page.locator('#name').fill(tName)
	const year = new Date().getFullYear()
	await page.locator('#start_date').fill(`${year}-10-01`)
	await page.locator('#end_date').fill(`${year}-10-02`)
	const created = page.waitForResponse(
		r =>
			r.request().method() === 'POST' && r.url().endsWith('/api/v2/tournaments')
	)
	await page.locator('button[type="submit"]').click()
	const { id: tournamentId } = await (await created).json()
	await page.waitForURL(url =>
		url.pathname.endsWith(`/tournaments/${tournamentId}`)
	)

	// Create two groups: Red and Blue
	for (const gName of ['Red Pool', 'Blue Pool']) {
		await page.goto(
			`${e2eConfig.base}/en/tournaments/${tournamentId}/creategroup`
		)
		await page.locator('#name').fill(gName)
		const res = page.waitForResponse(
			r => r.request().method() === 'POST' && r.url().endsWith('/api/v2/groups')
		)
		await page.locator('button[type="submit"]').click()
		const { id: gId } = await (await res).json()
		await page.goto(
			`${e2eConfig.base}/en/tournaments/${tournamentId}/groups/${gId}/addplayers`
		)
		for (const pName of [`${gName} P1`, `${gName} P2`]) {
			await page.getByRole('button', { name: 'Add player', exact: true }).click()
			await page.locator('#first_player').fill(pName)
			const added = page.waitForResponse(
				r =>
					r.request().method() === 'POST' &&
					r.url().endsWith(`/api/v2/groups/${gId}/entries`)
			)
			await page.locator('button[type="submit"]').click()
			expect((await added).status()).toBe(201)
		}
	}

	// Merge Red Pool + Blue Pool into Category B
	await page.goto(`${e2eConfig.base}/en/tournaments/${tournamentId}`)
	await page.getByRole('button', { name: 'Merge groups' }).click()
	await page.locator('#merge-cat-name').fill('Category B')
	await page.getByRole('checkbox', { name: 'Red Pool' }).check()
	await page.getByRole('checkbox', { name: 'Blue Pool' }).check()
	const merged = page.waitForResponse(
		r =>
			r.request().method() === 'POST' &&
			r.url().endsWith(`/api/v2/tournaments/${tournamentId}/categories/merge`)
	)
	await page.getByRole('button', { name: 'Merge into category' }).click()
	expect((await merged).status()).toBe(201)
	await expect(page.getByRole('heading', { name: 'Category B' })).toBeVisible()

	// Create 4-slot crossed playoff from template
	await page.getByRole('button', { name: 'Create playoff' }).click()
	const createdPo = page.waitForResponse(
		r => r.request().method() === 'POST' && r.url().endsWith('/playoff')
	)
	await page.getByRole('button', { name: 'Create bracket' }).click()
	expect((await createdPo).status()).toBe(201)
	await page.waitForURL(/\/playoffs\/\d+$/)

	// Fill from groups
	const filled = page.waitForResponse(
		r => r.request().method() === 'POST' && r.url().endsWith('/fill')
	)
	await page.getByRole('button', { name: 'Fill from groups' }).click()
	expect((await filled).status()).toBe(200)
	await expect(page.getByText('Red Pool P1').first()).toBeVisible()

	// Download Playoff PDF
	const downloadPromise = page.waitForEvent('download')
	await page.getByRole('button', { name: 'Export PDF' }).click()
	const download = await downloadPromise
	expect(download.suggestedFilename()).toMatch(/\.pdf$/i)
	const path = await download.path()
	expect(path).toBeTruthy()
	expect(readFileSync(path!).subarray(0, 5).toString()).toBe('%PDF-')

	expect(pageErrors).toEqual([])
})

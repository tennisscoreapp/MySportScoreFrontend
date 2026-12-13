import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { e2eConfig, groupURL, requireLocalE2E, signIn } from './helpers'

test('Language switch: switches between English and Russian and persists', async ({
	page,
}) => {
	requireLocalE2E()
	test.setTimeout(90_000)

	const pageErrors: string[] = []
	page.on('pageerror', error => pageErrors.push(error.message))

	await signIn(page)
	await page.goto(`${e2eConfig.base}/en/settings`)
	await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()

	await page.getByRole('combobox').click()
	await page.getByRole('option', { name: /Русский/ }).click()
	await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible()
	await expect(page).toHaveURL(/\/(ru\/)?settings$/)

	await page.reload()
	await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible()

	await page.getByRole('combobox').click()
	await page.getByRole('option', { name: /English/ }).click()
	await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
	await page.reload()
	await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()

	expect(pageErrors).toEqual([])
})

test('Group settings: colours and places persist across reload', async ({
	page,
}) => {
	requireLocalE2E()
	test.setTimeout(90_000)

	const pageErrors: string[] = []
	page.on('pageerror', error => pageErrors.push(error.message))

	await signIn(page)
	await page.goto(groupURL())
	await expect(page.getByText('Alex', { exact: true }).first()).toBeVisible()

	const settingsURL = `/api/v1/groups/${e2eConfig.groupId}/settings`

	await page.getByRole('button', { name: /Change primary color/i }).click()
	await page.locator('#primary-color').fill('1E90FF')
	const primarySaved = page.waitForResponse(
		r => r.request().method() === 'PUT' && r.url().endsWith(settingsURL)
	)
	await page.getByRole('button', { name: 'Save', exact: true }).click()
	expect((await primarySaved).status()).toBe(200)

	await page.getByRole('button', { name: /Change secondary color/i }).click()
	await page.locator('#secondary-color').fill('FF8800')
	const secondarySaved = page.waitForResponse(
		r => r.request().method() === 'PUT' && r.url().endsWith(settingsURL)
	)
	await page.getByRole('button', { name: 'Save', exact: true }).click()
	expect((await secondarySaved).status()).toBe(200)

	const placesSaved = page.waitForResponse(
		r => r.request().method() === 'PUT' && r.url().endsWith(settingsURL)
	)
	await page.locator('#number-of-winners').fill('2')
	await page.locator('#number-of-secondary-winners').fill('1')
	expect((await placesSaved).status()).toBe(200)

	await page.reload()
	await expect(
		page.getByRole('button', { name: /Change primary color/i })
	).toContainText('#1E90FF')
	await expect(
		page.getByRole('button', { name: /Change secondary color/i })
	).toContainText('#FF8800')
	await expect(page.locator('#number-of-winners')).toHaveValue('2')
	await expect(page.locator('#number-of-secondary-winners')).toHaveValue('1')

	expect(pageErrors).toEqual([])
})

test('PDF export: downloads a valid PDF for the group', async ({ page }) => {
	requireLocalE2E()
	test.setTimeout(90_000)

	const pageErrors: string[] = []
	page.on('pageerror', error => pageErrors.push(error.message))

	await signIn(page)
	await page.goto(groupURL())
	await expect(page.getByText('Alex', { exact: true }).first()).toBeVisible()

	const downloadPromise = page.waitForEvent('download')
	await page.getByRole('button', { name: 'Export to PDF' }).click()
	const download = await downloadPromise

	expect(download.suggestedFilename()).toMatch(/^Group_.*\.pdf$/)
	const filePath = await download.path()
	expect(filePath).toBeTruthy()
	const bytes = readFileSync(filePath!)
	expect(bytes.length).toBeGreaterThan(500)
	expect(bytes.subarray(0, 5).toString('ascii')).toBe('%PDF-')

	expect(pageErrors).toEqual([])
})

test('Club logo: uploads in Settings, renders in crosstable diagonals, and removes cleanly', async ({
	page,
}) => {
	requireLocalE2E()
	test.setTimeout(90_000)

	const pageErrors: string[] = []
	page.on('pageerror', error => pageErrors.push(error.message))

	await signIn(page)
	await page.goto(`${e2eConfig.base}/en/settings`)
	await expect(page.getByRole('heading', { name: 'Club logo' })).toBeVisible()

	// 1x1 PNG bytes
	const tinyPng = Buffer.from(
		'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
		'base64'
	)
	const uploaded = page.waitForResponse(
		r => r.request().method() === 'PUT' && r.url().endsWith('/api/v1/club/logo')
	)
	await page.locator('input[type="file"]').setInputFiles({
		name: 'club-logo.png',
		mimeType: 'image/png',
		buffer: tinyPng,
	})
	expect((await uploaded).status()).toBe(200)
	await expect(page.getByText('Club logo saved')).toBeVisible()

	await page.goto(groupURL())
	await expect(page.locator('td.diag img.diag-logo').first()).toBeVisible()

	await page.goto(`${e2eConfig.base}/en/settings`)
	const removed = page.waitForResponse(
		r =>
			r.request().method() === 'DELETE' && r.url().endsWith('/api/v1/club/logo')
	)
	await page.getByRole('button', { name: 'Remove', exact: true }).click()
	expect((await removed).status()).toBe(204)
	await expect(page.getByText('Club logo removed')).toBeVisible()

	expect(pageErrors).toEqual([])
})

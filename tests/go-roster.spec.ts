import { expect, test } from '@playwright/test'
import { e2eConfig, requireLocalE2E, signIn } from './helpers'

test('players page adds, edits, archives and restores a player without duplicates', async ({ page }) => {
	requireLocalE2E()
	await signIn(page)
	await page.goto(`${e2eConfig.base}/en/players`)

	const name = `Roster ${Date.now()}`
	const search = page.getByRole('searchbox', { name: 'Find or add a player' })
	await search.fill(name)
	await page.getByRole('button', { name: 'Add', exact: true }).click()
	await expect(search).toHaveValue('')

	// The same person in other case and word order is found, not offered as new.
	const [word, stamp] = name.split(' ')
	await search.fill(`${stamp} ${word.toUpperCase()}`)
	await expect(page.getByRole('button', { name: 'Add', exact: true })).toHaveCount(0)
	const row = page.getByRole('listitem').filter({ hasText: name })
	await expect(row).toHaveCount(1)

	await row.getByRole('button', { name: `Edit ${name}` }).click()
	await page.getByLabel('Phone').fill('+373 69 000 000')
	await page.getByRole('button', { name: 'Save' }).click()
	await expect(page.getByText('+373 69 000 000')).toBeVisible()

	await page.getByRole('button', { name: `Archive ${name}` }).click()
	await expect(page.getByRole('listitem').filter({ hasText: name })).toHaveCount(0)
	await search.fill('')
	await page.getByRole('tab', { name: /Archive/ }).click()
	await page.getByRole('button', { name: `Restore ${name}` }).click()
	await page.getByRole('tab', { name: /Players/ }).click()
	await search.fill(name)
	await expect(page.getByRole('listitem').filter({ hasText: name })).toHaveCount(1)
})

import { ClubPlayer } from '@/lib/api/types'

// Same rule as the API (store.PlayerNameKey): case, extra spaces, ё/е and
// word order do not make a different person.
export function playerNameKey(name: string): string {
	return words(name).sort().join(' ')
}

function words(name: string): string[] {
	return name.toLowerCase().replaceAll('ё', 'е').split(/\s+/).filter(Boolean)
}

/** Players whose name has a word starting with every typed word, best first. */
export function searchPlayers(players: ClubPlayer[], query: string): ClubPlayer[] {
	const typed = words(query)
	if (typed.length === 0) return [...players].sort(byName)
	const scored: { player: ClubPlayer; score: number }[] = []
	for (const player of players) {
		const own = words(player.name)
		if (!typed.every(t => own.some(w => w.startsWith(t)))) continue
		// Prefer names whose first word matches, so "Иван" lists "Иванов" before "Лупу Ион".
		const score = own[0]?.startsWith(typed[0]) ? 0 : 1
		scored.push({ player, score })
	}
	return scored
		.sort((a, b) => a.score - b.score || byName(a.player, b.player))
		.map(s => s.player)
}

function byName(a: ClubPlayer, b: ClubPlayer): number {
	return a.name.localeCompare(b.name, 'ru', { sensitivity: 'base' })
}

export function findSamePlayer(
	players: ClubPlayer[],
	name: string
): ClubPlayer | undefined {
	const key = playerNameKey(name)
	return key ? players.find(p => playerNameKey(p.name) === key) : undefined
}

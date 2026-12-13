'use client'
import { CyrillicText, DsPlaceMark, PlaceZone } from '@/components/ds'
import { Match, Player, PlayerStanding } from '@/interfaces/groupInterfaces'
import { calculatePlayerStats, sortPlayers } from '@/utils/sortGroupTable'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { Fragment, useState } from 'react'

const MINUS = '\u2212'

function formatDiff(n: number): string {
	if (n > 0) return `+${n}`
	if (n < 0) return `${MINUS}${Math.abs(n)}`
	return '0'
}

function resolvePrimaryCellColor(hex: string | undefined): {
	bg?: string
	fg?: string
} {
	if (!hex) return {}
	const clean = hex.trim().replace(/^#/, '')
	if (!/^[0-9a-fA-F]{6}$/.test(clean)) return {}
	const r = parseInt(clean.slice(0, 2), 16)
	const g = parseInt(clean.slice(2, 4), 16)
	const b = parseInt(clean.slice(4, 6), 16)
	if (r >= 245 && g >= 245 && b >= 245) return {}
	const lum = 0.299 * r + 0.587 * g + 0.114 * b
	return {
		bg: `#${clean}`,
		fg: lum > 155 ? 'var(--ink)' : '#ffffff',
	}
}

function zoneForRank(
	rank: number,
	primaryWinners: number,
	secondaryWinners: number
): PlaceZone {
	if (primaryWinners > 0 && rank <= primaryWinners) return 'primary'
	if (
		secondaryWinners > 0 &&
		rank > primaryWinners &&
		rank <= primaryWinners + secondaryWinners
	) {
		return 'secondary'
	}
	return 'none'
}

function findMatchBetween(
	matches: Match[],
	p1Id: number,
	p2Id: number
): Match | undefined {
	return matches.find(
		m =>
			(m.player1_id === p1Id && m.player2_id === p2Id) ||
			(m.player1_id === p2Id && m.player2_id === p1Id)
	)
}

function renderSetDetails(match: Match, rowPlayerId: number) {
	const isP1 = match.player1_id === rowPlayerId
	return match.sets.map((set, idx) => {
		const a = isP1 ? set.player1_games : set.player2_games
		const b = isP1 ? set.player2_games : set.player1_games
		const tbA = isP1 ? set.tiebreak_player1 : set.tiebreak_player2
		const tbB = isP1 ? set.tiebreak_player2 : set.tiebreak_player1
		const loserTb =
			tbA != null && tbB != null ? Math.min(tbA, tbB) : null
		return (
			<Fragment key={set.set_number}>
				{idx > 0 && ' '}
				<span>
					{a}:{b}
					{loserTb !== null && <sup>{loserTb}</sup>}
				</span>
			</Fragment>
		)
	})
}

export interface CrosstableAProps {
	players: Player[]
	matches: Match[]
	standings?: PlayerStanding[]
	tournamentId?: string
	groupId?: string
	readOnly?: boolean
	primaryColor?: string
	primaryWinners?: number
	secondaryColor?: string
	secondaryWinners?: number
	/** Club logo URL rendered inside diagonal cells; falls back to clubLabel text. */
	clubLogoUrl?: string | null
	clubLabel?: string
	/** Force wide desktop layout (optional). */
	forceWide?: boolean
}

export default function CrosstableA({
	players,
	matches,
	standings,
	tournamentId,
	groupId,
	readOnly = false,
	primaryColor = '#ffffff',
	primaryWinners = 0,
	secondaryColor = '#ff4444',
	secondaryWinners = 0,
	clubLogoUrl = null,
	clubLabel = 'Locomotiv-777',
	forceWide = false,
}: CrosstableAProps) {
	const t = useTranslations('TournamentGroup')
	const locale = useLocale()
	const router = useRouter()
	const [hoverCell, setHoverCell] = useState<[number, number] | null>(null)

	const sorted = sortPlayers(players, matches, standings)
	const rows = sorted.map((player, idx) => {
		const stats =
			standings?.find(row => row.player_id === player.id) ??
			calculatePlayerStats(player.id, matches)
		const fullName = `${player.first_name} ${player.last_name}`.trim()
		return {
			rank: idx + 1,
			player,
			fullName,
			stats,
		}
	})

	const editable = !readOnly && Boolean(tournamentId && groupId)
	const diagColors = resolvePrimaryCellColor(primaryColor)

	const openCell = (rowPlayer: Player, colPlayer: Player, match?: Match) => {
		if (!editable || !tournamentId || !groupId) return
		const base = `/tournaments/${tournamentId}/groups/${groupId}`
		if (match) {
			router.push(`${base}/${match.id}`)
		} else {
			router.push(`${base}/addmatch?p1=${rowPlayer.id}&p2=${colPlayer.id}`)
		}
	}

	if (rows.length === 0) {
		return (
			<p className='py-8 text-[15px] text-graphite'>
				{t('group_table.no_data')}
			</p>
		)
	}

	return (
		<div className={forceWide ? 'xt' : `xt ${editable ? 'editable' : ''}`}>
			<div className='scroller'>
				<table onMouseLeave={() => setHoverCell(null)}>
					<thead>
						<tr>
							<th className='h-place'>{t('table_headers.place')}</th>
							<th className='h-name'>{t('table_headers.player')}</th>
							{rows.map(r => (
								<th key={r.player.id} className='h-c' title={r.fullName}>
									{r.rank}
								</th>
							))}
							<th className='h-tot g desktop-tot'>{t('table_headers.played')}</th>
							<th className='h-tot desktop-tot'>{t('table_headers.won')}</th>
							<th className='h-tot desktop-tot'>{t('table_headers.sets')}</th>
							<th className='h-tot desktop-tot'>{t('table_headers.diff')}</th>
							<th className='h-tot desktop-tot'>{t('table_headers.games')}</th>
							<th className='h-tot desktop-tot'>{t('table_headers.diff')}</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((row, ri) => {
							const zone = zoneForRank(row.rank, primaryWinners, secondaryWinners)
							const customColor =
								zone === 'primary'
									? primaryColor
									: zone === 'secondary'
										? secondaryColor
										: undefined
							const rowHl = hoverCell?.[0] === ri

							return (
								<tr key={row.player.id} className={rowHl ? 'hl' : undefined}>
									<td className='place'>
										<DsPlaceMark
											place={row.rank}
											zone={zone}
											customColor={customColor}
										/>
									</td>
									<td className='name'>
										<CyrillicText text={row.fullName} pageLocale={locale} />
									</td>
									{rows.map((col, ci) => {
										if (ri === ci) {
											return (
												<td
													key={col.player.id}
													className='c diag'
													style={
														diagColors.bg
															? { backgroundColor: diagColors.bg }
															: undefined
													}
												>
													{clubLogoUrl ? (
														/* eslint-disable-next-line @next/next/no-img-element */
														<img
															src={clubLogoUrl}
															alt=''
															aria-hidden='true'
															className='diag-logo'
														/>
													) : (
														<span
															className='diag-label'
															style={
																diagColors.fg
																	? { color: diagColors.fg }
																	: undefined
															}
														>
															{clubLabel}
														</span>
													)}
												</td>
											)
										}
										const match = findMatchBetween(
											matches,
											row.player.id,
											col.player.id
										)
										const isHot =
											hoverCell?.[0] === ri && hoverCell?.[1] === ci
										const isMirror =
											hoverCell?.[0] === ci && hoverCell?.[1] === ri
										const colHl = hoverCell?.[1] === ci

										if (!match) {
											return (
												<td
													key={col.player.id}
													tabIndex={editable ? 0 : undefined}
													role={editable ? 'button' : undefined}
													aria-label={
														editable
															? `${row.fullName} vs ${col.fullName}`
															: undefined
													}
													onMouseEnter={() => setHoverCell([ri, ci])}
													onClick={() => openCell(row.player, col.player)}
													onKeyDown={e => {
														if (e.key === 'Enter' || e.key === ' ') {
															e.preventDefault()
															openCell(row.player, col.player)
														}
													}}
													className={`c empty ${colHl ? 'hl' : ''} ${isMirror ? 'mirror' : ''} ${isHot ? 'hot' : ''}`}
												>
													<span className='dash'>—</span>
													{editable && <span className='plus'>+</span>}
												</td>
											)
										}

										const isP1 = match.player1_id === row.player.id
										let mySets = 0
										let oppSets = 0
										for (const s of match.sets) {
											const a = isP1 ? s.player1_games : s.player2_games
											const b = isP1 ? s.player2_games : s.player1_games
											if (a > b) mySets++
											else if (b > a) oppSets++
										}
										const won = match.winner_id === row.player.id

										return (
											<td
												key={col.player.id}
												tabIndex={editable ? 0 : undefined}
												role={editable ? 'button' : undefined}
												aria-label={`${row.fullName} vs ${col.fullName}: ${mySets}:${oppSets}`}
												onMouseEnter={() => setHoverCell([ri, ci])}
												onClick={() => openCell(row.player, col.player, match)}
												onKeyDown={e => {
													if (e.key === 'Enter' || e.key === ' ') {
														e.preventDefault()
														openCell(row.player, col.player, match)
													}
												}}
												className={`c ${won ? 'win' : 'loss'} ${colHl ? 'hl' : ''} ${isMirror ? 'mirror' : ''} ${isHot ? 'hot' : ''}`}
											>
												<span className='sc'>
													{mySets}:{oppSets}
												</span>
												{match.sets.length > 0 && (
													<span className='det'>
														{renderSetDetails(match, row.player.id)}
													</span>
												)}
											</td>
										)
									})}
									<td className='tot g desktop-tot'>
										{row.stats.matchesPlayed}
									</td>
									<td className='tot lead desktop-tot'>
										{row.stats.matchesWon}
									</td>
									<td className='tot desktop-tot'>
										{row.stats.setsWon}–{row.stats.setsLost}
									</td>
									<td
										className={`tot desktop-tot ${row.stats.setsDifference < 0 ? 'neg' : ''}`}
									>
										{formatDiff(row.stats.setsDifference)}
									</td>
									<td className='tot desktop-tot'>
										{row.stats.gamesWon}–{row.stats.gamesLost}
									</td>
									<td
										className={`tot desktop-tot ${row.stats.gamesDifference < 0 ? 'neg' : ''}`}
									>
										{formatDiff(row.stats.gamesDifference)}
									</td>
								</tr>
							)
						})}
					</tbody>
				</table>
			</div>

			{!forceWide && (
				<div className='totals-narrow'>
					<table>
						<thead>
							<tr>
								<th className='h-place'>{t('table_headers.place')}</th>
								<th className='h-name'>{t('table_headers.player')}</th>
								<th className='h-tot'>
									<span className='full'>{t('table_headers.played')}</span>
									<span className='abbr'>{t('table_headers.played_short')}</span>
								</th>
								<th className='h-tot'>
									<span className='full'>{t('table_headers.won')}</span>
									<span className='abbr'>{t('table_headers.won_short')}</span>
								</th>
								<th className='h-tot'>{t('table_headers.sets')}</th>
								<th className='h-tot'>{t('table_headers.diff')}</th>
								<th className='h-tot'>{t('table_headers.games')}</th>
								<th className='h-tot'>{t('table_headers.diff')}</th>
							</tr>
						</thead>
						<tbody>
							{rows.map(row => {
								const zone = zoneForRank(
									row.rank,
									primaryWinners,
									secondaryWinners
								)
								const customColor =
									zone === 'primary'
										? primaryColor
										: zone === 'secondary'
											? secondaryColor
											: undefined
								return (
									<tr key={row.player.id}>
										<td className='place'>
											<DsPlaceMark
												place={row.rank}
												zone={zone}
												customColor={customColor}
											/>
										</td>
										<td className='name'>
											<CyrillicText text={row.fullName} pageLocale={locale} />
										</td>
										<td className='tot'>{row.stats.matchesPlayed}</td>
										<td className='tot lead'>{row.stats.matchesWon}</td>
										<td className='tot'>
											{row.stats.setsWon}–{row.stats.setsLost}
										</td>
										<td
											className={`tot ${row.stats.setsDifference < 0 ? 'neg' : ''}`}
										>
											{formatDiff(row.stats.setsDifference)}
										</td>
										<td className='tot'>
											{row.stats.gamesWon}–{row.stats.gamesLost}
										</td>
										<td
											className={`tot ${row.stats.gamesDifference < 0 ? 'neg' : ''}`}
										>
											{formatDiff(row.stats.gamesDifference)}
										</td>
									</tr>
								)
							})}
						</tbody>
					</table>
				</div>
			)}

			{(primaryWinners > 0 || secondaryWinners > 0) && (
				<div className='mt-3 flex flex-wrap items-center gap-4 text-[14px] text-graphite'>
					{primaryWinners > 0 && (
						<span className='inline-flex items-center gap-2'>
							<DsPlaceMark
								place={1}
								zone='primary'
								customColor={primaryColor}
								className='size-4 text-[0px]'
							/>
							{t('zone_legend_primary', { count: primaryWinners })}
						</span>
					)}
					{secondaryWinners > 0 && (
						<span className='inline-flex items-center gap-2'>
							<DsPlaceMark
								place={primaryWinners + 1}
								zone='secondary'
								customColor={secondaryColor}
								className='size-4 text-[0px]'
							/>
							{t('zone_legend_secondary', {
								from: primaryWinners + 1,
								to: primaryWinners + secondaryWinners,
							})}
						</span>
					)}
				</div>
			)}
		</div>
	)
}

'use client'
import { CyrillicText, DsPlaceMark, PlaceZone } from '@/components/ds'
import { FORMAT_META } from '@/lib/api/sports'
import {
	FormatCode,
	SportCode,
	V2Entry,
	V2Match,
	V2Standing,
} from '@/lib/api/types'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { Fragment, useState } from 'react'
import { useCrosstableSize } from './useCrosstableSize'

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
	matches: V2Match[],
	e1Id: number,
	e2Id: number
): V2Match | undefined {
	return matches.find(m => {
		const a = m.sides[0]?.entry_id
		const b = m.sides[1]?.entry_id
		return (a === e1Id && b === e2Id) || (a === e2Id && b === e1Id)
	})
}

function renderSegmentDetails(
	match: V2Match,
	rowEntryId: number,
	isPointsSport: boolean,
	walkoverLabel: string
) {
	if (match.decision === 'walkover') {
		return <span>{walkoverLabel}</span>
	}
	const isSide1 = match.sides[0]?.entry_id === rowEntryId
	return match.segments.map((seg, idx) => {
		const a = isSide1 ? seg.score1 : seg.score2
		const b = isSide1 ? seg.score2 : seg.score1
		const tbA = isSide1 ? seg.tie1 : seg.tie2
		const tbB = isSide1 ? seg.tie2 : seg.tie1
		const loserTb = tbA != null && tbB != null ? Math.min(tbA, tbB) : null
		if (isPointsSport) {
			const shortVal = a > b ? `${b}` : `${MINUS}${a}`
			return (
				<Fragment key={seg.number}>
					{idx > 0 && ', '}
					<span>{shortVal}</span>
				</Fragment>
			)
		}
		return (
			<Fragment key={seg.number}>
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
	entries: V2Entry[]
	matches: V2Match[]
	standings: V2Standing[]
	sport?: SportCode
	format?: FormatCode
	tournamentId?: string
	groupId?: string
	readOnly?: boolean
	primaryColor?: string
	primaryWinners?: number
	secondaryColor?: string
	secondaryWinners?: number
	clubLogoUrl?: string | null
	clubLabel?: string
}

export default function CrosstableA({
	entries,
	matches,
	standings,
	sport = 'tennis',
	format = 'tennis.bo3.v1',
	tournamentId,
	groupId,
	readOnly = false,
	primaryColor = '#ffffff',
	primaryWinners = 0,
	secondaryColor = '#ff4444',
	secondaryWinners = 0,
	clubLogoUrl = null,
	clubLabel = 'Locomotiv-777',
}: CrosstableAProps) {
	const t = useTranslations('TournamentGroup')
	const tSports = useTranslations('Sports')
	const locale = useLocale()
	const router = useRouter()
	const [hoverCell, setHoverCell] = useState<[number, number] | null>(null)
	const { rootRef, tableRef, size, setSize, overflows } = useCrosstableSize([
		entries,
		matches,
		standings,
		format,
		locale,
	])

	const meta = FORMAT_META[format] ?? FORMAT_META['tennis.bo3.v1']
	const isPointsSport = meta.engine === 'points_in_games'
	const segmentsHeader = tSports(`headers.${meta.segmentUnit}`)
	const pointsHeader =
		meta.pointUnit === 'point'
			? tSports('headers.point')
			: tSports('headers.game_point')

	const entryMap = new Map<number, V2Entry>()
	for (const e of entries) entryMap.set(e.id, e)

	const seen = new Set<number>()
	const rows: { rank: number; entry: V2Entry; stats: V2Standing }[] = []
	for (const st of standings) {
		const entry = entryMap.get(st.entry_id)
		if (!entry) continue
		seen.add(entry.id)
		rows.push({ rank: rows.length + 1, entry, stats: st })
	}
	for (const entry of entries) {
		if (seen.has(entry.id)) continue
		rows.push({
			rank: rows.length + 1,
			entry,
			stats: {
				entry_id: entry.id,
				matches_played: 0,
				matches_won: 0,
				segments_won: 0,
				segments_lost: 0,
				segments_difference: 0,
				points_won: 0,
				points_lost: 0,
				points_difference: 0,
			},
		})
	}

	const editable = !readOnly && Boolean(tournamentId && groupId)
	const diagColors = resolvePrimaryCellColor(primaryColor)

	const openCell = (rowEntry: V2Entry, colEntry: V2Entry, match?: V2Match) => {
		if (!editable || !tournamentId || !groupId) return
		const base = `/tournaments/${tournamentId}/groups/${groupId}`
		if (match) {
			router.push(`${base}/${match.id}`)
		} else {
			router.push(`${base}/addmatch?p1=${rowEntry.id}&p2=${colEntry.id}`)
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
		<div
			ref={rootRef}
			className={`xt ${editable ? 'editable' : ''} ${isPointsSport ? 'points-sport' : ''}`}
			data-sport={sport}
		>
			<div className='xt-body'>
				{overflows && (
					<div
						role='group'
						aria-label={t('table_size.label')}
						className='no-print mb-3 ml-auto flex w-fit gap-0.5 rounded-[6px] border border-rule p-0.5'
					>
						{(['normal', 'full'] as const).map(value => (
							<button
								key={value}
								type='button'
								aria-pressed={size === value}
								onClick={() => setSize(value)}
								className={`h-9 cursor-pointer rounded-[4px] px-3 text-[14px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt sm:h-8 ${
									size === value
										? 'bg-wash text-ink'
										: 'text-graphite hover:text-ink'
								}`}
							>
								{t(`table_size.${value}`)}
							</button>
						))}
					</div>
				)}
				<div className='scroller'>
					<table ref={tableRef} onMouseLeave={() => setHoverCell(null)}>
						<thead>
							<tr>
								<th className='h-place'>{t('table_headers.place')}</th>
								<th className='h-name'>{t('table_headers.player')}</th>
								{rows.map(r => (
									<th
										key={r.entry.id}
										className='h-c'
										title={r.entry.display_name}
									>
										{r.rank}
									</th>
								))}
								<th className='h-tot g'>
									<span className='full'>{t('table_headers.played')}</span>
									<span className='abbr'>{t('table_headers.played_short')}</span>
								</th>
								<th className='h-tot'>
									<span className='full'>{t('table_headers.won')}</span>
									<span className='abbr'>{t('table_headers.won_short')}</span>
								</th>
								<th className='h-tot'>{segmentsHeader}</th>
								<th className='h-tot'>{t('table_headers.diff')}</th>
								<th className='h-tot'>{pointsHeader}</th>
								<th className='h-tot'>{t('table_headers.diff')}</th>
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
									<tr key={row.entry.id} className={rowHl ? 'hl' : undefined}>
										<td className='place'>
											<DsPlaceMark
												place={row.rank}
												zone={zone}
												customColor={customColor}
											/>
										</td>
										<td className='name' title={row.entry.display_name}>
											<span className='name-text'>
												<CyrillicText
													text={row.entry.display_name}
													pageLocale={locale}
												/>
											</span>
										</td>
										{rows.map((col, ci) => {
											if (ri === ci) {
												return (
													<td
														key={col.entry.id}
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
												row.entry.id,
												col.entry.id
											)
											const isHot =
												hoverCell?.[0] === ri && hoverCell?.[1] === ci
											const isMirror =
												hoverCell?.[0] === ci && hoverCell?.[1] === ri
											const colHl = hoverCell?.[1] === ci

											if (!match) {
												return (
													<td
														key={col.entry.id}
														tabIndex={editable ? 0 : undefined}
														role={editable ? 'button' : undefined}
														aria-label={
															editable
																? `${row.entry.display_name} vs ${col.entry.display_name}`
																: undefined
														}
														onMouseEnter={() => setHoverCell([ri, ci])}
														onClick={() => openCell(row.entry, col.entry)}
														onKeyDown={e => {
															if (e.key === 'Enter' || e.key === ' ') {
																e.preventDefault()
																openCell(row.entry, col.entry)
															}
														}}
														className={`c empty ${colHl ? 'hl' : ''} ${isMirror ? 'mirror' : ''} ${isHot ? 'hot' : ''}`}
													>
														<span className='dash'>—</span>
														{editable && <span className='plus'>+</span>}
													</td>
												)
											}

											const isSide1 = match.sides[0]?.entry_id === row.entry.id
											const won =
												match.winner_side != null &&
												((match.winner_side === 1 && isSide1) ||
													(match.winner_side === 2 && !isSide1))

											let mySets = 0
											let oppSets = 0
											if (match.decision === 'walkover') {
												mySets = won ? meta.segmentsToWin : 0
												oppSets = won ? 0 : meta.segmentsToWin
											} else {
												for (const s of match.segments) {
													const a = isSide1 ? s.score1 : s.score2
													const b = isSide1 ? s.score2 : s.score1
													if (a > b) mySets++
													else if (b > a) oppSets++
												}
											}

											return (
												<td
													key={col.entry.id}
													tabIndex={editable ? 0 : undefined}
													role={editable ? 'button' : undefined}
													aria-label={`${row.entry.display_name} vs ${col.entry.display_name}: ${mySets}:${oppSets}`}
													onMouseEnter={() => setHoverCell([ri, ci])}
													onClick={() => openCell(row.entry, col.entry, match)}
													onKeyDown={e => {
														if (e.key === 'Enter' || e.key === ' ') {
															e.preventDefault()
															openCell(row.entry, col.entry, match)
														}
													}}
													className={`c ${won ? 'win' : 'loss'} ${colHl ? 'hl' : ''} ${isMirror ? 'mirror' : ''} ${isHot ? 'hot' : ''}`}
												>
													<span className='sc'>
														{mySets}:{oppSets}
													</span>
													{(match.segments.length > 0 ||
														match.decision === 'walkover') && (
														<span className='det'>
															{renderSegmentDetails(
																match,
																row.entry.id,
																isPointsSport,
																tSports('walkover_short')
															)}
														</span>
													)}
												</td>
											)
										})}
										<td className='tot g'>{row.stats.matches_played}</td>
										<td className='tot lead'>{row.stats.matches_won}</td>
										<td className='tot'>
											{row.stats.segments_won}–{row.stats.segments_lost}
										</td>
										<td
											className={`tot ${row.stats.segments_difference < 0 ? 'neg' : ''}`}
										>
											{formatDiff(row.stats.segments_difference)}
										</td>
										<td className='tot'>
											{row.stats.points_won}–{row.stats.points_lost}
										</td>
										<td
											className={`tot ${row.stats.points_difference < 0 ? 'neg' : ''}`}
										>
											{formatDiff(row.stats.points_difference)}
										</td>
									</tr>
								)
							})}
						</tbody>
					</table>
				</div>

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
		</div>
	)
}

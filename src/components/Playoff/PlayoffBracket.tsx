'use client'
import { CyrillicText, DsButton } from '@/components/ds'
import { V2Match, V2PlayoffDetail, V2PlayoffGroupRef } from '@/lib/api/types'
import { Pencil, SlidersHorizontal, Trash2, Trophy } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'

const COL_W = 286
const COL_GAP = 44
const CARD_H = 74
const ROW_GAP = 16
const HEADER_H = 32

function buildGroupPrefixes(groups: V2PlayoffGroupRef[]): Map<number, string> {
	const out = new Map<number, string>()
	if (groups.length <= 1) return out
	const wordLists = groups.map(g =>
		g.name
			.split(/[^\p{L}\p{N}]+/u)
			.map(w => w.trim())
			.filter(Boolean)
	)
	let common = 0
	while (true) {
		let first = ''
		let same = true
		for (let i = 0; i < wordLists.length; i++) {
			const wl = wordLists[i]
			if (common >= wl.length) {
				same = false
				break
			}
			const w = wl[common].toLowerCase()
			if (i === 0) first = w
			else if (w !== first) {
				same = false
				break
			}
		}
		if (!same) break
		common++
	}
	const used = new Set<string>()
	groups.forEach((g, i) => {
		const word = wordLists[i][common]
		let pref = word ? Array.from(word)[0].toUpperCase() : ''
		if (!pref || used.has(pref)) {
			pref = String.fromCharCode(65 + i)
		}
		used.add(pref)
		out.set(g.id, pref)
	})
	return out
}

function getSeedLabel(
	match: V2Match,
	sideIdx: 0 | 1,
	isFirstRound: boolean,
	r1Count: number,
	groups: V2PlayoffGroupRef[],
	prefixes: Map<number, string>
): string {
	const src = match.sides[sideIdx]?.source
	if (!src) return ''
	const format = (gid: number | null | undefined, place: number) => {
		if (place <= 0) return ''
		if (groups.length > 1 && gid) {
			const p = prefixes.get(gid)
			if (p) return `${p}${place}`
		}
		return String(place)
	}
	if (
		(src.kind === 'group_place' || src.kind === 'bye') &&
		src.place &&
		src.place > 0
	) {
		return format(src.group_id, src.place)
	}
	// Fallback for existing brackets whose bye slots didn't store place.
	if (isFirstRound && src.kind === 'bye' && r1Count > 0) {
		const opp = match.sides[1 - sideIdx]?.source
		if (opp?.kind === 'group_place' && opp.place && opp.place > 0) {
			if (groups.length <= 1) {
				const inferred = r1Count * 2 + 1 - opp.place
				if (inferred > 0) return String(inferred)
			} else if (groups.length === 2 && opp.group_id) {
				const other = groups.find(g => g.id !== opp.group_id)
				const inferred = r1Count + 1 - opp.place
				if (other && inferred > 0) return format(other.id, inferred)
			}
		}
	}
	return ''
}

function roundTitle(
	round: number,
	maxRound: number,
	count: number,
	t: (key: string, values?: Record<string, string | number>) => string
): string {
	const rem = maxRound - round
	if (rem === 0) return t('round_final')
	if (rem === 1) return t('round_sf')
	if (rem === 2) return t('round_qf')
	return t('round_of', { count: Math.max(2, count) })
}

function MatchCard({
	match,
	isFirstRound,
	r1Count,
	sourceGroups,
	groupPrefixes,
	readOnly,
	onOpenScore,
	onEditSlots,
	onDeleteMatch,
}: {
	match: V2Match
	isFirstRound: boolean
	r1Count: number
	sourceGroups: V2PlayoffGroupRef[]
	groupPrefixes: Map<number, string>
	readOnly: boolean
	onOpenScore?: (m: V2Match) => void
	onEditSlots?: (m: V2Match) => void
	onDeleteMatch?: (m: V2Match) => void
}) {
	const t = useTranslations('Playoff')
	const tSports = useTranslations('Sports')
	const locale = useLocale()
	const canScore =
		!readOnly &&
		Boolean(match.sides[0]?.entry_id && match.sides[1]?.entry_id) &&
		match.decision !== 'bye'

	const seeds: [string, string] = [
		getSeedLabel(match, 0, isFirstRound, r1Count, sourceGroups, groupPrefixes),
		getSeedLabel(match, 1, isFirstRound, r1Count, sourceGroups, groupPrefixes),
	]
	const hasSeed = Boolean(seeds[0] || seeds[1])
	const seedWidthClass = sourceGroups.length > 1 ? 'w-9' : 'w-8'

	return (
		<div
			className={`group relative flex h-full flex-col justify-between rounded-[6px] border bg-paper transition-colors ${
				canScore
					? 'cursor-pointer border-[#bcc2d1] hover:border-cobalt'
					: 'border-rule'
			}`}
			onClick={() => {
				if (canScore && onOpenScore) onOpenScore(match)
			}}
		>
			{([0, 1] as const).map(idx => {
				const side = match.sides[idx]
				const won =
					match.status === 'completed' && match.winner_side === idx + 1
				const isBye = side?.source?.kind === 'bye'
				const label =
					side?.display_name ||
					(isBye ? t('bye_label') : side?.source_label || '—')
				const isPlaceholder = !side?.display_name && !isBye
				const isNormalCompleted =
					match.status === 'completed' &&
					match.decision !== 'bye' &&
					match.decision !== 'walkover'
				const isWalkoverWin =
					match.status === 'completed' && match.decision === 'walkover' && won

				return (
					<div
						key={idx}
						className={`flex flex-1 items-stretch overflow-hidden ${
							idx === 0 ? 'border-b border-rule' : ''
						}`}
					>
						{hasSeed && (
							<div
								className={`ds-cond ds-num flex shrink-0 items-center justify-center border-r border-rule bg-[#f6f1de] text-[12px] font-bold text-ink ${seedWidthClass} ${
									idx === 0 ? 'rounded-tl-[5px]' : 'rounded-bl-[5px]'
								}`}
							>
								{seeds[idx]}
							</div>
						)}
						<div className='flex min-w-0 flex-1 items-center justify-between gap-2 px-2.5'>
							<span
								className={`truncate text-[13px] ${
									won
										? 'font-bold text-cobalt'
										: isBye
											? 'font-bold text-ink'
											: isPlaceholder
												? 'text-graphite/70'
												: 'font-medium text-ink'
								}`}
								title={label}
							>
								<CyrillicText text={label} pageLocale={locale} />
							</span>
							{isWalkoverWin && (
								<span className='ds-cond shrink-0 text-[12px] font-bold text-cobalt'>
									{tSports('walkover_short')}
								</span>
							)}
							{isNormalCompleted && (
								<div className='ds-num flex shrink-0 items-baseline gap-1.5'>
									<span
										className={`ds-cond min-w-[12px] text-right text-[15px] font-bold ${
											won ? 'text-cobalt' : 'text-ink'
										}`}
									>
										{side?.segments_won ?? 0}
									</span>
									{match.segments.length > 0 && (
										<div className='flex items-baseline gap-1 text-[12px] text-graphite'>
											{match.segments.map(seg => {
												const sc = idx === 0 ? seg.score1 : seg.score2
												const oppSc = idx === 0 ? seg.score2 : seg.score1
												const tie = idx === 0 ? seg.tie1 : seg.tie2
												const showTie = tie != null && sc < oppSc
												return (
													<span
														key={seg.number}
														className={`min-w-[14px] text-right ${
															won ? 'text-ink' : 'text-graphite'
														}`}
													>
														{sc}
														{showTie && (
															<sup className='ml-[1px] text-[9px]'>{tie}</sup>
														)}
													</span>
												)
											})}
										</div>
									)}
								</div>
							)}
						</div>
					</div>
				)
			})}

			{!readOnly && (
				<div
					className='absolute top-1 right-1 z-10 hidden items-center gap-0.5 rounded border border-rule bg-paper/95 px-1 py-0.5 shadow-sm group-hover:flex'
					onClick={e => e.stopPropagation()}
				>
					{canScore && onOpenScore && (
						<button
							type='button'
							title={t('edit_result')}
							onClick={() => onOpenScore(match)}
							className='rounded p-1 text-graphite hover:bg-wash hover:text-cobalt'
						>
							<Pencil className='size-3.5' />
						</button>
					)}
					{!(match.status === 'completed' && match.decision !== 'bye') &&
						onEditSlots && (
							<button
								type='button'
								title={t('edit_slots')}
								onClick={() => onEditSlots(match)}
								className='rounded p-1 text-graphite hover:bg-wash hover:text-ink'
							>
								<SlidersHorizontal className='size-3.5' />
							</button>
						)}
					{onDeleteMatch && (
						<button
							type='button'
							title={t('delete_match')}
							onClick={() => onDeleteMatch(match)}
							className='rounded p-1 text-graphite hover:bg-red-lead-wash hover:text-red-lead'
						>
							<Trash2 className='size-3.5' />
						</button>
					)}
				</div>
			)}
		</div>
	)
}

export default function PlayoffBracket({
	playoff,
	readOnly = false,
	onOpenScore,
	onEditSlots,
	onDeleteMatch,
}: {
	playoff: V2PlayoffDetail
	readOnly?: boolean
	onOpenScore?: (m: V2Match) => void
	onEditSlots?: (m: V2Match) => void
	onDeleteMatch?: (m: V2Match) => void
}) {
	const t = useTranslations('Playoff')
	const locale = useLocale()

	const layout = useMemo(() => {
		let maxRound = 1
		for (const m of playoff.matches) {
			if (m.round && m.round > maxRound) maxRound = m.round
		}
		const isPlacementMatch = (m: V2Match, r: number) => {
			if (m.places && m.places.length > 0 && m.places[0] >= 3) return true
			const s1 = m.sides[0]?.source
			const s2 = m.sides[1]?.source
			if (s1?.kind === 'match_loser' && s2?.kind === 'match_loser') return true
			if (m.places && m.places.length > 0 && m.places[0] === 1) return false
			if (s1?.kind === 'match_winner' || s2?.kind === 'match_winner')
				return false
			return r === maxRound && Boolean(m.slot && m.slot > 1)
		}

		const roundMain = new Map<number, V2Match[]>()
		const placement: V2Match[] = []
		for (const m of playoff.matches) {
			const r = m.round && m.round > 0 ? m.round : 1
			if (isPlacementMatch(m, r)) {
				placement.push(m)
				continue
			}
			const list = roundMain.get(r) ?? []
			list.push(m)
			roundMain.set(r, list)
		}
		for (const list of roundMain.values()) {
			list.sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0) || a.id - b.id)
		}

		const firstCount = Math.max(1, roundMain.get(1)?.length ?? 1)
		const bracketH = firstCount * CARD_H + (firstCount - 1) * ROW_GAP
		const rects = new Map<
			number,
			{ x: number; y: number; w: number; h: number }
		>()

		const r1 = roundMain.get(1) ?? []
		r1.forEach((m, i) => {
			rects.set(m.id, {
				x: 0,
				y: HEADER_H + i * (CARD_H + ROW_GAP),
				w: COL_W,
				h: CARD_H,
			})
		})

		for (let r = 2; r <= maxRound; r++) {
			const colX = (r - 1) * (COL_W + COL_GAP)
			const list = roundMain.get(r) ?? []
			list.forEach((m, i) => {
				const feederYs: number[] = []
				for (const s of m.sides) {
					if (s.source?.kind === 'match_winner' && s.source.match_id) {
						const fr = rects.get(s.source.match_id)
						if (fr) feederYs.push(fr.y + fr.h / 2)
					}
				}
				let cy: number
				if (feederYs.length >= 2) {
					cy = (feederYs[0] + feederYs[1]) / 2
				} else if (feederYs.length === 1) {
					cy = feederYs[0]
				} else {
					const step = bracketH / Math.max(1, list.length)
					cy = HEADER_H + step * (i + 0.5)
				}
				rects.set(m.id, { x: colX, y: cy - CARD_H / 2, w: COL_W, h: CARD_H })
			})
		}

		const lastColX = (maxRound - 1) * (COL_W + COL_GAP)
		const finalRect = (roundMain.get(maxRound) ?? [])[0]
			? rects.get((roundMain.get(maxRound) ?? [])[0].id)
			: undefined
		let placeTop = finalRect
			? Math.max(finalRect.y + finalRect.h + 44, HEADER_H + bracketH * 0.6)
			: HEADER_H + bracketH + 24

		placement.forEach(pm => {
			rects.set(pm.id, { x: lastColX, y: placeTop, w: COL_W, h: CARD_H })
			placeTop += CARD_H + 38
		})

		let totalH = HEADER_H + bracketH + 16
		for (const r of rects.values()) {
			totalH = Math.max(totalH, r.y + r.h + 16)
		}
		const totalW = maxRound * COL_W + (maxRound - 1) * COL_GAP

		const lines: { d: string; key: string }[] = []
		for (let r = 2; r <= maxRound; r++) {
			for (const m of roundMain.get(r) ?? []) {
				const dst = rects.get(m.id)
				if (!dst) continue
				const dstMidY = dst.y + dst.h / 2
				const midX = dst.x - COL_GAP / 2
				const srcCenters: number[] = []
				for (const s of m.sides) {
					if (s.source?.kind === 'match_winner' && s.source.match_id) {
						const fr = rects.get(s.source.match_id)
						if (fr) {
							const cy = fr.y + fr.h / 2
							lines.push({
								key: `${m.id}-in-${s.source.match_id}`,
								d: `M ${fr.x + fr.w} ${cy} H ${midX}`,
							})
							srcCenters.push(cy)
						}
					}
				}
				if (srcCenters.length >= 2) {
					lines.push({
						key: `${m.id}-v`,
						d: `M ${midX} ${Math.min(...srcCenters)} V ${Math.max(...srcCenters)}`,
					})
				}
				if (srcCenters.length >= 1) {
					lines.push({
						key: `${m.id}-out`,
						d: `M ${midX} ${dstMidY} H ${dst.x}`,
					})
				}
			}
		}

		return { maxRound, roundMain, placement, rects, totalW, totalH, lines }
	}, [playoff.matches])

	const groupPrefixes = useMemo(
		() => buildGroupPrefixes(playoff.source_groups),
		[playoff.source_groups]
	)
	const r1Count = layout.roundMain.get(1)?.length ?? 0

	const [mobileRound, setMobileRound] = useState<number>(1)

	if (playoff.matches.length === 0) {
		return <p className='py-8 text-[15px] text-graphite'>{t('no_matches')}</p>
	}

	const mobileMatches =
		mobileRound === -1
			? layout.placement
			: layout.roundMain.get(mobileRound) ?? []

	return (
		<div>
			{/* Podium summary if places are decided */}
			{playoff.places.length > 0 && (
				<div className='mb-6 flex flex-wrap items-center gap-4 rounded-[6px] border border-rule bg-wash px-4 py-3'>
					<span className='ds-cond inline-flex items-center gap-1.5 text-[15px] font-extrabold text-cobalt'>
						<Trophy className='size-4' />
						{t('final_places')}
					</span>
					{playoff.places.slice(0, 4).map(p => (
						<span key={p.place} className='text-[14px] font-semibold text-ink'>
							<span className='ds-cond ds-num mr-1 text-graphite'>
								{p.place}.
							</span>
							<CyrillicText text={p.display_name} pageLocale={locale} />
						</span>
					))}
				</div>
			)}

			{/* Desktop SVG + positioned bracket */}
			<div className='hidden overflow-x-auto pb-4 md:block'>
				<div
					className='relative'
					style={{ width: layout.totalW, height: layout.totalH }}
				>
					{Array.from({ length: layout.maxRound }, (_, idx) => {
						const r = idx + 1
						const x = idx * (COL_W + COL_GAP)
						return (
							<div
								key={r}
								className='ds-cond absolute top-0 text-[13px] font-bold text-graphite'
								style={{ left: x, width: COL_W }}
							>
								{roundTitle(
									r,
									layout.maxRound,
									layout.roundMain.get(r)?.length ?? 0,
									t
								)}
							</div>
						)
					})}

					<svg
						width={layout.totalW}
						height={layout.totalH}
						className='pointer-events-none absolute inset-0'
						aria-hidden
					>
						{layout.lines.map(l => (
							<path
								key={l.key}
								d={l.d}
								fill='none'
								stroke='#BCC2D1'
								strokeWidth='1.5'
							/>
						))}
					</svg>

					{Array.from(layout.roundMain.values())
						.flat()
						.map(m => {
							const rect = layout.rects.get(m.id)
							if (!rect) return null
							return (
								<div
									key={m.id}
									className='absolute'
									style={{
										left: rect.x,
										top: rect.y,
										width: rect.w,
										height: rect.h,
									}}
								>
									<MatchCard
										match={m}
										isFirstRound={(m.round ?? 1) === 1}
										r1Count={r1Count}
										sourceGroups={playoff.source_groups}
										groupPrefixes={groupPrefixes}
										readOnly={readOnly}
										onOpenScore={onOpenScore}
										onEditSlots={onEditSlots}
										onDeleteMatch={onDeleteMatch}
									/>
								</div>
							)
						})}

					{layout.placement.map(pm => {
						const rect = layout.rects.get(pm.id)
						if (!rect) return null
						const label =
							pm.places?.[0] === 3
								? t('third_place_match')
								: t('placement_match', { place: pm.places?.[0] ?? 5 })
						return (
							<div key={pm.id}>
								<div
									className='ds-cond absolute text-[13px] font-bold text-graphite'
									style={{ left: rect.x, top: rect.y - 22, width: rect.w }}
								>
									{label}
								</div>
								<div
									className='absolute'
									style={{
										left: rect.x,
										top: rect.y,
										width: rect.w,
										height: rect.h,
									}}
								>
									<MatchCard
										match={pm}
										isFirstRound={false}
										r1Count={r1Count}
										sourceGroups={playoff.source_groups}
										groupPrefixes={groupPrefixes}
										readOnly={readOnly}
										onOpenScore={onOpenScore}
										onEditSlots={onEditSlots}
										onDeleteMatch={onDeleteMatch}
									/>
								</div>
							</div>
						)
					})}
				</div>
			</div>

			{/* Phone view: one round at a time via tabs */}
			<div className='md:hidden'>
				<div className='mb-4 flex gap-1.5 overflow-x-auto border-b border-rule pb-2'>
					{Array.from({ length: layout.maxRound }, (_, idx) => {
						const r = idx + 1
						const active = mobileRound === r
						return (
							<DsButton
								key={r}
								variant={active ? 'primary' : 'quiet'}
								onClick={() => setMobileRound(r)}
								className='shrink-0 px-3 text-[13px]'
							>
								{roundTitle(
									r,
									layout.maxRound,
									layout.roundMain.get(r)?.length ?? 0,
									t
								)}
							</DsButton>
						)
					})}
					{layout.placement.length > 0 && (
						<DsButton
							variant={mobileRound === -1 ? 'primary' : 'quiet'}
							onClick={() => setMobileRound(-1)}
							className='shrink-0 px-3 text-[13px]'
						>
							{t('third_place_match')}
						</DsButton>
					)}
				</div>

				<div className='space-y-3'>
					{mobileMatches.map(m => (
						<div key={m.id} className='h-[78px]'>
							<MatchCard
								match={m}
								isFirstRound={mobileRound === 1}
								r1Count={r1Count}
								sourceGroups={playoff.source_groups}
								groupPrefixes={groupPrefixes}
								readOnly={readOnly}
								onOpenScore={onOpenScore}
								onEditSlots={onEditSlots}
								onDeleteMatch={onDeleteMatch}
							/>
						</div>
					))}
				</div>
			</div>
		</div>
	)
}

'use client'
import { CyrillicText, DsButton } from '@/components/ds'
import { V2Match, V2PlayoffDetail } from '@/lib/api/types'
import { Pencil, SlidersHorizontal, Trash2, Trophy } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'

const COL_W = 228
const COL_GAP = 44
const CARD_H = 74
const ROW_GAP = 16
const HEADER_H = 32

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
	readOnly,
	onOpenScore,
	onEditSlots,
	onDeleteMatch,
}: {
	match: V2Match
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
				const isPlaceholder = !side?.display_name

				let scoreText = ''
				if (match.status === 'completed') {
					if (match.decision === 'bye') {
						scoreText = won ? '→' : ''
					} else if (match.decision === 'walkover') {
						scoreText = won ? tSports('walkover_short') : ''
					} else {
						scoreText = String(side?.segments_won ?? 0)
					}
				}

				return (
					<div
						key={idx}
						className={`flex flex-1 items-center justify-between gap-2 px-2.5 ${
							idx === 0 ? 'border-b border-rule' : ''
						}`}
					>
						<span
							className={`truncate text-[13px] ${
								won
									? 'font-bold text-cobalt'
									: isPlaceholder
										? 'text-graphite/70'
										: 'font-medium text-ink'
							}`}
							title={label}
						>
							<CyrillicText text={label} pageLocale={locale} />
						</span>
						{scoreText && (
							<span
								className={`ds-cond ds-num shrink-0 text-[15px] ${
									won ? 'font-bold text-cobalt' : 'text-graphite'
								}`}
							>
								{scoreText}
							</span>
						)}
					</div>
				)
			})}

			{!readOnly && (
				<div
					className='absolute -top-3 right-1 hidden items-center gap-0.5 rounded border border-rule bg-paper px-1 py-0.5 shadow-sm group-hover:flex'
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
		const roundMain = new Map<number, V2Match[]>()
		const placement: V2Match[] = []
		for (const m of playoff.matches) {
			const r = m.round && m.round > 0 ? m.round : 1
			if (r === maxRound && m.slot && m.slot > 1) {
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

'use client'
import { CyrillicText, DsButton } from '@/components/ds'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { FORMAT_META, formatTranslationKey } from '@/lib/api/sports'
import {
	FormatCode,
	MatchDecision,
	SportCode,
	V2Match,
	V2Segment,
} from '@/lib/api/types'
import { V2PlayoffResultPayload } from '@/service/v2.service'
import { isAxiosError } from 'axios'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

interface SegRow {
	score1: number
	score2: number
	tie1: string
	tie2: string
}

export default function PlayoffMatchDialog({
	open,
	onOpenChange,
	match,
	sport,
	format,
	saving,
	onSave,
}: {
	open: boolean
	onOpenChange: (open: boolean) => void
	match: V2Match | null
	sport: SportCode
	format: FormatCode
	saving: boolean
	onSave: (matchId: number, payload: V2PlayoffResultPayload) => Promise<unknown>
}) {
	const t = useTranslations('Playoff')
	const tMatch = useTranslations('Match')
	const tSports = useTranslations('Sports')
	const locale = useLocale()

	const meta = FORMAT_META[format] ?? FORMAT_META['tennis.bo3.v1']
	const isGamesInSets = meta.engine === 'games_in_sets'
	const maxSegs = meta.engine === 'legacy' ? 15 : meta.segmentsToWin * 2 - 1

	const [decision, setDecision] = useState<MatchDecision>('normal')
	const [winnerSide, setWinnerSide] = useState<1 | 2>(1)
	const [segments, setSegments] = useState<SegRow[]>([])
	const [error, setError] = useState('')
	const [downstreamWarn, setDownstreamWarn] = useState(false)

	useEffect(() => {
		if (!match) return
		setDecision(match.decision === 'walkover' ? 'walkover' : 'normal')
		setWinnerSide(match.winner_side ?? 1)
		if (match.segments.length > 0) {
			setSegments(
				match.segments.map(s => ({
					score1: s.score1,
					score2: s.score2,
					tie1: s.tie1 != null ? String(s.tie1) : '',
					tie2: s.tie2 != null ? String(s.tie2) : '',
				}))
			)
		} else {
			setSegments(
				Array.from({ length: meta.segmentsToWin }, () => ({
					score1: 0,
					score2: 0,
					tie1: '',
					tie2: '',
				}))
			)
		}
		setError('')
		setDownstreamWarn(false)
	}, [match, meta.segmentsToWin])

	if (!match) return null
	const s1 = match.sides[0]
	const s2 = match.sides[1]
	const bothFilled = Boolean(s1?.entry_id && s2?.entry_id)
	const segLabel = tSports(`segment_label.${meta.segmentUnit}`)

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!bothFilled) return
		setError('')
		setDownstreamWarn(false)
		const segs: V2Segment[] =
			decision === 'walkover'
				? []
				: segments.map((s, idx) => ({
						number: idx + 1,
						score1: Number(s.score1),
						score2: Number(s.score2),
						...(isGamesInSets && s.tie1 !== '' && s.tie2 !== ''
							? { tie1: Number(s.tie1), tie2: Number(s.tie2) }
							: {}),
					}))
		try {
			await onSave(match.id, {
				status: 'completed',
				decision,
				winner_side: decision === 'walkover' ? winnerSide : null,
				match_date: new Date().toLocaleDateString('en-CA'),
				version: match.version,
				segments: segs,
			})
			onOpenChange(false)
		} catch (cause) {
			const code = isAxiosError(cause) ? cause.response?.data?.code : undefined
			if (code === 'downstream_played') {
				setDownstreamWarn(true)
				setError(t('downstream_warning'))
			} else {
				const msg = isAxiosError(cause)
					? cause.response?.data?.message
					: undefined
				setError(typeof msg === 'string' ? msg : tMatch('save_failed'))
			}
		}
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className='sm:max-w-md'>
				<DialogHeader>
					<DialogTitle className='ds-cond text-[21px] font-extrabold'>
						<CyrillicText
							text={`${s1?.display_name || s1?.source_label || '—'} — ${s2?.display_name || s2?.source_label || '—'}`}
							pageLocale={locale}
						/>
					</DialogTitle>
				</DialogHeader>

				{!bothFilled ? (
					<p className='text-[14px] text-graphite'>{t('fill_slots_first')}</p>
				) : (
					<form onSubmit={handleSubmit} className='space-y-4'>
						<p className='text-[13px] text-graphite'>
							{tSports(`names.${sport}`)} ·{' '}
							{tSports(`formats.${formatTranslationKey(format)}`)}
						</p>

						{error && (
							<div
								role='alert'
								className={
									downstreamWarn
										? 'rounded-[6px] border border-ochre/40 bg-ochre-wash p-3 text-[13px] font-semibold text-ochre'
										: 'rounded-[6px] border border-red-lead/30 bg-red-lead-wash p-3 text-[13px] font-semibold text-red-lead'
								}
							>
								{error}
							</div>
						)}

						<label className='inline-flex cursor-pointer items-center gap-2 text-[14px] font-semibold text-ink'>
							<input
								type='checkbox'
								className='size-4 accent-cobalt'
								checked={decision === 'walkover'}
								onChange={e =>
									setDecision(e.target.checked ? 'walkover' : 'normal')
								}
							/>
							{tSports('walkover')}
						</label>

						{decision === 'walkover' ? (
							<div className='grid grid-cols-2 gap-2'>
								{([1, 2] as const).map(side => {
									const label =
										side === 1 ? s1.display_name : s2.display_name
									const active = winnerSide === side
									return (
										<button
											key={side}
											type='button'
											onClick={() => setWinnerSide(side)}
											className={`rounded-[6px] border px-3 py-2 text-[14px] font-semibold ${
												active
													? 'border-cobalt bg-cobalt-wash text-cobalt'
													: 'border-rule bg-paper text-ink'
											}`}
										>
											{label}
										</button>
									)
								})}
							</div>
						) : (
							<div className='space-y-2.5'>
								{segments.map((seg, i) => {
									const showTb =
										isGamesInSets &&
										((seg.score1 === 7 && seg.score2 === 6) ||
											(seg.score1 === 6 && seg.score2 === 7))
									return (
										<div
											key={i}
											className='rounded-[6px] border border-rule p-3'
										>
											<div className='mb-1.5 text-[12px] font-semibold text-graphite'>
												{segLabel} {i + 1}
											</div>
											<div className='grid grid-cols-2 gap-3'>
												<Input
													type='number'
													inputMode='numeric'
													min={0}
													className='ds-cond ds-num h-10 text-center text-[18px] font-bold'
													value={seg.score1}
													onChange={e => {
														const next = [...segments]
														next[i] = {
															...next[i],
															score1: Number(e.target.value),
														}
														setSegments(next)
													}}
												/>
												<Input
													type='number'
													inputMode='numeric'
													min={0}
													className='ds-cond ds-num h-10 text-center text-[18px] font-bold'
													value={seg.score2}
													onChange={e => {
														const next = [...segments]
														next[i] = {
															...next[i],
															score2: Number(e.target.value),
														}
														setSegments(next)
													}}
												/>
											</div>
											{showTb && (
												<div className='mt-2 grid grid-cols-2 gap-3 border-t border-rule pt-2'>
													<Input
														type='number'
														placeholder='TB 1'
														className='h-8 text-center text-[13px]'
														value={seg.tie1}
														onChange={e => {
															const next = [...segments]
															next[i] = { ...next[i], tie1: e.target.value }
															setSegments(next)
														}}
													/>
													<Input
														type='number'
														placeholder='TB 2'
														className='h-8 text-center text-[13px]'
														value={seg.tie2}
														onChange={e => {
															const next = [...segments]
															next[i] = { ...next[i], tie2: e.target.value }
															setSegments(next)
														}}
													/>
												</div>
											)}
										</div>
									)
								})}
								<div className='flex gap-2'>
									<DsButton
										disabled={segments.length >= maxSegs}
										onClick={() =>
											setSegments(prev => [
												...prev,
												{ score1: 0, score2: 0, tie1: '', tie2: '' },
											])
										}
									>
										{tMatch('form.add_set')}
									</DsButton>
									<DsButton
										variant='quiet'
										disabled={segments.length <= 1}
										onClick={() => setSegments(prev => prev.slice(0, -1))}
									>
										{tMatch('form.delete_set')}
									</DsButton>
								</div>
							</div>
						)}

						<div className='flex justify-end gap-2 border-t border-rule pt-3'>
							<DsButton onClick={() => onOpenChange(false)}>
								{tMatch('buttons.cancel')}
							</DsButton>
							<DsButton type='submit' variant='primary' disabled={saving}>
								{saving ? tMatch('saving') : tMatch('buttons.update_match')}
							</DsButton>
						</div>
					</form>
				)}
			</DialogContent>
		</Dialog>
	)
}

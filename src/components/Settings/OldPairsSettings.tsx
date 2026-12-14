'use client'
import { CyrillicText, DsButton } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { useOldPairsMutations } from '@/hooks/mutations/useV2Mutations'
import { useOldPairsQuery } from '@/hooks/queries/useV2Queries'
import { OldPairCandidate } from '@/lib/api/types'
import { RotateCcw, Users } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

interface SplitDraft {
	selected: boolean
	p1First: string
	p1Last: string
	p2First: string
	p2Last: string
}

export default function OldPairsSettings() {
	const t = useTranslations('OldPairs')
	const locale = useLocale()
	const { data, isLoading } = useOldPairsQuery()
	const { convert, undo } = useOldPairsMutations()

	const [drafts, setDrafts] = useState<Record<number, SplitDraft>>({})
	const [notice, setNotice] = useState('')

	useEffect(() => {
		if (!data?.candidates) return
		setDrafts(prev => {
			const next: Record<number, SplitDraft> = {}
			for (const c of data.candidates) {
				next[c.player_id] = prev[c.player_id] ?? {
					selected: false,
					p1First: c.suggested_p1_first,
					p1Last: c.suggested_p1_last,
					p2First: c.suggested_p2_first,
					p2Last: c.suggested_p2_last,
				}
			}
			return next
		})
	}, [data?.candidates])

	const candidates: OldPairCandidate[] = data?.candidates ?? []
	const conversions = data?.conversions ?? []
	const selectedItems = candidates.filter(c => drafts[c.player_id]?.selected)

	const handleConvert = async () => {
		if (selectedItems.length === 0) return
		setNotice('')
		await convert.mutateAsync(
			selectedItems.map(c => {
				const d = drafts[c.player_id]
				return {
					original_player_id: c.player_id,
					player1_first: d.p1First.trim(),
					player1_last: d.p1Last.trim(),
					player2_first: d.p2First.trim(),
					player2_last: d.p2Last.trim(),
				}
			})
		)
		setNotice(t('converted_ok'))
	}

	const handleUndo = async (id: number) => {
		setNotice('')
		await undo.mutateAsync(id)
		setNotice(t('undone_ok'))
	}

	return (
		<section className='border-b border-rule py-6'>
			<div className='mb-4 flex items-start gap-3'>
				<Users className='mt-0.5 size-5 shrink-0 text-graphite' />
				<div>
					<h2 className='text-[16px] font-semibold text-ink'>{t('title')}</h2>
					<p className='text-[14px] text-graphite'>{t('description')}</p>
				</div>
			</div>

			{notice && (
				<p className='mb-4 rounded-[6px] border border-cobalt/30 bg-cobalt-wash px-3.5 py-2 text-[14px] font-semibold text-cobalt'>
					{notice}
				</p>
			)}

			{isLoading ? null : candidates.length === 0 ? (
				<p className='text-[14px] text-graphite'>{t('no_candidates')}</p>
			) : (
				<div className='space-y-3'>
					<div className='flex flex-wrap items-center justify-between gap-2'>
						<h3 className='text-[14px] font-semibold text-ink'>
							{t('candidates_title')} ({candidates.length})
						</h3>
						<DsButton
							variant='primary'
							disabled={selectedItems.length === 0 || convert.isPending}
							onClick={handleConvert}
						>
							{convert.isPending
								? t('converting')
								: t('convert_selected', { count: selectedItems.length })}
						</DsButton>
					</div>

					<ul className='space-y-2.5'>
						{candidates.map(c => {
							const d = drafts[c.player_id]
							if (!d) return null
							return (
								<li
									key={c.player_id}
									className='rounded-[6px] border border-rule bg-wash p-3'
								>
									<div className='mb-2 flex flex-wrap items-center justify-between gap-2'>
										<label className='inline-flex cursor-pointer items-center gap-2.5 font-semibold text-ink'>
											<input
												type='checkbox'
												className='size-4 accent-cobalt'
												checked={d.selected}
												onChange={e =>
													setDrafts(prev => ({
														...prev,
														[c.player_id]: {
															...d,
															selected: e.target.checked,
														},
													}))
												}
											/>
											<CyrillicText
												text={`${c.first_name} ${c.last_name}`.trim()}
												pageLocale={locale}
											/>
										</label>
										<span className='ds-num text-[12px] text-graphite'>
											{t('matches_count', {
												matches: c.match_count,
												tournaments: c.tournament_count,
											})}
										</span>
									</div>

									<div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
										<div className='grid grid-cols-2 gap-1.5'>
											<Input
												aria-label={`${t('player_1')} first`}
												value={d.p1First}
												onChange={e =>
													setDrafts(prev => ({
														...prev,
														[c.player_id]: { ...d, p1First: e.target.value },
													}))
												}
												className='h-9 bg-paper text-[13px]'
											/>
											<Input
												aria-label={`${t('player_1')} last`}
												value={d.p1Last}
												onChange={e =>
													setDrafts(prev => ({
														...prev,
														[c.player_id]: { ...d, p1Last: e.target.value },
													}))
												}
												className='h-9 bg-paper text-[13px]'
											/>
										</div>
										<div className='grid grid-cols-2 gap-1.5'>
											<Input
												aria-label={`${t('player_2')} first`}
												value={d.p2First}
												onChange={e =>
													setDrafts(prev => ({
														...prev,
														[c.player_id]: { ...d, p2First: e.target.value },
													}))
												}
												className='h-9 bg-paper text-[13px]'
											/>
											<Input
												aria-label={`${t('player_2')} last`}
												value={d.p2Last}
												onChange={e =>
													setDrafts(prev => ({
														...prev,
														[c.player_id]: { ...d, p2Last: e.target.value },
													}))
												}
												className='h-9 bg-paper text-[13px]'
											/>
										</div>
									</div>
								</li>
							)
						})}
					</ul>
				</div>
			)}

			{conversions.length > 0 && (
				<div className='mt-5 space-y-2'>
					<h3 className='text-[14px] font-semibold text-ink'>
						{t('history_title')}
					</h3>
					<ul className='divide-y divide-rule rounded-[6px] border border-rule bg-paper'>
						{conversions.map(rec => (
							<li
								key={rec.id}
								className='flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-[14px]'
							>
								<div className='min-w-0'>
									<span className='text-graphite'>{rec.original_name}</span>
									<span className='mx-2 text-graphite'>→</span>
									<span className='font-semibold text-ink'>
										<CyrillicText
											text={rec.pair_display_name}
											pageLocale={locale}
										/>
									</span>
								</div>
								{rec.undone_at ? (
									<span className='text-[12px] text-graphite'>
										{t('undone')}
									</span>
								) : (
									<DsButton
										variant='quiet'
										disabled={undo.isPending}
										onClick={() => handleUndo(rec.id)}
										className='h-8 px-2.5 text-[13px]'
									>
										<RotateCcw className='size-3.5' />
										{t('undo')}
									</DsButton>
								)}
							</li>
						))}
					</ul>
				</div>
			)}
		</section>
	)
}

'use client'
import { CyrillicText, DsButton } from '@/components/ds'
import { V2Match } from '@/lib/api/types'
import { formatDateDDMMYYYY } from '@/utils/dateutils/dateFormats'
import { Pencil, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'

export interface GroupMatchesTabProps {
	matches: V2Match[]
	tournamentId: string
	groupId: string
	readOnly?: boolean
	onDeleteMatch?: (matchId: number) => void
	deleting?: boolean
}

export default function GroupMatchesTab({
	matches,
	tournamentId,
	groupId,
	readOnly = false,
	onDeleteMatch,
	deleting = false,
}: GroupMatchesTabProps) {
	const t = useTranslations('TournamentGroup')
	const tSports = useTranslations('Sports')
	const locale = useLocale()

	if (matches.length === 0) {
		return (
			<p className='py-8 text-[15px] text-graphite'>
				{t('settings_panel.no_matches')}
			</p>
		)
	}

	return (
		<ul className='divide-y divide-rule border-y border-rule'>
			{matches.map(match => {
				const s1 = match.sides[0]
				const s2 = match.sides[1]
				const p1Won = match.winner_side === 1
				const p2Won = match.winner_side === 2
				const segStr =
					match.decision === 'walkover'
						? tSports('walkover_short')
						: match.segments.map(s => `${s.score1}:${s.score2}`).join(' ')

				return (
					<li
						key={match.id}
						className='flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between'
					>
						<div className='min-w-0 flex-1'>
							<div className='flex flex-wrap items-baseline gap-x-2 text-[15px]'>
								<span
									className={
										p1Won
											? 'font-bold text-cobalt'
											: 'font-semibold text-ink'
									}
								>
									<CyrillicText
										text={s1?.display_name ?? ''}
										pageLocale={locale}
									/>
								</span>
								<span className='text-graphite'>—</span>
								<span
									className={
										p2Won
											? 'font-bold text-cobalt'
											: 'font-semibold text-ink'
									}
								>
									<CyrillicText
										text={s2?.display_name ?? ''}
										pageLocale={locale}
									/>
								</span>
							</div>
							<div className='ds-num mt-0.5 flex flex-wrap items-center gap-3 text-[13px] text-graphite'>
								{match.match_date && (
									<span>{formatDateDDMMYYYY(match.match_date)}</span>
								)}
								{segStr && <span className='ds-cond'>{segStr}</span>}
							</div>
						</div>

						<div className='flex items-center gap-3'>
							<span className='ds-cond ds-num text-[20px] font-bold text-ink'>
								<span className={p1Won ? 'text-cobalt' : 'text-graphite'}>
									{s1?.segments_won ?? 0}
								</span>
								<span className='mx-0.5 text-graphite'>:</span>
								<span className={p2Won ? 'text-cobalt' : 'text-graphite'}>
									{s2?.segments_won ?? 0}
								</span>
							</span>

							{!readOnly && (
								<div className='flex items-center gap-1'>
									<Link
										href={`/tournaments/${tournamentId}/groups/${groupId}/${match.id}`}
									>
										<DsButton
											variant='quiet'
											aria-label={t('match_history.edit')}
											className='size-9 px-0'
										>
											<Pencil className='size-4' />
										</DsButton>
									</Link>
									{onDeleteMatch && (
										<DsButton
											variant='danger'
											disabled={deleting}
											aria-label={t('match_history.delete')}
											className='size-9 px-0'
											onClick={() => {
												if (confirm(t('match_history.delete_confirmation'))) {
													onDeleteMatch(match.id)
												}
											}}
										>
											<Trash2 className='size-4' />
										</DsButton>
									)}
								</div>
							)}
						</div>
					</li>
				)
			})}
		</ul>
	)
}

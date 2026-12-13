'use client'
import { CyrillicText, DsButton } from '@/components/ds'
import { Match } from '@/interfaces/groupInterfaces'
import { formatDateDDMMYYYY } from '@/utils/dateutils/dateFormats'
import { UseMutationResult } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'

export interface GroupMatchesTabProps {
	matches: Match[]
	tournamentId: string
	groupId: string
	readOnly?: boolean
	onDeleteMatch?: UseMutationResult<void, Error, number>
}

export default function GroupMatchesTab({
	matches,
	tournamentId,
	groupId,
	readOnly = false,
	onDeleteMatch,
}: GroupMatchesTabProps) {
	const t = useTranslations('TournamentGroup')
	const tGlobal = useTranslations('Global')
	const locale = useLocale()

	const sorted = [...matches].sort(
		(a, b) =>
			new Date(b.match_date).getTime() - new Date(a.match_date).getTime() ||
			b.id - a.id
	)

	if (sorted.length === 0) {
		return (
			<p className='py-8 text-[15px] text-graphite'>
				{t('settings_panel.no_matches')}
			</p>
		)
	}

	const handleDelete = (id: number) => {
		if (confirm(t('delete_match_confirmation'))) {
			onDeleteMatch?.mutate(id)
		}
	}

	return (
		<div className='divide-y divide-rule border-y border-rule'>
			{sorted.map(match => {
				const p1 = `${match.player1_first_name} ${match.player1_last_name}`.trim()
				const p2 = `${match.player2_first_name} ${match.player2_last_name}`.trim()
				let s1 = 0
				let s2 = 0
				for (const set of match.sets) {
					if (set.player1_games > set.player2_games) s1++
					else if (set.player2_games > set.player1_games) s2++
				}
				const p1Won = match.winner_id === match.player1_id
				const p2Won = match.winner_id === match.player2_id

				return (
					<div
						key={match.id}
						className='flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between'
					>
						<div className='flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-5'>
							<span className='ds-num shrink-0 text-[13px] text-graphite sm:w-24'>
								{formatDateDDMMYYYY(match.match_date)}
							</span>
							<div className='min-w-0 flex-1 text-[15px]'>
								<span className={p1Won ? 'font-bold text-ink' : 'text-graphite'}>
									<CyrillicText text={p1} pageLocale={locale} />
								</span>
								<span className='mx-2 text-faint'>—</span>
								<span className={p2Won ? 'font-bold text-ink' : 'text-graphite'}>
									<CyrillicText text={p2} pageLocale={locale} />
								</span>
							</div>
							<div className='flex items-baseline gap-3'>
								<span className='ds-cond ds-num text-[18px] font-bold text-cobalt'>
									{s1}:{s2}
								</span>
								{match.sets.length > 0 && (
									<span className='ds-cond ds-num text-[13px] text-graphite'>
										{match.sets
											.map(set => `${set.player1_games}:${set.player2_games}`)
											.join('  ')}
									</span>
								)}
							</div>
						</div>
						{!readOnly && (
							<div className='flex shrink-0 items-center gap-1'>
								<Link
									href={`/tournaments/${tournamentId}/groups/${groupId}/${match.id}`}
									aria-label={`${tGlobal('edit')} ${p1} — ${p2}`}
									className='inline-grid size-9 place-items-center rounded-[6px] text-graphite hover:bg-wash hover:text-ink'
								>
									<Pencil className='size-4' />
								</Link>
								<DsButton
									variant='danger'
									aria-label={`${tGlobal('delete')} ${p1} — ${p2}`}
									onClick={() => handleDelete(match.id)}
									className='size-9 px-0'
								>
									<Trash2 className='size-4' />
								</DsButton>
							</div>
						)}
					</div>
				)
			})}
		</div>
	)
}

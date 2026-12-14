'use client'
import { CyrillicText, DsButton, SportIcon } from '@/components/ds'
import { TournamentsListSkeleton } from '@/components/Skeletons/PageSkeletons'
import { useDeleteTournamentMutation } from '@/hooks/mutations/useDeleteTournamentMutation'
import { useV2TournamentsQuery } from '@/hooks/queries/useV2Queries'
import { formatDateDDMMYYYY } from '@/utils/dateutils/dateFormats'
import { Plus, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'

export default function Tournaments() {
	const { data, isLoading, isError, error } = useV2TournamentsQuery()
	const deleteTournamentMutation = useDeleteTournamentMutation()
	const t = useTranslations('Tournaments')
	const tSports = useTranslations('Sports')
	const locale = useLocale()

	const handleDeleteTournament = (tournamentId: string) => {
		if (confirm(t('delete_tournament_confirmation'))) {
			deleteTournamentMutation.mutate(tournamentId)
		}
	}

	if (isLoading) return <TournamentsListSkeleton />

	if (isError) {
		return (
			<div className='mx-auto max-w-[1280px] px-4 py-12 sm:px-6'>
				<h2 className='ds-cond mb-2 text-[24px] font-bold text-ink'>
					{t('error_loading')}
				</h2>
				<p className='text-[15px] text-graphite'>
					{error?.message || t('error_loading_message')}
				</p>
			</div>
		)
	}

	return (
		<div className='mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8'>
			<div className='mb-6 flex flex-wrap items-end justify-between gap-4'>
				<h1 className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]'>
					{t('title')}
				</h1>
				<Link href='/tournaments/create'>
					<DsButton variant='primary'>
						<Plus className='size-4' />
						{t('create_tournament')}
					</DsButton>
				</Link>
			</div>

			{data && data.length > 0 ? (
				<ul className='divide-y divide-rule border-y border-rule'>
					{data.map(tournament => {
						const start = tournament.start_date
							? formatDateDDMMYYYY(tournament.start_date)
							: null
						const end = tournament.end_date
							? formatDateDDMMYYYY(tournament.end_date)
							: null
						const dateLabel = start
							? end
								? `${start} – ${end}`
								: start
							: String(tournament.year)

						const metaParts: string[] = [tSports(`names.${tournament.sport}`)]
						if (tournament.participant_kind === 'pairs') {
							metaParts.push(tSports('pairs').toLowerCase())
						}
						if (tournament.group_count === 0) {
							metaParts.push(tSports('meta_no_groups'))
						} else {
							metaParts.push(
								tSports('meta_groups', { count: tournament.group_count })
							)
							metaParts.push(
								tSports(
									tournament.participant_kind === 'pairs'
										? 'meta_pairs'
										: 'meta_entries',
									{ count: tournament.entry_count }
								)
							)
							if (tournament.total_matches > 0) {
								metaParts.push(
									tSports('meta_played', {
										played: tournament.played_matches,
										total: tournament.total_matches,
									})
								)
							}
						}

						return (
							<li
								key={`tournament-${tournament.id}`}
								className='group flex items-center justify-between gap-4 py-4 transition-colors hover:bg-wash/60'
							>
								<Link
									href={`/tournaments/${tournament.id}`}
									className='flex min-w-0 flex-1 flex-col gap-1 px-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6'
								>
									<div className='flex min-w-0 items-center gap-3'>
										<SportIcon sport={tournament.sport} />
										<div className='min-w-0'>
											<div className='truncate text-[17px] font-semibold text-ink group-hover:text-cobalt'>
												<CyrillicText
													text={tournament.name}
													pageLocale={locale}
												/>
											</div>
											<div className='ds-num text-[13px] text-graphite'>
												{metaParts.join(', ')}
											</div>
										</div>
									</div>
									<div className='ds-num shrink-0 pl-8 text-[14px] text-graphite sm:pl-0 sm:text-right'>
										{dateLabel}
									</div>
								</Link>
								<DsButton
									variant='danger'
									onClick={() =>
										handleDeleteTournament(tournament.id.toString())
									}
									title={t('delete_tournament_title')}
									aria-label={`${t('delete_tournament_title')} ${tournament.name}`}
									className='mr-1 size-9 shrink-0 px-0'
								>
									<Trash2 className='size-4' />
								</DsButton>
							</li>
						)
					})}
				</ul>
			) : (
				<div className='border-y border-rule py-12'>
					<h2 className='ds-cond mb-1 text-[21px] font-bold text-ink'>
						{t('no_tournaments')}
					</h2>
					<p className='mb-5 text-[15px] text-graphite'>
						{t('create_tournament_message')}
					</p>
					<Link href='/tournaments/create'>
						<DsButton variant='primary'>
							<Plus className='size-4' />
							{t('create_tournament')}
						</DsButton>
					</Link>
				</div>
			)}
		</div>
	)
}

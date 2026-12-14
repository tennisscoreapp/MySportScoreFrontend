'use client'
import { CyrillicText, SportIcon } from '@/components/ds'
import PublicUnavailable from '@/components/Public/PublicUnavailable'
import { TournamentSkeleton } from '@/components/Skeletons/PageSkeletons'
import { useV2PublicTournamentQuery } from '@/hooks/queries/useV2Queries'
import { formatDateDDMMYYYY } from '@/utils/dateutils/dateFormats'
import { Trophy } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useParams } from 'next/navigation'

export default function PublicTournamentPage() {
	const t = useTranslations('TournamentGroups')
	const tCat = useTranslations('Categories')
	const tSports = useTranslations('Sports')
	const locale = useLocale()
	const { token } = useParams<{ token: string }>()
	const { data, isLoading, isError } = useV2PublicTournamentQuery(token)

	if (isLoading) return <TournamentSkeleton withActions={false} />
	if (isError || !data) return <PublicUnavailable />

	const start = data.start_date ? formatDateDDMMYYYY(data.start_date) : null
	const end = data.end_date ? formatDateDDMMYYYY(data.end_date) : null
	const dateLabel = start
		? end
			? `${start} – ${end}`
			: start
		: data.year
			? String(data.year)
			: null
	const subtitleParts = [
		...(dateLabel ? [dateLabel] : []),
		tSports(`names.${data.sport}`).toLowerCase(),
	]

	return (
		<div className='mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8'>
			<div className='mb-8'>
				<div className='flex items-center gap-2.5'>
					<SportIcon sport={data.sport} className='size-6 text-graphite' />
					<h1 className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]'>
						<CyrillicText text={data.name} pageLocale={locale} />
					</h1>
				</div>
				<p className='ds-num mt-1.5 text-[15px] text-graphite'>
					{subtitleParts.join(', ')}
				</p>
			</div>

			<div className='space-y-8'>
				{data.categories.map(cat => {
					const showHeading = cat.groups.length > 1 || Boolean(cat.playoff)
					return (
						<section key={cat.id} className='space-y-3'>
							{showHeading && (
								<h2 className='ds-cond m-0 text-[22px] font-extrabold text-ink'>
									<CyrillicText text={cat.name} pageLocale={locale} />
								</h2>
							)}
							<ul className='divide-y divide-rule border-y border-rule'>
								{cat.groups.map(group => (
									<li key={group.id}>
										<Link
											href={`/public/${token}/groups/${group.id}`}
											className='group flex items-center justify-between gap-4 px-2 py-4 transition-colors hover:bg-wash/60'
										>
											<span className='text-[17px] font-semibold text-ink group-hover:text-cobalt'>
												<CyrillicText text={group.name} pageLocale={locale} />
											</span>
											<span className='text-[14px] font-semibold text-cobalt'>
												{t('group_card.enter_group')}
											</span>
										</Link>
									</li>
								))}
								{cat.playoff && (
									<li>
										<Link
											href={`/public/${token}/playoffs/${cat.playoff.id}`}
											className='group flex items-center justify-between gap-4 px-2 py-4 transition-colors hover:bg-wash/60'
										>
											<span className='flex items-center gap-2 text-[17px] font-semibold text-ink group-hover:text-cobalt'>
												<Trophy className='size-4 text-cobalt' />
												<CyrillicText
													text={cat.playoff.name}
													pageLocale={locale}
												/>
											</span>
											<span className='text-[14px] font-semibold text-cobalt'>
												{tCat('open_playoff')}
											</span>
										</Link>
									</li>
								)}
							</ul>
						</section>
					)
				})}
			</div>
		</div>
	)
}

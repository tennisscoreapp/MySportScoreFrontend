'use client'
import { CyrillicText } from '@/components/ds'
import PublicUnavailable from '@/components/Public/PublicUnavailable'
import { TournamentSkeleton } from '@/components/Skeletons/PageSkeletons'
import { usePublicTournamentQuery } from '@/hooks/queries/usePublicQueries'
import { formatDateDDMMYYYY } from '@/utils/dateutils/dateFormats'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useParams } from 'next/navigation'

export default function PublicTournamentPage() {
	const t = useTranslations('TournamentGroups')
	const locale = useLocale()
	const { token } = useParams<{ token: string }>()
	const { data, isLoading, isError } = usePublicTournamentQuery(token)

	if (isLoading) return <TournamentSkeleton withActions={false} />
	if (isError || !data) return <PublicUnavailable />

	const start = formatDateDDMMYYYY(data.start_date)
	const end = data.end_date ? formatDateDDMMYYYY(data.end_date) : null

	return (
		<div className='mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8'>
			<div className='mb-8'>
				<h1 className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]'>
					<CyrillicText text={data.name} pageLocale={locale} />
				</h1>
				<p className='ds-num mt-1.5 text-[15px] text-graphite'>
					{end ? `${start} – ${end}` : start}
				</p>
			</div>

			<ul className='divide-y divide-rule border-y border-rule'>
				{data.groups.map(group => (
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
			</ul>
		</div>
	)
}

'use client'
import { CyrillicText } from '@/components/ds'
import PlayoffBracket from '@/components/Playoff/PlayoffBracket'
import PublicUnavailable from '@/components/Public/PublicUnavailable'
import { GroupSkeleton } from '@/components/Skeletons/PageSkeletons'
import { useV2PublicPlayoffQuery } from '@/hooks/queries/useV2Queries'
import { useLocale } from 'next-intl'
import Link from 'next/link'
import { useParams } from 'next/navigation'

export default function PublicPlayoffPage() {
	const locale = useLocale()
	const { token, playoff: playoffId } = useParams<{
		token: string
		playoff: string
	}>()
	const { data, isLoading, isError } = useV2PublicPlayoffQuery(token, playoffId)

	if (isLoading) return <GroupSkeleton readOnly />
	if (isError || !data) return <PublicUnavailable />

	return (
		<div className='mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8'>
			<nav
				aria-label='Breadcrumb'
				className='mb-3 flex items-center gap-2 text-[14px] text-graphite'
			>
				<Link href={`/public/${token}`} className='hover:text-ink'>
					<span aria-hidden className='mr-1 sm:hidden'>
						‹
					</span>
					<CyrillicText text={data.tournament_name} pageLocale={locale} />
				</Link>
				<span aria-hidden className='hidden sm:inline'>
					/
				</span>
				<span className='hidden font-semibold text-ink sm:inline'>
					<CyrillicText text={data.playoff.name} pageLocale={locale} />
				</span>
			</nav>

			<h1 className='ds-cond mb-6 text-[28px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]'>
				<CyrillicText text={data.playoff.name} pageLocale={locale} />
			</h1>

			<PlayoffBracket playoff={data.playoff} readOnly />
		</div>
	)
}

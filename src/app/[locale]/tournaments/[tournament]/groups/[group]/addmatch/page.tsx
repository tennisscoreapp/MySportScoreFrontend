'use client'
import MatchEditor from '@/components/Match/MatchEditor'
import { MatchEditorSkeleton } from '@/components/Skeletons/PageSkeletons'
import { useV2GroupQuery } from '@/hooks/queries/useV2Queries'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'

export default function AddMatchPage() {
	const { group, tournament } = useParams<{
		group: string
		tournament: string
	}>()
	const { data, isLoading, error } = useV2GroupQuery(group)
	const t = useTranslations('Match')
	if (isLoading) return <MatchEditorSkeleton />
	if (error || !data)
		return (
			<p role='alert' className='p-6'>
				{t('load_failed')}
			</p>
		)
	return (
		<MatchEditor
			groupId={group}
			tournamentId={tournament}
			group={data}
		/>
	)
}

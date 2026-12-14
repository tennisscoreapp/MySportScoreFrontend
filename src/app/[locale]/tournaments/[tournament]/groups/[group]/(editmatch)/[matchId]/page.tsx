'use client'
import MatchEditor from '@/components/Match/MatchEditor'
import { MatchEditorSkeleton } from '@/components/Skeletons/PageSkeletons'
import { useV2GroupQuery } from '@/hooks/queries/useV2Queries'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'

export default function EditMatchPage() {
	const { group, tournament, matchId } = useParams<{
		group: string
		tournament: string
		matchId: string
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
	const match = data.matches.find(item => item.id === Number(matchId))
	if (!match)
		return (
			<p role='alert' className='p-6'>
				{t('match_not_found')}
			</p>
		)
	return (
		<MatchEditor
			key={matchId}
			groupId={group}
			tournamentId={tournament}
			group={data}
			match={match}
		/>
	)
}

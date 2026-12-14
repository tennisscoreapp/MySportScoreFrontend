'use client'
import GroupClient from '@/components/Group/GroupClient'
import { GroupSkeleton } from '@/components/Skeletons/PageSkeletons'
import { useV2MatchMutations } from '@/hooks/mutations/useV2Mutations'
import { useClubLogoQuery } from '@/hooks/queries/useClubLogoQuery'
import {
	useV2GroupQuery,
	useV2TournamentDetailQuery,
} from '@/hooks/queries/useV2Queries'
import { useGroupSettings } from '@/hooks/useGroupSettings'
import { publicPath } from '@/utils/publicLinks'
import { useLocale, useTranslations } from 'next-intl'
import { Params } from 'next/dist/server/request/params'

function ServerFetching({ params }: { params: Params }) {
	const { group, tournament } = params
	const groupId = typeof group === 'string' ? group : String(group)
	const tournamentId =
		typeof tournament === 'string' ? tournament : String(tournament)
	const locale = useLocale()
	const { data: groupData, isLoading, error } = useV2GroupQuery(groupId)
	const { data: tournamentDetail, isLoading: isLoadingTournament } =
		useV2TournamentDetailQuery(tournamentId)
	const { data: clubLogo } = useClubLogoQuery()
	const { deleteMatch } = useV2MatchMutations(groupId, tournamentId)
	const { settings, update } = useGroupSettings(groupId, groupData?.settings)

	const tTournament = useTranslations('TournamentGroup')

	if (isLoadingTournament) {
		return <GroupSkeleton />
	}
	if (!tournamentDetail) {
		return <div>{tTournament('group_not_found')}</div>
	}
	const publicToken = tournamentDetail.tournament.public_token
	return (
		<GroupClient
			groupId={groupId}
			tournamentName={tournamentDetail.tournament.name}
			group={groupData}
			isLoading={isLoading}
			error={error ? error.message : null}
			onDeleteMatch={matchId => deleteMatch.mutate(matchId)}
			deletingMatch={deleteMatch.isPending}
			tournamentId={tournamentId}
			backHref={`/tournaments/${tournamentId}`}
			settings={settings}
			onSettingsChange={update}
			publicGroupPath={
				publicToken ? publicPath(locale, publicToken, groupId) : undefined
			}
			clubLogoUrl={clubLogo?.logo_url ?? null}
		/>
	)
}

export default ServerFetching

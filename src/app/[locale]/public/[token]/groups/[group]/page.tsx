'use client'
import GroupClient from '@/components/Group/GroupClient'
import PublicUnavailable from '@/components/Public/PublicUnavailable'
import { usePublicClubLogoQuery } from '@/hooks/queries/useClubLogoQuery'
import { usePublicGroupQuery } from '@/hooks/queries/usePublicQueries'
import { useParams } from 'next/navigation'

export default function PublicGroupPage() {
	const { token, group } = useParams<{ token: string; group: string }>()
	const { data, isLoading, isError } = usePublicGroupQuery(token, group)
	const { data: clubLogo } = usePublicClubLogoQuery(token)

	if (isError) return <PublicUnavailable />

	return (
		<GroupClient
			readOnly
			groupId={group}
			tournamentId=''
			tournamentName={data?.tournament_name ?? ''}
			groupData={data ? [{ group_data: data.group_data }] : []}
			isLoading={isLoading}
			error={null}
			backHref={`/public/${token}`}
			settings={data?.group_data.group}
			clubLogoUrl={clubLogo?.logo_url ?? null}
		/>
	)
}

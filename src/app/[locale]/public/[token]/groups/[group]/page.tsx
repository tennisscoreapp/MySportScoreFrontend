'use client'
import GroupClient from '@/components/Group/GroupClient'
import PublicUnavailable from '@/components/Public/PublicUnavailable'
import { usePublicClubLogoQuery } from '@/hooks/queries/useClubLogoQuery'
import { useV2PublicGroupQuery } from '@/hooks/queries/useV2Queries'
import { useParams } from 'next/navigation'

export default function PublicGroupPage() {
	const { token, group } = useParams<{ token: string; group: string }>()
	const { data, isLoading, isError } = useV2PublicGroupQuery(token, group)
	const { data: clubLogo } = usePublicClubLogoQuery(token)

	if (isError) return <PublicUnavailable />

	return (
		<GroupClient
			readOnly
			groupId={group}
			tournamentId=''
			tournamentName={data?.tournament_name ?? ''}
			group={data?.group ?? null}
			isLoading={isLoading}
			error={null}
			backHref={`/public/${token}`}
			settings={data?.group.settings}
			clubLogoUrl={clubLogo?.logo_url ?? null}
		/>
	)
}

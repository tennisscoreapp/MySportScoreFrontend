import { v2Service } from '@/service/v2.service'
import { useQuery } from '@tanstack/react-query'

export const v2Keys = {
	tournaments: ['v2', 'tournaments'] as const,
	tournament: (id: string | number) => ['v2', 'tournament', String(id)] as const,
	group: (id: string | number) => ['v2', 'group', String(id)] as const,
	playoff: (id: string | number) => ['v2', 'playoff', String(id)] as const,
	clubPlayers: (q: string) => ['v2', 'club-players', q] as const,
	oldPairs: ['v2', 'old-pairs'] as const,
	publicTournament: (token: string) =>
		['publicTournament', 'v2', token] as const,
	publicGroup: (token: string, id: string | number) =>
		['publicGroup', 'v2', token, String(id)] as const,
	publicPlayoff: (token: string, id: string | number) =>
		['publicPlayoff', 'v2', token, String(id)] as const,
}

export function useV2TournamentsQuery() {
	return useQuery({
		queryKey: v2Keys.tournaments,
		queryFn: () => v2Service.listTournaments(),
	})
}

export function useV2TournamentDetailQuery(id: string | number) {
	return useQuery({
		queryKey: v2Keys.tournament(id),
		queryFn: () => v2Service.getTournamentDetail(id),
		enabled: Boolean(id),
	})
}

export function useV2GroupQuery(groupId: string | number) {
	return useQuery({
		queryKey: v2Keys.group(groupId),
		queryFn: () => v2Service.getGroup(groupId),
		enabled: Boolean(groupId),
	})
}

export function useV2PlayoffQuery(playoffId: string | number) {
	return useQuery({
		queryKey: v2Keys.playoff(playoffId),
		queryFn: () => v2Service.getPlayoff(playoffId),
		enabled: Boolean(playoffId),
	})
}

export function useClubPlayersQuery(search = '') {
	return useQuery({
		queryKey: v2Keys.clubPlayers(search),
		queryFn: () => v2Service.listClubPlayers(search),
	})
}

export function useOldPairsQuery() {
	return useQuery({
		queryKey: v2Keys.oldPairs,
		queryFn: () => v2Service.listOldPairs(),
	})
}

export function useV2PublicTournamentQuery(token: string) {
	return useQuery({
		queryKey: v2Keys.publicTournament(token),
		queryFn: () => v2Service.getPublicTournament(token),
		enabled: Boolean(token),
		retry: false,
	})
}

export function useV2PublicGroupQuery(token: string, groupId: string | number) {
	return useQuery({
		queryKey: v2Keys.publicGroup(token, groupId),
		queryFn: () => v2Service.getPublicGroup(token, groupId),
		enabled: Boolean(token && groupId),
		retry: false,
	})
}

export function useV2PublicPlayoffQuery(
	token: string,
	playoffId: string | number
) {
	return useQuery({
		queryKey: v2Keys.publicPlayoff(token, playoffId),
		queryFn: () => v2Service.getPublicPlayoff(token, playoffId),
		enabled: Boolean(token && playoffId),
		retry: false,
	})
}

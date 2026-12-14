import { v2Keys } from '@/hooks/queries/useV2Queries'
import { SlotSource, V2GroupSettings } from '@/lib/api/types'
import {
	V2AddEntryPayload,
	V2CreatePlayoffPayload,
	V2CreateTournamentPayload,
	V2PlayoffResultPayload,
	V2SaveMatchPayload,
	v2Service,
} from '@/service/v2.service'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export function useV2CreateTournamentMutation() {
	const qc = useQueryClient()
	return useMutation({
		mutationFn: (payload: V2CreateTournamentPayload) =>
			v2Service.createTournament(payload),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: v2Keys.tournaments })
			qc.invalidateQueries({ queryKey: ['tournaments'] })
		},
	})
}

export function useV2CreateGroupMutation(tournamentId: string | number) {
	const qc = useQueryClient()
	return useMutation({
		mutationFn: ({
			name,
			categoryId,
		}: {
			name: string
			categoryId?: number | null
		}) => v2Service.createGroup(Number(tournamentId), name, categoryId),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: v2Keys.tournament(tournamentId) })
			qc.invalidateQueries({ queryKey: v2Keys.tournaments })
		},
	})
}

export function useV2CategoryMutations(tournamentId: string | number) {
	const qc = useQueryClient()
	const invalidate = () => {
		qc.invalidateQueries({ queryKey: v2Keys.tournament(tournamentId) })
		qc.invalidateQueries({ queryKey: v2Keys.tournaments })
	}
	return {
		createCategory: useMutation({
			mutationFn: (name: string) =>
				v2Service.createCategory(tournamentId, name),
			onSuccess: invalidate,
		}),
		renameCategory: useMutation({
			mutationFn: ({ id, name }: { id: number; name: string }) =>
				v2Service.updateCategory(id, name),
			onSuccess: invalidate,
		}),
		deleteCategory: useMutation({
			mutationFn: (id: number) => v2Service.deleteCategory(id),
			onSuccess: invalidate,
		}),
		moveGroup: useMutation({
			mutationFn: ({
				groupId,
				categoryId,
			}: {
				groupId: number
				categoryId: number
			}) => v2Service.moveGroupCategory(groupId, categoryId),
			onSuccess: invalidate,
		}),
		mergeGroups: useMutation({
			mutationFn: ({
				name,
				groupIds,
			}: {
				name: string
				groupIds: number[]
			}) => v2Service.mergeGroupsIntoCategory(tournamentId, name, groupIds),
			onSuccess: invalidate,
		}),
	}
}

export function useV2GroupEntryMutations(
	groupId: string | number,
	tournamentId?: string | number
) {
	const qc = useQueryClient()
	const invalidate = () => {
		qc.invalidateQueries({ queryKey: v2Keys.group(groupId) })
		qc.invalidateQueries({ queryKey: ['group', String(groupId)] })
		qc.invalidateQueries({ queryKey: ['v2', 'club-players'] })
		if (tournamentId) {
			qc.invalidateQueries({ queryKey: v2Keys.tournament(tournamentId) })
		}
	}
	return {
		addEntry: useMutation({
			mutationFn: (payload: V2AddEntryPayload) =>
				v2Service.addGroupEntry(groupId, payload),
			onSuccess: invalidate,
		}),
		removeEntry: useMutation({
			mutationFn: (entryId: number) =>
				v2Service.removeGroupEntry(groupId, entryId),
			onSuccess: invalidate,
		}),
	}
}

export function useV2MatchMutations(
	groupId: string | number,
	tournamentId?: string | number
) {
	const qc = useQueryClient()
	const invalidate = () => {
		qc.invalidateQueries({ queryKey: v2Keys.group(groupId) })
		qc.invalidateQueries({ queryKey: ['group', String(groupId)] })
		if (tournamentId) {
			qc.invalidateQueries({ queryKey: v2Keys.tournament(tournamentId) })
		}
	}
	return {
		createMatch: useMutation({
			mutationFn: (payload: V2SaveMatchPayload) =>
				v2Service.createMatch(payload),
			onSuccess: invalidate,
		}),
		updateMatch: useMutation({
			mutationFn: ({
				matchId,
				payload,
			}: {
				matchId: string | number
				payload: V2SaveMatchPayload
			}) => v2Service.updateMatch(matchId, payload),
			onSuccess: invalidate,
		}),
		deleteMatch: useMutation({
			mutationFn: (matchId: number) => v2Service.deleteMatch(matchId),
			onSuccess: invalidate,
		}),
	}
}

export function useV2PlayoffMutations(
	playoffId?: string | number,
	tournamentId?: string | number
) {
	const qc = useQueryClient()
	const invalidate = () => {
		if (playoffId) {
			qc.invalidateQueries({ queryKey: v2Keys.playoff(playoffId) })
		}
		if (tournamentId) {
			qc.invalidateQueries({ queryKey: v2Keys.tournament(tournamentId) })
		}
	}
	return {
		createPlayoff: useMutation({
			mutationFn: ({
				categoryId,
				payload,
			}: {
				categoryId: number
				payload: V2CreatePlayoffPayload
			}) => v2Service.createPlayoff(categoryId, payload),
			onSuccess: invalidate,
		}),
		fillFromGroups: useMutation({
			mutationFn: () => v2Service.fillPlayoffFromGroups(playoffId!),
			onSuccess: data => {
				if (playoffId) qc.setQueryData(v2Keys.playoff(playoffId), data)
				invalidate()
			},
		}),
		editSlots: useMutation({
			mutationFn: ({
				matchId,
				side1,
				side2,
			}: {
				matchId: number
				side1: SlotSource
				side2: SlotSource
			}) => v2Service.editPlayoffSlots(playoffId!, matchId, side1, side2),
			onSuccess: data => {
				if (playoffId) qc.setQueryData(v2Keys.playoff(playoffId), data)
				invalidate()
			},
		}),
		addMatch: useMutation({
			mutationFn: (payload: {
				round?: number
				slot?: number
				places?: number[]
				side1: SlotSource
				side2: SlotSource
			}) => v2Service.addPlayoffMatch(playoffId!, payload),
			onSuccess: data => {
				if (playoffId) qc.setQueryData(v2Keys.playoff(playoffId), data)
				invalidate()
			},
		}),
		deleteMatch: useMutation({
			mutationFn: (matchId: number) =>
				v2Service.deletePlayoffMatch(playoffId!, matchId),
			onSuccess: data => {
				if (playoffId) qc.setQueryData(v2Keys.playoff(playoffId), data)
				invalidate()
			},
		}),
		saveResult: useMutation({
			mutationFn: ({
				matchId,
				payload,
			}: {
				matchId: number
				payload: V2PlayoffResultPayload
			}) => v2Service.savePlayoffResult(playoffId!, matchId, payload),
			onSuccess: data => {
				if (playoffId) qc.setQueryData(v2Keys.playoff(playoffId), data)
				invalidate()
			},
		}),
		updateSettings: useMutation({
			mutationFn: (patch: Partial<V2GroupSettings>) =>
				v2Service.updatePlayoffSettings(playoffId!, patch),
			onSuccess: invalidate,
		}),
		deletePlayoff: useMutation({
			mutationFn: () => v2Service.deletePlayoff(playoffId!),
			onSuccess: invalidate,
		}),
	}
}

export function useOldPairsMutations() {
	const qc = useQueryClient()
	const invalidate = () => {
		qc.invalidateQueries({ queryKey: v2Keys.oldPairs })
		qc.invalidateQueries({ queryKey: ['v2', 'club-players'] })
	}
	return {
		convert: useMutation({
			mutationFn: (
				items: {
					original_player_id: number
					player1_id?: number
					player1_first: string
					player1_last: string
					player2_id?: number
					player2_first: string
					player2_last: string
				}[]
			) => v2Service.convertOldPairs(items),
			onSuccess: invalidate,
		}),
		undo: useMutation({
			mutationFn: (conversionId: number) =>
				v2Service.undoPairConversion(conversionId),
			onSuccess: invalidate,
		}),
	}
}

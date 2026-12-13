import { GroupSettings } from '@/interfaces/groupInterfaces'
import { groupService, SavedMatch } from '@/service/group.service'
import { publicService } from '@/service/public.service'
import { tournamentService } from '@/service/tournament.service'
import {
	GroupDisplaySettings,
	GroupModel,
	GroupSummaryModel,
	MatchModel,
	PublicGroupModel,
	PublicTournamentModel,
	SaveMatchInput,
	TournamentModel,
} from './types'
import {
	adaptGroupDataFromV1,
	adaptGroupSettingsFromV1,
	adaptGroupSummaryFromV1,
	adaptMatchFromV1,
	adaptPublicGroupFromV1,
	adaptPublicTournamentFromV1,
	adaptTournamentFromV1,
	toV1MatchPayload,
} from './v1Adapter'

/**
 * Unified API facade for redesigned pages. Backed by /api/v1 today; when
 * /api/v2 ships in Phase 3, only this module swaps implementations while page
 * components keep the same canonical shapes.
 */
export const apiClient = {
	async listTournaments(): Promise<TournamentModel[]> {
		const rows = await tournamentService.fetchTournaments()
		return rows.map(adaptTournamentFromV1)
	},

	async getTournament(id: string): Promise<TournamentModel | null> {
		const rows = await tournamentService.fetchTournament(id)
		return rows[0] ? adaptTournamentFromV1(rows[0]) : null
	},

	async listTournamentGroups(tournamentId: string): Promise<GroupSummaryModel[]> {
		const rows = await tournamentService.fetchTournamentGroups(tournamentId)
		return rows.map(adaptGroupSummaryFromV1)
	},

	async getGroup(groupId: string): Promise<GroupModel | null> {
		const rows = await groupService.fetchGroup(groupId)
		if (!rows[0]?.group_data) return null
		return adaptGroupDataFromV1(Number(groupId), rows[0].group_data)
	},

	async getMatch(matchId: number): Promise<MatchModel> {
		const match = await groupService.fetchMatch(matchId)
		return adaptMatchFromV1(match)
	},

	async createMatch(input: SaveMatchInput): Promise<SavedMatch> {
		return groupService.createMatch(toV1MatchPayload(input))
	},

	async updateMatch(matchId: number, input: SaveMatchInput): Promise<SavedMatch> {
		return groupService.updateMatch(matchId, toV1MatchPayload(input))
	},

	async deleteMatch(matchId: number): Promise<unknown> {
		return groupService.deleteMatch(matchId)
	},

	async updateGroupSettings(
		groupId: string,
		patch: Partial<GroupDisplaySettings>
	): Promise<GroupDisplaySettings> {
		const payload: Partial<GroupSettings> = {}
		if (patch.isPublic !== undefined) payload.is_public = patch.isPublic
		if (patch.primaryColor !== undefined)
			payload.primary_color = patch.primaryColor
		if (patch.primaryWinners !== undefined)
			payload.primary_winners = patch.primaryWinners
		if (patch.secondaryColor !== undefined)
			payload.secondary_color = patch.secondaryColor
		if (patch.secondaryWinners !== undefined)
			payload.secondary_winners = patch.secondaryWinners
		const saved = await groupService.updateGroupSettings(groupId, payload)
		return adaptGroupSettingsFromV1(saved)
	},

	async getPublicTournament(token: string): Promise<PublicTournamentModel> {
		const data = await publicService.fetchTournament(token)
		return adaptPublicTournamentFromV1(data)
	},

	async getPublicGroup(token: string, groupId: string): Promise<PublicGroupModel> {
		const data = await publicService.fetchGroup(token, groupId)
		return adaptPublicGroupFromV1(Number(groupId), data)
	},
}

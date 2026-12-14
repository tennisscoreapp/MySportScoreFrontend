import {
	ClubPlayer,
	MatchDecision,
	MatchStatus,
	OldPairsOverview,
	PairConversionRecord,
	ParticipantKind,
	SlotSource,
	SportCode,
	V2Category,
	V2Entry,
	V2GroupDetail,
	V2GroupSettings,
	V2PlayoffDetail,
	V2PublicGroup,
	V2PublicPlayoff,
	V2PublicTournament,
	V2Segment,
	V2Tournament,
	V2TournamentDetail,
} from '@/lib/api/types'
import { BaseService } from './base.service'

export interface V2CreateTournamentPayload {
	name: string
	year: number
	start_date: string
	end_date?: string | null
	sport: SportCode
	participant_kind: ParticipantKind
}

export interface V2SaveMatchPayload {
	group_id: number
	side1_entry_id: number
	side2_entry_id: number
	status: MatchStatus
	decision: MatchDecision
	winner_side?: 1 | 2 | null
	match_date: string
	version?: number
	request_id?: string
	segments: V2Segment[]
}

export interface V2SavedMatchResponse {
	success: boolean
	match_id: number
	version: number
	winner_side: 1 | 2 | null
	replayed: boolean
}

export interface V2AddEntryPayload {
	player_id?: number
	first_name?: string
	last_name?: string
	email?: string
	phone?: string
	player1_id?: number
	player2_id?: number
	player1_first?: string
	player1_last?: string
	player2_first?: string
	player2_last?: string
}

export interface V2CreatePlayoffPayload {
	name?: string
	size: 4 | 8 | 16 | 32
	seeding: 'single_group' | 'two_groups_cross'
	group_ids: number[]
	third_place: boolean
}

export interface V2PlayoffResultPayload {
	status: MatchStatus
	decision: MatchDecision
	winner_side?: 1 | 2 | null
	match_date?: string
	version?: number
	segments: V2Segment[]
}

class V2Service extends BaseService {
	// Tournaments & Categories
	async listTournaments(): Promise<V2Tournament[]> {
		return this.get<V2Tournament[]>('/api/v2/tournaments')
	}

	async createTournament(
		payload: V2CreateTournamentPayload
	): Promise<{ success: boolean; id: number }> {
		return this.post<{ success: boolean; id: number }>(
			'/api/v2/tournaments',
			payload
		)
	}

	async getTournamentDetail(id: string | number): Promise<V2TournamentDetail> {
		return this.get<V2TournamentDetail>(`/api/v2/tournaments/${id}`)
	}

	async createCategory(
		tournamentId: string | number,
		name: string
	): Promise<V2Category> {
		return this.post<V2Category>(
			`/api/v2/tournaments/${tournamentId}/categories`,
			{ name }
		)
	}

	async updateCategory(
		categoryId: number,
		name: string,
		position?: number
	): Promise<{ success: boolean }> {
		return this.put<{ success: boolean }>(`/api/v2/categories/${categoryId}`, {
			name,
			...(position !== undefined ? { position } : {}),
		})
	}

	async deleteCategory(categoryId: number): Promise<{ success: boolean }> {
		return this.delete<{ success: boolean }>(`/api/v2/categories/${categoryId}`)
	}

	async moveGroupCategory(
		groupId: number,
		categoryId: number
	): Promise<{ success: boolean }> {
		return this.put<{ success: boolean }>(
			`/api/v2/groups/${groupId}/category`,
			{ category_id: categoryId }
		)
	}

	async mergeGroupsIntoCategory(
		tournamentId: string | number,
		name: string,
		groupIds: number[]
	): Promise<V2Category> {
		return this.post<V2Category>(
			`/api/v2/tournaments/${tournamentId}/categories/merge`,
			{ name, group_ids: groupIds }
		)
	}

	async createGroup(
		tournamentId: number,
		name: string,
		categoryId?: number | null
	): Promise<{ success: boolean; id: number }> {
		return this.post<{ success: boolean; id: number }>('/api/v2/groups', {
			tournament_id: tournamentId,
			name,
			...(categoryId ? { category_id: categoryId } : {}),
		})
	}

	// Groups, Entries & Matches
	async getGroup(groupId: string | number): Promise<V2GroupDetail> {
		return this.get<V2GroupDetail>(`/api/v2/groups/${groupId}`)
	}

	async downloadGroupPDF(
		groupId: string | number,
		lang: string
	): Promise<Blob> {
		return this.getBlob(
			`/api/v2/groups/${groupId}/pdf?lang=${encodeURIComponent(lang)}`
		)
	}

	async addGroupEntry(
		groupId: string | number,
		payload: V2AddEntryPayload
	): Promise<V2Entry> {
		return this.post<V2Entry>(`/api/v2/groups/${groupId}/entries`, payload)
	}

	async removeGroupEntry(
		groupId: string | number,
		entryId: number
	): Promise<{ success: boolean }> {
		return this.delete<{ success: boolean }>(
			`/api/v2/groups/${groupId}/entries/${entryId}`
		)
	}

	async createMatch(payload: V2SaveMatchPayload): Promise<V2SavedMatchResponse> {
		return this.post<V2SavedMatchResponse>('/api/v2/matches', payload)
	}

	async updateMatch(
		matchId: string | number,
		payload: V2SaveMatchPayload
	): Promise<V2SavedMatchResponse> {
		return this.put<V2SavedMatchResponse>(`/api/v2/matches/${matchId}`, payload)
	}

	async deleteMatch(matchId: number): Promise<{ success: boolean }> {
		return this.delete<{ success: boolean }>(`/api/v2/matches/${matchId}`)
	}

	// Club Roster & Old-Pairs Conversion
	async listClubPlayers(query = ''): Promise<ClubPlayer[]> {
		const suffix = query.trim()
			? `?q=${encodeURIComponent(query.trim())}`
			: ''
		return this.get<ClubPlayer[]>(`/api/v2/club/players${suffix}`)
	}

	async createClubPlayer(payload: {
		first_name: string
		last_name?: string
		email?: string
		phone?: string
	}): Promise<ClubPlayer> {
		return this.post<ClubPlayer>('/api/v2/club/players', payload)
	}

	async listOldPairs(): Promise<OldPairsOverview> {
		return this.get<OldPairsOverview>('/api/v2/club/old-pairs')
	}

	async convertOldPairs(
		items: {
			original_player_id: number
			player1_id?: number
			player1_first: string
			player1_last: string
			player2_id?: number
			player2_first: string
			player2_last: string
		}[]
	): Promise<{ success: boolean; conversions: PairConversionRecord[] }> {
		return this.post<{ success: boolean; conversions: PairConversionRecord[] }>(
			'/api/v2/club/old-pairs/convert',
			{ items }
		)
	}

	async undoPairConversion(
		conversionId: number
	): Promise<{ success: boolean }> {
		return this.post<{ success: boolean }>(
			`/api/v2/club/old-pairs/${conversionId}/undo`,
			{}
		)
	}

	// Playoffs
	async createPlayoff(
		categoryId: number,
		payload: V2CreatePlayoffPayload
	): Promise<V2PlayoffDetail> {
		return this.post<V2PlayoffDetail>(
			`/api/v2/categories/${categoryId}/playoff`,
			payload
		)
	}

	async getPlayoff(playoffId: string | number): Promise<V2PlayoffDetail> {
		return this.get<V2PlayoffDetail>(`/api/v2/playoffs/${playoffId}`)
	}

	async deletePlayoff(playoffId: string | number): Promise<{ success: boolean }> {
		return this.delete<{ success: boolean }>(`/api/v2/playoffs/${playoffId}`)
	}

	async updatePlayoffSettings(
		playoffId: string | number,
		patch: Partial<V2GroupSettings>
	): Promise<V2GroupSettings> {
		return this.put<V2GroupSettings>(
			`/api/v2/playoffs/${playoffId}/settings`,
			patch
		)
	}

	async fillPlayoffFromGroups(
		playoffId: string | number
	): Promise<V2PlayoffDetail> {
		return this.post<V2PlayoffDetail>(
			`/api/v2/playoffs/${playoffId}/fill`,
			{}
		)
	}

	async editPlayoffSlots(
		playoffId: string | number,
		matchId: number,
		side1: SlotSource,
		side2: SlotSource
	): Promise<V2PlayoffDetail> {
		return this.put<V2PlayoffDetail>(
			`/api/v2/playoffs/${playoffId}/matches/${matchId}/slots`,
			{ side1, side2 }
		)
	}

	async addPlayoffMatch(
		playoffId: string | number,
		payload: {
			round?: number
			slot?: number
			places?: number[]
			side1: SlotSource
			side2: SlotSource
		}
	): Promise<V2PlayoffDetail> {
		return this.post<V2PlayoffDetail>(
			`/api/v2/playoffs/${playoffId}/matches`,
			payload
		)
	}

	async deletePlayoffMatch(
		playoffId: string | number,
		matchId: number
	): Promise<V2PlayoffDetail> {
		return this.delete<V2PlayoffDetail>(
			`/api/v2/playoffs/${playoffId}/matches/${matchId}`
		)
	}

	async savePlayoffResult(
		playoffId: string | number,
		matchId: number,
		payload: V2PlayoffResultPayload
	): Promise<V2PlayoffDetail> {
		return this.put<V2PlayoffDetail>(
			`/api/v2/playoffs/${playoffId}/matches/${matchId}/result`,
			payload
		)
	}

	async downloadPlayoffPDF(
		playoffId: string | number,
		lang: string
	): Promise<Blob> {
		return this.getBlob(
			`/api/v2/playoffs/${playoffId}/pdf?lang=${encodeURIComponent(lang)}`
		)
	}

	// Public v2
	async getPublicTournament(token: string): Promise<V2PublicTournament> {
		return this.get<V2PublicTournament>(`/api/v2/public/tournaments/${token}`)
	}

	async getPublicGroup(
		token: string,
		groupId: string | number
	): Promise<V2PublicGroup> {
		return this.get<V2PublicGroup>(
			`/api/v2/public/tournaments/${token}/groups/${groupId}`
		)
	}

	async getPublicPlayoff(
		token: string,
		playoffId: string | number
	): Promise<V2PublicPlayoff> {
		return this.get<V2PublicPlayoff>(
			`/api/v2/public/tournaments/${token}/playoffs/${playoffId}`
		)
	}
}

export const v2Service = new V2Service()

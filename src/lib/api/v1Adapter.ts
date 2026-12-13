import {
	GroupData,
	GroupSettings,
	Match,
	Player,
	PlayerStanding,
} from '@/interfaces/groupInterfaces'
import { MatchData } from '@/interfaces/matchInterfaces'
import { PublicGroup, PublicTournament } from '@/interfaces/publicInterfaces'
import { Tournament, TournamentGroup } from '@/interfaces/tournamentInterfaces'
import { displayName, formatFromLegacy } from './sports'
import {
	EntryModel,
	GroupDisplaySettings,
	GroupModel,
	GroupSummaryModel,
	MatchModel,
	MatchStatus,
	PublicGroupModel,
	PublicTournamentModel,
	SaveMatchInput,
	Segment,
	StandingModel,
	TournamentModel,
} from './types'

function normalizeStatus(status: Match['status']): MatchStatus {
	return status === 'active' ? 'in_progress' : status
}

export function adaptTournamentFromV1(t: Tournament): TournamentModel {
	const { sport, format } = formatFromLegacy(t.scoring_mode)
	return {
		id: t.id,
		name: t.name,
		year: t.year,
		startDate: t.start_date,
		endDate: t.end_date || null,
		status: t.status,
		sport,
		format,
		publicToken: t.public_token,
		driveFolderId: t.drive_folder_id,
		driveFileName: t.drive_file_name,
		createdAt: t.created_at,
	}
}

export function adaptGroupSummaryFromV1(g: TournamentGroup): GroupSummaryModel {
	return {
		id: g.id,
		tournamentId: g.tournament_id,
		name: g.name,
		status: g.status,
		isPublic: g.is_public,
		createdAt: g.created_at,
	}
}

export function adaptEntryFromV1(p: Player): EntryModel {
	return {
		id: p.id,
		kind: 'player',
		firstName: p.first_name,
		lastName: p.last_name,
		displayName: displayName(p.first_name, p.last_name),
		status: p.status === 'inactive' ? 'withdrawn' : 'active',
		email: p.email,
		phone: p.phone,
	}
}

export function adaptMatchFromV1(m: Match): MatchModel {
	const segments: Segment[] = (m.sets ?? []).map(s => ({
		number: s.set_number,
		score1: s.player1_games,
		score2: s.player2_games,
		tiebreak1: s.tiebreak_player1 ?? null,
		tiebreak2: s.tiebreak_player2 ?? null,
	}))
	let s1 = 0
	let s2 = 0
	for (const seg of segments) {
		if (seg.score1 > seg.score2) s1++
		else if (seg.score2 > seg.score1) s2++
	}
	const winnerSide: 1 | 2 | null =
		m.winner_id === m.player1_id
			? 1
			: m.winner_id === m.player2_id
				? 2
				: null

	return {
		id: m.id,
		groupId: m.group_id,
		sides: [
			{
				side: 1,
				entryId: m.player1_id,
				firstName: m.player1_first_name,
				lastName: m.player1_last_name,
				displayName: displayName(m.player1_first_name, m.player1_last_name),
				segmentsWon: s1,
				outcome: winnerSide === 1 ? 'win' : winnerSide === 2 ? 'loss' : null,
			},
			{
				side: 2,
				entryId: m.player2_id,
				firstName: m.player2_first_name,
				lastName: m.player2_last_name,
				displayName: displayName(m.player2_first_name, m.player2_last_name),
				segmentsWon: s2,
				outcome: winnerSide === 2 ? 'win' : winnerSide === 1 ? 'loss' : null,
			},
		],
		status: normalizeStatus(m.status),
		decision: 'normal',
		winnerSide,
		segments,
		matchDate: m.match_date,
		createdAt: m.created_at,
		version: m.version ?? 1,
		legacy: Boolean(m.legacy),
	}
}

export function adaptStandingFromV1(s: PlayerStanding): StandingModel {
	return {
		entryId: s.player_id,
		matchesPlayed: s.matchesPlayed,
		matchesWon: s.matchesWon,
		segmentsWon: s.setsWon,
		segmentsLost: s.setsLost,
		segmentsDifference: s.setsDifference,
		pointsWon: s.gamesWon,
		pointsLost: s.gamesLost,
		pointsDifference: s.gamesDifference,
	}
}

export function adaptGroupSettingsFromV1(s: GroupSettings): GroupDisplaySettings {
	return {
		isPublic: s.is_public,
		primaryColor: s.primary_color,
		primaryWinners: s.primary_winners,
		secondaryColor: s.secondary_color,
		secondaryWinners: s.secondary_winners,
	}
}

export function adaptGroupDataFromV1(id: number, data: GroupData): GroupModel {
	const { sport, format } = formatFromLegacy(
		data.group.scoring_mode,
		data.group.sets_to_win
	)
	return {
		id,
		tournamentId: data.group.tournament_id,
		name: data.group.name,
		status: data.group.status,
		kind: 'pool',
		sport,
		format,
		settings: adaptGroupSettingsFromV1(data.group),
		entries: (data.players ?? []).map(adaptEntryFromV1),
		matches: (data.matches ?? []).map(adaptMatchFromV1),
		standings: (data.standings ?? []).map(adaptStandingFromV1),
	}
}

export function adaptPublicTournamentFromV1(
	t: PublicTournament
): PublicTournamentModel {
	return {
		name: t.name,
		startDate: t.start_date,
		endDate: t.end_date,
		groups: t.groups,
	}
}

export function adaptPublicGroupFromV1(
	groupId: number,
	data: PublicGroup
): PublicGroupModel {
	return {
		tournamentName: data.tournament_name,
		group: adaptGroupDataFromV1(groupId, data.group_data),
	}
}

export function toV1MatchPayload(input: SaveMatchInput): MatchData {
	return {
		group_id: input.groupId,
		player1_id: input.side1EntryId,
		player2_id: input.side2EntryId,
		winner_id: null,
		status: input.status,
		match_date: input.matchDate,
		version: input.version,
		request_id: input.requestId,
		sets: input.segments.map(seg => ({
			set_number: seg.number,
			player1_games: seg.score1,
			player2_games: seg.score2,
			tiebreak_player1: seg.tiebreak1 ?? null,
			tiebreak_player2: seg.tiebreak2 ?? null,
		})),
	}
}

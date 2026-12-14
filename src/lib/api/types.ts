export type SportCode =
	| 'tennis'
	| 'padel'
	| 'table_tennis'
	| 'badminton'
	| 'squash'
	| 'pickleball'

export type FormatCode =
	| 'tennis.bo3.v1'
	| 'tennis.bo5.v1'
	| 'tennis.legacy.v1'
	| 'padel.bo3.v1'
	| 'table_tennis.bo5.v1'
	| 'badminton.bo3.v1'
	| 'squash.bo5.v1'
	| 'pickleball.bo3.v1'

export type ParticipantKind = 'singles' | 'pairs'

export type MatchStatus =
	| 'scheduled'
	| 'in_progress'
	| 'completed'
	| 'cancelled'

export type MatchDecision = 'normal' | 'walkover' | 'bye' | 'retired'

export type SlotSourceKind =
	| 'group_place'
	| 'match_winner'
	| 'match_loser'
	| 'entry'
	| 'bye'

export interface SlotSource {
	kind: SlotSourceKind
	group_id?: number
	place?: number
	match_id?: number
	entry_id?: number
}

export interface V2Member {
	id: number
	first_name: string
	last_name: string
}

export interface V2Segment {
	number: number
	score1: number
	score2: number
	tie1?: number | null
	tie2?: number | null
}

export interface V2MatchSide {
	side: 1 | 2
	entry_id: number | null
	first_name: string
	last_name: string
	display_name: string
	members?: V2Member[]
	source?: SlotSource | null
	source_label?: string
	segments_won: number
	outcome: 'win' | 'loss' | 'draw' | null
}

export interface V2Match {
	id: number
	group_id: number
	sides: [V2MatchSide, V2MatchSide]
	status: MatchStatus
	decision: MatchDecision
	winner_side: 1 | 2 | null
	segments: V2Segment[]
	match_date: string
	created_at: string
	version: number
	legacy: boolean
	round?: number | null
	slot?: number | null
	places?: number[]
}

export interface V2Entry {
	id: number
	kind: 'player' | 'team'
	player_id?: number | null
	team_id?: number | null
	first_name: string
	last_name: string
	display_name: string
	status: 'active' | 'withdrawn' | 'disqualified'
	email?: string | null
	phone?: string | null
	members?: V2Member[]
}

export interface V2Standing {
	entry_id: number
	matches_played: number
	matches_won: number
	segments_won: number
	segments_lost: number
	segments_difference: number
	points_won: number
	points_lost: number
	points_difference: number
}

export interface V2GroupSettings {
	is_public: boolean
	primary_color: string
	primary_winners: number
	secondary_color: string
	secondary_winners: number
}

export interface V2GroupDetail {
	id: number
	tournament_id: number
	category_id: number
	name: string
	status: 'active' | 'completed'
	kind: 'pool' | 'playoff'
	sport: SportCode
	format: FormatCode
	participant_kind: ParticipantKind
	settings: V2GroupSettings
	entries: V2Entry[]
	matches: V2Match[]
	standings: V2Standing[]
}

export interface V2Tournament {
	id: number
	club_id: number
	user_id: number
	name: string
	year: number
	start_date: string
	end_date: string | null
	status: 'active' | 'completed' | 'cancelled'
	sport: SportCode
	format: FormatCode
	participant_kind: ParticipantKind
	public_token: string
	drive_folder_id: string | null
	drive_file_name: string
	created_at: string | null
	group_count: number
	entry_count: number
	played_matches: number
	total_matches: number
}

export interface V2GroupPreviewRow {
	rank: number
	entry_id: number
	display_name: string
	matches_won: number
	matches_lost: number
}

export interface V2GroupCard {
	id: number
	tournament_id: number
	category_id: number
	name: string
	status: 'active' | 'completed'
	is_public: boolean
	primary_color: string
	entry_count: number
	played_matches: number
	total_matches: number
	top_entries: V2GroupPreviewRow[]
	created_at: string | null
}

export interface V2PlayoffSummary {
	id: number
	category_id: number
	name: string
	status: string
	is_public: boolean
	match_count: number
	completed_matches: number
	winner_name?: string
}

export interface V2Category {
	id: number
	tournament_id: number
	name: string
	position: number
	groups: V2GroupCard[]
	playoff: V2PlayoffSummary | null
}

export interface V2TournamentDetail {
	tournament: V2Tournament
	categories: V2Category[]
}

export interface V2PlayoffPlace {
	place: number
	entry_id: number
	display_name: string
}

export interface V2PlayoffGroupRef {
	id: number
	name: string
	entry_count: number
}

export interface V2PlayoffDetail {
	id: number
	tournament_id: number
	tournament_name: string
	category_id: number
	category_name: string
	name: string
	status: string
	is_public: boolean
	sport: SportCode
	format: FormatCode
	participant_kind: ParticipantKind
	matches: V2Match[]
	places: V2PlayoffPlace[]
	source_groups: V2PlayoffGroupRef[]
	entries: V2Entry[]
}

export interface ClubPlayer {
	id: number
	first_name: string
	last_name: string
	email?: string | null
	phone?: string | null
}

export interface OldPairCandidate {
	player_id: number
	first_name: string
	last_name: string
	suggested_p1_first: string
	suggested_p1_last: string
	suggested_p2_first: string
	suggested_p2_last: string
	match_count: number
	tournament_count: number
}

export interface PairConversionRecord {
	id: number
	original_player_id: number
	original_name: string
	player1_id: number
	player2_id: number
	team_id: number
	pair_display_name: string
	converted_at: string
	undone_at?: string | null
}

export interface OldPairsOverview {
	candidates: OldPairCandidate[]
	conversions: PairConversionRecord[]
}

export interface V2PublicTournament {
	name: string
	start_date: string
	end_date: string | null
	sport: SportCode
	format: FormatCode
	participant_kind: ParticipantKind
	categories: V2Category[]
}

export interface V2PublicGroup {
	tournament_name: string
	group: V2GroupDetail
}

export interface V2PublicPlayoff {
	tournament_name: string
	playoff: V2PlayoffDetail
}

// Legacy compatibility types exported by src/lib/api/index.ts
export interface Segment {
	number: number
	score1: number
	score2: number
	tiebreak1?: number | null
	tiebreak2?: number | null
}

export interface MatchSide {
	side: 1 | 2
	entryId: number | null
	firstName: string
	lastName: string
	displayName: string
	segmentsWon: number
	outcome: 'win' | 'loss' | 'draw' | null
}

export interface MatchModel {
	id: number
	groupId: number
	sides: [MatchSide, MatchSide]
	status: MatchStatus
	decision: MatchDecision
	winnerSide: 1 | 2 | null
	segments: Segment[]
	matchDate: string
	createdAt: string
	version: number
	legacy: boolean
}

export interface EntryModel {
	id: number
	kind: 'player' | 'team'
	firstName: string
	lastName: string
	displayName: string
	status: 'active' | 'withdrawn' | 'disqualified'
	email?: string
	phone?: string
}

export interface StandingModel {
	entryId: number
	matchesPlayed: number
	matchesWon: number
	segmentsWon: number
	segmentsLost: number
	segmentsDifference: number
	pointsWon: number
	pointsLost: number
	pointsDifference: number
}

export interface GroupDisplaySettings {
	isPublic: boolean
	primaryColor: string
	primaryWinners: number
	secondaryColor: string
	secondaryWinners: number
}

export interface GroupModel {
	id: number
	tournamentId: number
	name: string
	status: 'active' | 'completed'
	kind: 'pool' | 'playoff'
	sport: SportCode
	format: FormatCode
	settings: GroupDisplaySettings
	entries: EntryModel[]
	matches: MatchModel[]
	standings: StandingModel[]
}

export interface GroupSummaryModel {
	id: number
	tournamentId: number
	name: string
	status: 'active' | 'completed' | 'cancelled'
	isPublic: boolean
	createdAt: string
}

export interface TournamentModel {
	id: number
	name: string
	year: number
	startDate: string
	endDate: string | null
	status: 'active' | 'completed' | 'cancelled'
	sport: SportCode
	format: FormatCode
	publicToken: string
	driveFolderId: string | null
	driveFileName: string
	createdAt: string
}

export interface PublicTournamentModel {
	name: string
	startDate: string
	endDate: string | null
	groups: { id: number; name: string }[]
}

export interface PublicGroupModel {
	tournamentName: string
	group: GroupModel
}

export interface SaveMatchInput {
	groupId: number
	side1EntryId: number
	side2EntryId: number
	status: MatchStatus
	decision?: MatchDecision
	winnerSide?: 1 | 2 | null
	matchDate: string
	segments: Segment[]
	version?: number
	requestId?: string
}

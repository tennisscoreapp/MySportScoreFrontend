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

export type MatchStatus =
	| 'scheduled'
	| 'in_progress'
	| 'completed'
	| 'cancelled'

export type MatchDecision = 'normal' | 'walkover' | 'bye' | 'retired'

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

export { apiClient } from './client'
export { displayName, FORMAT_META, formatFromLegacy, type SportFormatMeta } from './sports'
export type {
	EntryModel,
	FormatCode,
	GroupDisplaySettings,
	GroupModel,
	GroupSummaryModel,
	MatchDecision,
	MatchModel,
	MatchSide,
	MatchStatus,
	PublicGroupModel,
	PublicTournamentModel,
	SaveMatchInput,
	Segment,
	SportCode,
	StandingModel,
	TournamentModel,
} from './types'
export {
	adaptEntryFromV1,
	adaptGroupDataFromV1,
	adaptGroupSettingsFromV1,
	adaptGroupSummaryFromV1,
	adaptMatchFromV1,
	adaptPublicGroupFromV1,
	adaptPublicTournamentFromV1,
	adaptStandingFromV1,
	adaptTournamentFromV1,
	toV1MatchPayload,
} from './v1Adapter'

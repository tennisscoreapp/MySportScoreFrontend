import { FormatCode, SportCode } from './types'

export interface SportFormatMeta {
	sport: SportCode
	format: FormatCode
	engine: 'games_in_sets' | 'points_in_games' | 'legacy'
	segmentsToWin: number
	targetScore: number
	capScore?: number
	pairsOnly: boolean
	walkoverScore: number
	/** Vocabulary unit keys: set/game/partiya and game/point/ochko. */
	segmentUnit: 'set' | 'game' | 'partiya'
	pointUnit: 'game' | 'point'
}

export const FORMAT_META: Record<FormatCode, SportFormatMeta> = {
	'tennis.bo3.v1': {
		sport: 'tennis',
		format: 'tennis.bo3.v1',
		engine: 'games_in_sets',
		segmentsToWin: 2,
		targetScore: 6,
		pairsOnly: false,
		walkoverScore: 6,
		segmentUnit: 'set',
		pointUnit: 'game',
	},
	'tennis.bo5.v1': {
		sport: 'tennis',
		format: 'tennis.bo5.v1',
		engine: 'games_in_sets',
		segmentsToWin: 3,
		targetScore: 6,
		pairsOnly: false,
		walkoverScore: 6,
		segmentUnit: 'set',
		pointUnit: 'game',
	},
	'tennis.legacy.v1': {
		sport: 'tennis',
		format: 'tennis.legacy.v1',
		engine: 'legacy',
		segmentsToWin: 2,
		targetScore: 6,
		pairsOnly: false,
		walkoverScore: 6,
		segmentUnit: 'set',
		pointUnit: 'game',
	},
	'padel.bo3.v1': {
		sport: 'padel',
		format: 'padel.bo3.v1',
		engine: 'games_in_sets',
		segmentsToWin: 2,
		targetScore: 6,
		pairsOnly: true,
		walkoverScore: 6,
		segmentUnit: 'set',
		pointUnit: 'game',
	},
	'table_tennis.bo5.v1': {
		sport: 'table_tennis',
		format: 'table_tennis.bo5.v1',
		engine: 'points_in_games',
		segmentsToWin: 3,
		targetScore: 11,
		pairsOnly: false,
		walkoverScore: 11,
		segmentUnit: 'partiya',
		pointUnit: 'point',
	},
	'badminton.bo3.v1': {
		sport: 'badminton',
		format: 'badminton.bo3.v1',
		engine: 'points_in_games',
		segmentsToWin: 2,
		targetScore: 21,
		capScore: 30,
		pairsOnly: false,
		walkoverScore: 21,
		segmentUnit: 'game',
		pointUnit: 'point',
	},
	'squash.bo5.v1': {
		sport: 'squash',
		format: 'squash.bo5.v1',
		engine: 'points_in_games',
		segmentsToWin: 3,
		targetScore: 11,
		pairsOnly: false,
		walkoverScore: 11,
		segmentUnit: 'game',
		pointUnit: 'point',
	},
	'pickleball.bo3.v1': {
		sport: 'pickleball',
		format: 'pickleball.bo3.v1',
		engine: 'points_in_games',
		segmentsToWin: 2,
		targetScore: 11,
		pairsOnly: false,
		walkoverScore: 11,
		segmentUnit: 'game',
		pointUnit: 'point',
	},
}

export function formatFromLegacy(
	scoringMode?: 'tennis' | 'legacy',
	setsToWin?: number
): { sport: SportCode; format: FormatCode } {
	if (scoringMode === 'legacy') {
		return { sport: 'tennis', format: 'tennis.legacy.v1' }
	}
	if (setsToWin === 3) {
		return { sport: 'tennis', format: 'tennis.bo5.v1' }
	}
	return { sport: 'tennis', format: 'tennis.bo3.v1' }
}

export function displayName(firstName: string, lastName: string): string {
	return [firstName.trim(), lastName.trim()].filter(Boolean).join(' ')
}

/** Converts dotted format codes (e.g. "tennis.bo3.v1") to next-intl safe keys ("tennis_bo3_v1"). */
export function formatTranslationKey(format: string): string {
	return format.replace(/\./g, '_')
}

'use client'

import { CyrillicText, DsButton } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useV2MatchMutations } from '@/hooks/mutations/useV2Mutations'
import { FORMAT_META, formatTranslationKey } from '@/lib/api/sports'
import {
	MatchDecision,
	MatchStatus,
	V2GroupDetail,
	V2Match,
	V2Segment,
} from '@/lib/api/types'
import { V2SaveMatchPayload } from '@/service/v2.service'
import { isAxiosError } from 'axios'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useRef, useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'

interface SegmentField {
	score1: number
	score2: number
	tie1?: number | ''
	tie2?: number | ''
}

interface EditorFormValues {
	side1_entry_id: number | ''
	side2_entry_id: number | ''
	match_date: string
	status: MatchStatus
	decision: MatchDecision
	winner_side: 1 | 2
	segments: SegmentField[]
}

export default function MatchEditor({
	groupId,
	tournamentId,
	group,
	match,
}: {
	groupId: string
	tournamentId: string
	group: V2GroupDetail
	match?: V2Match
}) {
	const meta = FORMAT_META[group.format] ?? FORMAT_META['tennis.bo3.v1']
	const legacy = meta.engine === 'legacy'
	const isGamesInSets = meta.engine === 'games_in_sets'
	const maxSegments = legacy ? 15 : meta.segmentsToWin * 2 - 1

	const t = useTranslations('Match')
	const tSports = useTranslations('Sports')
	const locale = useLocale()
	const router = useRouter()
	const searchParams = useSearchParams()

	const [openedMatch] = useState(match)
	const [error, setError] = useState('')
	const [conflict, setConflict] = useState(false)
	const request = useRef<{ body: string; id: string } | null>(null)
	const destination = `/tournaments/${tournamentId}/groups/${groupId}`

	const { createMatch, updateMatch } = useV2MatchMutations(
		groupId,
		tournamentId
	)
	const pending = createMatch.isPending || updateMatch.isPending

	const queryP1 = Number(searchParams.get('p1')) || ''
	const queryP2 = Number(searchParams.get('p2')) || ''

	const defaultSegments: SegmentField[] =
		openedMatch && openedMatch.segments.length > 0
			? openedMatch.segments.map(s => ({
					score1: s.score1,
					score2: s.score2,
					tie1: s.tie1 ?? '',
					tie2: s.tie2 ?? '',
				}))
			: Array.from({ length: meta.segmentsToWin }, () => ({
					score1: 0,
					score2: 0,
					tie1: '',
					tie2: '',
				}))

	const {
		register,
		control,
		handleSubmit,
		watch,
		setValue,
		formState: { errors },
	} = useForm<EditorFormValues>({
		defaultValues: {
			side1_entry_id: openedMatch?.sides[0]?.entry_id ?? queryP1,
			side2_entry_id: openedMatch?.sides[1]?.entry_id ?? queryP2,
			match_date:
				openedMatch?.match_date?.split('T')[0] ||
				new Date().toLocaleDateString('en-CA'),
			status: openedMatch?.status || 'completed',
			decision:
				openedMatch?.decision === 'walkover' ? 'walkover' : 'normal',
			winner_side: openedMatch?.winner_side ?? 1,
			segments: defaultSegments,
		},
	})
	const { fields, append, remove } = useFieldArray({
		control,
		name: 'segments',
	})

	const watchedSegments = watch('segments') ?? []
	const watchedP1 = Number(watch('side1_entry_id')) || 0
	const watchedP2 = Number(watch('side2_entry_id')) || 0
	const watchedStatus = watch('status')
	const watchedDecision = watch('decision')
	const watchedWinnerSide = Number(watch('winner_side')) === 2 ? 2 : 1
	const isWalkover = watchedDecision === 'walkover'

	let liveS1 = 0
	let liveS2 = 0
	if (isWalkover) {
		liveS1 = watchedWinnerSide === 1 ? meta.segmentsToWin : 0
		liveS2 = watchedWinnerSide === 2 ? meta.segmentsToWin : 0
	} else {
		for (const s of watchedSegments) {
			const a = Number(s?.score1)
			const b = Number(s?.score2)
			if (Number.isFinite(a) && Number.isFinite(b)) {
				if (a > b) liveS1++
				else if (b > a) liveS2++
			}
		}
	}

	const e1Obj = group.entries.find(e => e.id === watchedP1)
	const e2Obj = group.entries.find(e => e.id === watchedP2)
	const segmentLabel = tSports(`segment_label.${meta.segmentUnit}`)

	const submit = async (data: EditorFormValues) => {
		setError('')
		setConflict(false)
		const decision: MatchDecision =
			data.decision === 'walkover' ? 'walkover' : 'normal'
		const segments: V2Segment[] =
			decision === 'walkover' || data.status === 'scheduled'
				? []
				: data.segments.map((seg, index) => {
						const hasTie =
							isGamesInSets &&
							seg.tie1 !== '' &&
							seg.tie2 !== '' &&
							seg.tie1 !== undefined &&
							seg.tie2 !== undefined
						return {
							number: index + 1,
							score1: Number(seg.score1),
							score2: Number(seg.score2),
							...(hasTie
								? { tie1: Number(seg.tie1), tie2: Number(seg.tie2) }
								: {}),
						}
					})

		const payload: V2SaveMatchPayload = {
			group_id: Number(groupId),
			side1_entry_id: Number(data.side1_entry_id),
			side2_entry_id: Number(data.side2_entry_id),
			status: decision === 'walkover' ? 'completed' : data.status,
			decision,
			winner_side:
				decision === 'walkover'
					? Number(data.winner_side) === 2
						? 2
						: 1
					: null,
			match_date: data.match_date,
			segments,
		}

		try {
			if (openedMatch) {
				await updateMatch.mutateAsync({
					matchId: openedMatch.id,
					payload: { ...payload, version: openedMatch.version },
				})
			} else {
				const body = JSON.stringify(payload)
				if (!request.current || request.current.body !== body) {
					request.current = { body, id: crypto.randomUUID() }
				}
				await createMatch.mutateAsync({
					...payload,
					request_id: request.current.id,
				})
			}
			router.replace(destination)
		} catch (cause) {
			const code = isAxiosError(cause) ? cause.response?.data?.code : undefined
			if (code === 'version_conflict' || code === 'version_required') {
				setConflict(true)
				setError(t('version_conflict'))
			} else {
				const message = isAxiosError(cause)
					? cause.response?.data?.message
					: undefined
				setError(typeof message === 'string' ? message : t('save_failed'))
			}
		}
	}

	return (
		<div className='mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8'>
			<Link
				href={destination}
				className='mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-graphite hover:text-ink'
			>
				<span aria-hidden>‹</span>
				<span>{t('buttons.cancel')}</span>
			</Link>

			<h1 className='ds-cond mb-1 text-[28px] font-extrabold leading-[1.1] text-ink sm:text-[34px]'>
				{t(openedMatch ? 'titleEdit' : 'titleAdd')}
			</h1>
			<p className='mb-6 text-[14px] text-graphite'>
				{tSports(`names.${group.sport}`)} ·{' '}
				{tSports(`formats.${formatTranslationKey(group.format)}`)}
			</p>

			{error && (
				<div
					role='alert'
					className={
						conflict
							? 'mb-6 rounded-[6px] border border-ochre/40 bg-ochre-wash p-4 text-[14px] text-ochre'
							: 'mb-6 rounded-[6px] border border-red-lead/30 bg-red-lead-wash p-4 text-[14px] text-red-lead'
					}
				>
					<p className='font-semibold'>{error}</p>
					{conflict && (
						<DsButton
							className='mt-3'
							onClick={() => window.location.reload()}
						>
							{t('reload_match')}
						</DsButton>
					)}
				</div>
			)}

			{watchedStatus !== 'scheduled' && (e1Obj || e2Obj) && (
				<div className='mb-6 flex items-center justify-between rounded-[6px] border border-rule bg-wash px-4 py-3'>
					<span className='truncate text-[15px] font-semibold text-ink'>
						<CyrillicText
							text={e1Obj?.display_name ?? t('form.player1')}
							pageLocale={locale}
						/>
					</span>
					<span className='ds-cond ds-num mx-4 shrink-0 text-[28px] font-extrabold text-cobalt'>
						{liveS1}:{liveS2}
						{isWalkover && (
							<span className='ml-1.5 text-[14px] font-semibold text-graphite'>
								({tSports('walkover_short')})
							</span>
						)}
					</span>
					<span className='truncate text-right text-[15px] font-semibold text-ink'>
						<CyrillicText
							text={e2Obj?.display_name ?? t('form.player2')}
							pageLocale={locale}
						/>
					</span>
				</div>
			)}

			<form onSubmit={handleSubmit(submit)}>
				<fieldset disabled={pending} className='space-y-6'>
					<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
						{(['side1_entry_id', 'side2_entry_id'] as const).map(
							(name, index) => (
								<div key={name} className='space-y-1.5'>
									<Label htmlFor={name} className='text-[14px] font-semibold'>
										{t(index === 0 ? 'form.player1' : 'form.player2')}
									</Label>
									<select
										id={name}
										{...register(name, {
											required: t(
												index === 0
													? 'validation.player1_required'
													: 'validation.player2_required'
											),
											valueAsNumber: true,
										})}
										aria-invalid={!!errors[name]}
										className='h-11 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[15px] text-ink focus:border-cobalt focus:outline-2 focus:outline-cobalt sm:h-10'
									>
										<option value=''>
											{t(
												index === 0
													? 'form.select_player1'
													: 'form.select_player2'
											)}
										</option>
										{group.entries
											.filter(
												entry =>
													legacy ||
													!openedMatch ||
													entry.id === openedMatch.sides[index]?.entry_id
											)
											.map(entry => (
												<option key={entry.id} value={entry.id}>
													{entry.display_name}
												</option>
											))}
									</select>
									{errors[name] && (
										<p className='text-[13px] text-red-lead'>
											{errors[name]?.message}
										</p>
									)}
								</div>
							)
						)}
					</div>

					<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
						<div className='space-y-1.5'>
							<Label htmlFor='match_date' className='text-[14px] font-semibold'>
								{t('form.match_date')}
							</Label>
							<Input
								id='match_date'
								type='date'
								className='h-11 sm:h-10'
								{...register('match_date', {
									required: t('validation.match_date_required'),
								})}
							/>
							{errors.match_date && (
								<p className='text-[13px] text-red-lead'>
									{errors.match_date.message}
								</p>
							)}
						</div>
						<div className='space-y-1.5'>
							<Label htmlFor='status' className='text-[14px] font-semibold'>
								{t('form.status')}
							</Label>
							<select
								id='status'
								disabled={isWalkover}
								{...register('status')}
								className='h-11 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[15px] text-ink focus:border-cobalt focus:outline-2 focus:outline-cobalt sm:h-10'
							>
								<option value='completed'>{t('form.status_completed')}</option>
								<option value='in_progress'>{t('form.status_active')}</option>
								<option value='scheduled'>{t('status_scheduled')}</option>
								<option value='cancelled'>{t('form.status_cancelled')}</option>
							</select>
						</div>
					</div>

					{!legacy && (
						<label className='inline-flex cursor-pointer items-center gap-2.5 text-[14px] font-semibold text-ink'>
							<input
								type='checkbox'
								className='size-4 cursor-pointer accent-cobalt'
								checked={isWalkover}
								onChange={e => {
									const next = e.target.checked ? 'walkover' : 'normal'
									setValue('decision', next)
									if (next === 'walkover') setValue('status', 'completed')
								}}
							/>
							{tSports('walkover')}
						</label>
					)}

					{isWalkover && (
						<div className='rounded-[6px] border border-rule bg-wash p-4'>
							<p className='mb-3 text-[14px] font-semibold text-ink'>
								{tSports('walkover_winner')}
							</p>
							<div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
								{([1, 2] as const).map(side => {
									const obj = side === 1 ? e1Obj : e2Obj
									const selected = watchedWinnerSide === side
									return (
										<button
											key={side}
											type='button'
											onClick={() => setValue('winner_side', side)}
											className={`rounded-[6px] border px-3 py-2.5 text-left text-[14px] font-semibold transition-colors ${
												selected
													? 'border-cobalt bg-cobalt-wash text-cobalt'
													: 'border-rule bg-paper text-ink hover:bg-wash'
											}`}
										>
											{obj?.display_name ??
												t(side === 1 ? 'form.player1' : 'form.player2')}
										</button>
									)
								})}
							</div>
						</div>
					)}

					{!isWalkover && watchedStatus !== 'scheduled' && (
						<div className='space-y-3'>
							{fields.map((field, index) => {
								const s1Val = Number(watchedSegments[index]?.score1 ?? 0)
								const s2Val = Number(watchedSegments[index]?.score2 ?? 0)
								const showTiebreak =
									isGamesInSets &&
									((s1Val === 7 && s2Val === 6) ||
										(s1Val === 6 && s2Val === 7) ||
										(s1Val === 6 && s2Val === 6))
								const maxScore = legacy
									? 2147483647
									: meta.capScore
										? meta.capScore
										: isGamesInSets
											? index === meta.segmentsToWin * 2 - 2
												? 1000
												: 7
											: 1000

								return (
									<fieldset
										key={field.id}
										className='rounded-[6px] border border-rule p-4'
									>
										<legend className='px-1.5 text-[14px] font-semibold text-graphite'>
											{segmentLabel} {index + 1}
										</legend>
										<div className='grid grid-cols-2 gap-4'>
											{(['score1', 'score2'] as const).map(
												(name, playerIndex) => (
													<div key={name} className='space-y-1.5'>
														<Label
															htmlFor={`seg-${index}-${name}`}
															className='text-[13px] text-graphite'
														>
															{(playerIndex === 0
																? e1Obj?.display_name
																: e2Obj?.display_name) ||
																t(
																	playerIndex === 0
																		? 'form.player1'
																		: 'form.player2'
																)}
														</Label>
														<Input
															id={`seg-${index}-${name}`}
															type='number'
															inputMode='numeric'
															min={0}
															max={maxScore}
															step={1}
															className='ds-cond ds-num h-12 text-center text-[20px] font-bold sm:h-11'
															{...register(`segments.${index}.${name}`, {
																required: true,
																min: 0,
																max: maxScore,
																valueAsNumber: true,
															})}
														/>
													</div>
												)
											)}
										</div>
										{showTiebreak && (
											<div className='mt-3 border-t border-rule pt-3'>
												<p className='mb-2 text-[13px] font-semibold text-graphite'>
													{tSports('tiebreak')}
												</p>
												<div className='grid grid-cols-2 gap-4'>
													<Input
														type='number'
														inputMode='numeric'
														min={0}
														placeholder='7'
														className='ds-cond ds-num h-10 text-center text-[16px] font-semibold'
														{...register(`segments.${index}.tie1`, {
															setValueAs: v => (v === '' ? '' : Number(v)),
														})}
													/>
													<Input
														type='number'
														inputMode='numeric'
														min={0}
														placeholder='5'
														className='ds-cond ds-num h-10 text-center text-[16px] font-semibold'
														{...register(`segments.${index}.tie2`, {
															setValueAs: v => (v === '' ? '' : Number(v)),
														})}
													/>
												</div>
											</div>
										)}
									</fieldset>
								)
							})}
							<div className='flex flex-wrap gap-2'>
								<DsButton
									disabled={!legacy && fields.length >= maxSegments}
									onClick={() =>
										append({ score1: 0, score2: 0, tie1: '', tie2: '' })
									}
								>
									{t('form.add_set')}
								</DsButton>
								<DsButton
									variant='quiet'
									disabled={fields.length === 0}
									onClick={() => remove(fields.length - 1)}
								>
									{t('form.delete_set')}
								</DsButton>
							</div>
						</div>
					)}

					<div className='flex items-center gap-3 border-t border-rule pt-5'>
						<DsButton
							type='submit'
							variant='primary'
							className='flex-1'
							disabled={pending || conflict}
						>
							{pending
								? t('saving')
								: t(
										openedMatch
											? 'buttons.update_match'
											: 'buttons.create_match'
									)}
						</DsButton>
						<Link href={destination}>
							<DsButton>{t('buttons.cancel')}</DsButton>
						</Link>
					</div>
				</fieldset>
			</form>
		</div>
	)
}

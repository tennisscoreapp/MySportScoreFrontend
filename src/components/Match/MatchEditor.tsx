'use client'

import { CyrillicText, DsButton } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateMatchMutation } from '@/hooks/mutations/useCreateMatchMutation'
import { useUpdateMatchMutation } from '@/hooks/mutations/useUpdateMatchMutation'
import { Match, Player } from '@/interfaces/groupInterfaces'
import { MatchData, MatchFormData } from '@/interfaces/matchInterfaces'
import { useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useRef, useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'

export default function MatchEditor({
	groupId,
	tournamentId,
	players,
	match,
	setsToWin = 2,
	scoringMode = 'tennis',
}: {
	groupId: string
	tournamentId: string
	players: Player[]
	match?: Match
	setsToWin?: number
	scoringMode?: 'tennis' | 'legacy'
}) {
	const legacy = scoringMode === 'legacy'
	const t = useTranslations('Match')
	const locale = useLocale()
	const router = useRouter()
	const searchParams = useSearchParams()
	const queryClient = useQueryClient()

	// Freeze the version the organizer opened so background refetches never bypass conflict checks.
	const [openedMatch] = useState(match)
	const [error, setError] = useState('')
	const [conflict, setConflict] = useState(false)
	const request = useRef<{ body: string; id: string } | null>(null)
	const destination = `/tournaments/${tournamentId}/groups/${groupId}`

	const create = useCreateMatchMutation(groupId, queryClient)
	const update = useUpdateMatchMutation(
		String(openedMatch?.id || ''),
		queryClient,
		groupId
	)
	const pending = create.isPending || update.isPending

	const queryP1 = Number(searchParams.get('p1')) || undefined
	const queryP2 = Number(searchParams.get('p2')) || undefined

	const {
		register,
		control,
		handleSubmit,
		watch,
		formState: { errors },
	} = useForm<MatchFormData>({
		defaultValues: {
			player1_id: openedMatch?.player1_id ?? queryP1,
			player2_id: openedMatch?.player2_id ?? queryP2,
			match_date:
				openedMatch?.match_date.split('T')[0] ||
				new Date().toLocaleDateString('en-CA'),
			status: openedMatch?.status || 'completed',
			sets: openedMatch?.sets.map(set => ({
				set_number: set.set_number,
				player1_games: set.player1_games,
				player2_games: set.player2_games,
			})) || [
				{ set_number: 1, player1_games: 0, player2_games: 0 },
				{ set_number: 2, player1_games: 0, player2_games: 0 },
			],
		},
	})
	const { fields, append, remove } = useFieldArray({ control, name: 'sets' })

	const watchedSets = watch('sets') ?? []
	const watchedP1 = watch('player1_id')
	const watchedP2 = watch('player2_id')
	const watchedStatus = watch('status')

	let liveS1 = 0
	let liveS2 = 0
	for (const s of watchedSets) {
		const a = Number(s?.player1_games)
		const b = Number(s?.player2_games)
		if (Number.isFinite(a) && Number.isFinite(b)) {
			if (a > b) liveS1++
			else if (b > a) liveS2++
		}
	}
	const p1Obj = players.find(p => p.id === Number(watchedP1))
	const p2Obj = players.find(p => p.id === Number(watchedP2))

	const submit = async (data: MatchFormData) => {
		setError('')
		setConflict(false)
		const payload: MatchData = {
			group_id: Number(groupId),
			player1_id: data.player1_id,
			player2_id: data.player2_id,
			winner_id: null,
			status: data.status,
			match_date: data.match_date,
			sets:
				data.status === 'scheduled'
					? []
					: data.sets.map((set, index) => {
							const previous = openedMatch?.sets[index]
							const sameScore =
								previous?.player1_games === set.player1_games &&
								previous?.player2_games === set.player2_games
							return {
								set_number: index + 1,
								player1_games: set.player1_games,
								player2_games: set.player2_games,
								tiebreak_player1: sameScore
									? previous?.tiebreak_player1
									: undefined,
								tiebreak_player2: sameScore
									? previous?.tiebreak_player2
									: undefined,
							}
						}),
		}
		try {
			if (openedMatch) {
				await update.mutateAsync({ ...payload, version: openedMatch.version })
			} else {
				const body = JSON.stringify(payload)
				if (!request.current || request.current.body !== body) {
					request.current = { body, id: crypto.randomUUID() }
				}
				await create.mutateAsync({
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
				{legacy ? t('legacy_format') : t('tennis_format', { count: setsToWin })}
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

			{watchedStatus !== 'scheduled' && (p1Obj || p2Obj) && (
				<div className='mb-6 flex items-center justify-between rounded-[6px] border border-rule bg-wash px-4 py-3'>
					<span className='truncate text-[15px] font-semibold text-ink'>
						<CyrillicText
							text={
								p1Obj
									? `${p1Obj.first_name} ${p1Obj.last_name}`.trim()
									: t('form.player1')
							}
							pageLocale={locale}
						/>
					</span>
					<span className='ds-cond ds-num mx-4 shrink-0 text-[28px] font-extrabold text-cobalt'>
						{liveS1}:{liveS2}
					</span>
					<span className='truncate text-right text-[15px] font-semibold text-ink'>
						<CyrillicText
							text={
								p2Obj
									? `${p2Obj.first_name} ${p2Obj.last_name}`.trim()
									: t('form.player2')
							}
							pageLocale={locale}
						/>
					</span>
				</div>
			)}

			<form onSubmit={handleSubmit(submit)}>
				<fieldset disabled={pending} className='space-y-6'>
					<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
						{(['player1_id', 'player2_id'] as const).map((name, index) => (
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
									{players
										.filter(
											player =>
												legacy || !openedMatch || player.id === openedMatch[name]
										)
										.map(player => (
											<option key={player.id} value={player.id}>
												{`${player.first_name} ${player.last_name}`.trim()}
											</option>
										))}
								</select>
								{errors[name] && (
									<p className='text-[13px] text-red-lead'>
										{errors[name]?.message}
									</p>
								)}
							</div>
						))}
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

					{watchedStatus !== 'scheduled' && (
						<div className='space-y-3'>
							{fields.map((field, index) => {
								const maxGames = legacy
									? 2147483647
									: index === setsToWin * 2 - 2
										? 1000
										: 7
								return (
									<fieldset
										key={field.id}
										className='rounded-[6px] border border-rule p-4'
									>
										<legend className='px-1.5 text-[14px] font-semibold text-graphite'>
											{t('form.set')} {index + 1}
										</legend>
										<div className='grid grid-cols-2 gap-4'>
											{(['player1_games', 'player2_games'] as const).map(
												(name, playerIndex) => (
													<div key={name} className='space-y-1.5'>
														<Label
															htmlFor={`set-${index}-${name}`}
															className='text-[13px] text-graphite'
														>
															{t(
																playerIndex === 0
																	? 'form.player1'
																	: 'form.player2'
															)}
														</Label>
														<Input
															id={`set-${index}-${name}`}
															type='number'
															inputMode='numeric'
															min={0}
															max={maxGames}
															step={1}
															className='ds-cond ds-num h-12 text-center text-[20px] font-bold sm:h-11'
															{...register(`sets.${index}.${name}`, {
																required: true,
																min: 0,
																max: maxGames,
																valueAsNumber: true,
															})}
														/>
														{errors.sets?.[index]?.[name] && (
															<p className='text-[13px] text-red-lead'>
																{t(
																	legacy
																		? 'legacy_score_range'
																		: index === setsToWin * 2 - 2
																			? 'deciding_score_range'
																			: 'games_range'
																)}
															</p>
														)}
													</div>
												)
											)}
										</div>
									</fieldset>
								)
							})}
							<div className='flex flex-wrap gap-2'>
								<DsButton
									disabled={!legacy && fields.length >= setsToWin * 2 - 1}
									onClick={() =>
										append({
											set_number: fields.length + 1,
											player1_games: 0,
											player2_games: 0,
										})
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
								: t(openedMatch ? 'buttons.update_match' : 'buttons.create_match')}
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

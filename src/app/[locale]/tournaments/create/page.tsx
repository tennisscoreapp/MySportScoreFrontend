'use client'

import { DsButton, SportIcon } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useV2CreateTournamentMutation } from '@/hooks/mutations/useV2Mutations'
import { FormatCode, ParticipantKind, SportCode } from '@/lib/api/types'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'

const SPORTS: { code: SportCode; format: FormatCode; pairsOnly?: boolean }[] = [
	{ code: 'tennis', format: 'tennis.bo3.v1' },
	{ code: 'table_tennis', format: 'table_tennis.bo5.v1' },
	{ code: 'padel', format: 'padel.bo3.v1', pairsOnly: true },
	{ code: 'badminton', format: 'badminton.bo3.v1' },
	{ code: 'squash', format: 'squash.bo5.v1' },
	{ code: 'pickleball', format: 'pickleball.bo3.v1' },
]

interface TournamentForm {
	sport: SportCode
	participant_kind: ParticipantKind
	name: string
	year: number
	start_date: string
	end_date: string
}

export default function CreateTournament() {
	const router = useRouter()
	const t = useTranslations('Tournaments')
	const tSports = useTranslations('Sports')
	const currentYear = new Date().getFullYear()
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
		watch,
		setValue,
	} = useForm<TournamentForm>({
		defaultValues: {
			sport: 'tennis',
			participant_kind: 'singles',
			name: '',
			year: currentYear,
			start_date: '',
			end_date: '',
		},
		mode: 'onChange',
	})

	const selectedSport = watch('sport')
	const selectedParticipant = watch('participant_kind')
	const startDate = watch('start_date')
	const sportMeta =
		SPORTS.find(s => s.code === selectedSport) ?? SPORTS[0]

	const mutation = useV2CreateTournamentMutation()

	const onSubmit = async (data: TournamentForm) => {
		try {
			const res = await mutation.mutateAsync({
				name: data.name,
				year: data.year,
				start_date: data.start_date,
				end_date: data.end_date || null,
				sport: data.sport,
				participant_kind: sportMeta.pairsOnly ? 'pairs' : data.participant_kind,
			})
			router.push(`/tournaments/${res.id}`)
		} catch {
			// mutation.isError renders the inline error below
		}
	}

	return (
		<div className='mx-auto max-w-lg px-4 py-6 sm:px-6 sm:py-8'>
			<Link
				href='/tournaments'
				className='mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-graphite hover:text-ink'
			>
				<span aria-hidden>‹</span>
				<span>{t('title')}</span>
			</Link>

			<h1 className='ds-cond mb-6 text-[28px] font-extrabold leading-[1.1] text-ink sm:text-[34px]'>
				{t('create_tournament')}
			</h1>

			<form onSubmit={handleSubmit(onSubmit)} className='space-y-5'>
				<div className='space-y-2'>
					<Label className='text-[14px] font-semibold'>
						{tSports('label')}
					</Label>
					<div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
						{SPORTS.map(s => {
							const active = selectedSport === s.code
							return (
								<button
									key={s.code}
									type='button'
									onClick={() => {
										setValue('sport', s.code)
										if (s.pairsOnly) setValue('participant_kind', 'pairs')
									}}
									className={`flex items-center gap-2 rounded-[6px] border px-3 py-2.5 text-left text-[14px] font-semibold transition-colors ${
										active
											? 'border-cobalt bg-cobalt-wash text-cobalt'
											: 'border-rule bg-paper text-ink hover:bg-wash'
									}`}
								>
									<SportIcon
										sport={s.code}
										className={`size-4 shrink-0 ${active ? 'text-cobalt' : 'text-graphite'}`}
									/>
									<span className='truncate'>
										{tSports(`names.${s.code}`)}
									</span>
								</button>
							)
						})}
					</div>
				</div>

				<div className='rounded-[6px] border border-rule bg-wash px-3.5 py-2.5'>
					<div className='text-[12px] font-semibold text-graphite'>
						{tSports('format_label')}
					</div>
					<div className='mt-0.5 text-[14px] font-semibold text-ink'>
						{tSports(`formats.${sportMeta.format}`)}
					</div>
				</div>

				<div className='space-y-1.5'>
					<Label className='text-[14px] font-semibold'>
						{tSports('participants_label')}
					</Label>
					<div className='grid grid-cols-2 gap-2'>
						{(['singles', 'pairs'] as const).map(kind => {
							const locked = Boolean(sportMeta.pairsOnly && kind === 'singles')
							const active =
								(sportMeta.pairsOnly ? 'pairs' : selectedParticipant) === kind
							return (
								<button
									key={kind}
									type='button'
									disabled={locked}
									onClick={() => setValue('participant_kind', kind)}
									className={`rounded-[6px] border px-3 py-2 text-[14px] font-semibold transition-colors ${
										active
											? 'border-cobalt bg-cobalt-wash text-cobalt'
											: 'border-rule bg-paper text-ink hover:bg-wash'
									} ${locked ? 'cursor-not-allowed opacity-45' : ''}`}
								>
									{tSports(kind)}
								</button>
							)
						})}
					</div>
					{sportMeta.pairsOnly && (
						<p className='text-[12px] text-graphite'>
							{tSports('padel_pairs_only')}
						</p>
					)}
				</div>

				<div className='space-y-1.5'>
					<Label htmlFor='name' className='text-[14px] font-semibold'>
						{t('create_tournament_form.name')}
					</Label>
					<Input
						id='name'
						type='text'
						className={
							errors.name ? 'h-11 border-red-lead sm:h-10' : 'h-11 sm:h-10'
						}
						{...register('name', {
							required: t('create_tournament_form.validation.name_required'),
							minLength: {
								value: 2,
								message: t('create_tournament_form.validation.name_min_length'),
							},
						})}
					/>
					{errors.name && (
						<p className='text-[13px] text-red-lead'>{errors.name.message}</p>
					)}
				</div>

				<div className='space-y-1.5'>
					<Label htmlFor='year' className='text-[14px] font-semibold'>
						{t('create_tournament_form.year')}
					</Label>
					<Input
						id='year'
						type='number'
						min={currentYear - 1}
						className={
							errors.year ? 'h-11 border-red-lead sm:h-10' : 'h-11 sm:h-10'
						}
						{...register('year', {
							required: t('create_tournament_form.validation.year_required'),
							valueAsNumber: true,
						})}
					/>
					{errors.year && (
						<p className='text-[13px] text-red-lead'>{errors.year.message}</p>
					)}
				</div>

				<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
					<div className='space-y-1.5'>
						<Label htmlFor='start_date' className='text-[14px] font-semibold'>
							{t('create_tournament_form.start_date')}
						</Label>
						<Input
							id='start_date'
							type='date'
							className={
								errors.start_date
									? 'h-11 border-red-lead sm:h-10'
									: 'h-11 sm:h-10'
							}
							{...register('start_date', {
								required: t(
									'create_tournament_form.validation.start_date_required'
								),
							})}
						/>
						{errors.start_date && (
							<p className='text-[13px] text-red-lead'>
								{errors.start_date.message}
							</p>
						)}
					</div>

					<div className='space-y-1.5'>
						<Label htmlFor='end_date' className='text-[14px] font-semibold'>
							{t('create_tournament_form.end_date')}
						</Label>
						<Input
							id='end_date'
							type='date'
							className={
								errors.end_date ? 'h-11 border-red-lead sm:h-10' : 'h-11 sm:h-10'
							}
							{...register('end_date', {
								validate: value => {
									if (value && startDate && value < startDate) {
										return t(
											'create_tournament_form.validation.end_date_after_start_date'
										)
									}
									return true
								},
							})}
						/>
						{errors.end_date && (
							<p className='text-[13px] text-red-lead'>
								{errors.end_date.message}
							</p>
						)}
					</div>
				</div>

				<div className='flex items-center gap-3 border-t border-rule pt-5'>
					<DsButton
						type='submit'
						variant='primary'
						disabled={mutation.isPending || isSubmitting}
						className='flex-1'
					>
						{mutation.isPending
							? t('create_tournament_form.validation.creating')
							: t('create_tournament_form.create')}
					</DsButton>
					<Link href='/tournaments'>
						<DsButton>{t('create_tournament_form.validation.cancel')}</DsButton>
					</Link>
				</div>
			</form>

			{mutation.isError && (
				<p role='alert' className='mt-4 text-[14px] text-red-lead'>
					{t('create_tournament_form.validation.error')}
				</p>
			)}
		</div>
	)
}

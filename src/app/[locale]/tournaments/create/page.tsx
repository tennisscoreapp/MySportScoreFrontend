'use client'

import { DsButton, SportIcon } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useV2CreateTournamentMutation } from '@/hooks/mutations/useV2Mutations'
import { ParticipantKind, SportCode } from '@/lib/api/types'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'

const SPORTS: { code: SportCode; pairsOnly?: boolean }[] = [
	{ code: 'tennis' },
	{ code: 'table_tennis' },
	{ code: 'padel', pairsOnly: true },
	{ code: 'badminton' },
	{ code: 'squash' },
	{ code: 'pickleball' },
]

interface TournamentForm {
	sport: SportCode
	participant_kind: ParticipantKind
	name: string
	year: number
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
		},
		mode: 'onChange',
	})

	const selectedSport = watch('sport')
	const selectedParticipant = watch('participant_kind')
	const sportMeta =
		SPORTS.find(s => s.code === selectedSport) ?? SPORTS[0]

	const mutation = useV2CreateTournamentMutation()

	const onSubmit = async (data: TournamentForm) => {
		try {
			const res = await mutation.mutateAsync({
				name: data.name,
				year: data.year,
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

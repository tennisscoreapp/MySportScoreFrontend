'use client'

import { DsButton } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateTournamentMutation } from '@/hooks/mutations/useCreateTournamentMutation'
import { useAuth } from '@/shared/contexts/AuthContext'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'

interface TournamentForm {
	scoring_mode: 'tennis' | 'legacy'
	name: string
	year: number
	start_date: string
	end_date: string
}

export default function CreateTournament() {
	const router = useRouter()
	const { user } = useAuth()
	const t = useTranslations('Tournaments')
	const currentYear = new Date().getFullYear()
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
		watch,
	} = useForm<TournamentForm>({
		defaultValues: {
			scoring_mode: 'tennis',
			name: '',
			year: currentYear,
			start_date: '',
			end_date: '',
		},
		mode: 'onChange',
	})

	const startDate = watch('start_date')
	const mutation = useCreateTournamentMutation(router)

	const onSubmit = (data: TournamentForm) => {
		mutation.mutate({
			...data,
			user_id: user?.id ?? 0,
			status: 'active',
			created_at: new Date().toISOString(),
			id: 0,
		})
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
				<div className='space-y-1.5'>
					<Label htmlFor='scoring_mode' className='text-[14px] font-semibold'>
						{t('scoring_format')}
					</Label>
					<select
						id='scoring_mode'
						{...register('scoring_mode')}
						className='h-11 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[15px] text-ink focus:border-cobalt focus:outline-2 focus:outline-cobalt sm:h-10'
					>
						<option value='tennis'>{t('format_tennis')}</option>
						<option value='legacy'>{t('format_legacy')}</option>
					</select>
				</div>

				<div className='space-y-1.5'>
					<Label htmlFor='name' className='text-[14px] font-semibold'>
						{t('create_tournament_form.name')}
					</Label>
					<Input
						id='name'
						type='text'
						className={errors.name ? 'h-11 border-red-lead sm:h-10' : 'h-11 sm:h-10'}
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
						min={currentYear}
						className={errors.year ? 'h-11 border-red-lead sm:h-10' : 'h-11 sm:h-10'}
						{...register('year', {
							required: t('create_tournament_form.validation.year_required'),
							min: {
								value: currentYear,
								message: t('create_tournament_form.validation.year_min'),
							},
							max: {
								value: currentYear + 10,
								message: t('create_tournament_form.validation.year_max'),
							},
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
								errors.start_date ? 'h-11 border-red-lead sm:h-10' : 'h-11 sm:h-10'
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
								required: t(
									'create_tournament_form.validation.end_date_required'
								),
								validate: value => {
									if (startDate && value < startDate) {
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

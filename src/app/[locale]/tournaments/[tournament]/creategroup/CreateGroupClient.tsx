'use client'
import { DsButton } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateGroupMutation } from '@/hooks/mutations/useCreateGroupMutation'
import { Group } from '@/interfaces/groupInterfaces'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'

export default function CreateGroupClient({
	tournamentId,
}: {
	tournamentId: string
}) {
	const router = useRouter()
	const t = useTranslations('TournamentGroups.create_group_form')
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<Group>({
		defaultValues: {
			name: '',
			status: 'active',
		},
		mode: 'onChange',
	})

	const mutation = useCreateGroupMutation(tournamentId, router)

	const onSubmit = (data: Group) => {
		mutation.mutate({
			...data,
			tournament_id: parseInt(tournamentId, 10),
		})
	}

	return (
		<div className='mx-auto max-w-md px-4 py-6 sm:px-6 sm:py-8'>
			<Link
				href={`/tournaments/${tournamentId}`}
				className='mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-graphite hover:text-ink'
			>
				<span aria-hidden>‹</span>
				<span>{t('cancel')}</span>
			</Link>

			<h1 className='ds-cond mb-6 text-[28px] font-extrabold leading-[1.1] text-ink sm:text-[34px]'>
				{t('title')}
			</h1>

			<form onSubmit={handleSubmit(onSubmit)} className='space-y-5'>
				<div className='space-y-1.5'>
					<Label htmlFor='name' className='text-[14px] font-semibold'>
						{t('name_label')}
					</Label>
					<Input
						id='name'
						type='text'
						className={errors.name ? 'h-11 border-red-lead sm:h-10' : 'h-11 sm:h-10'}
						{...register('name', {
							required: t('name_required'),
							minLength: {
								value: 2,
								message: t('name_min_length'),
							},
						})}
					/>
					{errors.name && (
						<p className='text-[13px] text-red-lead'>{errors.name.message}</p>
					)}
				</div>

				<div className='flex items-center gap-3 border-t border-rule pt-5'>
					<DsButton
						type='submit'
						variant='primary'
						disabled={mutation.isPending || isSubmitting}
						className='flex-1'
					>
						{mutation.isPending ? t('creating') : t('submit')}
					</DsButton>
					<Link href={`/tournaments/${tournamentId}`}>
						<DsButton>{t('cancel')}</DsButton>
					</Link>
				</div>
			</form>

			{mutation.isError && (
				<p role='alert' className='mt-4 text-[14px] text-red-lead'>
					{t('error')}
				</p>
			)}
		</div>
	)
}

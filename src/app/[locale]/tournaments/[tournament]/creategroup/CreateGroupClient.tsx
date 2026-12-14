'use client'
import { DsButton } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useV2CreateGroupMutation } from '@/hooks/mutations/useV2Mutations'
import { useV2TournamentDetailQuery } from '@/hooks/queries/useV2Queries'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

interface CreateGroupForm {
	name: string
}

export default function CreateGroupClient({
	tournamentId,
}: {
	tournamentId: string
}) {
	const router = useRouter()
	const t = useTranslations('TournamentGroups.create_group_form')
	const tCat = useTranslations('Categories')
	const { data: detail } = useV2TournamentDetailQuery(tournamentId)
	const [categoryId, setCategoryId] = useState<string>('')
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<CreateGroupForm>({
		defaultValues: { name: '' },
		mode: 'onChange',
	})

	const mutation = useV2CreateGroupMutation(tournamentId)

	const onSubmit = async (data: CreateGroupForm) => {
		try {
			await mutation.mutateAsync({
				name: data.name.trim(),
				categoryId: categoryId ? Number(categoryId) : null,
			})
			router.push(`/tournaments/${tournamentId}`)
		} catch {
			// shown below
		}
	}

	const categories = detail?.categories ?? []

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
						className={
							errors.name ? 'h-11 border-red-lead sm:h-10' : 'h-11 sm:h-10'
						}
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

				{categories.length > 0 && (
					<div className='space-y-1.5'>
						<Label htmlFor='category_id' className='text-[14px] font-semibold'>
							{tCat('category')}
						</Label>
						<select
							id='category_id'
							value={categoryId}
							onChange={e => setCategoryId(e.target.value)}
							className='h-11 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[15px] text-ink sm:h-10'
						>
							<option value=''>{tCat('category_select_auto')}</option>
							{categories.map(c => (
								<option key={c.id} value={c.id}>
									{c.name}
								</option>
							))}
						</select>
					</div>
				)}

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

'use client'
import ToggledRow from '@/components/AddPlayer/ToggledRow'
import { CyrillicText, DsButton } from '@/components/ds'
import { AddPlayersSkeleton } from '@/components/Skeletons/PageSkeletons'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreatePlayerMutation } from '@/hooks/mutations/useCreatePlayerMutation'
import { useRemovePlayer } from '@/hooks/mutations/useRemovePlayer'
import { useFetchGroupPlayers } from '@/hooks/queries/useFetchGroupPlayers'
import {
	NewPlayerFormData,
	PlayerSendData,
} from '@/interfaces/playerInterfaces'
import { useQueryClient } from '@tanstack/react-query'
import { Trash2, UserPlus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useState } from 'react'
import {
	Controller,
	FormProvider,
	SubmitHandler,
	useForm,
} from 'react-hook-form'

export default function AddPlayers() {
	const t = useTranslations('AddPlayers')
	const tGlobal = useTranslations('Global')
	const locale = useLocale()
	const queryClient = useQueryClient()
	const params = useParams()
	const groupId = params?.group as string
	const tournamentId = params?.tournament as string
	const [showAddForm, setShowAddForm] = useState(false)

	const methods = useForm<NewPlayerFormData>({
		defaultValues: {
			player_name: '',
			second_player: '',
			email: '',
			phone: '',
			status: 'active',
			is_couple: false,
		},
	})

	const { data: players, isLoading } = useFetchGroupPlayers(groupId)
	const createPlayerMutation = useCreatePlayerMutation(groupId, queryClient)
	const removePlayerMutation = useRemovePlayer(groupId, queryClient)

	const onSubmit: SubmitHandler<NewPlayerFormData> = async data => {
		const playerData: PlayerSendData = {
			...data,
			first_name: data.player_name,
			last_name: data.second_player || '',
		}
		try {
			await createPlayerMutation.mutateAsync(playerData)
			methods.reset()
			setShowAddForm(false)
		} catch {
			// Keep entered data; the mutation error is shown above.
		}
	}

	const handleRemovePlayer = (playerId: number) => {
		if (confirm(t('confirm_delete'))) {
			removePlayerMutation.mutate(playerId)
		}
	}

	if (isLoading) return <AddPlayersSkeleton />

	return (
		<div className='mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8'>
			<Link
				href={`/tournaments/${tournamentId}/groups/${groupId}`}
				className='mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-graphite hover:text-ink'
			>
				<span aria-hidden>‹</span>
				<span>{t('buttons.back')}</span>
			</Link>

			{(createPlayerMutation.isError || removePlayerMutation.isError) && (
				<p
					role='alert'
					className='mb-4 rounded-[6px] border border-red-lead/30 bg-red-lead-wash px-4 py-3 text-[14px] text-red-lead'
				>
					{t('save_failed')}
				</p>
			)}

			<div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
				<h1 className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] text-ink sm:text-[34px]'>
					{t('title')}{' '}
					<span className='ds-num font-semibold text-graphite'>
						({players?.length || 0})
					</span>
				</h1>
				<DsButton
					variant={showAddForm ? 'default' : 'primary'}
					onClick={() => setShowAddForm(!showAddForm)}
				>
					{!showAddForm && <UserPlus className='size-4' />}
					{showAddForm ? t('buttons.cancel') : t('buttons.add_player')}
				</DsButton>
			</div>

			{showAddForm && (
				<div className='mb-6 rounded-[10px] border border-rule bg-wash p-5'>
					<h2 className='ds-cond mb-4 text-[20px] font-bold text-ink'>
						{t('form.title')}
					</h2>
					<FormProvider {...methods}>
						<form onSubmit={methods.handleSubmit(onSubmit)} className='space-y-4'>
							<label
								htmlFor='couple_player'
								className='inline-flex cursor-pointer items-center gap-2 text-[14px] font-semibold text-ink'
							>
								<input
									id='couple_player'
									type='checkbox'
									{...methods.register('is_couple')}
									className='size-4 accent-cobalt'
								/>
								{t('buttons.couple_player')}
							</label>

							<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
								<div className='space-y-1.5'>
									<Label
										htmlFor='first_player'
										className='text-[14px] font-semibold'
									>
										{t('form.first_player')} *
									</Label>
									<Controller
										control={methods.control}
										name='player_name'
										rules={{
											required: t('validation.first_player_required'),
										}}
										render={({ field }) => (
											<Input
												{...field}
												id='first_player'
												type='text'
												className='bg-paper'
											/>
										)}
									/>
									{methods.formState.errors.player_name && (
										<p className='text-[13px] text-red-lead'>
											{methods.formState.errors.player_name.message}
										</p>
									)}
								</div>

								<ToggledRow t={t} />

								<div className='space-y-1.5'>
									<Label htmlFor='email' className='text-[14px] font-semibold'>
										{t('form.email')}
									</Label>
									<Controller
										control={methods.control}
										name='email'
										rules={{
											pattern: {
												value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
												message: t('validation.email_invalid'),
											},
										}}
										render={({ field }) => (
											<Input
												{...field}
												id='email'
												type='email'
												className='bg-paper'
											/>
										)}
									/>
									{methods.formState.errors.email && (
										<p className='text-[13px] text-red-lead'>
											{methods.formState.errors.email.message}
										</p>
									)}
								</div>

								<div className='space-y-1.5'>
									<Label htmlFor='phone' className='text-[14px] font-semibold'>
										{t('form.phone')}
									</Label>
									<Controller
										control={methods.control}
										name='phone'
										render={({ field }) => (
											<Input
												{...field}
												id='phone'
												type='tel'
												placeholder='+373 XXX XXX XXX'
												className='bg-paper'
											/>
										)}
									/>
								</div>
							</div>

							<div className='flex gap-2 pt-2'>
								<DsButton
									type='submit'
									variant='primary'
									disabled={createPlayerMutation.isPending}
								>
									{createPlayerMutation.isPending
										? tGlobal('loading')
										: t('buttons.add')}
								</DsButton>
							</div>
						</form>
					</FormProvider>
				</div>
			)}

			{!players || players.length === 0 ? (
				<p className='border-y border-rule py-8 text-[15px] text-graphite'>
					{t('no_players')}
				</p>
			) : (
				<ul className='divide-y divide-rule border-y border-rule'>
					{players.map((player, idx) => {
						const name = `${player.first_name} ${player.last_name}`.trim()
						return (
							<li
								key={player.id}
								className='flex items-center justify-between gap-4 py-3'
							>
								<div className='flex min-w-0 items-center gap-3'>
									<span className='ds-cond ds-num w-6 text-center text-[14px] text-graphite'>
										{idx + 1}
									</span>
									<div className='min-w-0'>
										<div className='truncate font-semibold text-ink'>
											<CyrillicText text={name} pageLocale={locale} />
										</div>
										{(player.email || player.phone) && (
											<div className='truncate text-[13px] text-graphite'>
												{[player.email, player.phone]
													.filter(Boolean)
													.join(' · ')}
											</div>
										)}
									</div>
								</div>
								<DsButton
									variant='danger'
									onClick={() => handleRemovePlayer(player.id)}
									title={t('delete_player')}
									aria-label={`${t('delete_player')} ${name}`}
									className='size-9 px-0'
								>
									<Trash2 className='size-4' />
								</DsButton>
							</li>
						)
					})}
				</ul>
			)}
		</div>
	)
}

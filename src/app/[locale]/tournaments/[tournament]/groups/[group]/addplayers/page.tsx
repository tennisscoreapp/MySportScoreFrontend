'use client'
import { CyrillicText, DsButton } from '@/components/ds'
import { AddPlayersSkeleton } from '@/components/Skeletons/PageSkeletons'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useV2GroupEntryMutations } from '@/hooks/mutations/useV2Mutations'
import {
	useClubPlayersQuery,
	useV2GroupQuery,
} from '@/hooks/queries/useV2Queries'
import { Trash2, UserPlus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useState } from 'react'

export default function AddPlayers() {
	const t = useTranslations('AddPlayers')
	const tRoster = useTranslations('Roster')
	const tGlobal = useTranslations('Global')
	const locale = useLocale()
	const params = useParams<{ group: string; tournament: string }>()
	const groupId = params?.group ?? ''
	const tournamentId = params?.tournament ?? ''

	const { data: group, isLoading } = useV2GroupQuery(groupId)
	const [rosterSearch, setRosterSearch] = useState('')
	const { data: clubPlayers = [] } = useClubPlayersQuery(rosterSearch)
	const { addEntry, removeEntry } = useV2GroupEntryMutations(
		groupId,
		tournamentId
	)

	const [mode, setMode] = useState<'roster' | 'new'>('new')
	const [showAddForm, setShowAddForm] = useState(false)

	// Singles state
	const [selectedPlayerId, setSelectedPlayerId] = useState<string>('')
	const [firstName, setFirstName] = useState('')
	const [lastName, setLastName] = useState('')
	const [email, setEmail] = useState('')
	const [phone, setPhone] = useState('')

	// Pairs state
	const [p1Id, setP1Id] = useState<string>('')
	const [p2Id, setP2Id] = useState<string>('')
	const [p1First, setP1First] = useState('')
	const [p1Last, setP1Last] = useState('')
	const [p2First, setP2First] = useState('')
	const [p2Last, setP2Last] = useState('')
	const [formError, setFormError] = useState('')

	const isPairs = group?.participant_kind === 'pairs'
	const entries = group?.entries ?? []
	const existingPlayerIds = new Set(
		entries.map(e => e.player_id).filter((id): id is number => Boolean(id))
	)
	const availableRoster = clubPlayers.filter(
		p => isPairs || !existingPlayerIds.has(p.id)
	)

	const handleSubmitSingles = async (e: React.FormEvent) => {
		e.preventDefault()
		setFormError('')
		try {
			if (mode === 'roster') {
				const pid = Number(selectedPlayerId)
				if (!pid) {
					setFormError(tRoster('select_player'))
					return
				}
				await addEntry.mutateAsync({ player_id: pid })
				setSelectedPlayerId('')
			} else {
				if (!firstName.trim()) {
					setFormError(t('validation.first_player_required'))
					return
				}
				await addEntry.mutateAsync({
					first_name: firstName.trim(),
					last_name: lastName.trim(),
					email: email.trim() || undefined,
					phone: phone.trim() || undefined,
				})
				setFirstName('')
				setLastName('')
				setEmail('')
				setPhone('')
			}
			setShowAddForm(false)
		} catch {
			// mutation error shown above
		}
	}

	const handleSubmitPair = async (e: React.FormEvent) => {
		e.preventDefault()
		setFormError('')
		const id1 = Number(p1Id) || undefined
		const id2 = Number(p2Id) || undefined
		if (!id1 && !p1First.trim()) {
			setFormError(t('validation.first_player_required'))
			return
		}
		if (!id2 && !p2First.trim()) {
			setFormError(t('validation.first_player_required'))
			return
		}
		if (id1 && id2 && id1 === id2) {
			setFormError('Select two different players')
			return
		}
		try {
			await addEntry.mutateAsync({
				...(id1
					? { player1_id: id1 }
					: { player1_first: p1First.trim(), player1_last: p1Last.trim() }),
				...(id2
					? { player2_id: id2 }
					: { player2_first: p2First.trim(), player2_last: p2Last.trim() }),
			})
			setP1Id('')
			setP2Id('')
			setP1First('')
			setP1Last('')
			setP2First('')
			setP2Last('')
			setShowAddForm(false)
		} catch {
			// mutation error shown above
		}
	}

	const handleRemove = (entryId: number) => {
		if (confirm(t('confirm_delete'))) {
			removeEntry.mutate(entryId)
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

			{(addEntry.isError || removeEntry.isError || formError) && (
				<p
					role='alert'
					className='mb-4 rounded-[6px] border border-red-lead/30 bg-red-lead-wash px-4 py-3 text-[14px] text-red-lead'
				>
					{formError || t('save_failed')}
				</p>
			)}

			<div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
				<h1 className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] text-ink sm:text-[34px]'>
					{t('title')}{' '}
					<span className='ds-num font-semibold text-graphite'>
						({entries.length})
					</span>
				</h1>
				<DsButton
					variant={showAddForm ? 'default' : 'primary'}
					onClick={() => setShowAddForm(!showAddForm)}
				>
					{!showAddForm && <UserPlus className='size-4' />}
					{showAddForm
						? t('buttons.cancel')
						: isPairs
							? tRoster('add_pair')
							: t('buttons.add_player')}
				</DsButton>
			</div>

			{showAddForm && !isPairs && (
				<div className='mb-6 rounded-[10px] border border-rule bg-wash p-5'>
					<div className='mb-4 flex flex-wrap gap-2'>
						<DsButton
							variant={mode === 'roster' ? 'primary' : 'default'}
							onClick={() => setMode('roster')}
						>
							{tRoster('pick_existing')}
						</DsButton>
						<DsButton
							variant={mode === 'new' ? 'primary' : 'default'}
							onClick={() => setMode('new')}
						>
							{tRoster('create_new')}
						</DsButton>
					</div>

					<form onSubmit={handleSubmitSingles} className='space-y-4'>
						{mode === 'roster' ? (
							<div className='space-y-3'>
								<Input
									type='search'
									value={rosterSearch}
									onChange={e => setRosterSearch(e.target.value)}
									placeholder={tRoster('search_placeholder')}
									className='bg-paper'
								/>
								<select
									aria-label={tRoster('select_player')}
									value={selectedPlayerId}
									onChange={e => setSelectedPlayerId(e.target.value)}
									className='h-11 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[15px] text-ink sm:h-10'
								>
									<option value=''>{tRoster('select_player')}</option>
									{availableRoster.map(p => (
										<option key={p.id} value={p.id}>
											{`${p.first_name} ${p.last_name}`.trim()}
										</option>
									))}
								</select>
							</div>
						) : (
							<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
								<div className='space-y-1.5'>
									<Label htmlFor='first_player' className='text-[14px] font-semibold'>
										{t('form.first_player')} *
									</Label>
									<Input
										id='first_player'
										value={firstName}
										onChange={e => setFirstName(e.target.value)}
										className='bg-paper'
									/>
								</div>
								<div className='space-y-1.5'>
									<Label htmlFor='last_player' className='text-[14px] font-semibold'>
										{tRoster('last_name')}
									</Label>
									<Input
										id='last_player'
										value={lastName}
										onChange={e => setLastName(e.target.value)}
										className='bg-paper'
									/>
								</div>
								<div className='space-y-1.5'>
									<Label htmlFor='email' className='text-[14px] font-semibold'>
										{t('form.email')}
									</Label>
									<Input
										id='email'
										type='email'
										value={email}
										onChange={e => setEmail(e.target.value)}
										className='bg-paper'
									/>
								</div>
								<div className='space-y-1.5'>
									<Label htmlFor='phone' className='text-[14px] font-semibold'>
										{t('form.phone')}
									</Label>
									<Input
										id='phone'
										type='tel'
										placeholder='+373 XXX XXX XXX'
										value={phone}
										onChange={e => setPhone(e.target.value)}
										className='bg-paper'
									/>
								</div>
							</div>
						)}

						<div className='pt-1'>
							<DsButton
								type='submit'
								variant='primary'
								disabled={addEntry.isPending}
							>
								{addEntry.isPending ? tGlobal('loading') : t('buttons.add')}
							</DsButton>
						</div>
					</form>
				</div>
			)}

			{showAddForm && isPairs && (
				<div className='mb-6 rounded-[10px] border border-rule bg-wash p-5'>
					<h2 className='ds-cond mb-4 text-[20px] font-bold text-ink'>
						{tRoster('pair_title')}
					</h2>
					<form onSubmit={handleSubmitPair} className='space-y-4'>
						<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
							<div className='space-y-2 rounded-[6px] border border-rule bg-paper p-3'>
								<p className='text-[14px] font-semibold text-ink'>
									{tRoster('player1')}
								</p>
								<select
									aria-label={tRoster('player1')}
									value={p1Id}
									onChange={e => setP1Id(e.target.value)}
									className='h-10 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[14px] text-ink'
								>
									<option value=''>{tRoster('or_new_name')}</option>
									{clubPlayers.map(p => (
										<option key={p.id} value={p.id}>
											{`${p.first_name} ${p.last_name}`.trim()}
										</option>
									))}
								</select>
								{!p1Id && (
									<div className='grid grid-cols-2 gap-2'>
										<Input
											placeholder={tRoster('first_name')}
											value={p1First}
											onChange={e => setP1First(e.target.value)}
										/>
										<Input
											placeholder={tRoster('last_name')}
											value={p1Last}
											onChange={e => setP1Last(e.target.value)}
										/>
									</div>
								)}
							</div>

							<div className='space-y-2 rounded-[6px] border border-rule bg-paper p-3'>
								<p className='text-[14px] font-semibold text-ink'>
									{tRoster('player2')}
								</p>
								<select
									aria-label={tRoster('player2')}
									value={p2Id}
									onChange={e => setP2Id(e.target.value)}
									className='h-10 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[14px] text-ink'
								>
									<option value=''>{tRoster('or_new_name')}</option>
									{clubPlayers.map(p => (
										<option key={p.id} value={p.id}>
											{`${p.first_name} ${p.last_name}`.trim()}
										</option>
									))}
								</select>
								{!p2Id && (
									<div className='grid grid-cols-2 gap-2'>
										<Input
											placeholder={tRoster('first_name')}
											value={p2First}
											onChange={e => setP2First(e.target.value)}
										/>
										<Input
											placeholder={tRoster('last_name')}
											value={p2Last}
											onChange={e => setP2Last(e.target.value)}
										/>
									</div>
								)}
							</div>
						</div>

						<DsButton
							type='submit'
							variant='primary'
							disabled={addEntry.isPending}
						>
							{addEntry.isPending ? tGlobal('loading') : tRoster('add_pair')}
						</DsButton>
					</form>
				</div>
			)}

			{entries.length === 0 ? (
				<p className='border-y border-rule py-8 text-[15px] text-graphite'>
					{t('no_players')}
				</p>
			) : (
				<ul className='divide-y divide-rule border-y border-rule'>
					{entries.map((entry, idx) => (
						<li
							key={entry.id}
							className='flex items-center justify-between gap-4 py-3'
						>
							<div className='flex min-w-0 items-center gap-3'>
								<span className='ds-cond ds-num w-6 text-center text-[14px] text-graphite'>
									{idx + 1}
								</span>
								<div className='min-w-0'>
									<div className='truncate font-semibold text-ink'>
										<CyrillicText
											text={entry.display_name}
											pageLocale={locale}
										/>
									</div>
									{(entry.email || entry.phone) && (
										<div className='truncate text-[13px] text-graphite'>
											{[entry.email, entry.phone].filter(Boolean).join(' · ')}
										</div>
									)}
								</div>
							</div>
							<DsButton
								variant='danger'
								onClick={() => handleRemove(entry.id)}
								title={t('delete_player')}
								aria-label={`${t('delete_player')} ${entry.display_name}`}
								className='size-9 px-0'
							>
								<Trash2 className='size-4' />
							</DsButton>
						</li>
					))}
				</ul>
			)}
		</div>
	)
}

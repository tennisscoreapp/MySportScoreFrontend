'use client'
import { CyrillicText, DsButton, DsTabs } from '@/components/ds'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Navbar from '@/components/ui/Navbar'
import { Skeleton } from '@/components/ui/skeleton'
import { useClubPlayerMutations } from '@/hooks/mutations/useV2Mutations'
import { useClubPlayersQuery } from '@/hooks/queries/useV2Queries'
import { ClubPlayer } from '@/lib/api/types'
import { findSamePlayer, searchPlayers } from '@/lib/players/names'
import { isAxiosError } from 'axios'
import { Archive, ArchiveRestore, Pencil, UserPlus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { FormEvent, useState } from 'react'

type View = 'active' | 'archived'

function apiMessage(error: unknown): string {
	if (isAxiosError(error)) {
		const data = error.response?.data as { message?: string } | undefined
		return data?.message ?? ''
	}
	return ''
}

export default function PlayersPage() {
	const t = useTranslations('Players')
	const locale = useLocale()
	const { data: players = [], isLoading } = useClubPlayersQuery(true)
	const { createPlayer } = useClubPlayerMutations()
	const [view, setView] = useState<View>('active')
	const [query, setQuery] = useState('')
	const [editingId, setEditingId] = useState<number | null>(null)

	const active = players.filter(p => !p.archived)
	const archived = players.filter(p => p.archived)
	const shown = searchPlayers(view === 'active' ? active : archived, query)
	const typed = query.trim().replace(/\s+/g, ' ')
	// An archived namesake is restored by the API instead of being duplicated.
	const canAdd = view === 'active' && typed !== '' && !findSamePlayer(active, typed)

	const add = async (e: FormEvent) => {
		e.preventDefault()
		if (!canAdd) return
		try {
			await createPlayer.mutateAsync(typed)
			setQuery('')
		} catch {
			// shown below
		}
	}

	return (
		<div className='min-h-screen bg-paper text-ink'>
			<Navbar />
			<main className='mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8'>
				<h1 className='ds-cond mb-5 text-[28px] font-extrabold leading-[1.1] text-ink sm:text-[34px]'>
					{t('title')}
				</h1>

				<form onSubmit={add} className='mb-4 flex gap-2'>
					<Input
						type='search'
						value={query}
						onChange={e => setQuery(e.target.value)}
						placeholder={t('search')}
						aria-label={t('search')}
						className='h-12 bg-paper text-[16px]'
					/>
					{canAdd && (
						<DsButton
							type='submit'
							variant='primary'
							className='h-12 sm:h-12'
							disabled={createPlayer.isPending}
						>
							<UserPlus className='size-4' />
							{t('add')}
						</DsButton>
					)}
				</form>
				{createPlayer.isError && (
					<p role='alert' className='mb-4 text-[14px] text-red-lead'>
						{t('add_failed')}
					</p>
				)}

				<DsTabs<View>
					ariaLabel={t('title')}
					value={view}
					onChange={v => {
						setView(v)
						setEditingId(null)
					}}
					items={[
						{ value: 'active', label: t('tab_active'), count: active.length },
						{ value: 'archived', label: t('tab_archived'), count: archived.length },
					]}
				/>

				{isLoading ? (
					<div className='space-y-3 py-4'>
						{Array.from({ length: 6 }, (_, i) => (
							<Skeleton key={i} className='h-10 w-full' />
						))}
					</div>
				) : shown.length === 0 ? (
					<p className='py-8 text-[15px] text-graphite'>
						{query.trim()
							? t('no_matches')
							: view === 'active'
								? t('empty')
								: t('empty_archive')}
					</p>
				) : (
					<ul className='divide-y divide-rule border-b border-rule'>
						{shown.map(player =>
							editingId === player.id ? (
								<EditRow
									key={player.id}
									player={player}
									onDone={() => setEditingId(null)}
								/>
							) : (
								<PlayerRow
									key={player.id}
									player={player}
									locale={locale}
									onEdit={() => setEditingId(player.id)}
								/>
							)
						)}
					</ul>
				)}
			</main>
		</div>
	)
}

function PlayerRow({
	player,
	locale,
	onEdit,
}: {
	player: ClubPlayer
	locale: string
	onEdit: () => void
}) {
	const t = useTranslations('Players')
	const { updatePlayer } = useClubPlayerMutations()
	const contact = [player.phone, player.email].filter(Boolean).join(', ')

	return (
		<li className='flex items-center gap-3 py-2.5'>
			<div className='min-w-0 flex-1'>
				<div className='truncate text-[16px] font-semibold text-ink'>
					<CyrillicText text={player.name} pageLocale={locale} />
				</div>
				{contact && (
					<div className='truncate text-[14px] text-graphite'>{contact}</div>
				)}
			</div>
			{player.tournaments > 0 && (
				<span className='ds-num shrink-0 text-[14px] text-graphite'>
					{t('tournaments', { count: player.tournaments })}
				</span>
			)}
			<div className='flex shrink-0'>
				<DsButton variant='icon' aria-label={`${t('edit')} ${player.name}`} title={t('edit')} onClick={onEdit}>
					<Pencil className='size-4' />
				</DsButton>
				<DsButton
					variant='icon'
					aria-label={`${player.archived ? t('restore') : t('archive')} ${player.name}`}
					title={player.archived ? t('restore') : t('archive')}
					disabled={updatePlayer.isPending}
					onClick={() => updatePlayer.mutate({ id: player.id, archived: !player.archived })}
				>
					{player.archived ? (
						<ArchiveRestore className='size-4' />
					) : (
						<Archive className='size-4' />
					)}
				</DsButton>
			</div>
		</li>
	)
}

function EditRow({ player, onDone }: { player: ClubPlayer; onDone: () => void }) {
	const t = useTranslations('Players')
	const { updatePlayer } = useClubPlayerMutations()
	const [name, setName] = useState(player.name)
	const [phone, setPhone] = useState(player.phone ?? '')
	const [email, setEmail] = useState(player.email ?? '')
	const [error, setError] = useState('')

	const save = async (e: FormEvent) => {
		e.preventDefault()
		setError('')
		if (!name.trim()) {
			setError(t('name_required'))
			return
		}
		try {
			await updatePlayer.mutateAsync({ id: player.id, name, phone, email })
			onDone()
		} catch (err) {
			setError(
				apiMessage(err).includes('already has this name')
					? t('name_taken')
					: t('save_failed')
			)
		}
	}

	const field = (id: string, label: string, value: string, set: (v: string) => void, type = 'text') => (
		<div className='space-y-1.5'>
			<Label htmlFor={id} className='text-[14px] font-semibold'>
				{label}
			</Label>
			<Input id={id} type={type} value={value} onChange={e => set(e.target.value)} className='bg-paper' />
		</div>
	)

	return (
		<li className='py-4'>
			<form onSubmit={save} className='space-y-3 rounded-[10px] border border-rule bg-wash p-4'>
				{field(`name-${player.id}`, t('name'), name, setName)}
				<div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
					{field(`phone-${player.id}`, t('phone'), phone, setPhone, 'tel')}
					{field(`email-${player.id}`, t('email'), email, setEmail, 'email')}
				</div>
				{error && (
					<p role='alert' className='text-[14px] text-red-lead'>
						{error}
					</p>
				)}
				<div className='flex gap-2'>
					<DsButton type='submit' variant='primary' disabled={updatePlayer.isPending}>
						{t('save')}
					</DsButton>
					<DsButton onClick={onDone}>{t('cancel')}</DsButton>
				</div>
			</form>
		</li>
	)
}

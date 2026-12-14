'use client'
import { PlayerChoice, PlayerPicker } from '@/components/AddPlayer/PlayerPicker'
import { CyrillicText, DsButton } from '@/components/ds'
import { AddPlayersSkeleton } from '@/components/Skeletons/PageSkeletons'
import { useV2GroupEntryMutations } from '@/hooks/mutations/useV2Mutations'
import {
	useClubPlayersQuery,
	useV2GroupQuery,
} from '@/hooks/queries/useV2Queries'
import { V2AddEntryPayload } from '@/service/v2.service'
import { Trash2, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useState } from 'react'

function choicePayload(choice: PlayerChoice, slot: '' | '1' | '2'): V2AddEntryPayload {
	if (choice.id) {
		return { [slot ? `player${slot}_id` : 'player_id']: choice.id }
	}
	return { [slot ? `player${slot}_first` : 'first_name']: choice.name }
}

export default function AddPlayers() {
	const t = useTranslations('AddPlayers')
	const tRoster = useTranslations('Roster')
	const tGlobal = useTranslations('Global')
	const locale = useLocale()
	const params = useParams<{ group: string; tournament: string }>()
	const groupId = params?.group ?? ''
	const tournamentId = params?.tournament ?? ''

	const { data: group, isLoading } = useV2GroupQuery(groupId)
	const { data: clubPlayers = [] } = useClubPlayersQuery()
	const { addEntry, removeEntry } = useV2GroupEntryMutations(
		groupId,
		tournamentId
	)

	const [pair, setPair] = useState<[PlayerChoice | null, PlayerChoice | null]>([
		null,
		null,
	])

	const isPairs = group?.participant_kind === 'pairs'
	const entries = group?.entries ?? []
	const takenIds = new Set(
		entries.map(e => e.player_id).filter((id): id is number => Boolean(id))
	)

	// The field stays enabled so focus stays in it for the next name.
	const addSingle = (choice: PlayerChoice) => {
		if (addEntry.isPending) return
		addEntry.mutate(choicePayload(choice, ''))
	}

	const setPairSlot = (slot: 0 | 1, choice: PlayerChoice | null) => {
		setPair(current => {
			const next: typeof current = [...current]
			next[slot] = choice
			return next
		})
	}

	const [p1, p2] = pair
	const samePair =
		p1 && p2 && (p1.id ? p1.id === p2.id : !p2.id && p1.name === p2.name)

	const addPair = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!p1 || !p2 || samePair) return
		try {
			await addEntry.mutateAsync({
				...choicePayload(p1, '1'),
				...choicePayload(p2, '2'),
			})
			setPair([null, null])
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

			<h1 className='ds-cond mb-5 text-[28px] font-extrabold leading-[1.1] text-ink sm:text-[34px]'>
				{t('title')}{' '}
				<span className='ds-num font-semibold text-graphite'>
					({entries.length})
				</span>
			</h1>

			{(addEntry.isError || removeEntry.isError) && (
				<p
					role='alert'
					className='mb-4 rounded-[6px] border border-red-lead/30 bg-red-lead-wash px-4 py-3 text-[14px] text-red-lead'
				>
					{t('save_failed')}
				</p>
			)}

			{isPairs ? (
				<form onSubmit={addPair} className='mb-6 space-y-3'>
					<div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
						{([0, 1] as const).map(slot => {
							const chosen = pair[slot]
							const label = tRoster(slot === 0 ? 'player1' : 'player2')
							return chosen ? (
								<div
									key={slot}
									className='flex h-12 items-center justify-between gap-2 rounded-[6px] border border-cobalt bg-cobalt-wash pl-3.5 pr-1 text-[16px] font-semibold text-ink'
								>
									<span className='truncate'>
										<CyrillicText text={chosen.name} pageLocale={locale} />
										{!chosen.id && (
											<span className='ml-2 text-[13px] font-normal text-cobalt'>
												{tRoster('new_badge')}
											</span>
										)}
									</span>
									<DsButton
										variant='icon'
										aria-label={`${tRoster('change')} ${label}`}
										onClick={() => setPairSlot(slot, null)}
									>
										<X className='size-4' />
									</DsButton>
								</div>
							) : (
								<PlayerPicker
									key={slot}
									label={label}
									players={clubPlayers}
									takenIds={
										pair[1 - slot]?.id
											? new Set([pair[1 - slot]!.id as number])
											: undefined
									}
									onPick={choice => setPairSlot(slot, choice)}
								/>
							)
						})}
					</div>
					<DsButton
						type='submit'
						variant='primary'
						disabled={!p1 || !p2 || Boolean(samePair) || addEntry.isPending}
					>
						{addEntry.isPending ? tGlobal('loading') : tRoster('add_pair')}
					</DsButton>
				</form>
			) : (
				<div className='mb-6'>
					<PlayerPicker
						label={tRoster('player_name')}
						players={clubPlayers}
						takenIds={takenIds}
						onPick={addSingle}
						autoFocus
					/>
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

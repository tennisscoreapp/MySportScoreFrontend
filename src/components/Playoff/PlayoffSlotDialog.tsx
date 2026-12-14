'use client'
import { DsButton } from '@/components/ds'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
	SlotSource,
	SlotSourceKind,
	V2Entry,
	V2Match,
	V2PlayoffGroupRef,
} from '@/lib/api/types'
import { isAxiosError } from 'axios'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

function SlotEditorField({
	label,
	value,
	onChange,
	groups,
	matches,
	entries,
	excludeMatchId,
}: {
	label: string
	value: SlotSource
	onChange: (src: SlotSource) => void
	groups: V2PlayoffGroupRef[]
	matches: V2Match[]
	entries: V2Entry[]
	excludeMatchId?: number
}) {
	const t = useTranslations('Playoff')
	const candidateMatches = matches.filter(m => m.id !== excludeMatchId)

	const handleKindChange = (kind: SlotSourceKind) => {
		switch (kind) {
			case 'bye':
				onChange({ kind: 'bye' })
				break
			case 'group_place':
				onChange({
					kind: 'group_place',
					group_id: groups[0]?.id,
					place: 1,
				})
				break
			case 'match_winner':
			case 'match_loser':
				onChange({
					kind,
					match_id: value.match_id || candidateMatches[0]?.id,
				})
				break
			case 'entry':
				onChange({
					kind: 'entry',
					entry_id: entries[0]?.id,
				})
				break
		}
	}

	return (
		<div className='space-y-2 rounded-[6px] border border-rule bg-wash p-3'>
			<p className='text-[14px] font-semibold text-ink'>{label}</p>
			<select
				value={value.kind}
				onChange={e => handleKindChange(e.target.value as SlotSourceKind)}
				className='h-10 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[14px] text-ink'
			>
				<option value='group_place'>{t('kind_group_place')}</option>
				<option value='match_winner'>{t('kind_match_winner')}</option>
				<option value='match_loser'>{t('kind_match_loser')}</option>
				<option value='entry'>{t('kind_entry')}</option>
				<option value='bye'>{t('kind_bye')}</option>
			</select>

			{value.kind === 'group_place' && (
				<div className='grid grid-cols-3 gap-2'>
					<select
						value={value.group_id ?? ''}
						onChange={e =>
							onChange({ ...value, group_id: Number(e.target.value) })
						}
						className='col-span-2 h-10 rounded-[6px] border border-[#c5c9d5] bg-paper px-2.5 text-[14px]'
					>
						{groups.map(g => (
							<option key={g.id} value={g.id}>
								{g.name}
							</option>
						))}
					</select>
					<Input
						type='number'
						min={1}
						value={value.place ?? 1}
						onChange={e =>
							onChange({ ...value, place: Math.max(1, Number(e.target.value)) })
						}
						className='bg-paper text-center'
						aria-label={t('place_number')}
					/>
				</div>
			)}

			{(value.kind === 'match_winner' || value.kind === 'match_loser') && (
				<select
					value={value.match_id ?? ''}
					onChange={e =>
						onChange({ ...value, match_id: Number(e.target.value) })
					}
					className='h-10 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-2.5 text-[14px]'
				>
					<option value=''>{t('select_match')}</option>
					{candidateMatches.map(m => (
						<option key={m.id} value={m.id}>
							R{m.round ?? '?'}·#{m.slot ?? '?'} (
							{m.sides[0]?.display_name || m.sides[0]?.source_label || '—'} vs{' '}
							{m.sides[1]?.display_name || m.sides[1]?.source_label || '—'})
						</option>
					))}
				</select>
			)}

			{value.kind === 'entry' && (
				<select
					value={value.entry_id ?? ''}
					onChange={e =>
						onChange({ ...value, entry_id: Number(e.target.value) })
					}
					className='h-10 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-2.5 text-[14px]'
				>
					<option value=''>{t('select_entry')}</option>
					{entries.map(en => (
						<option key={en.id} value={en.id}>
							{en.display_name}
						</option>
					))}
				</select>
			)}
		</div>
	)
}

export default function PlayoffSlotDialog({
	open,
	onOpenChange,
	mode,
	match,
	groups,
	matches,
	entries,
	saving,
	onSaveSlots,
	onAddMatch,
}: {
	open: boolean
	onOpenChange: (open: boolean) => void
	mode: 'edit' | 'add'
	match: V2Match | null
	groups: V2PlayoffGroupRef[]
	matches: V2Match[]
	entries: V2Entry[]
	saving: boolean
	onSaveSlots: (
		matchId: number,
		side1: SlotSource,
		side2: SlotSource
	) => Promise<unknown>
	onAddMatch: (payload: {
		places?: number[]
		side1: SlotSource
		side2: SlotSource
	}) => Promise<unknown>
}) {
	const t = useTranslations('Playoff')
	const [side1, setSide1] = useState<SlotSource>({ kind: 'bye' })
	const [side2, setSide2] = useState<SlotSource>({ kind: 'bye' })
	const [placesText, setPlacesText] = useState('')
	const [error, setError] = useState('')

	useEffect(() => {
		if (!open) return
		if (mode === 'edit' && match) {
			setSide1(match.sides[0]?.source ?? { kind: 'bye' })
			setSide2(match.sides[1]?.source ?? { kind: 'bye' })
		} else {
			const hasFinal = matches.some(m => m.places?.[0] === 1)
			const hasThird = matches.some(m => m.places?.[0] === 3)
			// Find candidate feeder matches (the two matches from the highest round with >=2 matches).
			const byRound = new Map<number, V2Match[]>()
			for (const m of matches) {
				if (m.places?.[0] && m.places[0] >= 3) continue
				const r = m.round ?? 1
				const list = byRound.get(r) ?? []
				list.push(m)
				byRound.set(r, list)
			}
			let feeders: V2Match[] = matches
			let bestRound = 0
			for (const [r, list] of byRound.entries()) {
				if (list.length >= 2 && r >= bestRound) {
					bestRound = r
					feeders = list
				}
			}
			const defaultKind: SlotSourceKind = !hasFinal
				? 'match_winner'
				: 'match_loser'
			setSide1(
				feeders[0]
					? { kind: defaultKind, match_id: feeders[0].id }
					: { kind: 'bye' }
			)
			setSide2(
				feeders[1]
					? { kind: defaultKind, match_id: feeders[1].id }
					: { kind: 'bye' }
			)
			setPlacesText(!hasFinal ? '1, 2' : !hasThird ? '3, 4' : '5, 6')
		}
		setError('')
	}, [open, mode, match, matches])

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		setError('')
		try {
			if (mode === 'edit' && match) {
				await onSaveSlots(match.id, side1, side2)
			} else {
				const places = placesText
					.split(/[,\s-]+/)
					.map(x => Number(x.trim()))
					.filter(n => Number.isInteger(n) && n > 0)
				await onAddMatch({
					places: places.length > 0 ? places : undefined,
					side1,
					side2,
				})
			}
			onOpenChange(false)
		} catch (cause) {
			const msg = isAxiosError(cause)
				? cause.response?.data?.message
				: undefined
			setError(typeof msg === 'string' ? msg : 'Invalid bracket configuration')
		}
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className='sm:max-w-lg'>
				<DialogHeader>
					<DialogTitle className='ds-cond text-[21px] font-extrabold'>
						{mode === 'edit' ? t('slot_source_title') : t('add_match_title')}
					</DialogTitle>
				</DialogHeader>
				<form onSubmit={handleSubmit} className='space-y-4'>
					{error && (
						<p
							role='alert'
							className='rounded-[6px] border border-red-lead/30 bg-red-lead-wash p-3 text-[13px] font-semibold text-red-lead'
						>
							{error}
						</p>
					)}

					<SlotEditorField
						label={t('slot_1')}
						value={side1}
						onChange={setSide1}
						groups={groups}
						matches={matches}
						entries={entries}
						excludeMatchId={mode === 'edit' ? match?.id : undefined}
					/>
					<SlotEditorField
						label={t('slot_2')}
						value={side2}
						onChange={setSide2}
						groups={groups}
						matches={matches}
						entries={entries}
						excludeMatchId={mode === 'edit' ? match?.id : undefined}
					/>

					{mode === 'add' && (
						<div className='space-y-1.5'>
							<Label htmlFor='places-input' className='text-[14px] font-semibold'>
								{t('places_label')}
							</Label>
							<Input
								id='places-input'
								value={placesText}
								onChange={e => setPlacesText(e.target.value)}
								placeholder='5, 6'
							/>
						</div>
					)}

					<div className='flex justify-end gap-2 border-t border-rule pt-3'>
						<DsButton onClick={() => onOpenChange(false)}>Cancel</DsButton>
						<DsButton type='submit' variant='primary' disabled={saving}>
							{mode === 'edit' ? t('save_slots') : t('add_match')}
						</DsButton>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	)
}

'use client'
import { DsButton } from '@/components/ds'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useV2PlayoffMutations } from '@/hooks/mutations/useV2Mutations'
import { V2Category } from '@/lib/api/types'
import { isAxiosError } from 'axios'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function CreatePlayoffDialog({
	open,
	onOpenChange,
	tournamentId,
	category,
}: {
	open: boolean
	onOpenChange: (open: boolean) => void
	tournamentId: string
	category: V2Category | null
}) {
	const t = useTranslations('Playoff')
	const router = useRouter()
	const { createPlayoff } = useV2PlayoffMutations(undefined, tournamentId)

	const groups = category?.groups ?? []
	const hasTwoGroups = groups.length >= 2

	const [name, setName] = useState('')
	const [size, setSize] = useState<4 | 8 | 16 | 32>(8)
	const [seeding, setSeeding] = useState<'single_group' | 'two_groups_cross'>(
		'single_group'
	)
	const [groupA, setGroupA] = useState<number>(0)
	const [groupB, setGroupB] = useState<number>(0)
	const [thirdPlace, setThirdPlace] = useState(true)
	const [error, setError] = useState('')

	useEffect(() => {
		if (!category) return
		setName(`${category.name} — ${t('title')}`)
		const gs = category.groups
		if (gs.length >= 2) {
			setSeeding('two_groups_cross')
			setGroupA(gs[0].id)
			setGroupB(gs[1].id)
			const total = gs[0].entry_count + gs[1].entry_count
			setSize(total > 8 ? 16 : total > 4 ? 8 : 4)
		} else if (gs.length === 1) {
			setSeeding('single_group')
			setGroupA(gs[0].id)
			setGroupB(0)
			const n = gs[0].entry_count
			setSize(n > 8 ? 16 : n > 4 ? 8 : 4)
		}
		setError('')
	}, [category, t])

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!category) return
		setError('')
		const groupIds =
			seeding === 'two_groups_cross' ? [groupA, groupB] : [groupA]
		try {
			const created = await createPlayoff.mutateAsync({
				categoryId: category.id,
				payload: {
					name: name.trim() || undefined,
					size,
					seeding,
					group_ids: groupIds,
					third_place: thirdPlace,
				},
			})
			onOpenChange(false)
			router.push(`/tournaments/${tournamentId}/playoffs/${created.id}`)
		} catch (cause) {
			const msg = isAxiosError(cause)
				? cause.response?.data?.message
				: undefined
			setError(typeof msg === 'string' ? msg : 'Could not create playoff')
		}
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className='sm:max-w-lg'>
				<DialogHeader>
					<DialogTitle className='ds-cond text-[22px] font-extrabold'>
						{t('create_title')}
					</DialogTitle>
					<DialogDescription>{t('create_description')}</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit} className='space-y-4'>
					<div className='space-y-1.5'>
						<Label htmlFor='po-name' className='text-[14px] font-semibold'>
							{t('name_label')}
						</Label>
						<Input
							id='po-name'
							value={name}
							onChange={e => setName(e.target.value)}
						/>
					</div>

					<div className='space-y-1.5'>
						<Label className='text-[14px] font-semibold'>
							{t('size_label')}
						</Label>
						<div className='grid grid-cols-4 gap-2'>
							{([4, 8, 16, 32] as const).map(n => (
								<button
									key={n}
									type='button'
									onClick={() => setSize(n)}
									className={`ds-cond ds-num rounded-[6px] border py-2 text-[15px] font-bold transition-colors ${
										size === n
											? 'border-cobalt bg-cobalt-wash text-cobalt'
											: 'border-rule bg-paper text-ink hover:bg-wash'
									}`}
								>
									{t('slots', { count: n })}
								</button>
							))}
						</div>
					</div>

					<div className='space-y-1.5'>
						<Label htmlFor='po-seeding' className='text-[14px] font-semibold'>
							{t('seeding_label')}
						</Label>
						<select
							id='po-seeding'
							value={seeding}
							onChange={e =>
								setSeeding(
									e.target.value as 'single_group' | 'two_groups_cross'
								)
							}
							className='h-10 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[14px] text-ink'
						>
							<option value='single_group'>{t('seeding_single')}</option>
							{hasTwoGroups && (
								<option value='two_groups_cross'>{t('seeding_cross')}</option>
							)}
						</select>
					</div>

					{seeding === 'single_group' ? (
						<div className='space-y-1.5'>
							<Label htmlFor='po-g1' className='text-[14px] font-semibold'>
								{t('source_group')}
							</Label>
							<select
								id='po-g1'
								value={groupA}
								onChange={e => setGroupA(Number(e.target.value))}
								className='h-10 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[14px] text-ink'
							>
								{groups.map(g => (
									<option key={g.id} value={g.id}>
										{g.name} ({g.entry_count})
									</option>
								))}
							</select>
						</div>
					) : (
						<div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
							<div className='space-y-1.5'>
								<Label htmlFor='po-ga' className='text-[14px] font-semibold'>
									{t('group_a')}
								</Label>
								<select
									id='po-ga'
									value={groupA}
									onChange={e => setGroupA(Number(e.target.value))}
									className='h-10 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[14px] text-ink'
								>
									{groups.map(g => (
										<option key={g.id} value={g.id}>
											{g.name} ({g.entry_count})
										</option>
									))}
								</select>
							</div>
							<div className='space-y-1.5'>
								<Label htmlFor='po-gb' className='text-[14px] font-semibold'>
									{t('group_b')}
								</Label>
								<select
									id='po-gb'
									value={groupB}
									onChange={e => setGroupB(Number(e.target.value))}
									className='h-10 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[14px] text-ink'
								>
									{groups.map(g => (
										<option key={g.id} value={g.id}>
											{g.name} ({g.entry_count})
										</option>
									))}
								</select>
							</div>
						</div>
					)}

					<label className='inline-flex cursor-pointer items-center gap-2 text-[14px] font-semibold text-ink'>
						<input
							type='checkbox'
							className='size-4 accent-cobalt'
							checked={thirdPlace}
							onChange={e => setThirdPlace(e.target.checked)}
						/>
						{t('third_place')}
					</label>

					{error && (
						<p role='alert' className='text-[13px] text-red-lead'>
							{error}
						</p>
					)}

					<div className='flex justify-end gap-2 border-t border-rule pt-4'>
						<DsButton onClick={() => onOpenChange(false)}>
							Cancel
						</DsButton>
						<DsButton
							type='submit'
							variant='primary'
							disabled={createPlayoff.isPending || !groupA}
						>
							{t('create_submit')}
						</DsButton>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	)
}

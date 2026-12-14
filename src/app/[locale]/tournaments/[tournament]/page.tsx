'use client'
import { CyrillicText, DsButton, SportIcon } from '@/components/ds'
import CreatePlayoffDialog from '@/components/Playoff/CreatePlayoffDialog'
import CopyLinkButton from '@/components/Public/CopyLinkButton'
import { TournamentSkeleton } from '@/components/Skeletons/PageSkeletons'
import DriveSettingsForm from '@/components/Tournament/DriveSettingsForm'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useDeleteGroupMutation } from '@/hooks/mutations/useDeleteGroupMutation'
import { useV2CategoryMutations } from '@/hooks/mutations/useV2Mutations'
import { useV2TournamentDetailQuery } from '@/hooks/queries/useV2Queries'
import { formatTranslationKey } from '@/lib/api/sports'
import { V2Category, V2GroupCard } from '@/lib/api/types'
import { formatDateDDMMYYYY } from '@/utils/dateutils/dateFormats'
import { publicPath } from '@/utils/publicLinks'
import { GitMerge, Plus, Settings, Trash2, Trophy } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useState } from 'react'

export default function SingleTournamentPage() {
	const t = useTranslations('TournamentGroups')
	const tCat = useTranslations('Categories')
	const tSports = useTranslations('Sports')
	const tGlobal = useTranslations('Global')
	const locale = useLocale()
	const params = useParams<{ tournament: string }>()
	const tournament = params?.tournament ?? ''

	const { data, isLoading, isError } = useV2TournamentDetailQuery(tournament)
	const deleteGroupMutation = useDeleteGroupMutation()
	const { mergeGroups } = useV2CategoryMutations(tournament)

	const [playoffCategory, setPlayoffCategory] = useState<V2Category | null>(
		null
	)
	const [mergeOpen, setMergeOpen] = useState(false)
	const [mergeName, setMergeName] = useState('')
	const [mergeSelected, setMergeSelected] = useState<number[]>([])

	const handleDeleteGroup = (groupId: number) => {
		if (confirm(t('delete_group_confirmation'))) {
			deleteGroupMutation.mutate(String(groupId))
		}
	}

	const toggleMergeGroup = (id: number) => {
		setMergeSelected(prev =>
			prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
		)
	}

	const handleMergeSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!mergeName.trim() || mergeSelected.length === 0) return
		await mergeGroups.mutateAsync({
			name: mergeName.trim(),
			groupIds: mergeSelected,
		})
		setMergeOpen(false)
		setMergeName('')
		setMergeSelected([])
	}

	if (isLoading) return <TournamentSkeleton />
	if (isError || !data) {
		return (
			<div className='mx-auto max-w-[1280px] px-4 py-8 sm:px-6'>
				{t('error_loading')}
			</div>
		)
	}

	const info = data.tournament
	const categories = data.categories
	const allPoolGroups: V2GroupCard[] = categories.flatMap(c => c.groups)
	const hasPublic = categories.some(
		c => c.groups.some(g => g.is_public) || Boolean(c.playoff?.is_public)
	)
	const start = info.start_date ? formatDateDDMMYYYY(info.start_date) : ''
	const end = info.end_date ? formatDateDDMMYYYY(info.end_date) : ''
	const dateLabel = start
		? end
			? `${start} – ${end}`
			: start
		: String(info.year)
	const subtitleParts = [
		dateLabel,
		tSports(`names.${info.sport}`).toLowerCase(),
		tSports(`formats.${formatTranslationKey(info.format)}`).toLowerCase(),
		...(info.participant_kind === 'pairs'
			? [tSports('pairs').toLowerCase()]
			: []),
	]

	return (
		<div className='mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8'>
			<nav
				aria-label='Breadcrumb'
				className='mb-3 flex items-center gap-2 text-[14px] text-graphite'
			>
				<Link href='/tournaments' className='hover:text-ink'>
					<span aria-hidden className='mr-1 sm:hidden'>
						‹
					</span>
					{tGlobal('navbar.tournaments')}
				</Link>
				<span aria-hidden className='hidden sm:inline'>
					/
				</span>
				<span className='hidden font-semibold text-ink sm:inline'>
					<CyrillicText text={info.name} pageLocale={locale} />
				</span>
			</nav>

			<div className='mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
				<div>
					<div className='flex items-center gap-2.5'>
						<SportIcon sport={info.sport} className='size-6 text-graphite' />
						<h1 className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]'>
							<CyrillicText text={info.name} pageLocale={locale} />
						</h1>
					</div>
					<p className='ds-num mt-1.5 text-[15px] text-graphite'>
						{subtitleParts.join(', ')}
					</p>
				</div>

				<div className='flex flex-wrap items-center gap-2'>
					<Link href={`/tournaments/${tournament}/creategroup`}>
						<DsButton variant='primary'>
							<Plus className='size-4' />
							{t('create_group')}
						</DsButton>
					</Link>
					{allPoolGroups.length >= 2 && (
						<Dialog open={mergeOpen} onOpenChange={setMergeOpen}>
							<DialogTrigger asChild>
								<DsButton>
									<GitMerge className='size-4' />
									{tCat('merge_groups')}
								</DsButton>
							</DialogTrigger>
							<DialogContent className='sm:max-w-md'>
								<DialogHeader>
									<DialogTitle className='ds-cond text-[22px] font-extrabold'>
										{tCat('merge_title')}
									</DialogTitle>
									<DialogDescription>
										{tCat('merge_description')}
									</DialogDescription>
								</DialogHeader>
								<form onSubmit={handleMergeSubmit} className='space-y-4'>
									<div className='space-y-1.5'>
										<Label
											htmlFor='merge-cat-name'
											className='text-[14px] font-semibold'
										>
											{tCat('category_name')}
										</Label>
										<Input
											id='merge-cat-name'
											placeholder={tCat('category_name_placeholder')}
											value={mergeName}
											onChange={e => setMergeName(e.target.value)}
										/>
									</div>
									<div className='space-y-2'>
										<p className='text-[14px] font-semibold text-ink'>
											{tCat('select_groups')}
										</p>
										<div className='max-h-56 space-y-1.5 overflow-y-auto rounded-[6px] border border-rule p-3'>
											{allPoolGroups.map(g => (
												<label
													key={g.id}
													className='flex cursor-pointer items-center gap-2.5 text-[14px] text-ink'
												>
													<input
														type='checkbox'
														className='size-4 accent-cobalt'
														checked={mergeSelected.includes(g.id)}
														onChange={() => toggleMergeGroup(g.id)}
													/>
													<span>
														<CyrillicText text={g.name} pageLocale={locale} />
													</span>
												</label>
											))}
										</div>
									</div>
									<div className='flex justify-end gap-2 border-t border-rule pt-3'>
										<DsButton
											type='submit'
											variant='primary'
											disabled={
												mergeGroups.isPending ||
												!mergeName.trim() ||
												mergeSelected.length === 0
											}
										>
											{tCat('merge_confirm')}
										</DsButton>
									</div>
								</form>
							</DialogContent>
						</Dialog>
					)}
					{info.public_token && hasPublic && (
						<CopyLinkButton
							size='sm'
							path={publicPath(locale, info.public_token)}
							label={t('copy_public_link')}
						/>
					)}
					<Dialog>
						<DialogTrigger asChild>
							<DsButton>
								<Settings className='size-4' />
								{t('settings_button')}
							</DsButton>
						</DialogTrigger>
						<DialogContent className='sm:max-w-lg'>
							<DialogHeader>
								<DialogTitle className='ds-cond text-[22px] font-extrabold'>
									{t('drive.title')}
								</DialogTitle>
								<DialogDescription>{t('drive.description')}</DialogDescription>
							</DialogHeader>
							<DriveSettingsForm
								tournamentId={tournament}
								folderId={info.drive_folder_id}
								fileName={info.drive_file_name}
							/>
						</DialogContent>
					</Dialog>
				</div>
			</div>

			{categories.length > 0 ? (
				<div className='space-y-10'>
					{categories.map(cat => {
						const isMulti = cat.groups.length > 1 || Boolean(cat.playoff)
						return (
							<section
								key={cat.id}
								className='border-t border-rule pt-6 first:border-t-0 first:pt-0'
							>
								<div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
									{isMulti ? (
										<h2 className='ds-cond m-0 text-[22px] font-extrabold text-ink'>
											<CyrillicText text={cat.name} pageLocale={locale} />
										</h2>
									) : (
										<div />
									)}

									<div className='flex flex-wrap items-center gap-2'>
										{cat.playoff ? (
											<Link
												href={`/tournaments/${tournament}/playoffs/${cat.playoff.id}`}
											>
												<DsButton variant='primary'>
													<Trophy className='size-4' />
													{tCat('open_playoff')}
												</DsButton>
											</Link>
										) : (
											cat.groups.length > 0 && (
												<DsButton onClick={() => setPlayoffCategory(cat)}>
													<Trophy className='size-4' />
													{tCat('create_playoff')}
												</DsButton>
											)
										)}
									</div>
								</div>

								<div className='grid grid-cols-1 gap-8 md:grid-cols-2'>
									{cat.groups.map(group => (
										<div key={group.id} className='group'>
											<div className='mb-2 flex items-baseline justify-between gap-3 border-b border-rule pb-2'>
												<Link
													href={`/tournaments/${tournament}/groups/${group.id}`}
													className='truncate text-[18px] font-bold text-ink hover:text-cobalt'
												>
													<CyrillicText text={group.name} pageLocale={locale} />
												</Link>
												<div className='flex shrink-0 items-center gap-2'>
													{group.total_matches > 0 && (
														<span className='ds-num text-[13px] text-graphite'>
															{tCat('played_of', {
																played: group.played_matches,
																total: group.total_matches,
															})}
														</span>
													)}
													<DsButton
														variant='danger'
														disabled={group.status === 'completed'}
														onClick={() => handleDeleteGroup(group.id)}
														title={t('delete_group_title')}
														aria-label={`${t('delete_group_title')} ${group.name}`}
														className='size-8 px-0'
													>
														<Trash2 className='size-4' />
													</DsButton>
												</div>
											</div>

											{group.top_entries.length > 0 ? (
												<Link
													href={`/tournaments/${tournament}/groups/${group.id}`}
													className='block'
												>
													<ol className='space-y-1.5 py-1'>
														{group.top_entries.map(row => (
															<li
																key={row.entry_id}
																className='flex items-center justify-between gap-3 text-[14px]'
															>
																<span className='flex min-w-0 items-center gap-2.5'>
																	<span className='ds-cond ds-num w-5 text-center font-semibold text-graphite'>
																		{row.rank}
																	</span>
																	<span className='truncate font-medium text-ink'>
																		<CyrillicText
																			text={row.display_name}
																			pageLocale={locale}
																		/>
																	</span>
																</span>
																<span className='ds-cond ds-num shrink-0 font-semibold text-graphite'>
																	{row.matches_won}–{row.matches_lost}
																</span>
															</li>
														))}
													</ol>
												</Link>
											) : (
												<Link
													href={`/tournaments/${tournament}/groups/${group.id}`}
													className='block py-2 text-[14px] font-semibold text-cobalt hover:underline'
												>
													{t('group_card.enter_group')}
												</Link>
											)}
										</div>
									))}
								</div>

								{cat.playoff && (
									<Link
										href={`/tournaments/${tournament}/playoffs/${cat.playoff.id}`}
										className='mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-rule bg-wash px-4 py-3 transition-colors hover:border-cobalt/50'
									>
										<div className='flex items-center gap-2.5'>
											<Trophy className='size-4 text-cobalt' />
											<span className='font-semibold text-ink'>
												<CyrillicText
													text={cat.playoff.name}
													pageLocale={locale}
												/>
											</span>
											<span className='ds-num text-[13px] text-graphite'>
												{tCat('playoff_progress', {
													done: cat.playoff.completed_matches,
													total: cat.playoff.match_count,
												})}
											</span>
										</div>
										{cat.playoff.winner_name && (
											<span className='text-[14px] font-bold text-cobalt'>
												{tCat('playoff_winner', {
													name: cat.playoff.winner_name,
												})}
											</span>
										)}
									</Link>
								)}
							</section>
						)
					})}
				</div>
			) : (
				<p className='border-y border-rule py-10 text-[15px] text-graphite'>
					{t('no_groups')}
				</p>
			)}

			<CreatePlayoffDialog
				open={Boolean(playoffCategory)}
				onOpenChange={open => {
					if (!open) setPlayoffCategory(null)
				}}
				tournamentId={tournament}
				category={playoffCategory}
			/>
		</div>
	)
}

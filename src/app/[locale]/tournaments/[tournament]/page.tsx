'use client'
import { CyrillicText, DsButton } from '@/components/ds'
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
import { useDeleteGroupMutation } from '@/hooks/mutations/useDeleteGroupMutation'
import { useFetchTournamentGroupsQuery } from '@/hooks/queries/useFetchTournamentGroupsQuery'
import { useFetchTournamentQuery } from '@/hooks/queries/useFetchTournamentQuery'
import { TournamentGroup } from '@/interfaces/tournamentInterfaces'
import { formatDateDDMMYYYY } from '@/utils/dateutils/dateFormats'
import { publicPath } from '@/utils/publicLinks'
import { Plus, Settings, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useParams } from 'next/navigation'

export default function SingleTournamentPage() {
	const t = useTranslations('TournamentGroups')
	const tGlobal = useTranslations('Global')
	const locale = useLocale()
	const params = useParams<{ tournament: string }>()
	const tournament = params?.tournament ?? ''
	const {
		data: tournamentData,
		isLoading,
		isError,
	} = useFetchTournamentQuery(tournament)
	const {
		data: tournamentGroups,
		isLoading: isLoadingGroups,
		isError: isErrorGroups,
	} = useFetchTournamentGroupsQuery(tournament)
	const deleteGroupMutation = useDeleteGroupMutation()

	const handleDeleteGroup = (groupId: string) => {
		if (confirm(t('delete_group_confirmation'))) {
			deleteGroupMutation.mutate(groupId)
		}
	}

	if (isLoading || isLoadingGroups) return <TournamentSkeleton />
	if (isError || isErrorGroups) {
		return (
			<div className='mx-auto max-w-[1280px] px-4 py-8 sm:px-6'>
				{t('error_loading')}
			</div>
		)
	}

	const info = tournamentData?.[0]
	const publicToken = info?.public_token
	const hasPublicGroups = tournamentGroups?.some(group => group.is_public)
	const start = info ? formatDateDDMMYYYY(info.start_date) : ''
	const end = info?.end_date ? formatDateDDMMYYYY(info.end_date) : ''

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
				{info && (
					<>
						<span aria-hidden className='hidden sm:inline'>
							/
						</span>
						<span className='hidden font-semibold text-ink sm:inline'>
							<CyrillicText text={info.name} pageLocale={locale} />
						</span>
					</>
				)}
			</nav>

			{info && (
				<div className='mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
					<div>
						<h1 className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]'>
							<CyrillicText text={info.name} pageLocale={locale} />
						</h1>
						<p className='ds-num mt-1.5 text-[15px] text-graphite'>
							{end ? `${start} – ${end}` : start}, {t('sport_tennis')}
						</p>
					</div>

					<div className='flex flex-wrap items-center gap-2'>
						<Link href={`/tournaments/${tournament}/creategroup`}>
							<DsButton variant='primary'>
								<Plus className='size-4' />
								{t('create_group')}
							</DsButton>
						</Link>
						{publicToken && hasPublicGroups && (
							<CopyLinkButton
								size='sm'
								path={publicPath(locale, publicToken)}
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
			)}

			{tournamentGroups && tournamentGroups.length > 0 ? (
				<ul className='divide-y divide-rule border-y border-rule'>
					{tournamentGroups.map((group: TournamentGroup) => (
						<li
							key={group.id}
							className='group flex items-center justify-between gap-4 py-4 transition-colors hover:bg-wash/60'
						>
							<Link
								href={`/tournaments/${tournament}/groups/${group.id}`}
								className='flex min-w-0 flex-1 items-center justify-between gap-4 px-2'
							>
								<span className='truncate text-[17px] font-semibold text-ink group-hover:text-cobalt'>
									<CyrillicText text={group.name} pageLocale={locale} />
								</span>
								<span className='shrink-0 text-[14px] font-semibold text-cobalt'>
									{t('group_card.enter_group')}
								</span>
							</Link>
							<DsButton
								variant='danger'
								disabled={group.status === 'completed'}
								onClick={() => handleDeleteGroup(group.id.toString())}
								title={t('delete_group_title')}
								aria-label={`${t('delete_group_title')} ${group.name}`}
								className='mr-1 size-9 shrink-0 px-0'
							>
								<Trash2 className='size-4' />
							</DsButton>
						</li>
					))}
				</ul>
			) : (
				<p className='border-y border-rule py-10 text-[15px] text-graphite'>
					{t('no_groups')}
				</p>
			)}
		</div>
	)
}

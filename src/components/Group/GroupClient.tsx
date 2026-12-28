'use client'
import { CyrillicText, DsButton, DsTabs } from '@/components/ds'
import CopyLinkButton from '@/components/Public/CopyLinkButton'
import { GroupSkeleton } from '@/components/Skeletons/PageSkeletons'
import { Input } from '@/components/ui/input'
import { clampPlaces } from '@/hooks/useGroupSettings'
import { GroupSettings } from '@/interfaces/groupInterfaces'
import { V2GroupDetail } from '@/lib/api/types'
import { v2Service } from '@/service/v2.service'
import { Label } from '@radix-ui/react-label'
import { LoaderCircle, Plus, Printer, UserPlus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useState } from 'react'
import ColorPickerDialog from './ColorPickerDialog'
import CrosstableA from './CrosstableA'
import DriveExportButton from './DriveExportButton'
import GroupMatchesTab from './GroupMatchesTab'
import GroupPlayersTab from './GroupPlayersTab'

type GroupTab = 'crosstable' | 'matches' | 'players'

const DEFAULT_SETTINGS: GroupSettings = {
	is_public: false,
	primary_color: '#ffffff',
	primary_winners: 0,
	secondary_color: '#ff4444',
	secondary_winners: 0,
}

export default function GroupClient({
	group,
	isLoading,
	error,
	tournamentName,
	onDeleteMatch,
	deletingMatch = false,
	tournamentId,
	groupId,
	backHref,
	readOnly = false,
	settings = DEFAULT_SETTINGS,
	onSettingsChange,
	publicGroupPath,
	clubLogoUrl = null,
}: {
	group?: V2GroupDetail | null
	isLoading: boolean
	error: string | null
	onDeleteMatch?: (matchId: number) => void
	deletingMatch?: boolean
	tournamentName: string
	tournamentId: string
	groupId: string
	backHref: string
	readOnly?: boolean
	settings?: GroupSettings
	onSettingsChange?: (
		patch: Partial<GroupSettings>,
		immediate?: boolean
	) => void
	publicGroupPath?: string
	clubLogoUrl?: string | null
}) {
	const t = useTranslations('TournamentGroup')
	const tGlobal = useTranslations('Global')
	const locale = useLocale()
	const [activeTab, setActiveTab] = useState<GroupTab>('crosstable')
	const [primaryPreview, setPrimaryPreview] = useState<string | null>(null)
	const [secondaryPreview, setSecondaryPreview] = useState<string | null>(null)
	const [downloadingPdf, setDownloadingPdf] = useState(false)

	const primaryColor = primaryPreview ?? settings.primary_color
	const secondaryColor = secondaryPreview ?? settings.secondary_color
	const canEdit = !readOnly && onSettingsChange !== undefined
	const changeSettings = onSettingsChange ?? (() => {})

	const groupName = group?.name ?? ''
	const entries = group?.entries ?? []
	const matches = group?.matches ?? []

	const handleDownloadPDF = async () => {
		if (downloadingPdf) return
		setDownloadingPdf(true)
		try {
			const blob = await v2Service.downloadGroupPDF(groupId, locale)
			const url = URL.createObjectURL(blob)
			const a = document.createElement('a')
			a.href = url
			a.download = `Group_${groupName || 'Group'}.pdf`
			document.body.appendChild(a)
			a.click()
			a.remove()
			setTimeout(() => URL.revokeObjectURL(url), 1000)
		} catch (err) {
			console.error('Error downloading PDF:', err)
		} finally {
			setDownloadingPdf(false)
		}
	}

	if (isLoading) return <GroupSkeleton readOnly={readOnly} />
	if (error)
		return <div className='mx-auto max-w-[1280px] p-6'>{t('error_loading')}</div>
	if (!group)
		return <div className='mx-auto max-w-[1280px] p-6'>{t('no_data')}</div>

	const headingColor =
		primaryColor && primaryColor.toLowerCase() !== '#ffffff'
			? primaryColor
			: undefined

	return (
		<div className='grid grid-cols-[minmax(0,1fr)_minmax(0,1232px)_minmax(0,1fr)] px-4 py-6 *:col-start-2 sm:px-6 sm:py-8'>
			<nav
				aria-label='Breadcrumb'
				className='mb-3 flex items-center gap-2 text-[14px] text-graphite'
			>
				{!readOnly && (
					<>
						<Link
							href='/tournaments'
							className='hidden hover:text-ink sm:inline'
						>
							{tGlobal('navbar.tournaments')}
						</Link>
						<span aria-hidden className='hidden sm:inline'>
							/
						</span>
					</>
				)}
				<Link href={backHref} className='hover:text-ink'>
					<span aria-hidden className='mr-1 sm:hidden'>
						‹
					</span>
					<CyrillicText text={tournamentName} pageLocale={locale} />
				</Link>
				<span aria-hidden className='hidden sm:inline'>
					/
				</span>
				<span className='hidden font-semibold text-ink sm:inline'>
					<CyrillicText text={groupName} pageLocale={locale} />
				</span>
			</nav>

			<div className='mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
				<h1
					className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]'
					style={headingColor ? { color: headingColor } : undefined}
				>
					<CyrillicText text={groupName} pageLocale={locale} />
				</h1>

				{!readOnly && (
					<div className='flex flex-wrap items-center gap-2'>
						<Link
							href={`/tournaments/${tournamentId}/groups/${groupId}/addmatch`}
						>
							<DsButton variant='primary'>
								<Plus className='size-4' />
								{t('buttons.add_match')}
							</DsButton>
						</Link>
						<Link
							href={`/tournaments/${tournamentId}/groups/${groupId}/addplayers`}
						>
							<DsButton>
								<UserPlus className='size-4' />
								{t('buttons.add_players')}
							</DsButton>
						</Link>
						<DsButton onClick={handleDownloadPDF} disabled={downloadingPdf}>
							{downloadingPdf ? (
								<LoaderCircle className='size-4 animate-spin' />
							) : (
								<Printer className='size-4' />
							)}
							{t('buttons.export_pdf')}
						</DsButton>
						<DriveExportButton
							groupId={groupId}
							tournamentId={tournamentId}
						/>
					</div>
				)}
			</div>

			<DsTabs<GroupTab>
				ariaLabel={t('tabs.label')}
				value={activeTab}
				onChange={setActiveTab}
				className='mb-6'
				items={[
					{ value: 'crosstable', label: t('tabs.crosstable') },
					{
						value: 'matches',
						label: t('tabs.matches'),
						count: matches.length,
					},
					{
						value: 'players',
						label: t('tabs.players'),
						count: entries.length,
					},
				]}
			/>

			{activeTab === 'crosstable' && (
				<div className='col-span-full!'>
					<CrosstableA
						entries={entries}
						matches={matches}
						standings={group.standings}
						sport={group.sport}
						format={group.format}
						tournamentId={tournamentId}
						groupId={groupId}
						readOnly={readOnly}
						primaryColor={primaryColor}
						primaryWinners={settings.primary_winners}
						secondaryColor={secondaryColor}
						secondaryWinners={settings.secondary_winners}
						clubLogoUrl={clubLogoUrl}
					/>
				</div>
			)}

			{activeTab === 'matches' && (
				<GroupMatchesTab
					matches={matches}
					tournamentId={tournamentId}
					groupId={groupId}
					readOnly={readOnly}
					onDeleteMatch={onDeleteMatch}
					deleting={deletingMatch}
				/>
			)}

			{activeTab === 'players' && (
				<GroupPlayersTab
					entries={entries}
					tournamentId={tournamentId}
					groupId={groupId}
					readOnly={readOnly}
				/>
			)}

			{canEdit && (
				<section className='no-print mt-12 border-t border-rule pt-8'>
					<h2 className='ds-cond mb-1 text-[21px] font-bold text-ink'>
						{t('settings_panel.title')}
					</h2>
					<p className='mb-6 text-[14px] text-graphite'>
						{t('settings_panel.description')}
					</p>

					<div className='grid grid-cols-1 gap-8 lg:grid-cols-3'>
						<div className='space-y-3'>
							<label className='flex cursor-pointer items-center gap-3 font-semibold text-ink'>
								<input
									type='checkbox'
									className='size-4 cursor-pointer accent-cobalt'
									checked={settings.is_public}
									onChange={e =>
										changeSettings({ is_public: e.target.checked }, true)
									}
								/>
								{t('public_access.label')}
							</label>
							<p className='text-[14px] text-graphite'>
								{settings.is_public
									? t('public_access.enabled_hint')
									: t('public_access.disabled_hint')}
							</p>
							{settings.is_public && publicGroupPath && (
								<div>
									<CopyLinkButton
										path={publicGroupPath}
										label={t('public_access.copy_link')}
									/>
								</div>
							)}
						</div>

						<div className='space-y-4'>
							<ColorPickerDialog
								id='primary-color'
								label={t('buttons.primary_color_label')}
								buttonLabel={t('buttons.change_primary_color')}
								color={settings.primary_color}
								onPreview={setPrimaryPreview}
								onSave={color => changeSettings({ primary_color: color }, true)}
							/>
							<div className='space-y-1.5'>
								<Label
									htmlFor='number-of-winners'
									className='text-[14px] font-semibold'
								>
									{t('buttons.number_of_winners')}
								</Label>
								<Input
									id='number-of-winners'
									type='number'
									min={0}
									value={settings.primary_winners}
									onChange={e =>
										changeSettings({
											primary_winners: clampPlaces(Number(e.target.value)),
										})
									}
								/>
							</div>
						</div>

						<div className='space-y-4'>
							<ColorPickerDialog
								id='secondary-color'
								label={t('buttons.secondary_color_label')}
								buttonLabel={t('buttons.change_secondary_color')}
								color={settings.secondary_color}
								onPreview={setSecondaryPreview}
								onSave={color =>
									changeSettings({ secondary_color: color }, true)
								}
							/>
							<div className='space-y-1.5'>
								<Label
									htmlFor='number-of-secondary-winners'
									className='text-[14px] font-semibold'
								>
									{t('buttons.number_of_secondary_winners')}
								</Label>
								<Input
									id='number-of-secondary-winners'
									type='number'
									min={0}
									value={settings.secondary_winners}
									onChange={e =>
										changeSettings({
											secondary_winners: clampPlaces(Number(e.target.value)),
										})
									}
								/>
							</div>
						</div>
					</div>
				</section>
			)}
		</div>
	)
}

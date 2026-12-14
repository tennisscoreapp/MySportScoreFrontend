'use client'
import { CyrillicText, DsButton } from '@/components/ds'
import PlayoffBracket from '@/components/Playoff/PlayoffBracket'
import PlayoffMatchDialog from '@/components/Playoff/PlayoffMatchDialog'
import PlayoffSlotDialog from '@/components/Playoff/PlayoffSlotDialog'
import CopyLinkButton from '@/components/Public/CopyLinkButton'
import { GroupSkeleton } from '@/components/Skeletons/PageSkeletons'
import { useV2PlayoffMutations } from '@/hooks/mutations/useV2Mutations'
import {
	useV2PlayoffQuery,
	useV2TournamentDetailQuery,
} from '@/hooks/queries/useV2Queries'
import { V2Match } from '@/lib/api/types'
import { v2Service } from '@/service/v2.service'
import { publicPlayoffPath } from '@/utils/publicLinks'
import {
	LoaderCircle,
	Plus,
	Printer,
	RefreshCw,
	Trash2,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'

export default function PlayoffPage() {
	const t = useTranslations('Playoff')
	const tGlobal = useTranslations('Global')
	const locale = useLocale()
	const router = useRouter()
	const { tournament, playoff: playoffId } = useParams<{
		tournament: string
		playoff: string
	}>()

	const { data: playoff, isLoading, isError } = useV2PlayoffQuery(playoffId)
	const { data: tourDetail } = useV2TournamentDetailQuery(tournament)
	const {
		fillFromGroups,
		editSlots,
		addMatch,
		deleteMatch,
		saveResult,
		updateSettings,
		deletePlayoff,
	} = useV2PlayoffMutations(playoffId, tournament)

	const [scoreMatch, setScoreMatch] = useState<V2Match | null>(null)
	const [slotMode, setSlotMode] = useState<'edit' | 'add' | null>(null)
	const [slotMatch, setSlotMatch] = useState<V2Match | null>(null)
	const [downloadingPdf, setDownloadingPdf] = useState(false)

	const handleDownloadPDF = async () => {
		if (!playoff || downloadingPdf) return
		setDownloadingPdf(true)
		try {
			const blob = await v2Service.downloadPlayoffPDF(playoff.id, locale)
			const url = URL.createObjectURL(blob)
			const a = document.createElement('a')
			a.href = url
			a.download = `Playoff_${playoff.name || 'Bracket'}.pdf`
			document.body.appendChild(a)
			a.click()
			a.remove()
			setTimeout(() => URL.revokeObjectURL(url), 1000)
		} finally {
			setDownloadingPdf(false)
		}
	}

	const handleDeletePlayoff = async () => {
		if (!confirm(t('delete_playoff_confirm'))) return
		await deletePlayoff.mutateAsync()
		router.replace(`/tournaments/${tournament}`)
	}

	if (isLoading) return <GroupSkeleton />
	if (isError || !playoff) {
		return (
			<div className='mx-auto max-w-[1280px] p-6 text-graphite'>
				{t('no_matches')}
			</div>
		)
	}

	const publicToken = tourDetail?.tournament.public_token

	return (
		<div className='mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8'>
			<nav
				aria-label='Breadcrumb'
				className='mb-3 flex items-center gap-2 text-[14px] text-graphite'
			>
				<Link href='/tournaments' className='hidden hover:text-ink sm:inline'>
					{tGlobal('navbar.tournaments')}
				</Link>
				<span aria-hidden className='hidden sm:inline'>
					/
				</span>
				<Link href={`/tournaments/${tournament}`} className='hover:text-ink'>
					<span aria-hidden className='mr-1 sm:hidden'>
						‹
					</span>
					<CyrillicText text={playoff.tournament_name} pageLocale={locale} />
				</Link>
				<span aria-hidden className='hidden sm:inline'>
					/
				</span>
				<span className='hidden font-semibold text-ink sm:inline'>
					<CyrillicText text={playoff.name} pageLocale={locale} />
				</span>
			</nav>

			<div className='mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
				<h1 className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]'>
					<CyrillicText text={playoff.name} pageLocale={locale} />
				</h1>

				<div className='flex flex-wrap items-center gap-2'>
					<DsButton
						variant='primary'
						disabled={fillFromGroups.isPending}
						onClick={() => fillFromGroups.mutate()}
					>
						<RefreshCw
							className={`size-4 ${fillFromGroups.isPending ? 'animate-spin' : ''}`}
						/>
						{fillFromGroups.isPending ? t('filling') : t('fill_from_groups')}
					</DsButton>
					<DsButton
						onClick={() => {
							setSlotMatch(null)
							setSlotMode('add')
						}}
					>
						<Plus className='size-4' />
						{t('add_match')}
					</DsButton>
					<DsButton onClick={handleDownloadPDF} disabled={downloadingPdf}>
						{downloadingPdf ? (
							<LoaderCircle className='size-4 animate-spin' />
						) : (
							<Printer className='size-4' />
						)}
						{t('export_pdf')}
					</DsButton>
					<DsButton
						variant='danger'
						disabled={deletePlayoff.isPending}
						onClick={handleDeletePlayoff}
					>
						<Trash2 className='size-4' />
						{t('delete_playoff')}
					</DsButton>
				</div>
			</div>

			<PlayoffBracket
				playoff={playoff}
				onOpenScore={m => setScoreMatch(m)}
				onEditSlots={m => {
					setSlotMatch(m)
					setSlotMode('edit')
				}}
				onDeleteMatch={m => {
					if (confirm(t('delete_match_confirm'))) {
						deleteMatch.mutate(m.id)
					}
				}}
			/>

			<section className='mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6'>
				<label className='inline-flex cursor-pointer items-center gap-2.5 text-[14px] font-semibold text-ink'>
					<input
						type='checkbox'
						className='size-4 accent-cobalt'
						checked={playoff.is_public}
						onChange={e =>
							updateSettings.mutate({ is_public: e.target.checked })
						}
					/>
					{t('public_label')}
				</label>
				{playoff.is_public && publicToken && (
					<CopyLinkButton
						path={publicPlayoffPath(locale, publicToken, playoff.id)}
						label={t('copy_link')}
					/>
				)}
			</section>

			<PlayoffMatchDialog
				open={Boolean(scoreMatch)}
				onOpenChange={open => {
					if (!open) setScoreMatch(null)
				}}
				match={scoreMatch}
				sport={playoff.sport}
				format={playoff.format}
				saving={saveResult.isPending}
				onSave={(matchId, payload) =>
					saveResult.mutateAsync({ matchId, payload })
				}
			/>

			<PlayoffSlotDialog
				open={slotMode !== null}
				onOpenChange={open => {
					if (!open) {
						setSlotMode(null)
						setSlotMatch(null)
					}
				}}
				mode={slotMode ?? 'edit'}
				match={slotMatch}
				groups={playoff.source_groups}
				matches={playoff.matches}
				entries={playoff.entries}
				saving={editSlots.isPending || addMatch.isPending}
				onSaveSlots={(matchId, side1, side2) =>
					editSlots.mutateAsync({ matchId, side1, side2 })
				}
				onAddMatch={payload => addMatch.mutateAsync(payload)}
			/>
		</div>
	)
}

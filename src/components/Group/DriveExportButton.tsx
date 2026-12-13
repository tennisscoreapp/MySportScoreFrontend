'use client'
import { DsButton } from '@/components/ds'
import { useExportToDriveMutation } from '@/hooks/mutations/useExportToDriveMutation'
import { isAxiosError } from 'axios'
import { CloudUpload, ExternalLink, LoaderCircle } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'

// API error codes with their own explanation; anything else is a generic failure
const ERROR_KEYS = {
	drive_folder_missing: 'folder_missing',
	drive_not_configured: 'not_configured',
	drive_folder_unavailable: 'folder_unavailable',
} as const

export default function DriveExportButton({
	groupId,
	tournamentId,
}: {
	groupId: string
	tournamentId: string
}) {
	const t = useTranslations('TournamentGroup.drive_export')
	const locale = useLocale()
	const exportToDrive = useExportToDriveMutation(groupId)

	const handleExport = () => {
		exportToDrive.mutate(locale)
	}

	const code = isAxiosError(exportToDrive.error)
		? exportToDrive.error.response?.data?.code
		: undefined
	const errorKey =
		ERROR_KEYS[code as keyof typeof ERROR_KEYS] ?? ('failed' as const)

	return (
		<div className='inline-flex flex-col items-start gap-1.5'>
			<DsButton onClick={handleExport} disabled={exportToDrive.isPending}>
				{exportToDrive.isPending ? (
					<LoaderCircle className='size-4 animate-spin' />
				) : (
					<CloudUpload className='size-4' />
				)}
				{exportToDrive.isPending ? t('uploading') : t('button')}
			</DsButton>
			{exportToDrive.isSuccess && (
				<p role='status' className='text-[13px] text-cobalt'>
					{t('uploaded')} ·{' '}
					<a
						href={exportToDrive.data.url}
						target='_blank'
						rel='noopener noreferrer'
						className='inline-flex items-center gap-1 underline'
					>
						{t('open_file')}
						<ExternalLink className='size-3' />
					</a>
				</p>
			)}
			{exportToDrive.isError && (
				<p role='alert' className='text-[13px] text-danger'>
					{t(errorKey)}{' '}
					{errorKey === 'folder_missing' && (
						<Link href={`/tournaments/${tournamentId}`} className='underline'>
							{t('tournament_settings')}
						</Link>
					)}
				</p>
			)}
		</div>
	)
}

'use client'
import { DsButton } from '@/components/ds'
import {
	useClubLogoQuery,
	useDeleteClubLogoMutation,
	useUploadClubLogoMutation,
} from '@/hooks/queries/useClubLogoQuery'
import { ImageIcon, LoaderCircle, Trash2, Upload } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ChangeEvent, useRef, useState } from 'react'

const MAX_LOGO_BYTES = 2 * 1024 * 1024
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

function fileToBase64(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader()
		reader.onload = () => {
			const result = typeof reader.result === 'string' ? reader.result : ''
			const comma = result.indexOf(',')
			if (comma === -1) {
				reject(new Error('invalid file'))
				return
			}
			resolve(result.slice(comma + 1))
		}
		reader.onerror = () => reject(new Error('read failed'))
		reader.readAsDataURL(file)
	})
}

export default function ClubLogoSettings() {
	const t = useTranslations('Settings.club_logo')
	const inputRef = useRef<HTMLInputElement>(null)
	const { data, isLoading } = useClubLogoQuery()
	const upload = useUploadClubLogoMutation()
	const remove = useDeleteClubLogoMutation()
	const [feedback, setFeedback] = useState<{
		type: 'ok' | 'err'
		text: string
	} | null>(null)

	const busy = upload.isPending || remove.isPending

	const onFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0]
		e.target.value = ''
		if (!file) return

		setFeedback(null)
		if (!ACCEPTED_TYPES.includes(file.type)) {
			setFeedback({ type: 'err', text: t('invalid_type') })
			return
		}
		if (file.size > MAX_LOGO_BYTES) {
			setFeedback({ type: 'err', text: t('too_large') })
			return
		}
		try {
			const b64 = await fileToBase64(file)
			await upload.mutateAsync(b64)
			setFeedback({ type: 'ok', text: t('saved') })
		} catch {
			setFeedback({ type: 'err', text: t('upload_failed') })
		}
	}

	const onRemove = async () => {
		setFeedback(null)
		try {
			await remove.mutateAsync()
			setFeedback({ type: 'ok', text: t('removed') })
		} catch {
			setFeedback({ type: 'err', text: t('remove_failed') })
		}
	}

	return (
		<div className='border-b border-rule py-6'>
			<div className='flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between'>
				<div className='flex items-start gap-3'>
					<ImageIcon className='mt-0.5 size-5 shrink-0 text-graphite' />
					<div>
						<h2 className='text-[16px] font-semibold text-ink'>
							{t('title')}
						</h2>
						<p className='text-[14px] text-graphite'>{t('description')}</p>
						<p className='mt-1 text-[13px] text-graphite'>{t('hint')}</p>
					</div>
				</div>

				<div className='flex flex-col items-start gap-3 sm:items-end'>
					<div className='flex h-20 w-28 items-center justify-center border border-rule bg-wash p-2'>
						{isLoading ? (
							<LoaderCircle className='size-5 animate-spin text-graphite' />
						) : data?.has_logo && data.logo_url ? (
							/* eslint-disable-next-line @next/next/no-img-element */
							<img
								src={data.logo_url}
								alt={t('preview_alt')}
								className='max-h-full max-w-full object-contain'
							/>
						) : (
							<span className='ds-cond text-[13px] font-bold text-cobalt'>
								{t('empty')}
							</span>
						)}
					</div>

					<div className='flex flex-wrap items-center gap-2'>
						<input
							ref={inputRef}
							type='file'
							accept='image/png,image/jpeg,image/webp,image/gif'
							className='sr-only'
							aria-label={t('upload')}
							onChange={onFileChange}
						/>
						<DsButton
							type='button'
							onClick={() => inputRef.current?.click()}
							disabled={busy}
						>
							{upload.isPending ? (
								<LoaderCircle className='size-4 animate-spin' />
							) : (
								<Upload className='size-4' />
							)}
							{data?.has_logo ? t('replace') : t('upload')}
						</DsButton>
						{data?.has_logo && (
							<DsButton
								type='button'
								variant='danger'
								onClick={onRemove}
								disabled={busy}
							>
								<Trash2 className='size-4' />
								{t('remove')}
							</DsButton>
						)}
					</div>

					{feedback && (
						<p
							role={feedback.type === 'err' ? 'alert' : 'status'}
							className={`text-[13px] ${
								feedback.type === 'err' ? 'text-danger' : 'text-cobalt'
							}`}
						>
							{feedback.text}
						</p>
					)}
				</div>
			</div>
		</div>
	)
}

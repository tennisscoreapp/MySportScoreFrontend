'use client'

import { DsButton } from '@/components/ds'
import { useAuth } from '@/shared/contexts/AuthContext'
import { useTranslations } from 'next-intl'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

interface LoginFormData {
	email: string
	password: string
}

function safeReturnPath(raw: string | null): string {
	if (!raw) return '/tournaments'
	if (!raw.startsWith('/') || raw.startsWith('//')) return '/tournaments'
	const withoutLocale = raw.replace(/^\/(en|ru)(?=\/|$)/, '') || '/'
	if (withoutLocale.startsWith('/auth/')) return '/tournaments'
	return raw
}

export default function LoginForm() {
	const { login } = useAuth()
	const router = useRouter()
	const searchParams = useSearchParams()
	const t = useTranslations('Auth')
	const [isLoading, setIsLoading] = useState(false)
	const [error, setError] = useState('')

	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<LoginFormData>()

	const onSubmit = async (data: LoginFormData) => {
		setIsLoading(true)
		setError('')

		try {
			await login(data.email, data.password)
			router.replace(safeReturnPath(searchParams.get('next')))
			router.refresh()
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Ошибка входа')
		} finally {
			setIsLoading(false)
		}
	}

	return (
		<div className='mx-auto w-full max-w-sm rounded-[10px] border border-rule bg-paper p-7'>
			<p className='ds-cond mb-1 text-[18px] font-extrabold text-cobalt'>
				Locomotiv-777
			</p>
			<h1 className='ds-cond mb-6 text-[28px] font-extrabold leading-[1.1] text-ink'>
				{t('login.title')}
			</h1>

			{error && (
				<div
					role='alert'
					className='mb-4 rounded-[6px] border border-red-lead/30 bg-red-lead-wash px-3.5 py-2.5 text-[14px] text-red-lead'
				>
					{error}
				</div>
			)}

			<form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
				<div className='space-y-1.5'>
					<label
						htmlFor='email'
						className='block text-[14px] font-semibold text-ink'
					>
						{t('login.email')}
					</label>
					<input
						{...register('email', {
							required: t('validation.email_required'),
							pattern: {
								value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
								message: t('validation.email_invalid'),
							},
						})}
						type='email'
						id='email'
						autoComplete='email'
						className='h-11 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[15px] text-ink focus:border-cobalt focus:outline-2 focus:outline-cobalt sm:h-10'
						placeholder='admin@test.local'
					/>
					{errors.email && (
						<p className='text-[13px] text-red-lead'>{errors.email.message}</p>
					)}
				</div>

				<div className='space-y-1.5'>
					<label
						htmlFor='password'
						className='block text-[14px] font-semibold text-ink'
					>
						{t('login.password')}
					</label>
					<input
						{...register('password', {
							required: t('validation.password_required'),
							minLength: {
								value: 6,
								message: t('validation.password_min_length'),
							},
						})}
						type='password'
						id='password'
						autoComplete='current-password'
						className='h-11 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3 text-[15px] text-ink focus:border-cobalt focus:outline-2 focus:outline-cobalt sm:h-10'
						placeholder='••••••••'
					/>
					{errors.password && (
						<p className='text-[13px] text-red-lead'>
							{errors.password.message}
						</p>
					)}
				</div>

				<DsButton
					type='submit'
					variant='primary'
					disabled={isLoading}
					className='mt-2 w-full'
				>
					{isLoading ? t('login.enter_loading') : t('login.enter')}
				</DsButton>
			</form>
		</div>
	)
}

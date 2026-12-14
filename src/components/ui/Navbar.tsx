'use client'

import { CyrillicText } from '@/components/ds'
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/shared/contexts/AuthContext'
import { setLocale } from '@/utils/locale-actions'
import { ChevronDown, LogIn, LogOut, Settings, Users } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTransition } from 'react'

function initials(first?: string, last?: string): string {
	const a = (first || '').trim()[0] || ''
	const b = (last || '').trim()[0] || ''
	return (a + b || 'L7').toUpperCase()
}

export default function Navbar() {
	const { user, logout, loading } = useAuth()
	const t = useTranslations('Global')
	const locale = useLocale()
	const router = useRouter()
	const pathname = usePathname()
	const [isPending, startTransition] = useTransition()

	const handleLogout = async () => {
		try {
			await logout()
			router.replace('/auth/login')
			router.refresh()
		} catch (error) {
			console.error('Logout error:', error)
		}
	}

	const switchLanguage = (nextLocale: 'ru' | 'en') => {
		if (nextLocale === locale || isPending) return
		startTransition(async () => {
			await setLocale(nextLocale)
			const stripped = pathname.replace(/^\/(en|ru)(?=\/|$)/, '') || '/'
			const target = nextLocale === 'ru' ? stripped : `/en${stripped === '/' ? '' : stripped}`
			router.replace(target)
			router.refresh()
		})
	}

	return (
		<header className='sticky top-0 z-30 border-b border-rule bg-paper'>
			<div className='mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6'>
				<div className='flex min-w-0 items-center gap-6'>
					<Link
						href='/tournaments'
						className='ds-cond shrink-0 text-[21px] font-extrabold tracking-[-0.01em] text-cobalt no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt'
					>
						Locomotiv-777
					</Link>
					<nav
						aria-label='Primary'
						className='hidden items-center gap-5 text-[14px] font-semibold text-graphite sm:flex'
					>
						<Link
							href='/tournaments'
							className='transition-colors hover:text-ink'
						>
							{t('navbar.tournaments')}
						</Link>
						<Link
							href='/players'
							className='transition-colors hover:text-ink'
						>
							{t('navbar.players')}
						</Link>
					</nav>
				</div>

				<div className='flex items-center gap-2'>
					{loading ? (
						<Skeleton className='h-9 w-20 rounded-[6px]' />
					) : user ? (
						<Popover>
							<PopoverTrigger asChild>
								<button
									type='button'
									aria-label={t('navbar.account_menu')}
									className='inline-flex h-10 items-center gap-2 rounded-[6px] border border-transparent px-2 text-[14px] font-semibold text-ink hover:bg-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt cursor-pointer'
								>
									<span className='ds-cond inline-grid size-8 place-items-center rounded-full bg-cobalt-wash text-[13px] font-bold text-cobalt'>
										{initials(user.first_name, user.last_name)}
									</span>
									<ChevronDown className='size-4 text-graphite' />
								</button>
							</PopoverTrigger>
							<PopoverContent
								align='end'
								className='w-60 rounded-[10px] border-rule bg-paper p-2 shadow-[var(--ds-shadow-float)]'
							>
								<div className='px-2.5 py-2'>
									<p className='text-[15px] font-semibold text-ink'>
										<CyrillicText
											text={`${user.first_name} ${user.last_name}`.trim()}
											pageLocale={locale}
										/>
									</p>
									<p className='text-[13px] text-graphite'>Locomotiv-777</p>
								</div>
								<div className='my-1.5 h-px bg-rule' />
								<div className='flex items-center justify-between px-2.5 py-1.5'>
									<span className='text-[14px] text-graphite'>
										{t('navbar.language')}
									</span>
									<div className='inline-flex rounded-[6px] border border-rule bg-wash p-0.5'>
										{(['ru', 'en'] as const).map(code => (
											<button
												key={code}
												type='button'
												disabled={isPending}
												aria-pressed={locale === code}
												onClick={() => switchLanguage(code)}
												className={`rounded-[4px] px-2.5 py-1 text-[13px] font-semibold uppercase cursor-pointer ${
													locale === code
														? 'bg-paper text-ink shadow-xs'
														: 'text-graphite hover:text-ink'
												}`}
											>
												{code}
											</button>
										))}
									</div>
								</div>
								<Link
									href='/players'
									className='flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-[14px] text-ink hover:bg-wash sm:hidden'
								>
									<Users className='size-4 text-graphite' />
									<span>{t('navbar.players')}</span>
								</Link>
								<Link
									href='/settings'
									className='flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-[14px] text-ink hover:bg-wash'
								>
									<Settings className='size-4 text-graphite' />
									<span>{t('navbar.settings')}</span>
								</Link>
								<div className='my-1.5 h-px bg-rule' />
								<button
									type='button'
									onClick={handleLogout}
									className='flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-left text-[14px] text-red-lead hover:bg-red-lead-wash cursor-pointer'
								>
									<LogOut className='size-4' />
									<span>{t('navbar.logout')}</span>
								</button>
							</PopoverContent>
						</Popover>
					) : (
						<Link
							href='/auth/login'
							className='inline-flex h-10 items-center gap-1.5 rounded-[6px] px-3 text-[14px] font-semibold text-cobalt hover:bg-cobalt-wash'
						>
							<LogIn className='size-4' />
							<span>{t('navbar.login')}</span>
						</Link>
					)}
				</div>
			</div>
		</header>
	)
}

import { cn } from '@/utils/shadcn/css'
import Link from 'next/link'
import { ReactNode } from 'react'

export interface BreadcrumbItem {
	label: string
	href?: string
}

export interface DsPageShellProps {
	brandLabel?: string
	brandHref?: string
	breadcrumbs?: BreadcrumbItem[]
	userSlot?: ReactNode
	title: ReactNode
	subtitle?: ReactNode
	actions?: ReactNode
	children: ReactNode
	className?: string
}

export function DsPageShell({
	brandLabel = 'Locomotiv-777',
	brandHref = '/tournaments',
	breadcrumbs = [],
	userSlot,
	title,
	subtitle,
	actions,
	children,
	className,
}: DsPageShellProps) {
	const parentCrumb =
		breadcrumbs.length >= 2 ? breadcrumbs[breadcrumbs.length - 2] : undefined

	return (
		<div className={cn('ds-sans ds-motion min-h-screen bg-paper text-ink', className)}>
			<header className='border-b border-rule bg-paper'>
				<div className='mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6'>
					<div className='flex min-w-0 items-center gap-4'>
						<Link
							href={brandHref}
							className='ds-cond shrink-0 text-[21px] font-extrabold tracking-[-0.01em] text-cobalt no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt'
						>
							{brandLabel}
						</Link>
						{breadcrumbs.length > 0 && (
							<nav
								aria-label='Breadcrumb'
								className='hidden min-w-0 items-center gap-2 text-[14px] text-graphite sm:flex'
							>
								{breadcrumbs.map((crumb, idx) => (
									<span
										key={`${crumb.label}-${idx}`}
										className='flex min-w-0 items-center gap-2'
									>
										{idx > 0 && <span aria-hidden>/</span>}
										{crumb.href ? (
											<Link
												href={crumb.href}
												className='truncate hover:text-ink no-underline'
											>
												{crumb.label}
											</Link>
										) : (
											<span className='truncate font-semibold text-ink'>
												{crumb.label}
											</span>
										)}
									</span>
								))}
							</nav>
						)}
					</div>
					{userSlot && <div className='shrink-0'>{userSlot}</div>}
				</div>
			</header>

			<main className='mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-8'>
				{parentCrumb?.href && (
					<Link
						href={parentCrumb.href}
						className='mb-2 inline-flex items-center gap-1 text-[14px] font-semibold text-graphite hover:text-ink sm:hidden'
					>
						<span aria-hidden>‹</span>
						<span>{parentCrumb.label}</span>
					</Link>
				)}
				<div className='mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
					<div className='min-w-0'>
						<h1 className='ds-cond m-0 text-[28px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]'>
							{title}
						</h1>
						{subtitle && (
							<p className='mt-1.5 text-[15px] text-graphite'>{subtitle}</p>
						)}
					</div>
					{actions && (
						<div className='flex flex-wrap items-center gap-2'>{actions}</div>
					)}
				</div>
				{children}
			</main>
		</div>
	)
}

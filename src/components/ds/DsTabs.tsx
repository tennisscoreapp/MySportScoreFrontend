'use client'
import { cn } from '@/utils/shadcn/css'

export interface DsTabItem<T extends string> {
	value: T
	label: string
	count?: number
}

export interface DsTabsProps<T extends string> {
	items: DsTabItem<T>[]
	value: T
	onChange: (value: T) => void
	ariaLabel: string
	className?: string
}

export function DsTabs<T extends string>({
	items,
	value,
	onChange,
	ariaLabel,
	className,
}: DsTabsProps<T>) {
	return (
		<div
			role='tablist'
			aria-label={ariaLabel}
			className={cn(
				'ds-sans flex gap-6 border-b border-rule overflow-x-auto',
				className
			)}
		>
			{items.map(item => {
				const selected = item.value === value
				return (
					<button
						key={item.value}
						type='button'
						role='tab'
						aria-selected={selected}
						onClick={() => onChange(item.value)}
						className={cn(
							'relative -mb-px border-b-2 py-2.5 text-[15px] font-semibold whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt',
							selected
								? 'border-cobalt text-ink'
								: 'border-transparent text-graphite hover:text-ink'
						)}
					>
						<span>{item.label}</span>
						{item.count !== undefined && (
							<span className='ds-num ml-1.5 font-normal text-graphite'>
								{item.count}
							</span>
						)}
					</button>
				)
			})}
		</div>
	)
}

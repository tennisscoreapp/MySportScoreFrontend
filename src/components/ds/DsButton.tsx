import { cn } from '@/utils/shadcn/css'
import { ButtonHTMLAttributes, forwardRef } from 'react'

export type DsButtonVariant = 'default' | 'primary' | 'quiet' | 'danger' | 'icon'

export interface DsButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: DsButtonVariant
	bordered?: boolean
}

const variantClasses: Record<DsButtonVariant, string> = {
	default:
		'border border-rule bg-paper text-ink hover:bg-wash px-4',
	primary:
		'border border-cobalt bg-cobalt text-white hover:bg-cobalt-press hover:border-cobalt-press disabled:bg-[#9fb3ec] disabled:border-[#9fb3ec] px-4',
	quiet:
		'border border-transparent bg-transparent text-graphite hover:bg-wash hover:text-ink px-2.5',
	danger:
		'border border-transparent bg-transparent text-red-lead hover:bg-red-lead-wash px-2.5',
	icon:
		'border border-transparent bg-transparent text-graphite hover:bg-wash hover:text-ink w-10 sm:w-10 px-0',
}

export const DsButton = forwardRef<HTMLButtonElement, DsButtonProps>(
	function DsButton(
		{ variant = 'default', bordered = false, className, type = 'button', ...rest },
		ref
	) {
		return (
			<button
				ref={ref}
				type={type}
				className={cn(
					'ds-sans inline-flex items-center justify-center gap-2 h-11 sm:h-10 rounded-[6px] text-[15px] font-semibold whitespace-nowrap cursor-pointer transition-colors disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt',
					variantClasses[variant],
					variant === 'icon' && 'w-11 sm:w-10',
					variant === 'icon' && bordered && 'border-rule text-ink',
					className
				)}
				{...rest}
			/>
		)
	}
)

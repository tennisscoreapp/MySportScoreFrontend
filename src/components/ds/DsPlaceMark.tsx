import { cn } from '@/utils/shadcn/css'

export type PlaceZone = 'none' | 'primary' | 'secondary'

export interface DsPlaceMarkProps {
	place: number
	zone?: PlaceZone
	customColor?: string
	className?: string
}

/**
 * Qualification place indicator. Supports the design-v2 cobalt filled/outlined
 * zones as well as per-group organizer colours.
 */
export function DsPlaceMark({
	place,
	zone = 'none',
	customColor,
	className,
}: DsPlaceMarkProps) {
	const useCustom = Boolean(
		customColor && customColor.toLowerCase() !== '#ffffff' && zone !== 'none'
	)
	const style = useCustom
		? zone === 'primary'
			? { backgroundColor: customColor, color: '#ffffff' }
			: {
					boxShadow: `inset 0 0 0 1.5px ${customColor}`,
					color: customColor,
				}
		: undefined

	return (
		<span
			style={style}
			className={cn(
				'ds-cond ds-num inline-grid place-items-center size-6 rounded-[4px] text-[14px] font-semibold leading-none',
				!useCustom && zone === 'none' && 'text-graphite',
				!useCustom && zone === 'primary' && 'bg-cobalt text-white',
				!useCustom &&
					zone === 'secondary' &&
					'text-cobalt shadow-[inset_0_0_0_1.5px_var(--cobalt)]',
				className
			)}
		>
			{place}
		</span>
	)
}

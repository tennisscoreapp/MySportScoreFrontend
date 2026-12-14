import { SportCode } from '@/lib/api/types'

export function SportIcon({
	sport,
	className = 'size-5 shrink-0 text-graphite',
}: {
	sport: SportCode
	className?: string
}) {
	switch (sport) {
		case 'tennis':
			return (
				<svg
					viewBox='0 0 24 24'
					fill='none'
					stroke='currentColor'
					strokeWidth='1.75'
					strokeLinecap='round'
					strokeLinejoin='round'
					className={className}
					aria-hidden
				>
					<circle cx='12' cy='12' r='9' />
					<path d='M5.5 6.5c3.2 2.4 3.2 8.6 0 11' />
					<path d='M18.5 6.5c-3.2 2.4-3.2 8.6 0 11' />
				</svg>
			)
		case 'padel':
			return (
				<svg
					viewBox='0 0 24 24'
					fill='none'
					stroke='currentColor'
					strokeWidth='1.75'
					strokeLinecap='round'
					strokeLinejoin='round'
					className={className}
					aria-hidden
				>
					<rect x='6' y='3' width='12' height='13' rx='6' />
					<path d='M12 16v5' />
					<circle cx='10' cy='8' r='0.75' fill='currentColor' />
					<circle cx='14' cy='8' r='0.75' fill='currentColor' />
					<circle cx='12' cy='11' r='0.75' fill='currentColor' />
				</svg>
			)
		case 'table_tennis':
			return (
				<svg
					viewBox='0 0 24 24'
					fill='none'
					stroke='currentColor'
					strokeWidth='1.75'
					strokeLinecap='round'
					strokeLinejoin='round'
					className={className}
					aria-hidden
				>
					<circle cx='10' cy='10' r='6.5' />
					<path d='M14.8 14.8 20 20' />
					<circle cx='18.5' cy='6.5' r='2' />
				</svg>
			)
		case 'badminton':
			return (
				<svg
					viewBox='0 0 24 24'
					fill='none'
					stroke='currentColor'
					strokeWidth='1.75'
					strokeLinecap='round'
					strokeLinejoin='round'
					className={className}
					aria-hidden
				>
					<path d='M7 4l5 11 5-11' />
					<path d='M10 4l2 11 2-11' />
					<path d='M8.5 15h7a3.5 3.5 0 0 1-7 0Z' />
				</svg>
			)
		case 'squash':
			return (
				<svg
					viewBox='0 0 24 24'
					fill='none'
					stroke='currentColor'
					strokeWidth='1.75'
					strokeLinecap='round'
					strokeLinejoin='round'
					className={className}
					aria-hidden
				>
					<ellipse cx='10' cy='9' rx='5.5' ry='6.5' />
					<path d='M13.5 14.5 19.5 20.5' />
					<circle cx='18' cy='8' r='1.5' fill='currentColor' />
				</svg>
			)
		case 'pickleball':
			return (
				<svg
					viewBox='0 0 24 24'
					fill='none'
					stroke='currentColor'
					strokeWidth='1.75'
					strokeLinecap='round'
					strokeLinejoin='round'
					className={className}
					aria-hidden
				>
					<rect x='6' y='3' width='12' height='12' rx='3' />
					<path d='M12 15v6' />
					<circle cx='10' cy='7.5' r='0.7' fill='currentColor' />
					<circle cx='14' cy='7.5' r='0.7' fill='currentColor' />
					<circle cx='10' cy='11' r='0.7' fill='currentColor' />
					<circle cx='14' cy='11' r='0.7' fill='currentColor' />
				</svg>
			)
	}
}

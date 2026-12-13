'use client'
import { CyrillicText } from '@/components/ds'
import { GroupData, GroupSettings } from '@/interfaces/groupInterfaces'
import { useLocale } from 'next-intl'
import { RefObject } from 'react'
import CrosstableA from './CrosstableA'

export interface GroupExportSheetProps {
	exportRef: RefObject<HTMLDivElement | null>
	tournamentName: string
	groupData?: GroupData
	settings: GroupSettings
}

/**
 * Dedicated desktop-width print layout captured by PDF download and Google
 * Drive export so the printout always contains the complete crosstable
 * regardless of the active tab or screen size.
 */
export default function GroupExportSheet({
	exportRef,
	tournamentName,
	groupData,
	settings,
}: GroupExportSheetProps) {
	const locale = useLocale()
	if (!groupData) return null

	const headingColor =
		settings.primary_color &&
		settings.primary_color.toLowerCase() !== '#ffffff'
			? settings.primary_color
			: 'var(--ink)'

	return (
		<div
			aria-hidden='true'
			style={{
				position: 'fixed',
				left: '-10000px',
				top: 0,
				width: '1440px',
				pointerEvents: 'none',
			}}
		>
			<div ref={exportRef} className='bg-paper p-10 text-ink'>
				<div className='mb-6 flex items-baseline justify-between border-b border-rule pb-4'>
					<div>
						<p className='ds-cond text-[16px] font-extrabold text-cobalt'>
							Locomotiv-777
						</p>
						<h1 className='ds-cond mt-1 text-[30px] font-extrabold leading-tight text-ink'>
							<CyrillicText text={tournamentName} pageLocale={locale} />
						</h1>
						<h2
							className='ds-cond mt-1 text-[22px] font-bold'
							style={{ color: headingColor }}
						>
							<CyrillicText text={groupData.group.name} pageLocale={locale} />
						</h2>
					</div>
				</div>
				<CrosstableA
					players={groupData.players}
					matches={groupData.matches}
					standings={groupData.standings}
					readOnly
					forceWide
					primaryColor={settings.primary_color}
					primaryWinners={settings.primary_winners}
					secondaryColor={settings.secondary_color}
					secondaryWinners={settings.secondary_winners}
				/>
			</div>
		</div>
	)
}

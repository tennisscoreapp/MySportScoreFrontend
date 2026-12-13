'use client'
import { CyrillicText } from '@/components/ds'
import { Player } from '@/interfaces/groupInterfaces'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'

export interface GroupPlayersTabProps {
	players: Player[]
	tournamentId: string
	groupId: string
	readOnly?: boolean
}

export default function GroupPlayersTab({
	players,
	tournamentId,
	groupId,
	readOnly = false,
}: GroupPlayersTabProps) {
	const t = useTranslations('TournamentGroup')
	const locale = useLocale()

	if (players.length === 0) {
		return (
			<div className='py-8'>
				<p className='text-[15px] text-graphite'>
					{t('settings_panel.no_players')}
				</p>
			</div>
		)
	}

	return (
		<div>
			<ol className='divide-y divide-rule border-y border-rule'>
				{players.map((player, idx) => {
					const name = `${player.first_name} ${player.last_name}`.trim()
					return (
						<li
							key={player.id}
							className='flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between'
						>
							<div className='flex items-center gap-3'>
								<span className='ds-cond ds-num w-6 text-center text-[14px] text-graphite'>
									{idx + 1}
								</span>
								<span className='font-semibold text-ink'>
									<CyrillicText text={name} pageLocale={locale} />
								</span>
							</div>
							{!readOnly && (player.email || player.phone) && (
								<div className='pl-9 text-[13px] text-graphite sm:pl-0'>
									{[player.email, player.phone].filter(Boolean).join(' · ')}
								</div>
							)}
						</li>
					)
				})}
			</ol>
			{!readOnly && (
				<div className='mt-4'>
					<Link
						href={`/tournaments/${tournamentId}/groups/${groupId}/addplayers`}
						className='inline-flex h-10 items-center rounded-[6px] border border-rule bg-paper px-4 text-[14px] font-semibold text-ink hover:bg-wash'
					>
						{t('buttons.add_players')}
					</Link>
				</div>
			)}
		</div>
	)
}

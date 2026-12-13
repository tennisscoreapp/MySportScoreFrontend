import Navbar from '@/components/ui/Navbar'
import { Plus, Settings, Trophy } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'

export default function Home() {
	const t = useTranslations('Index')

	const actions = [
		{
			title: t('quick_actions.tournament_management.title'),
			description: t('quick_actions.tournament_management.description'),
			href: '/tournaments',
			icon: Trophy,
		},
		{
			title: t('quick_actions.create_tournament.title'),
			description: t('quick_actions.create_tournament.description'),
			href: '/tournaments/create',
			icon: Plus,
		},
		{
			title: t('quick_actions.system_settings.title'),
			description: t('quick_actions.system_settings.description'),
			href: '/settings',
			icon: Settings,
		},
	]

	return (
		<div className='min-h-screen bg-paper text-ink'>
			<Navbar />
			<main className='mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12'>
				<div className='mb-10 max-w-2xl'>
					<h1 className='ds-cond mb-2 text-[32px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[40px]'>
						{t('description_1')}
					</h1>
					<p className='text-[16px] text-graphite'>{t('description_2')}</p>
				</div>

				<ul className='divide-y divide-rule border-y border-rule'>
					{actions.map(action => (
						<li key={action.href}>
							<Link
								href={action.href}
								className='group flex items-center gap-4 px-2 py-5 transition-colors hover:bg-wash/60'
							>
								<action.icon
									aria-hidden
									className='size-5 shrink-0 text-graphite group-hover:text-cobalt'
								/>
								<div className='min-w-0'>
									<div className='text-[17px] font-semibold text-ink group-hover:text-cobalt'>
										{action.title}
									</div>
									<p className='text-[14px] text-graphite'>
										{action.description}
									</p>
								</div>
							</Link>
						</li>
					))}
				</ul>
			</main>
		</div>
	)
}

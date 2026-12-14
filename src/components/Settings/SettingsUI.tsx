import { DsButton } from '@/components/ds'
import ClubLogoSettings from '@/components/Settings/ClubLogoSettings'
import OldPairsSettings from '@/components/Settings/OldPairsSettings'
import Navbar from '@/components/ui/Navbar'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { Globe } from 'lucide-react'
import Link from 'next/link'

interface SettingsUIProps {
	t: (key: string) => string
	currentLocale: string
	handleLanguageChange: (value: string) => void
	isPending: boolean
	localeLabels: Record<string, string>
	routing: { locales: string[] }
}

export default function SettingsUI({
	t,
	currentLocale,
	handleLanguageChange,
	isPending,
	localeLabels,
	routing,
}: SettingsUIProps) {
	return (
		<div className='min-h-screen bg-paper text-ink'>
			<Navbar />
			<main className='mx-auto max-w-2xl px-4 py-8 sm:px-6'>
				<h1 className='ds-cond mb-1 text-[28px] font-extrabold leading-[1.1] text-ink sm:text-[36px]'>
					{t('title')}
				</h1>
				<p className='mb-8 text-[15px] text-graphite'>{t('description')}</p>

				<div className='border-y border-rule py-6'>
					<div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
						<div className='flex items-start gap-3'>
							<Globe className='mt-0.5 size-5 shrink-0 text-graphite' />
							<div>
								<h2 className='text-[16px] font-semibold text-ink'>
									{t('language.title')}
								</h2>
								<p className='text-[14px] text-graphite'>
									{t('language.description')}
								</p>
							</div>
						</div>

						<div>
							<Select
								value={currentLocale}
								onValueChange={handleLanguageChange}
								disabled={isPending}
							>
								<SelectTrigger className='w-44'>
									<SelectValue>
										{localeLabels[currentLocale as keyof typeof localeLabels]}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									{routing.locales.map(locale => (
										<SelectItem key={locale} value={locale}>
											<span>
												{localeLabels[locale as keyof typeof localeLabels]}
											</span>
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							{isPending && (
								<p className='mt-2 text-[13px] text-graphite'>
									{t('language.loading')}
								</p>
							)}
						</div>
					</div>
				</div>

				<ClubLogoSettings />

				<OldPairsSettings />

				<div className='mt-6'>
					<Link href='/tournaments'>
						<DsButton>{t('back')}</DsButton>
					</Link>
				</div>
			</main>
		</div>
	)
}

import '@/app/globals.css'
import Providers from '@/utils/provider'
import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import {
	Commissioner,
	Sofia_Sans,
	Sofia_Sans_Semi_Condensed,
} from 'next/font/google'

const pressStart2P = Commissioner({
	variable: '--font-сommissioner',
	subsets: ['cyrillic', 'latin'],
	weight: ['400'],
	preload: true,
})

const sofiaSans = Sofia_Sans({
	variable: '--font-sofia',
	subsets: ['cyrillic', 'latin'],
	weight: ['400', '600', '700'],
	display: 'swap',
})

const sofiaSemiCondensed = Sofia_Sans_Semi_Condensed({
	variable: '--font-sofia-condensed',
	subsets: ['cyrillic', 'latin'],
	weight: ['400', '600', '700', '800'],
	display: 'swap',
})

// generate static params for supported locales
export async function generateStaticParams() {
	return [{ locale: 'en' }, { locale: 'ru' }]
}

export const metadata: Metadata = {
	title: 'Tournament main page',
	description: 'Tournament main page',
}

export default async function LocaleLayout({
	children,
	params,
}: {
	children: React.ReactNode
	params: Promise<{ locale: string }>
}) {
	const { locale } = await params
	const messages = await getMessages()

	return (
		<html lang={locale}>
			<body
				className={`${pressStart2P.variable} ${sofiaSans.variable} ${sofiaSemiCondensed.variable} antialiased min-h-screen`}
				suppressHydrationWarning={true}
			>
				<NextIntlClientProvider messages={messages}>
					<Providers>{children}</Providers>
				</NextIntlClientProvider>
			</body>
		</html>
	)
}

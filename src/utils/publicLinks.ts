import { routing } from '@/i18n/routing'

// path of a shared tournament or group page, prefixed like the rest of the app
export function publicPath(locale: string, token: string, groupId?: string) {
	const prefix = locale === routing.defaultLocale ? '' : `/${locale}`
	const group = groupId ? `/groups/${groupId}` : ''
	return `${prefix}/public/${token}${group}`
}

export function publicPlayoffPath(
	locale: string,
	token: string,
	playoffId: string | number
) {
	const prefix = locale === routing.defaultLocale ? '' : `/${locale}`
	return `${prefix}/public/${token}/playoffs/${playoffId}`
}

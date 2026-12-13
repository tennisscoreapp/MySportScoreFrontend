import { ComponentPropsWithoutRef } from 'react'

const CYRILLIC_RE = /[\u0400-\u04FF]/

export function containsCyrillic(text: string | null | undefined): boolean {
	return Boolean(text && CYRILLIC_RE.test(text))
}

/**
 * Sofia Sans uses Bulgarian Cyrillic glyphs (e.g. "т" shaped like "m") unless
 * the element has lang="ru". Russian pages already set <html lang="ru">; on
 * English pages, mark Cyrillic content such as player names with lang="ru".
 */
export function cyrillicLang(
	text: string | null | undefined,
	pageLocale?: string
): 'ru' | undefined {
	if (pageLocale === 'ru') return undefined
	return containsCyrillic(text) ? 'ru' : undefined
}

export interface CyrillicTextProps
	extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
	text: string
	pageLocale?: string
}

export function CyrillicText({
	text,
	pageLocale,
	lang,
	...rest
}: CyrillicTextProps) {
	return (
		<span lang={lang ?? cyrillicLang(text, pageLocale)} {...rest}>
			{text}
		</span>
	)
}

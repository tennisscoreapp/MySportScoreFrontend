import createMiddleware from 'next-intl/middleware'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { routing } from './i18n/routing'

// server-side checks call the Go API directly instead of going through the proxy
const API_BASE_URL =
	process.env.API_PROXY_TARGET ||
	process.env.NEXT_PUBLIC_API_URL ||
	'http://localhost:5000'

const protectedRoutes = ['/tournaments', '/players']
const authRoutes = ['/auth/login', '/auth/register']
const staticRoutes = ['/']

const handleI18nRouting = createMiddleware({
	...routing,
	localeDetection: true,
})

async function checkResourceAccess(
	pathname: string,
	authToken: string
): Promise<boolean> {
	const pathWithoutLocale = pathname.replace(/^\/(en|ru)/, '') || '/'

	// allow access to base tournaments routes without additional checks
	if (
		pathWithoutLocale === '/tournaments' ||
		pathWithoutLocale.startsWith('/tournaments/create')
	) {
		return true
	}

	// for static routes, skip resource access checks
	if (staticRoutes.includes(pathWithoutLocale)) {
		return true
	}

	const tournamentMatch = pathWithoutLocale.match(/^\/tournaments\/(\d+)/)
	const groupMatch = pathWithoutLocale.match(
		/^\/tournaments\/\d+\/([^\/]+)\/(\d+)/
	)

	try {
		if (tournamentMatch) {
			const tournamentId = tournamentMatch[1]
			const response = await fetch(
				`${API_BASE_URL}/api/v1/tournaments/${tournamentId}`,
				{
					headers: {
						Cookie: `auth_token=${authToken}`,
					},
				}
			)
			return response.ok
		}

		if (groupMatch) {
			const groupId = groupMatch[2]
			const response = await fetch(`${API_BASE_URL}/api/v1/groups/${groupId}`, {
				headers: {
					Cookie: `auth_token=${authToken}`,
				},
			})
			return response.ok
		}

		return true
	} catch (error) {
		console.error('Resource access check failed:', error)
		return false
	}
}

export async function middleware(request: NextRequest) {
	const response = handleI18nRouting(request)

	const { pathname } = request.nextUrl
	const pathWithoutLocale = pathname.replace(/^\/(en|ru)/, '') || '/'

	// skip auth checks for static routes to allow static generation
	if (staticRoutes.includes(pathWithoutLocale)) {
		return response
	}

	let authToken = request.cookies.get('auth_token')?.value

	if (!authToken) {
		const cookieHeader = request.headers.get('cookie')
		if (cookieHeader) {
			const authTokenMatch = cookieHeader.match(/auth_token=([^;]+)/)
			authToken = authTokenMatch?.[1]
		}
	}

	const isProtectedRoute = protectedRoutes.some(route =>
		pathWithoutLocale.startsWith(route)
	)
	const isAuthRoute = authRoutes.some(route =>
		pathWithoutLocale.startsWith(route)
	)

	if (isProtectedRoute) {
		const loginUrl = new URL('/auth/login', request.url)
		const returnTo = `${pathname}${request.nextUrl.search}`
		if (returnTo && returnTo !== '/') {
			loginUrl.searchParams.set('next', returnTo)
		}

		if (!authToken) {
			return NextResponse.redirect(loginUrl)
		}

		try {
			const response = await fetch(`${API_BASE_URL}/api/v1/me`, {
				headers: {
					Cookie: `auth_token=${authToken}`,
				},
			})

			if (!response.ok) {
				return NextResponse.redirect(loginUrl)
			}

			const hasResourceAccess = await checkResourceAccess(pathname, authToken)

			if (!hasResourceAccess) {
				return NextResponse.redirect(new URL('/restricted', request.url))
			}
		} catch (error) {
			console.error('Middleware auth check failed:', error)
			return NextResponse.redirect(loginUrl)
		}
	}

	if (isAuthRoute && authToken) {
		try {
			const response = await fetch(`${API_BASE_URL}/api/v1/me`, {
				headers: {
					Cookie: `auth_token=${authToken}`,
				},
			})

			if (response.ok) {
				return NextResponse.redirect(new URL('/', request.url))
			}
		} catch (error) {
			console.error('Middleware auth check failed:', error)
		}
	}
	return response
}

export const config = {
	matcher: [
		// Match only internationalized pathnames
		// - Match all pathnames except for API routes, static files, and favicon
		// - Support both localized (e.g., /en/tournaments) and root paths (/)
		'/',
		'/(en|ru)/:path*',
		'/((?!api|_next/static|_next/image|favicon.ico).*)',
	],
}

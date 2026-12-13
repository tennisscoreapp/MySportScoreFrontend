import LoginForm from '@/components/auth/LoginForm'
import { Suspense } from 'react'

export default function LoginPage() {
	return (
		<div className='flex min-h-screen items-center justify-center bg-paper px-4 py-12'>
			<Suspense fallback={null}>
				<LoginForm />
			</Suspense>
		</div>
	)
}

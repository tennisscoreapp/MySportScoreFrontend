export default function PublicLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<div className='min-h-screen bg-paper text-ink'>
			<header className='border-b border-rule bg-paper'>
				<div className='mx-auto flex h-14 max-w-[1280px] items-center px-4 sm:px-6'>
					<span className='ds-cond text-[21px] font-extrabold tracking-[-0.01em] text-cobalt'>
						Locomotiv-777
					</span>
				</div>
			</header>
			<main>{children}</main>
		</div>
	)
}

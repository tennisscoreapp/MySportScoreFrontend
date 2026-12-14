'use client'
import { CyrillicText } from '@/components/ds'
import { ClubPlayer } from '@/lib/api/types'
import { findSamePlayer, searchPlayers } from '@/lib/players/names'
import { cn } from '@/utils/shadcn/css'
import { UserPlus } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { KeyboardEvent, useId, useMemo, useState } from 'react'

export type PlayerChoice = { id: number; name: string } | { id?: undefined; name: string }

const MAX_SUGGESTIONS = 8

interface Option {
	key: string
	choice: PlayerChoice
	disabled: boolean
	isNew: boolean
}

interface PlayerPickerProps {
	players: ClubPlayer[]
	/** Players that cannot be picked here, e.g. already in the group. */
	takenIds?: Set<number>
	onPick: (choice: PlayerChoice) => void
	label: string
	disabled?: boolean
	autoFocus?: boolean
}

/**
 * One name field for the club roster: typing lists matching players, and a name
 * nobody on the roster has can be added as a new player. A name that matches an
 * existing player (any case or word order) is never offered as new.
 */
export function PlayerPicker({
	players,
	takenIds,
	onPick,
	label,
	disabled,
	autoFocus,
}: PlayerPickerProps) {
	const t = useTranslations('Roster')
	const locale = useLocale()
	const listId = useId()
	const [query, setQuery] = useState('')
	const [active, setActive] = useState(0)

	const options = useMemo<Option[]>(() => {
		const typed = query.trim().replace(/\s+/g, ' ')
		if (!typed) return []
		const found: Option[] = searchPlayers(players, typed)
			.slice(0, MAX_SUGGESTIONS)
			.map(p => ({
				key: `p${p.id}`,
				choice: { id: p.id, name: p.name },
				disabled: takenIds?.has(p.id) ?? false,
				isNew: false,
			}))
		if (!findSamePlayer(players, typed)) {
			found.push({ key: 'new', choice: { name: typed }, disabled: false, isNew: true })
		}
		return found
	}, [players, query, takenIds])

	const open = options.length > 0
	const current = Math.min(active, options.length - 1)

	const pick = (option: Option | undefined) => {
		if (!option || option.disabled) return
		onPick(option.choice)
		setQuery('')
		setActive(0)
	}

	const move = (step: number) => {
		if (!open) return
		let next = current
		for (let i = 0; i < options.length; i++) {
			next = (next + step + options.length) % options.length
			if (!options[next].disabled) break
		}
		setActive(next)
	}

	const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'ArrowDown') {
			e.preventDefault()
			move(1)
		} else if (e.key === 'ArrowUp') {
			e.preventDefault()
			move(-1)
		} else if (e.key === 'Enter') {
			e.preventDefault()
			pick(options[current])
		} else if (e.key === 'Escape') {
			setQuery('')
		}
	}

	return (
		<div className='relative'>
			<input
				type='text'
				role='combobox'
				aria-label={label}
				aria-expanded={open}
				aria-controls={listId}
				aria-autocomplete='list'
				aria-activedescendant={open ? `${listId}-${current}` : undefined}
				placeholder={label}
				autoComplete='off'
				autoFocus={autoFocus}
				disabled={disabled}
				value={query}
				onChange={e => {
					setQuery(e.target.value)
					setActive(0)
				}}
				onKeyDown={onKeyDown}
				className='h-12 w-full rounded-[6px] border border-[#c5c9d5] bg-paper px-3.5 text-[16px] text-ink placeholder:text-graphite focus-visible:border-cobalt focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-cobalt disabled:opacity-60'
			/>
			{open && (
				<ul
					id={listId}
					role='listbox'
					aria-label={label}
					className='absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-[6px] border border-rule bg-paper shadow-[var(--ds-shadow-float)]'
				>
					{options.map((option, i) => (
						<li
							key={option.key}
							id={`${listId}-${i}`}
							role='option'
							aria-selected={i === current}
							aria-disabled={option.disabled}
							onMouseDown={e => e.preventDefault()}
							onClick={() => pick(option)}
							onMouseEnter={() => !option.disabled && setActive(i)}
							className={cn(
								'flex min-h-11 items-center gap-2 px-3.5 py-2 text-[15px]',
								option.disabled
									? 'cursor-default text-graphite'
									: 'cursor-pointer text-ink',
								i === current && !option.disabled && 'bg-cobalt-wash',
								option.isNew && 'border-t border-rule font-semibold text-cobalt'
							)}
						>
							{option.isNew ? (
								<>
									<UserPlus className='size-4 shrink-0' />
									<span>{t('add_new', { name: option.choice.name })}</span>
								</>
							) : (
								<>
									<CyrillicText text={option.choice.name} pageLocale={locale} />
									{option.disabled && (
										<span className='ml-auto text-[13px]'>{t('already_added')}</span>
									)}
								</>
							)}
						</li>
					))}
				</ul>
			)}
		</div>
	)
}

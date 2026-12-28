import { DependencyList, useLayoutEffect, useRef, useState } from "react";

export type CrosstableSize = "normal" | "full";

const STORAGE_KEY = "crosstable-size";
/** Below this scale the 12px set details stop being readable, so they are hidden. */
const MIN_DETAILS_SCALE = 0.85;

function readStoredSize(): CrosstableSize {
	try {
		return localStorage.getItem(STORAGE_KEY) === "full" ? "full" : "normal";
	} catch {
		return "normal";
	}
}

export function useCrosstableSize(content: DependencyList) {
	const rootRef = useRef<HTMLDivElement>(null);
	const tableRef = useRef<HTMLTableElement>(null);
	const [size, setSizeState] = useState<CrosstableSize>("normal");
	const [overflows, setOverflows] = useState(false);

	useLayoutEffect(() => setSizeState(readStoredSize()), []);

	useLayoutEffect(() => {
		const root = rootRef.current;
		const table = tableRef.current;
		const scroller = table?.parentElement;
		if (!root || !table || !scroller) return;

		const naturalWidth = (compact: boolean) => {
			root.toggleAttribute("data-compact", compact);
			table.style.setProperty("zoom", "1");
			table.style.width = "max-content";
			const width = table.offsetWidth;
			table.style.width = "";
			return width;
		};

		const fit = () => {
			const available = root.clientWidth;
			if (available === 0) return;
			let width = naturalWidth(false);
			setOverflows(width > available);
			if (size === "normal" || width <= available) return;

			if (available / width < MIN_DETAILS_SCALE) width = naturalWidth(true);
			let zoom = Math.min(1, available / width);
			table.style.setProperty("zoom", String(zoom));
			// Borders snap to whole pixels, so the scaled table can end up slightly too wide
			for (
				let i = 0;
				i < 10 && scroller.scrollWidth > scroller.clientWidth;
				i++
			) {
				zoom *= 0.99;
				table.style.setProperty("zoom", String(zoom));
			}
		};

		fit();
		let lastWidth = root.clientWidth;
		const observer = new ResizeObserver(() => {
			if (root.clientWidth === lastWidth) return;
			lastWidth = root.clientWidth;
			fit();
		});
		observer.observe(root);

		let active = true;
		document.fonts?.ready.then(() => {
			if (active) fit();
		});
		return () => {
			active = false;
			observer.disconnect();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [size, ...content]);

	const setSize = (next: CrosstableSize) => {
		setSizeState(next);
		try {
			localStorage.setItem(STORAGE_KEY, next);
		} catch {
			// The choice still applies until the page is closed
		}
	};

	return { rootRef, tableRef, size, setSize, overflows };
}

import { Search } from "lucide-solid";
import { createSignal } from "solid-js";

interface CoordinateSearchProps {
	onSelectLocation: (lat: number, lng: number, name: string) => void;
}

export function CoordinateSearch(props: CoordinateSearchProps) {
	const [query, setQuery] = createSignal("");

	const handleSubmit = (e: SubmitEvent) => {
		e.preventDefault();
		const parts = query()
			.split(",")
			.map((p) => p.trim());
		if (parts.length !== 2) return;

		const lat = Number.parseFloat(parts[0]);
		const lng = Number.parseFloat(parts[1]);
		if (
			Number.isNaN(lat) ||
			Number.isNaN(lng) ||
			lat < -90 ||
			lat > 90 ||
			lng < -180 ||
			lng > 180
		) {
			return;
		}

		props.onSelectLocation(lat, lng, `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
		setQuery("");
	};

	return (
		<form onSubmit={handleSubmit} class="search-box-form">
			<input
				type="text"
				value={query()}
				onInput={(e) => setQuery(e.currentTarget.value)}
				placeholder="lat, lng (e.g. 9.032, 38.7469)"
				class="search-input"
			/>
			<button type="submit" class="search-btn" title="Go to coordinates">
				<Search size={13} />
			</button>
		</form>
	);
}

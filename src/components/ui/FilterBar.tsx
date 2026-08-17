import { For } from "solid-js";
import type { NetworkType } from "@/types";

interface FilterBarProps {
	activeFilter: NetworkType | "all";
	onFilterChange: (filter: NetworkType | "all") => void;
	totalCount: number;
}

const FILTERS: { id: NetworkType | "all"; label: string }[] = [
	{ id: "all", label: "ALL" },
	{ id: "5g", label: "5G" },
	{ id: "fiber", label: "FIBER" },
	{ id: "wifi", label: "WI-FI" },
	{ id: "4g", label: "4G LTE" },
	{ id: "starlink", label: "STARLINK" },
];

interface NetworkPillsProps {
	activeFilter: NetworkType | "all";
	onFilterChange: (filter: NetworkType | "all") => void;
}

export function NetworkPills(props: NetworkPillsProps) {
	return (
		<For each={FILTERS}>
			{(item) => {
				const isActive = () => props.activeFilter === item.id;
				return (
					<button
						type="button"
						onClick={() => props.onFilterChange(item.id)}
						class={`filter-btn ${isActive() ? "active" : ""}`}
					>
						{item.label}
					</button>
				);
			}}
		</For>
	);
}

export function FilterBar(props: FilterBarProps) {
	return (
		<div class="filter-bar-container">
			<NetworkPills
				activeFilter={props.activeFilter}
				onFilterChange={props.onFilterChange}
			/>

			<div class="filter-divider" />

			<span class="filter-count tabular-nums">{props.totalCount} PINS</span>
		</div>
	);
}

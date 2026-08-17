import { X } from "lucide-solid";
import type { AreaTelemetryStats, NetworkType } from "@/types";
import type { MapLayerType } from "../map/MapView";
import { LayerSwitcher } from "../map/MapView";
import { CoordinateSearch } from "./CoordinateSearch";
import { NetworkPills } from "./FilterBar";
import { AreaStatsContent } from "./StatsDrawer";

interface MobileDrawerProps {
	open: boolean;
	onClose: () => void;
	activeLayer: MapLayerType;
	onLayerChange: (layer: MapLayerType) => void;
	activeFilter: NetworkType | "all";
	onFilterChange: (filter: NetworkType | "all") => void;
	totalCount: number;
	stats: AreaTelemetryStats;
	onSelectLocation: (lat: number, lng: number, name: string) => void;
}

export function MobileDrawer(props: MobileDrawerProps) {
	return (
		<>
			<button
				type="button"
				class={`mobile-drawer-backdrop ${props.open ? "visible" : ""}`}
				onClick={props.onClose}
				aria-label="Close menu"
			/>

			<aside class={`mobile-drawer ${props.open ? "open" : ""}`}>
				<div class="drawer-header">
					<span class="drawer-label">DEHNA-NET</span>
					<button
						type="button"
						class="hud-collapse-btn"
						onClick={props.onClose}
						title="Close menu"
					>
						<X size={13} />
					</button>
				</div>

				<section class="drawer-section">
					<span class="drawer-label">SEARCH</span>
					<CoordinateSearch onSelectLocation={props.onSelectLocation} />
				</section>

				<section class="drawer-section">
					<span class="drawer-label">NETWORK FILTER</span>
					<div class="drawer-pills">
						<NetworkPills
							activeFilter={props.activeFilter}
							onFilterChange={props.onFilterChange}
						/>
					</div>
					<span class="filter-count tabular-nums">{props.totalCount} PINS</span>
				</section>

				<section class="drawer-section">
					<span class="drawer-label">MAP THEME</span>
					<div class="drawer-pills">
						<LayerSwitcher
							activeLayer={props.activeLayer}
							onLayerChange={props.onLayerChange}
						/>
					</div>
				</section>

				<section class="drawer-section">
					<span class="drawer-label">AREA RADAR METRICS</span>
					<AreaStatsContent stats={props.stats} />
				</section>
			</aside>
		</>
	);
}

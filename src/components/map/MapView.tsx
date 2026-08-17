import L from "leaflet";
import { createEffect, For, onCleanup, onMount } from "solid-js";
import { clusterRecordsByProximity } from "@/lib/geoCluster";
import type { MapBounds, SpeedTestRecord } from "@/types";
import { createSpeedMarker } from "./SpeedMarker";

export type MapLayerType = "dark" | "detailed" | "satellite";

const LAYER_OPTIONS: { id: MapLayerType; label: string }[] = [
	{ id: "dark", label: "DARK" },
	{ id: "detailed", label: "STREETS" },
	{ id: "satellite", label: "SATELLITE" },
];

interface LayerSwitcherProps {
	activeLayer: MapLayerType;
	onLayerChange: (layer: MapLayerType) => void;
}

export function LayerSwitcher(props: LayerSwitcherProps) {
	return (
		<For each={LAYER_OPTIONS}>
			{(layer) => (
				<button
					type="button"
					onClick={() => props.onLayerChange(layer.id)}
					class={`filter-btn ${props.activeLayer === layer.id ? "active" : ""}`}
					style={{ "font-size": "10px", padding: "5px 8px" }}
				>
					{layer.label}
				</button>
			)}
		</For>
	);
}

interface MapViewProps {
	records: SpeedTestRecord[];
	focusCoords?: [number, number] | null;
	activeLayer: MapLayerType;
	onLayerChange: (layer: MapLayerType) => void;
	onBoundsChange?: (bounds: MapBounds) => void;
	onMapReady?: (map: L.Map) => void;
}

export function MapView(props: MapViewProps) {
	let mapContainer: HTMLDivElement | undefined;
	let map: L.Map | undefined;
	let markerLayerGroup: L.LayerGroup | undefined;
	let currentTileLayer: L.TileLayer | undefined;

	const TILE_CONFIGS: Record<
		MapLayerType,
		{ url: string; options: L.TileLayerOptions }
	> = {
		dark: {
			url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
			options: {
				subdomains: "abcd",
				maxNativeZoom: 19,
				maxZoom: 22,
			},
		},
		detailed: {
			url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
			options: {
				subdomains: "abcd",
				maxNativeZoom: 19,
				maxZoom: 22,
			},
		},
		satellite: {
			url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
			options: {
				maxNativeZoom: 19,
				maxZoom: 22,
			},
		},
	};

	const applyTileLayer = (type: MapLayerType) => {
		if (!map) return;
		if (currentTileLayer) {
			map.removeLayer(currentTileLayer);
		}
		const config = TILE_CONFIGS[type];
		currentTileLayer = L.tileLayer(config.url, config.options).addTo(map);
		if (markerLayerGroup) {
			markerLayerGroup.remove();
			markerLayerGroup.addTo(map);
		}
	};

	onMount(() => {
		if (!mapContainer) return;

		const initialLat = props.focusCoords ? props.focusCoords[0] : 9.032;
		const initialLng = props.focusCoords ? props.focusCoords[1] : 38.7469;

		map = L.map(mapContainer, {
			center: [initialLat, initialLng],
			zoom: 13,
			minZoom: 2,
			maxZoom: 22,
			zoomControl: false,
			attributionControl: false,
		});

		L.control.zoom({ position: "bottomright" }).addTo(map);
		L.control.scale({ imperial: false, position: "bottomright" }).addTo(map);

		// Initial tile layer
		applyTileLayer(props.activeLayer);

		markerLayerGroup = L.layerGroup().addTo(map);

		const emitBounds = () => {
			if (!map || !props.onBoundsChange) return;
			const b = map.getBounds();
			props.onBoundsChange({
				minLat: b.getSouth(),
				maxLat: b.getNorth(),
				minLng: b.getWest(),
				maxLng: b.getEast(),
			});
		};

		map.on("moveend", emitBounds);
		map.on("zoomend", emitBounds);
		emitBounds();

		if (props.onMapReady) {
			props.onMapReady(map);
		}

		onCleanup(() => {
			map?.remove();
		});
	});

	// Reactively update tile layer when activeLayer prop changes
	createEffect(() => {
		const layerType = props.activeLayer;
		if (map) {
			applyTileLayer(layerType);
		}
	});

	// Reactively update markers when records change using 15m clustering
	createEffect(() => {
		const currentRecords = props.records;
		if (!markerLayerGroup) return;

		markerLayerGroup.clearLayers();
		const clusters = clusterRecordsByProximity(currentRecords, 15);

		for (const cluster of clusters) {
			const marker = createSpeedMarker(cluster);
			markerLayerGroup.addLayer(marker);
		}
	});

	// Smoothly fly camera to new focus coordinates
	createEffect(() => {
		const coords = props.focusCoords;
		if (map && coords?.[0] != null && coords?.[1] != null) {
			map.flyTo([coords[0], coords[1]], 14, {
				duration: 1.4,
				easeLinearity: 0.25,
			});
		}
	});

	return (
		<div class="map-viewport">
			<div ref={mapContainer} style={{ width: "100%", height: "100%" }} />

			{/* Floating Map Layer Switcher (Bottom Right) */}
			<div class="layer-switcher">
				<LayerSwitcher
					activeLayer={props.activeLayer}
					onLayerChange={props.onLayerChange}
				/>
			</div>
		</div>
	);
}

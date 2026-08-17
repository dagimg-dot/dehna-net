import {
	createEffect,
	createMemo,
	createSignal,
	onCleanup,
	onMount,
} from "solid-js";
import { type MapLayerType, MapView } from "@/components/map/MapView";
import { SpeedTestHUD } from "@/components/telemetry/SpeedTestHUD";
import { FilterBar } from "@/components/ui/FilterBar";
import { MobileDrawer } from "@/components/ui/MobileDrawer";
import { Navbar } from "@/components/ui/Navbar";
import { StatsDrawer } from "@/components/ui/StatsDrawer";
import { detectLocationAndISP } from "@/lib/telemetry";
import {
	calculateAreaStats,
	fetchSpeedTests,
	subscribeToRealtimeTests,
} from "@/services/speedTestService";
import type {
	MapBounds,
	NetworkType,
	SpeedTestRecord,
	UserNetworkContext,
} from "@/types";

export default function App() {
	const [records, setRecords] = createSignal<SpeedTestRecord[]>([]);
	const [activeFilter, setActiveFilter] = createSignal<NetworkType | "all">(
		"all",
	);
	const [focusCoords, setFocusCoords] = createSignal<[number, number] | null>(
		null,
	);
	const [viewportBounds, setViewportBounds] = createSignal<
		MapBounds | undefined
	>(undefined);
	const [mapLayer, setMapLayer] = createSignal<MapLayerType>("dark");
	const [drawerOpen, setDrawerOpen] = createSignal(false);

	const [userContext, setUserContext] = createSignal<UserNetworkContext>({
		latitude: 9.032,
		longitude: 38.7469,
		city: "Addis Ababa",
		country: "Ethiopia",
		networkType: "5g",
		ispName: "Ethio Telecom 5G",
		isLocating: true,
		source: "default",
	});

	onMount(() => {
		// Initialize telemetry detection
		detectLocationAndISP().then((ctx) => {
			setUserContext(ctx);
			if (ctx.latitude && ctx.longitude) {
				setFocusCoords([ctx.latitude, ctx.longitude]);
			}
		});

		// Fetch initial records
		fetchSpeedTests().then((data) => {
			setRecords(data);
		});

		// Realtime subscription
		const unsubscribe = subscribeToRealtimeTests((newRecord) => {
			setRecords((prev) => [
				newRecord,
				...prev.filter((r) => r.id !== newRecord.id),
			]);
		});

		onCleanup(() => {
			unsubscribe();
		});
	});

	// Refresh records when filter or bounds change
	createEffect(() => {
		const filter = activeFilter();
		const bounds = viewportBounds();

		fetchSpeedTests(bounds, filter).then((data) => {
			setRecords(data);
		});
	});

	const filteredRecords = createMemo(() => {
		const all = records();
		const filter = activeFilter();
		if (filter === "all") return all;
		return all.filter((r) => r.network_type === filter);
	});

	const areaStats = createMemo(() => calculateAreaStats(filteredRecords()));

	const handleTestLogged = (newRecord: SpeedTestRecord) => {
		setRecords((prev) => [
			newRecord,
			...prev.filter((r) => r.id !== newRecord.id),
		]);
		setFocusCoords([newRecord.latitude, newRecord.longitude]);
	};

	const handleLocateMe = async () => {
		setUserContext((prev) => ({ ...prev, isLocating: true }));
		const ctx = await detectLocationAndISP();
		setUserContext(ctx);
		if (ctx.latitude && ctx.longitude) {
			setFocusCoords([ctx.latitude, ctx.longitude]);
		}
	};

	const handleSelectLocation = (lat: number, lng: number, name: string) => {
		setUserContext((prev) => ({
			...prev,
			latitude: lat,
			longitude: lng,
			city: name,
		}));
		setFocusCoords([lat, lng]);
	};

	return (
		<main
			class={`app-container ${mapLayer() === "dark" ? "theme-dark" : "theme-light"}`}
		>
			{/* Leaflet Map Layer */}
			<MapView
				records={filteredRecords()}
				focusCoords={focusCoords()}
				activeLayer={mapLayer()}
				onLayerChange={setMapLayer}
				onBoundsChange={(b) => setViewportBounds(b)}
			/>

			{/* Floating Top Filter Bar */}
			<FilterBar
				activeFilter={activeFilter()}
				onFilterChange={(f) => setActiveFilter(f)}
				totalCount={filteredRecords().length}
			/>

			{/* Top Right Navbar (Search & My Location) */}
			<Navbar
				onSelectLocation={handleSelectLocation}
				onLocateMe={handleLocateMe}
				onOpenMenu={() => setDrawerOpen(true)}
				isLocating={userContext().isLocating}
			/>

			{/* Floating Left Telemetry & Speed Test HUD */}
			<SpeedTestHUD
				userContext={userContext()}
				onUserContextChange={setUserContext}
				onTestLogged={handleTestLogged}
				onFocusMap={(lat, lng) => setFocusCoords([lat, lng])}
			/>

			{/* Floating Bottom Viewport Area Statistics */}
			<StatsDrawer stats={areaStats()} />

			{/* Mobile Left Drawer */}
			<MobileDrawer
				open={drawerOpen()}
				onClose={() => setDrawerOpen(false)}
				activeLayer={mapLayer()}
				onLayerChange={setMapLayer}
				activeFilter={activeFilter()}
				onFilterChange={setActiveFilter}
				totalCount={filteredRecords().length}
				stats={areaStats()}
				onSelectLocation={handleSelectLocation}
			/>
		</main>
	);
}

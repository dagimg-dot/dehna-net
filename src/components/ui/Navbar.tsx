import { MapPin, Menu } from "lucide-solid";
import { isSupabaseConfigured } from "@/lib/supabase";
import { CoordinateSearch } from "./CoordinateSearch";

interface NavbarProps {
	onSelectLocation: (lat: number, lng: number, name: string) => void;
	onLocateMe: () => void;
	onOpenMenu: () => void;
	isLocating: boolean;
}

export function Navbar(props: NavbarProps) {
	return (
		<div class="navbar-container">
			<button
				type="button"
				class="hamburger-btn"
				onClick={props.onOpenMenu}
				title="Open menu"
			>
				<Menu size={14} />
			</button>

			<CoordinateSearch onSelectLocation={props.onSelectLocation} />

			<button
				type="button"
				onClick={props.onLocateMe}
				disabled={props.isLocating}
				class="btn-secondary"
				title="Locate my position"
			>
				<MapPin size={13} style={{ color: "var(--text-primary)" }} />
				<span
					style={{
						"font-family": "var(--font-mono)",
						"font-size": "11px",
					}}
				>
					{props.isLocating ? "LOCATING..." : "MY LOCATION"}
				</span>
			</button>

			<div
				class="sync-badge"
				title={
					isSupabaseConfigured()
						? "Connected to Supabase Realtime Postgres"
						: "Running in local-first fallback mode (Supabase keys not yet provided)"
				}
			>
				<span
					class="sync-dot"
					style={{
						background: isSupabaseConfigured()
							? "var(--speed-gigabit)"
							: "var(--speed-good)",
					}}
				/>
				<span>{isSupabaseConfigured() ? "CLOUD_SYNC" : "LOCAL_MODE"}</span>
			</div>
		</div>
	);
}

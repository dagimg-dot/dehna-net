import { BarChart3, ChevronUp } from "lucide-solid";
import { createSignal } from "solid-js";
import type { AreaTelemetryStats } from "@/types";
import { formatNetworkBadge, getSpeedColor } from "../map/SpeedMarker";

interface StatsDrawerProps {
	stats: AreaTelemetryStats;
}

export function AreaStatsContent(props: { stats: AreaTelemetryStats }) {
	const avgGrade = () => getSpeedColor(props.stats.avgDownload);

	return (
		<>
			<div class="stats-grid">
				<div class="stats-box">
					<div class="stats-box-index">01</div>
					<div class="stats-box-label">AVG DOWN</div>
					<div
						class="stats-box-value tabular-nums"
						style={{ color: avgGrade().hex }}
					>
						{props.stats.avgDownload}{" "}
						<span style={{ "font-size": "9px", color: "var(--text-muted)" }}>
							M
						</span>
					</div>
				</div>

				<div class="stats-box">
					<div class="stats-box-index">02</div>
					<div class="stats-box-label">AVG UP</div>
					<div
						class="stats-box-value tabular-nums"
						style={{ color: "var(--text-primary)" }}
					>
						{props.stats.avgUpload}{" "}
						<span style={{ "font-size": "9px", color: "var(--text-muted)" }}>
							M
						</span>
					</div>
				</div>

				<div class="stats-box">
					<div class="stats-box-index">03</div>
					<div class="stats-box-label">AVG PING</div>
					<div
						class="stats-box-value tabular-nums"
						style={{ color: "var(--text-primary)" }}
					>
						{props.stats.avgPing}{" "}
						<span style={{ "font-size": "9px", color: "var(--text-muted)" }}>
							ms
						</span>
					</div>
				</div>
			</div>

			<div class="stats-footer">
				<span>
					TESTS:{" "}
					<strong style={{ color: "var(--text-primary)" }}>
						{props.stats.totalTests}
					</strong>
				</span>
				<span>
					PRIMARY:{" "}
					<strong style={{ color: "var(--text-primary)" }}>
						{formatNetworkBadge(props.stats.topNetworkType as never)}
					</strong>
				</span>
			</div>
		</>
	);
}

export function StatsDrawer(props: StatsDrawerProps) {
	const [minimized, setMinimized] = createSignal(false);

	return (
		<div class="stats-drawer-container better-panel">
			<div
				class="stats-header"
				style={{
					"border-bottom": minimized() ? "none" : undefined,
					"padding-bottom": minimized() ? "0" : undefined,
				}}
			>
				<div class="stats-title">
					<BarChart3 size={13} style={{ color: "var(--text-primary)" }} />
					<span>AREA RADAR METRICS</span>
				</div>
				<button
					type="button"
					onClick={() => setMinimized(!minimized())}
					class="hud-collapse-btn"
					style={{ width: "20px", height: "20px" }}
				>
					<ChevronUp
						size={11}
						class={`hud-chevron ${minimized() ? "rotated" : ""}`}
					/>
				</button>
			</div>

			<div class={`stats-body ${minimized() ? "collapsed" : ""}`}>
				<div class="stats-body-inner">
					<AreaStatsContent stats={props.stats} />
				</div>
			</div>
		</div>
	);
}

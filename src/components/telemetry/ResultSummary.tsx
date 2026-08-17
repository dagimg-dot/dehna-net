import { MapPin, RotateCcw } from "lucide-solid";
import { Show } from "solid-js";
import type { NetworkType } from "@/types";
import { formatNetworkBadge, getSpeedColor } from "../map/SpeedMarker";

interface ResultSummaryProps {
	downloadMbps: number;
	uploadMbps: number;
	pingMs: number;
	jitterMs?: number;
	networkType: NetworkType;
	ispName?: string;
	city?: string;
	onRetest: () => void;
	onLocatePin: () => void;
}

export function ResultSummary(props: ResultSummaryProps) {
	const grade = () => getSpeedColor(props.downloadMbps);

	return (
		<div class="result-card">
			{/* Top Badge */}
			<div class="result-badge-row">
				<div style={{ display: "flex", "align-items": "center", gap: "8px" }}>
					<span
						style={{
							width: "8px",
							height: "8px",
							"border-radius": "50%",
							background: grade().hex,
						}}
					/>
					<span
						style={{
							"font-size": "11px",
							"font-weight": 700,
							"font-family": "var(--font-mono)",
							"text-transform": "uppercase",
							"letter-spacing": "0.05em",
							color: "var(--text-primary)",
						}}
					>
						{grade().label}
					</span>
				</div>
				<span
					style={{
						"font-size": "10px",
						"font-family": "var(--font-mono)",
						padding: "3px 8px",
						"border-radius": "0px",
						background: "var(--active-pill-bg)",
						border: "1px solid var(--border-subtle)",
						color: "var(--active-pill-text)",
						"font-weight": 600,
					}}
				>
					{formatNetworkBadge(props.networkType)}
				</span>
			</div>

			{/* Primary Metric Grid */}
			<div class="result-main-grid">
				<div class="result-stat-box">
					<span
						style={{
							"font-size": "10px",
							"font-family": "var(--font-mono)",
							"font-weight": 600,
							"text-transform": "uppercase",
							color: "var(--text-muted)",
						}}
					>
						01 DOWNLOAD
					</span>
					<div
						style={{
							display: "flex",
							"align-items": "baseline",
							gap: "4px",
							"margin-top": "4px",
						}}
					>
						<span
							class="tabular-nums"
							style={{
								"font-size": "24px",
								"font-weight": 800,
								color: "var(--text-primary)",
							}}
						>
							{props.downloadMbps.toFixed(1)}
						</span>
						<span
							style={{
								"font-size": "11px",
								"font-family": "var(--font-mono)",
								color: "var(--text-muted)",
							}}
						>
							Mbps
						</span>
					</div>
				</div>

				<div class="result-stat-box">
					<span
						style={{
							"font-size": "10px",
							"font-family": "var(--font-mono)",
							"font-weight": 600,
							"text-transform": "uppercase",
							color: "var(--text-muted)",
						}}
					>
						02 UPLOAD
					</span>
					<div
						style={{
							display: "flex",
							"align-items": "baseline",
							gap: "4px",
							"margin-top": "4px",
						}}
					>
						<span
							class="tabular-nums"
							style={{
								"font-size": "24px",
								"font-weight": 800,
								color: "var(--text-secondary)",
							}}
						>
							{props.uploadMbps.toFixed(1)}
						</span>
						<span
							style={{
								"font-size": "11px",
								"font-family": "var(--font-mono)",
								color: "var(--text-muted)",
							}}
						>
							Mbps
						</span>
					</div>
				</div>
			</div>

			{/* Secondary Metrics */}
			<div class="result-subgrid">
				<div
					style={{
						background: "var(--bg-surface)",
						border: "1px solid var(--border-subtle)",
						padding: "7px 10px",
						"border-radius": "0px",
						display: "flex",
						"justify-content": "space-between",
						"font-size": "11px",
					}}
				>
					<span
						style={{
							color: "var(--text-muted)",
							"font-family": "var(--font-mono)",
						}}
					>
						PING
					</span>
					<span
						class="tabular-nums"
						style={{ "font-weight": 600, color: "var(--text-primary)" }}
					>
						{props.pingMs} ms
					</span>
				</div>
				<div
					style={{
						background: "var(--bg-surface)",
						border: "1px solid var(--border-subtle)",
						padding: "7px 10px",
						"border-radius": "0px",
						display: "flex",
						"justify-content": "space-between",
						"font-size": "11px",
					}}
				>
					<span
						style={{
							color: "var(--text-muted)",
							"font-family": "var(--font-mono)",
						}}
					>
						JITTER
					</span>
					<span
						class="tabular-nums"
						style={{ "font-weight": 600, color: "var(--text-primary)" }}
					>
						{props.jitterMs ? `±${props.jitterMs}ms` : "<1ms"}
					</span>
				</div>
			</div>

			{/* Location & ISP */}
			<div class="result-info-box">
				<div style={{ display: "flex", "justify-content": "space-between" }}>
					<span style={{ color: "var(--text-muted)" }}>LOCATION:</span>
					<span style={{ "font-weight": 500, color: "var(--text-primary)" }}>
						{props.city || "Detected Area"}
					</span>
				</div>
				<Show when={props.ispName}>
					<div
						style={{
							display: "flex",
							"justify-content": "space-between",
							gap: "8px",
						}}
					>
						<span style={{ color: "var(--text-muted)", "flex-shrink": "0" }}>
							CARRIER:
						</span>
						<span
							title={props.ispName}
							style={{
								"font-weight": 500,
								color: "var(--text-primary)",
								"text-overflow": "ellipsis",
								overflow: "hidden",
								"white-space": "nowrap",
							}}
						>
							{props.ispName}
						</span>
					</div>
				</Show>
			</div>

			{/* Action Buttons */}
			<div class="result-actions">
				<button type="button" onClick={props.onLocatePin} class="btn-secondary">
					<MapPin size={13} />
					<span>Focus Map</span>
				</button>
				<button
					type="button"
					onClick={props.onRetest}
					class="btn-primary"
					style={{ padding: "8px 12px" }}
				>
					<RotateCcw size={13} />
					<span>Test Again</span>
				</button>
			</div>
		</div>
	);
}

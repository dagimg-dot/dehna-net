import { createMemo } from "solid-js";
import { getSpeedColor } from "../map/SpeedMarker";

interface SpeedGaugeProps {
	value: number;
	max?: number;
	unit?: string;
	stage: string;
}

export function SpeedGauge(props: SpeedGaugeProps) {
	const maxScale = () => props.max || 300;
	const normalizedSpeed = () => Math.min(props.value, maxScale());
	const percentage = () => Math.min(1, normalizedSpeed() / maxScale());

	const strokeColor = createMemo(() => {
		if (props.stage === "ping") return "var(--speed-fast)";
		if (props.stage === "upload") return "var(--speed-good)";
		return getSpeedColor(props.value).hex;
	});

	// Arc geometry (240 degree sweep)
	const radius = 68;
	const circumference = 2 * Math.PI * radius * (240 / 360);
	const strokeDashoffset = () => circumference * (1 - percentage());

	return (
		<div
			style={{
				position: "relative",
				display: "flex",
				"flex-direction": "column",
				"align-items": "center",
				"justify-content": "center",
				padding: "8px",
			}}
		>
			<svg
				style={{ width: "192px", height: "160px", overflow: "visible" }}
				viewBox="0 0 180 150"
			>
				<title>Speedometer Gauge</title>
				<defs>
					<linearGradient id="gaugeGlow" x1="0%" y1="0%" x2="100%" y2="100%">
						<stop offset="0%" stop-color={strokeColor()} stop-opacity="0.8" />
						<stop offset="100%" stop-color={strokeColor()} stop-opacity="1" />
					</linearGradient>
				</defs>

				{/* Background track arc */}
				<path
					d="M 25 130 A 68 68 0 1 1 155 130"
					fill="none"
					stroke="var(--border-subtle)"
					stroke-width="12"
					stroke-linecap="round"
				/>

				{/* Animated progress arc */}
				<path
					d="M 25 130 A 68 68 0 1 1 155 130"
					fill="none"
					stroke="url(#gaugeGlow)"
					stroke-width="12"
					stroke-linecap="round"
					stroke-dasharray={`${circumference}`}
					stroke-dashoffset={`${strokeDashoffset()}`}
					style={{
						transition: "stroke-dashoffset 0.15s ease-out, stroke 0.3s ease",
					}}
				/>

				{/* Speed scale tick marks */}
				<circle cx="25" cy="130" r="3" fill="var(--text-muted)" />
				<circle cx="90" cy="22" r="3" fill="var(--text-muted)" />
				<circle cx="155" cy="130" r="3" fill="var(--text-muted)" />
			</svg>

			{/* Center Value Display */}
			<div
				style={{
					position: "absolute",
					inset: "0",
					top: "24px",
					display: "flex",
					"flex-direction": "column",
					"align-items": "center",
					"justify-content": "center",
					"pointer-events": "none",
				}}
			>
				<span
					class="tabular-nums"
					style={{
						"font-size": "36px",
						"font-weight": 800,
						"font-family": "var(--font-mono)",
						color: strokeColor(),
						"line-height": 1,
					}}
				>
					{props.value.toFixed(props.value >= 100 ? 0 : 1)}
				</span>
				<span
					style={{
						"font-size": "11px",
						"font-weight": 600,
						"font-family": "var(--font-mono)",
						"text-transform": "uppercase",
						color: "var(--text-muted)",
						"margin-top": "4px",
					}}
				>
					{props.unit || "Mbps"}
				</span>
			</div>
		</div>
	);
}

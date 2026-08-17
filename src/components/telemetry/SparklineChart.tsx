import { createMemo } from "solid-js";

interface SparklineProps {
	samples: number[];
	color?: string;
	height?: number;
}

export function SparklineChart(props: SparklineProps) {
	const points = createMemo(() => {
		const data = props.samples;
		if (!data || data.length < 2) return "";

		const height = props.height || 36;
		const width = 220;
		const maxVal = Math.max(...data, 10);
		const minVal = 0;

		const step = width / (data.length - 1);

		return data
			.map((val, idx) => {
				const x = idx * step;
				const normalized = (val - minVal) / (maxVal - minVal);
				const y = height - normalized * (height - 6) - 3;
				return `${x.toFixed(1)},${y.toFixed(1)}`;
			})
			.join(" ");
	});

	const strokeColor = () => props.color || "#06b6d4";

	return (
		<div class="w-full flex items-center justify-center overflow-hidden py-1">
			<svg
				class="w-full max-w-[240px] h-10 overflow-visible"
				viewBox="0 0 220 36"
			>
				<title>Speed telemetry waveform</title>
				<defs>
					<linearGradient id="sparklineGradient" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stop-color={strokeColor()} stop-opacity="0.3" />
						<stop offset="100%" stop-color={strokeColor()} stop-opacity="0.0" />
					</linearGradient>
				</defs>

				{points() && (
					<polygon
						points={`0,36 ${points()} 220,36`}
						fill="url(#sparklineGradient)"
					/>
				)}

				{points() && (
					<polyline
						fill="none"
						stroke={strokeColor()}
						stroke-width="2.5"
						stroke-linecap="round"
						stroke-linejoin="round"
						points={points()}
						style={{ filter: `drop-shadow(0 0 4px ${strokeColor()})` }}
					/>
				)}
			</svg>
		</div>
	);
}

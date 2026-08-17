import { AlertTriangle, ChevronUp, Zap } from "lucide-solid";
import { createSignal, Match, Show, Switch } from "solid-js";
import { executeSpeedBenchmark } from "@/lib/speedtest";
import { saveSpeedTest } from "@/services/speedTestService";
import type {
	LiveBenchmarkState,
	NetworkType,
	SpeedTestRecord,
	UserNetworkContext,
} from "@/types";
import { NetworkSelector } from "./NetworkSelector";
import { ResultSummary } from "./ResultSummary";
import { SparklineChart } from "./SparklineChart";
import { SpeedGauge } from "./SpeedGauge";

interface SpeedTestHUDProps {
	userContext: UserNetworkContext;
	onUserContextChange: (
		updater: (prev: UserNetworkContext) => UserNetworkContext,
	) => void;
	onTestLogged: (record: SpeedTestRecord) => void;
	onFocusMap: (lat: number, lng: number) => void;
}

export function SpeedTestHUD(props: SpeedTestHUDProps) {
	const [collapsed, setCollapsed] = createSignal(false);
	const [benchmarkState, setBenchmarkState] = createSignal<LiveBenchmarkState>({
		stage: "idle",
		progress: 0,
		currentSpeedMbps: 0,
		pingMs: 0,
		jitterMs: 0,
		downloadMbps: 0,
		uploadMbps: 0,
		historySamples: [],
	});

	const [statusMessage, setStatusMessage] = createSignal("");

	const startSpeedTest = async () => {
		setBenchmarkState((prev) => ({ ...prev, stage: "locating", progress: 5 }));
		setStatusMessage("Locating and verifying connection...");

		const ctx = props.userContext;
		const lat = ctx.latitude ?? 9.032;
		const lng = ctx.longitude ?? 38.7469;

		try {
			const result = await executeSpeedBenchmark((updater) => {
				setBenchmarkState(updater);
			});

			setStatusMessage("Saving result to speed radar...");

			const saveRes = await saveSpeedTest({
				latitude: lat,
				longitude: lng,
				downloadMbps: result.downloadMbps,
				uploadMbps: result.uploadMbps,
				pingMs: result.pingMs,
				jitterMs: result.jitterMs,
				networkType: ctx.networkType,
				ispName: ctx.ispName,
				city: ctx.city,
				country: ctx.country,
			});

			if (saveRes.success && saveRes.record) {
				props.onTestLogged(saveRes.record);
				props.onFocusMap(lat, lng);
				setStatusMessage("Result pinned to radar");
			} else if (saveRes.error) {
				setStatusMessage(saveRes.error);
			}
		} catch (err) {
			setBenchmarkState((prev) => ({
				...prev,
				stage: "error",
				errorMessage:
					err instanceof Error && err.message
						? err.message
						: "Benchmark interrupted. Please check connection.",
			}));
		}
	};

	const resetTest = () => {
		setBenchmarkState({
			stage: "idle",
			progress: 0,
			currentSpeedMbps: 0,
			pingMs: 0,
			jitterMs: 0,
			downloadMbps: 0,
			uploadMbps: 0,
			historySamples: [],
		});
		setStatusMessage("");
	};

	const isTesting = () =>
		["locating", "ping", "download", "upload"].includes(benchmarkState().stage);

	return (
		<aside
			class="hud-panel better-panel"
			style={{
				transform: collapsed() ? "translateY(-4px)" : "translateY(0)",
			}}
		>
			{/* Header */}
			<div
				class="hud-header"
				style={{
					"border-bottom": collapsed() ? "none" : undefined,
					"padding-bottom": collapsed() ? "0" : undefined,
				}}
			>
				<div class="hud-brand">
					<div class="hud-icon-box">
						<Zap size={14} />
					</div>
					<div>
						<h1 class="hud-title">DEHNA-NET</h1>
						<p class="hud-subtitle">SPEED RADAR v0.1</p>
					</div>
				</div>

				<button
					type="button"
					onClick={() => setCollapsed(!collapsed())}
					class="hud-collapse-btn"
					title={collapsed() ? "Expand panel" : "Collapse panel"}
				>
					<ChevronUp
						size={13}
						class={`hud-chevron ${collapsed() ? "rotated" : ""}`}
					/>
				</button>
			</div>

			<div class={`hud-body ${collapsed() ? "collapsed" : ""}`}>
				<div class="hud-body-inner">
					<Switch>
						{/* IDLE STATE */}
						<Match when={benchmarkState().stage === "idle"}>
							<div
								style={{
									display: "flex",
									"flex-direction": "column",
									gap: "14px",
								}}
							>
								<NetworkSelector
									selectedType={props.userContext.networkType}
									onTypeChange={(type: NetworkType) =>
										props.onUserContextChange((prev) => ({
											...prev,
											networkType: type,
										}))
									}
									ispName={props.userContext.ispName}
									onIspChange={(isp: string) =>
										props.onUserContextChange((prev) => ({
											...prev,
											ispName: isp,
										}))
									}
									disabled={isTesting()}
								/>

								<button
									type="button"
									onClick={startSpeedTest}
									class="btn-primary"
									style={{ width: "100%" }}
								>
									<Zap size={14} />
									<span>START SPEED TEST</span>
								</button>
							</div>
						</Match>

						{/* ACTIVE TESTING STATE */}
						<Match when={isTesting()}>
							<div class="testing-container">
								<div class="testing-header">
									<span>PHASE: {benchmarkState().stage}</span>
									<span class="tabular-nums font-mono">
										{benchmarkState().progress}%
									</span>
								</div>

								{/* Progress track */}
								<div class="progress-track">
									<div
										class="progress-fill"
										style={{ width: `${benchmarkState().progress}%` }}
									/>
								</div>

								{/* Gauge */}
								<SpeedGauge
									value={benchmarkState().currentSpeedMbps}
									stage={benchmarkState().stage}
									unit={benchmarkState().stage === "ping" ? "ms" : "Mbps"}
								/>

								{/* Sparkline Waveform */}
								<SparklineChart samples={benchmarkState().historySamples} />

								{/* Live metrics strip */}
								<div class="live-metrics-strip">
									<div class="metric-cell">
										<div class="metric-label">01 PING</div>
										<div class="metric-val tabular-nums">
											{benchmarkState().pingMs}ms
										</div>
									</div>
									<div class="metric-cell">
										<div class="metric-label">02 DOWN</div>
										<div class="metric-val tabular-nums">
											{benchmarkState().downloadMbps.toFixed(1)}M
										</div>
									</div>
									<div class="metric-cell">
										<div class="metric-label">03 UP</div>
										<div
											class="metric-val tabular-nums"
											style={{ color: "var(--text-secondary)" }}
										>
											{benchmarkState().uploadMbps.toFixed(1)}M
										</div>
									</div>
								</div>
							</div>
						</Match>

						{/* COMPLETED STATE */}
						<Match when={benchmarkState().stage === "completed"}>
							<ResultSummary
								downloadMbps={benchmarkState().downloadMbps}
								uploadMbps={benchmarkState().uploadMbps}
								pingMs={benchmarkState().pingMs}
								jitterMs={benchmarkState().jitterMs}
								networkType={props.userContext.networkType}
								ispName={props.userContext.ispName}
								city={props.userContext.city}
								onRetest={resetTest}
								onLocatePin={() => {
									if (
										props.userContext.latitude &&
										props.userContext.longitude
									) {
										props.onFocusMap(
											props.userContext.latitude,
											props.userContext.longitude,
										);
									}
								}}
							/>
						</Match>

						{/* ERROR STATE */}
						<Match when={benchmarkState().stage === "error"}>
							<div
								style={{
									display: "flex",
									"flex-direction": "column",
									"align-items": "center",
									"text-align": "center",
									gap: "10px",
									padding: "8px",
								}}
							>
								<AlertTriangle
									size={22}
									style={{ color: "var(--speed-slow)" }}
								/>
								<p style={{ "font-size": "12px", color: "#fca5a5" }}>
									{benchmarkState().errorMessage || "Speed test failed."}
								</p>
								<button
									type="button"
									onClick={resetTest}
									class="btn-primary"
									style={{ padding: "8px 16px", "font-size": "12px" }}
								>
									Try Again
								</button>
							</div>
						</Match>
					</Switch>

					<Show when={statusMessage()}>
						<div
							style={{
								"font-size": "11px",
								"font-family": "var(--font-mono)",
								"text-align": "center",
								color: "var(--text-muted)",
							}}
						>
							{statusMessage()}
						</div>
					</Show>
				</div>
			</div>
		</aside>
	);
}

import type { LiveBenchmarkState } from "@/types";
import { runDownloadBenchmark } from "./downloadEngine";
import { runPingProbe } from "./pingProbe";
import { runUploadBenchmark } from "./uploadEngine";

export async function executeSpeedBenchmark(
	onStateUpdate: (
		updater: (prev: LiveBenchmarkState) => LiveBenchmarkState,
	) => void,
): Promise<{
	downloadMbps: number;
	uploadMbps: number;
	pingMs: number;
	jitterMs: number;
}> {
	// 1. Ping stage
	onStateUpdate((prev) => ({
		...prev,
		stage: "ping",
		progress: 10,
		historySamples: [],
	}));

	const pingResult = await runPingProbe(6, (rtt) => {
		onStateUpdate((prev) => ({
			...prev,
			pingMs: rtt,
			historySamples: [...prev.historySamples.slice(-25), rtt],
		}));
	});

	onStateUpdate((prev) => ({
		...prev,
		pingMs: pingResult.avgPingMs,
		jitterMs: pingResult.jitterMs,
		progress: 25,
		historySamples: [],
	}));

	// 2. Download stage
	onStateUpdate((prev) => ({
		...prev,
		stage: "download",
		progress: 30,
	}));

	const downloadMbps = await runDownloadBenchmark(6000, (progress) => {
		onStateUpdate((prev) => ({
			...prev,
			currentSpeedMbps: progress.currentMbps,
			downloadMbps: progress.avgMbps,
			progress: 30 + Math.round(progress.progress * 0.4),
			historySamples: [...prev.historySamples.slice(-30), progress.currentMbps],
		}));
	});

	// 3. Upload stage
	onStateUpdate((prev) => ({
		...prev,
		stage: "upload",
		downloadMbps,
		currentSpeedMbps: 0,
		progress: 75,
		historySamples: [],
	}));

	const uploadMbps = await runUploadBenchmark(4500, (progress) => {
		onStateUpdate((prev) => ({
			...prev,
			currentSpeedMbps: progress.currentMbps,
			uploadMbps: progress.avgMbps,
			progress: 75 + Math.round(progress.progress * 0.25),
			historySamples: [...prev.historySamples.slice(-30), progress.currentMbps],
		}));
	});

	// 4. Completed stage
	onStateUpdate((prev) => ({
		...prev,
		stage: "completed",
		progress: 100,
		currentSpeedMbps: downloadMbps,
		downloadMbps,
		uploadMbps,
		pingMs: pingResult.avgPingMs,
		jitterMs: pingResult.jitterMs,
	}));

	return {
		downloadMbps,
		uploadMbps,
		pingMs: pingResult.avgPingMs,
		jitterMs: pingResult.jitterMs,
	};
}

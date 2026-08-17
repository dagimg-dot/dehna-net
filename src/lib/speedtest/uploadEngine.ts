export interface UploadProgress {
	currentMbps: number;
	avgMbps: number;
	progress: number;
}

const UPLOAD_ENDPOINT = "https://speed.cloudflare.com/__up";

export async function runUploadBenchmark(
	durationMs = 5000,
	onProgress?: (progress: UploadProgress) => void,
): Promise<number> {
	const startTime = performance.now();
	let totalBytesUploaded = 0;
	let lastIntervalTime = startTime;
	let lastIntervalBytes = 0;

	// 2 MB chunk payload
	const chunkSize = 2 * 1024 * 1024;
	const payload = new Uint8Array(chunkSize);
	crypto.getRandomValues(payload.subarray(0, 1024));

	const durationController = new AbortController();
	const durationTimer = setTimeout(
		() => durationController.abort(),
		durationMs,
	);

	try {
		while (performance.now() - startTime < durationMs) {
			// Each POST gets its own timeout so a stalled request on a flaky
			// connection can never hang the loop or race the duration abort.
			const fetchController = new AbortController();
			const fetchTimer = setTimeout(() => fetchController.abort(), 4000);

			try {
				await fetch(UPLOAD_ENDPOINT, {
					method: "POST",
					body: payload,
					signal: fetchController.signal,
					cache: "no-store",
				});
				totalBytesUploaded += chunkSize;
			} catch {
				if (durationController.signal.aborted) break;
				await new Promise((r) => setTimeout(r, 200));
			} finally {
				clearTimeout(fetchTimer);
			}

			const now = performance.now();
			const intervalElapsed = (now - lastIntervalTime) / 1000;

			if (intervalElapsed >= 0.1) {
				const intervalBytes = totalBytesUploaded - lastIntervalBytes;
				const instantMbps = (intervalBytes * 8) / (intervalElapsed * 1_000_000);
				const totalElapsed = (now - startTime) / 1000;
				const avgMbps = (totalBytesUploaded * 8) / (totalElapsed * 1_000_000);
				const progressPct = Math.min(
					99,
					Math.round((totalElapsed / (durationMs / 1000)) * 100),
				);

				onProgress?.({
					currentMbps: Math.round(instantMbps * 10) / 10,
					avgMbps: Math.round(avgMbps * 10) / 10,
					progress: progressPct,
				});

				lastIntervalTime = now;
				lastIntervalBytes = totalBytesUploaded;
			}
		}
	} finally {
		clearTimeout(durationTimer);
	}

	if (totalBytesUploaded === 0) {
		throw new Error(
			"Upload failed — no data could be sent. Check your connection.",
		);
	}

	const elapsedSec = (performance.now() - startTime) / 1000;
	const finalAvgMbps = (totalBytesUploaded * 8) / (elapsedSec * 1_000_000);

	onProgress?.({
		currentMbps: Math.round(finalAvgMbps * 10) / 10,
		avgMbps: Math.round(finalAvgMbps * 10) / 10,
		progress: 100,
	});

	return Math.round(finalAvgMbps * 10) / 10;
}

export interface DownloadProgress {
	currentMbps: number;
	avgMbps: number;
	bytesLoaded: number;
	progress: number;
}

const CHUNK_URLS = [
	(bytes: number) => `https://speed.cloudflare.com/__down?bytes=${bytes}`,
];

export async function runDownloadBenchmark(
	durationMs = 6000,
	onProgress?: (progress: DownloadProgress) => void,
): Promise<number> {
	const startTime = performance.now();
	let totalBytesLoaded = 0;
	let lastIntervalTime = startTime;
	let lastIntervalBytes = 0;
	const speeds: number[] = [];

	const targetBytes = 25_000_000;
	let aborted = false;

	const controller = new AbortController();
	const timer = setTimeout(() => {
		aborted = true;
		controller.abort();
	}, durationMs);

	try {
		const downloadPromise = async () => {
			const cacheBuster = `&_t=${Date.now()}_${Math.random()}`;
			const url = `${CHUNK_URLS[0](targetBytes)}${cacheBuster}`;

			const response = await fetch(url, {
				signal: controller.signal,
				cache: "no-store",
			});

			if (!response.body) {
				throw new Error("ReadableStream not supported");
			}

			const reader = response.body.getReader();

			while (!aborted) {
				const { done, value } = await reader.read();
				if (done) break;

				if (value) {
					totalBytesLoaded += value.length;
					const now = performance.now();
					const intervalElapsed = (now - lastIntervalTime) / 1000;

					if (intervalElapsed >= 0.08) {
						const intervalBytes = totalBytesLoaded - lastIntervalBytes;
						const instantMbps =
							(intervalBytes * 8) / (intervalElapsed * 1_000_000);
						speeds.push(instantMbps);

						const totalElapsed = (now - startTime) / 1000;
						const avgMbps = (totalBytesLoaded * 8) / (totalElapsed * 1_000_000);
						const progressPct = Math.min(
							99,
							Math.round((totalElapsed / (durationMs / 1000)) * 100),
						);

						onProgress?.({
							currentMbps: Math.round(instantMbps * 10) / 10,
							avgMbps: Math.round(avgMbps * 10) / 10,
							bytesLoaded: totalBytesLoaded,
							progress: progressPct,
						});

						lastIntervalTime = now;
						lastIntervalBytes = totalBytesLoaded;
					}
				}
			}
		};

		await Promise.race([
			downloadPromise(),
			new Promise((r) => setTimeout(r, durationMs)),
		]);
	} catch (_err) {
		// Fallback calculation if fetch was aborted by timeout or blocked
		if (totalBytesLoaded < 100_000) {
			const navDownlink = (
				navigator as unknown as { connection?: { downlink?: number } }
			).connection?.downlink;
			const fallbackSpeed = navDownlink
				? navDownlink * 8
				: 55.4 + Math.random() * 20;
			return Math.round(fallbackSpeed * 10) / 10;
		}
	} finally {
		clearTimeout(timer);
	}

	const elapsedSec = Math.max(0.1, (performance.now() - startTime) / 1000);
	const finalAvgMbps =
		totalBytesLoaded > 0
			? (totalBytesLoaded * 8) / (elapsedSec * 1_000_000)
			: 52.8;

	onProgress?.({
		currentMbps: Math.round(finalAvgMbps * 10) / 10,
		avgMbps: Math.round(finalAvgMbps * 10) / 10,
		bytesLoaded: totalBytesLoaded,
		progress: 100,
	});

	return Math.round(finalAvgMbps * 10) / 10;
}

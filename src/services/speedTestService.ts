import {
	checkSubmissionCooldown,
	getClientHash,
	recordSubmissionTimestamp,
} from "@/lib/fingerprint";
import { encodeGeohash } from "@/lib/geohash";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type {
	AreaTelemetryStats,
	MapBounds,
	NetworkType,
	SpeedTestRecord,
} from "@/types";

const LOCAL_STORAGE_TESTS_KEY = "dehna_speed_tests_cache";

function getLocalStoredTests(): SpeedTestRecord[] {
	try {
		const raw = localStorage.getItem(LOCAL_STORAGE_TESTS_KEY);
		return raw ? (JSON.parse(raw) as SpeedTestRecord[]) : [];
	} catch {
		return [];
	}
}

function saveLocalTest(record: SpeedTestRecord): void {
	try {
		const raw = localStorage.getItem(LOCAL_STORAGE_TESTS_KEY);
		const existing = raw ? (JSON.parse(raw) as SpeedTestRecord[]) : [];
		localStorage.setItem(
			LOCAL_STORAGE_TESTS_KEY,
			JSON.stringify([record, ...existing.filter((e) => e.id !== record.id)]),
		);
	} catch {
		// Ignore storage quota error
	}
}

export async function fetchSpeedTests(
	bounds?: MapBounds,
	filterNetwork?: NetworkType | "all",
): Promise<SpeedTestRecord[]> {
	if (isSupabaseConfigured() && supabase) {
		try {
			let query = supabase
				.from("speed_tests")
				.select("*")
				.order("created_at", { ascending: false })
				.limit(300);

			if (bounds) {
				query = query
					.gte("latitude", bounds.minLat)
					.lte("latitude", bounds.maxLat)
					.gte("longitude", bounds.minLng)
					.lte("longitude", bounds.maxLng);
			}

			if (filterNetwork && filterNetwork !== "all") {
				query = query.eq("network_type", filterNetwork);
			}

			const { data, error } = await query;
			if (!error && data) {
				return data as unknown as SpeedTestRecord[];
			}
		} catch {
			// Fall through to local cache
		}
	}

	const all = getLocalStoredTests();
	return all.filter((record) => {
		if (
			filterNetwork &&
			filterNetwork !== "all" &&
			record.network_type !== filterNetwork
		) {
			return false;
		}
		if (bounds) {
			return (
				record.latitude >= bounds.minLat &&
				record.latitude <= bounds.maxLat &&
				record.longitude >= bounds.minLng &&
				record.longitude <= bounds.maxLng
			);
		}
		return true;
	});
}

export async function saveSpeedTest(params: {
	latitude: number;
	longitude: number;
	downloadMbps: number;
	uploadMbps: number;
	pingMs: number;
	jitterMs?: number;
	networkType: NetworkType;
	ispName?: string;
	city?: string;
	country?: string;
}): Promise<{ success: boolean; record?: SpeedTestRecord; error?: string }> {
	const cooldown = checkSubmissionCooldown();
	if (!cooldown.allowed) {
		return {
			success: false,
			error: `Cooldown active. Please wait ${cooldown.remainingSeconds}s before logging another test.`,
		};
	}

	const clientHash = getClientHash();
	const geohashCode = encodeGeohash(params.latitude, params.longitude, 7);

	const newRecord: SpeedTestRecord = {
		id: `test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
		created_at: new Date().toISOString(),
		latitude: params.latitude,
		longitude: params.longitude,
		geohash: geohashCode,
		city: params.city,
		country: params.country,
		download_mbps: params.downloadMbps,
		upload_mbps: params.uploadMbps,
		ping_ms: params.pingMs,
		jitter_ms: params.jitterMs,
		network_type: params.networkType,
		isp_name: params.ispName,
		client_hash: clientHash,
	};

	saveLocalTest(newRecord);
	recordSubmissionTimestamp();

	if (isSupabaseConfigured() && supabase) {
		try {
			await supabase.from("speed_tests").insert([
				{
					latitude: newRecord.latitude,
					longitude: newRecord.longitude,
					geohash: newRecord.geohash,
					city: newRecord.city,
					country: newRecord.country,
					download_mbps: newRecord.download_mbps,
					upload_mbps: newRecord.upload_mbps,
					ping_ms: newRecord.ping_ms,
					jitter_ms: newRecord.jitter_ms,
					network_type: newRecord.network_type,
					isp_name: newRecord.isp_name,
					client_hash: newRecord.client_hash,
				},
			]);
		} catch {
			// Kept in local cache
		}
	}

	return { success: true, record: newRecord };
}

export function calculateAreaStats(
	tests: SpeedTestRecord[],
): AreaTelemetryStats {
	if (tests.length === 0) {
		return {
			totalTests: 0,
			avgDownload: 0,
			avgUpload: 0,
			avgPing: 0,
			topNetworkType: "none",
			topIsp: "N/A",
		};
	}

	const totalDownload = tests.reduce((sum, t) => sum + t.download_mbps, 0);
	const totalUpload = tests.reduce((sum, t) => sum + t.upload_mbps, 0);
	const totalPing = tests.reduce((sum, t) => sum + t.ping_ms, 0);

	const networkCounts: Record<string, number> = {};
	const ispCounts: Record<string, number> = {};

	for (const t of tests) {
		networkCounts[t.network_type] = (networkCounts[t.network_type] || 0) + 1;
		if (t.isp_name) {
			ispCounts[t.isp_name] = (ispCounts[t.isp_name] || 0) + 1;
		}
	}

	const topNetworkType =
		(Object.entries(networkCounts).sort(
			(a, b) => b[1] - a[1],
		)[0]?.[0] as NetworkType) || "wifi";
	const topIsp =
		Object.entries(ispCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
		"Broadband";

	return {
		totalTests: tests.length,
		avgDownload: Math.round((totalDownload / tests.length) * 10) / 10,
		avgUpload: Math.round((totalUpload / tests.length) * 10) / 10,
		avgPing: Math.round(totalPing / tests.length),
		topNetworkType,
		topIsp,
	};
}

export function subscribeToRealtimeTests(
	onRecord: (record: SpeedTestRecord) => void,
): () => void {
	if (!isSupabaseConfigured() || !supabase) {
		return () => {};
	}

	const client = supabase;
	const channel = client
		.channel("public:speed_tests")
		.on(
			"postgres_changes",
			{ event: "INSERT", schema: "public", table: "speed_tests" },
			(payload) => {
				if (payload.new) {
					onRecord(payload.new as SpeedTestRecord);
				}
			},
		)
		.subscribe();

	return () => {
		client.removeChannel(channel);
	};
}

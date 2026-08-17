export type NetworkType =
	| "5g"
	| "4g"
	| "wifi"
	| "fiber"
	| "starlink"
	| "cable"
	| "lte"
	| "dsl"
	| "other";

export interface SpeedTestRecord {
	id: string;
	created_at: string;
	latitude: number;
	longitude: number;
	geohash: string;
	city?: string;
	country?: string;
	download_mbps: number;
	upload_mbps: number;
	ping_ms: number;
	jitter_ms?: number;
	network_type: NetworkType;
	isp_name?: string;
	client_hash: string;
}

export type BenchmarkStage =
	| "idle"
	| "locating"
	| "ping"
	| "download"
	| "upload"
	| "completed"
	| "error";

export interface LiveBenchmarkState {
	stage: BenchmarkStage;
	progress: number;
	currentSpeedMbps: number;
	pingMs: number;
	jitterMs: number;
	downloadMbps: number;
	uploadMbps: number;
	errorMessage?: string;
	historySamples: number[];
}

export interface UserNetworkContext {
	latitude: number | null;
	longitude: number | null;
	city: string;
	country: string;
	networkType: NetworkType;
	ispName: string;
	isLocating: boolean;
	locationAccuracy?: number;
	source: "gps" | "ip" | "manual" | "default";
}

export interface MapBounds {
	minLat: number;
	maxLat: number;
	minLng: number;
	maxLng: number;
}

export interface AreaTelemetryStats {
	totalTests: number;
	avgDownload: number;
	avgUpload: number;
	avgPing: number;
	topNetworkType: NetworkType | "none";
	topIsp: string;
}

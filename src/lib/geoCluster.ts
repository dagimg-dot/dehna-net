import type { SpeedTestRecord } from "@/types";

export interface ClusteredPinData {
	id: string;
	latitude: number;
	longitude: number;
	latest: SpeedTestRecord;
	history: SpeedTestRecord[];
	count: number;
}

export function getDistanceMeters(
	lat1: number,
	lon1: number,
	lat2: number,
	lon2: number,
): number {
	const R = 6371000; // Radius of Earth in meters
	const dLat = ((lat2 - lat1) * Math.PI) / 180;
	const dLon = ((lon2 - lon1) * Math.PI) / 180;
	const a =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos((lat1 * Math.PI) / 180) *
			Math.cos((lat2 * Math.PI) / 180) *
			Math.sin(dLon / 2) *
			Math.sin(dLon / 2);
	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	return R * c;
}

export function clusterRecordsByProximity(
	records: SpeedTestRecord[],
	radiusMeters = 15,
): ClusteredPinData[] {
	if (!records || records.length === 0) return [];

	// Sort chronologically newest first
	const sorted = [...records].sort(
		(a, b) =>
			new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
	);

	const clusters: ClusteredPinData[] = [];

	for (const record of sorted) {
		const matchingCluster = clusters.find((c) => {
			const dist = getDistanceMeters(
				c.latitude,
				c.longitude,
				record.latitude,
				record.longitude,
			);
			return (
				dist <= radiusMeters ||
				(c.latest.client_hash === record.client_hash && dist <= 25)
			);
		});

		if (matchingCluster) {
			matchingCluster.history.push(record);
			matchingCluster.count += 1;
		} else {
			clusters.push({
				id: record.id,
				latitude: record.latitude,
				longitude: record.longitude,
				latest: record,
				history: [record],
				count: 1,
			});
		}
	}

	return clusters;
}

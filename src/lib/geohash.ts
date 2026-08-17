import geohash from "ngeohash";

export function encodeGeohash(lat: number, lng: number, precision = 7): string {
	return geohash.encode(lat, lng, precision);
}

export function decodeGeohash(hash: string): {
	latitude: number;
	longitude: number;
} {
	const decoded = geohash.decode(hash);
	return {
		latitude: decoded.latitude,
		longitude: decoded.longitude,
	};
}

export function getGeohashNeighbors(hash: string): string[] {
	const neighbors = geohash.neighbors(hash);
	return [hash, ...neighbors];
}

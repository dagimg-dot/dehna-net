import type { NetworkType, UserNetworkContext } from "@/types";

interface ExtendedNetworkInformation {
	effectiveType?: string;
	type?: string;
	downlink?: number;
	rtt?: number;
}

export function detectBrowserNetworkHint(): {
	type: NetworkType;
	ispName: string;
} {
	const nav = navigator as unknown as {
		connection?: ExtendedNetworkInformation;
	};
	const conn = nav.connection;

	let type: NetworkType = "wifi";

	if (conn?.effectiveType === "4g") {
		type = "5g";
	} else if (conn?.effectiveType === "3g" || conn?.effectiveType === "2g") {
		type = "4g";
	}

	if (conn?.type === "cellular") {
		type = "5g";
	} else if (conn?.type === "wifi") {
		type = "wifi";
	} else if (conn?.type === "ethernet") {
		type = "fiber";
	}

	return {
		type,
		ispName: "",
	};
}

export async function detectLocationAndISP(): Promise<UserNetworkContext> {
	const hint = detectBrowserNetworkHint();

	const defaultContext: UserNetworkContext = {
		latitude: 9.032, // Default to Addis Ababa / Global focal point
		longitude: 38.7469,
		city: "Addis Ababa",
		country: "Ethiopia",
		networkType: hint.type,
		ispName: "Ethio Telecom",
		isLocating: false,
		source: "default",
	};

	try {
		const gpsCoords = await new Promise<{
			lat: number;
			lng: number;
			accuracy: number;
		} | null>((resolve) => {
			if (!navigator.geolocation) {
				resolve(null);
				return;
			}

			navigator.geolocation.getCurrentPosition(
				(pos) => {
					resolve({
						lat: pos.coords.latitude,
						lng: pos.coords.longitude,
						accuracy: pos.coords.accuracy,
					});
				},
				() => resolve(null),
				{ timeout: 5000, enableHighAccuracy: true, maximumAge: 60000 },
			);
		});

		// Reverse geocode or fetch IP metadata
		let city = defaultContext.city;
		let country = defaultContext.country;
		let isp = defaultContext.ispName;

		try {
			const ipRes = await fetch("https://ipapi.co/json/", {
				cache: "no-store",
			});
			if (ipRes.ok) {
				const ipData = await ipRes.json();
				if (ipData.city) city = ipData.city;
				if (ipData.country_name) country = ipData.country_name;
				if (ipData.org) isp = ipData.org.replace(/^AS\d+\s+/, "");

				if (!gpsCoords && ipData.latitude && ipData.longitude) {
					return {
						latitude: Number(ipData.latitude),
						longitude: Number(ipData.longitude),
						city,
						country,
						networkType: hint.type,
						ispName: isp,
						isLocating: false,
						source: "ip",
					};
				}
			}
		} catch {
			// Ignore IP lookup failure
		}

		if (gpsCoords) {
			return {
				latitude: gpsCoords.lat,
				longitude: gpsCoords.lng,
				locationAccuracy: gpsCoords.accuracy,
				city,
				country,
				networkType: hint.type,
				ispName: isp,
				isLocating: false,
				source: "gps",
			};
		}

		return defaultContext;
	} catch {
		return defaultContext;
	}
}

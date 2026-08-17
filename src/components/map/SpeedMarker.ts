import L from "leaflet";
import type { ClusteredPinData } from "@/lib/geoCluster";
import type { NetworkType } from "@/types";

export function getSpeedColor(downloadMbps: number): {
	hex: string;
	label: string;
	textHex: string;
} {
	if (downloadMbps >= 150)
		return { hex: "#10b981", textHex: "#000000", label: "Gigabit" };
	if (downloadMbps >= 50)
		return { hex: "#38bdf8", textHex: "#000000", label: "High Speed" };
	if (downloadMbps >= 15)
		return { hex: "#f59e0b", textHex: "#000000", label: "Standard" };
	return { hex: "#ef4444", textHex: "#ffffff", label: "Slow" };
}

export function formatNetworkBadge(type: NetworkType): string {
	switch (type) {
		case "5g":
			return "5G";
		case "4g":
			return "4G LTE";
		case "wifi":
			return "WI-FI";
		case "fiber":
			return "FIBER";
		case "starlink":
			return "STARLINK";
		case "cable":
			return "CABLE";
		case "dsl":
			return "DSL";
		default:
			return "BROADBAND";
	}
}

export function createSpeedMarker(cluster: ClusteredPinData): L.Marker {
	const latestTest = cluster.latest;
	const color = getSpeedColor(latestTest.download_mbps);
	const width = Math.min(
		54,
		Math.max(
			34,
			Math.round(30 + Math.log10(Math.max(1, latestTest.download_mbps)) * 8),
		),
	);
	const height = 24;

	const countBadge =
		cluster.count > 1
			? `<span style="font-size: 8px; font-weight: 800; opacity: 0.8; margin-left: 2px;">•${cluster.count}</span>`
			: "";

	const iconHtml = `
		<div style="position: relative; width: ${width}px; height: ${height}px; display: flex; align-items: center; justify-content: center; box-sizing: border-box;">
			<div class="speed-pulse-ring" style="position: absolute; inset: -4px; border: 1px solid ${color.hex}; opacity: 0.6;"></div>
			<div class="speed-marker-pin" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; text-align: center; line-height: 1; font-family: var(--font-mono); font-size: 11px; font-weight: 700; background: ${color.hex}; color: ${color.textHex}; border: 1px solid #ffffff;">
				<span style="display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; line-height: 1; text-align: center; transform: translateY(-0.5px);">${Math.round(latestTest.download_mbps)}${countBadge}</span>
			</div>
		</div>
	`;

	const customIcon = L.divIcon({
		className: "custom-speed-pin",
		html: iconHtml,
		iconSize: [width, height],
		iconAnchor: [width / 2, height / 2],
		popupAnchor: [0, -height / 2 - 6],
	});

	const timeAgo = formatTimeAgo(latestTest.created_at);
	const coordsText = `${latestTest.latitude.toFixed(4)}, ${latestTest.longitude.toFixed(4)}`;

	// Build historical tests list if multiple tests exist for this location
	let historySectionHtml = "";
	if (cluster.history.length > 1) {
		const historyItems = cluster.history
			.map((h, i) => {
				const isCurrent = i === 0;
				const hColor = getSpeedColor(h.download_mbps).hex;
				const hTime = formatTimeAgo(h.created_at);
				return `
				<div style="display: flex; align-items: center; justify-content: space-between; padding: 4px 6px; background: ${isCurrent ? "var(--bg-surface-hover)" : "transparent"}; border: 1px solid ${isCurrent ? "var(--border-subtle-hover)" : "transparent"}; font-family: var(--font-mono); font-size: 10px;">
					<div style="display: flex; align-items: center; gap: 6px;">
						<span style="width: 6px; height: 6px; background: ${hColor};"></span>
						<span style="font-weight: 700; color: var(--text-primary);">${h.download_mbps.toFixed(1)}M</span>
						<span style="color: var(--text-muted); font-size: 9px;">${formatNetworkBadge(h.network_type)}</span>
					</div>
					<div style="color: var(--text-muted); font-size: 9px;">${hTime}</div>
				</div>
			`;
			})
			.join("");

		historySectionHtml = `
			<div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--border-subtle);">
				<div style="font-family: var(--font-mono); font-size: 9px; font-weight: 700; text-transform: uppercase; color: var(--text-muted); margin-bottom: 6px; display: flex; justify-content: space-between;">
					<span>TEST HISTORY</span>
					<span style="color: var(--text-primary);">${cluster.history.length} LOGS</span>
				</div>
				<div class="popup-history-scroll" style="display: flex; flex-direction: column; gap: 3px; max-height: 120px; overflow-y: auto;">
					${historyItems}
				</div>
			</div>
		`;
	}

	const popupContent = `
		<div style="padding: 14px 16px; min-width: 250px; font-family: var(--font-sans); background: var(--bg-panel-solid); color: var(--text-primary); border: 1px solid var(--border-strong);">
			<div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid var(--border-subtle);">
				<span style="font-family: var(--font-mono); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; background: var(--bg-surface); border: 1px solid var(--border-subtle); padding: 2px 6px; color: ${color.hex};">
					${formatNetworkBadge(latestTest.network_type)}
				</span>
				<span style="font-family: var(--font-mono); font-size: 10px; color: var(--text-muted);">${timeAgo}</span>
			</div>

			<div style="margin-bottom: 12px;">
				<div style="font-size: 26px; font-weight: 800; font-family: var(--font-mono); color: var(--text-primary); line-height: 1.1;">
					${latestTest.download_mbps.toFixed(1)} <span style="font-size: 11px; font-weight: 500; color: var(--text-muted);">Mbps</span>
				</div>
				<div style="font-size: 11px; color: var(--text-secondary); margin-top: 4px;">
					${latestTest.city || "Location"} ${latestTest.country ? `• ${latestTest.country}` : ""}
				</div>
			</div>

			<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding-top: 8px; border-top: 1px solid var(--border-subtle);">
				<div style="background: var(--bg-surface); border: 1px solid var(--border-subtle); padding: 6px 8px;">
					<div style="font-family: var(--font-mono); font-size: 9px; color: var(--text-muted); text-transform: uppercase;">01 Upload</div>
					<div style="font-family: var(--font-mono); font-size: 13px; font-weight: 700; color: var(--text-primary); margin-top: 2px;">${latestTest.upload_mbps.toFixed(1)} <span style="font-size: 9px; color: var(--text-muted);">Mbps</span></div>
				</div>
				<div style="background: var(--bg-surface); border: 1px solid var(--border-subtle); padding: 6px 8px;">
					<div style="font-family: var(--font-mono); font-size: 9px; color: var(--text-muted); text-transform: uppercase;">02 Ping</div>
					<div style="font-family: var(--font-mono); font-size: 13px; font-weight: 700; color: var(--text-primary); margin-top: 2px;">${latestTest.ping_ms}ms <span style="font-size: 9px; color: var(--text-muted);">${latestTest.jitter_ms ? `±${latestTest.jitter_ms}ms` : ""}</span></div>
				</div>
			</div>

			<div style="margin-top: 8px; font-family: var(--font-mono); font-size: 10px; color: var(--text-muted); display: flex; flex-direction: column; gap: 3px;">
				${latestTest.isp_name ? `<div style="display: flex; justify-content: space-between; gap: 8px;"><span style="flex-shrink: 0;">CARRIER:</span><span title="${latestTest.isp_name.replaceAll('"', "&quot;")}" style="color: var(--text-primary); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${latestTest.isp_name}</span></div>` : ""}
				<div>COORDS: <span style="color: var(--text-secondary);">${coordsText}</span></div>
			</div>

			${historySectionHtml}
		</div>
	`;

	const marker = L.marker([latestTest.latitude, latestTest.longitude], {
		icon: customIcon,
	});
	marker.bindPopup(popupContent, {
		maxWidth: 320,
		minWidth: 250,
		closeButton: false,
	});
	return marker;
}

function formatTimeAgo(dateString: string): string {
	const now = Date.now();
	const then = new Date(dateString).getTime();
	const diffSec = Math.max(1, Math.round((now - then) / 1000));

	if (diffSec < 60) return `${diffSec}s ago`;
	const diffMin = Math.round(diffSec / 60);
	if (diffMin < 60) return `${diffMin}m ago`;
	const diffHour = Math.round(diffMin / 60);
	if (diffHour < 24) return `${diffHour}h ago`;
	const diffDays = Math.round(diffHour / 24);
	return `${diffDays}d ago`;
}

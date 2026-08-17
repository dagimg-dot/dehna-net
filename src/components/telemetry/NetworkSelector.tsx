import { Activity, Cable, Radio, Signal, Wifi, Zap } from "lucide-solid";
import { For } from "solid-js";
import type { NetworkType } from "@/types";

interface NetworkSelectorProps {
	selectedType: NetworkType;
	onTypeChange: (type: NetworkType) => void;
	ispName: string;
	onIspChange: (isp: string) => void;
	disabled?: boolean;
}

const NETWORK_OPTIONS: {
	id: NetworkType;
	index: string;
	label: string;
	icon: typeof Zap;
}[] = [
	{ id: "5g", index: "01", label: "5G", icon: Zap },
	{ id: "fiber", index: "02", label: "Fiber", icon: Activity },
	{ id: "wifi", index: "03", label: "Wi-Fi", icon: Wifi },
	{ id: "4g", index: "04", label: "4G LTE", icon: Signal },
	{ id: "starlink", index: "05", label: "Starlink", icon: Radio },
	{ id: "cable", index: "06", label: "Cable", icon: Cable },
];

export function NetworkSelector(props: NetworkSelectorProps) {
	return (
		<div class="network-selector">
			<div class="selector-header">
				<span>CHOOSE NETWORK TYPE</span>
				<span style={{ color: "var(--text-primary)", "font-weight": 600 }}>
					[{props.selectedType.toUpperCase()}]
				</span>
			</div>

			{/* Network Pills Grid */}
			<div class="network-grid">
				<For each={NETWORK_OPTIONS}>
					{(item) => {
						const isSelected = () => props.selectedType === item.id;
						const IconComponent = item.icon;
						return (
							<button
								type="button"
								disabled={props.disabled}
								onClick={() => props.onTypeChange(item.id)}
								class={`network-pill ${isSelected() ? "active" : ""}`}
							>
								<IconComponent size={12} />
								<span>{item.label}</span>
							</button>
						);
					}}
				</For>
			</div>

			{/* ISP Name Input */}
			<div class="isp-field">
				<label
					for="isp-input"
					class="selector-header"
					style={{ "margin-bottom": "2px" }}
				>
					<span>ISP / CARRIER</span>
				</label>
				<input
					id="isp-input"
					type="text"
					disabled={props.disabled}
					value={props.ispName}
					onInput={(e) => props.onIspChange(e.currentTarget.value)}
					placeholder="e.g. Ethio Telecom, Safaricom, Starlink..."
					class="isp-input"
				/>
			</div>
		</div>
	);
}

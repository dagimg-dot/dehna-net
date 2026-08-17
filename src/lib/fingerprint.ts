const STORAGE_KEY = "dehna_client_id";
const LAST_SUBMIT_KEY = "dehna_last_submit_ts";
const COOLDOWN_MS = 3 * 60 * 1000;

// randomUUID requires a secure context (HTTPS/localhost); phones on plain
// HTTP LAN dev servers only have getRandomValues.
function randomClientId(): string {
	if (typeof crypto.randomUUID === "function") {
		return crypto.randomUUID().slice(0, 12);
	}
	const bytes = new Uint8Array(12);
	crypto.getRandomValues(bytes);
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getClientHash(): string {
	let id = localStorage.getItem(STORAGE_KEY);
	if (!id) {
		id = `dev_${randomClientId()}_${Date.now().toString(36)}`;
		localStorage.setItem(STORAGE_KEY, id);
	}
	return id;
}

export function checkSubmissionCooldown(): {
	allowed: boolean;
	remainingSeconds: number;
} {
	const lastTs = localStorage.getItem(LAST_SUBMIT_KEY);
	if (!lastTs) {
		return { allowed: true, remainingSeconds: 0 };
	}

	const elapsed = Date.now() - Number.parseInt(lastTs, 10);
	if (elapsed < COOLDOWN_MS) {
		const remaining = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
		return { allowed: false, remainingSeconds: remaining };
	}

	return { allowed: true, remainingSeconds: 0 };
}

export function recordSubmissionTimestamp(): void {
	localStorage.setItem(LAST_SUBMIT_KEY, Date.now().toString());
}

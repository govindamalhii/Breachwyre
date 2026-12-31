const CACHE_STORAGE_KEY = 'bw_threat_cache_v1';

export const OFFLINE_KEV_FALLBACK = [
  {
    cve: 'CVE-2024-3094',
    name: 'XZ Utils Malicious Backdoor Execution',
    date: '2024-03-29',
    impact: 'Critical',
    plain_advice:
      'Attackers can run unauthorized commands remotely. Verify affected packages and downgrade or patch immediately.',
  },
  {
    cve: 'CVE-2024-3400',
    name: 'Palo Alto PAN-OS Command Injection',
    date: '2024-04-12',
    impact: 'Critical',
    plain_advice:
      'Attackers can execute unauthorized commands remotely. Patch the affected appliance and restrict management interfaces.',
  },
  {
    cve: 'CVE-2023-46805',
    name: 'Ivanti Connect Secure Authentication Bypass',
    date: '2024-01-10',
    impact: 'High',
    plain_advice:
      'Allows bypassing authentication checks. Apply vendor mitigations and audit recent administrative logins.',
  },
  {
    cve: 'CVE-2023-4966',
    name: 'Citrix NetScaler ADC Buffer Overflow',
    date: '2023-10-18',
    impact: 'High',
    plain_advice:
      'Can expose active session tokens or crash services. Update appliance firmware and rotate active sessions.',
  },
];

export async function fetchThreatIntelWithFallback(apiBase, limit = 8) {
  try {
    const res = await fetch(`${apiBase}/threat-intel?limit=${limit}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Empty feed');
    }

    try {
      localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota issues
    }

    const feedHeader = (res.headers.get('X-Threat-Feed-Status') || 'live').toLowerCase();
    const isFallback = feedHeader !== 'live';
    return {
      items: data.slice(0, limit),
      isFallback,
      statusLabel: isFallback ? 'Offline / Fallback Cache' : 'Live CISA Feed',
    };
  } catch {
    try {
      const cachedRaw = localStorage.getItem(CACHE_STORAGE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return {
            items: parsed.slice(0, limit),
            isFallback: true,
            statusLabel: 'Offline / Fallback Cache',
          };
        }
      }
    } catch {
      // Ignore malformed local cache
    }
    return {
      items: OFFLINE_KEV_FALLBACK.slice(0, limit),
      isFallback: true,
      statusLabel: 'Offline / Fallback Cache',
    };
  }
}

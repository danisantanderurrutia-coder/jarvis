/**
 * Sentinel API client — all calls go through the Hub proxy (/api/sentinel/…).
 * When the backend is offline, every helper returns null so the UI can
 * gracefully fall back to client-only / offline mode.
 */

const BASE = '/api/sentinel';

async function post<T = any>(path: string, body: Record<string, unknown>): Promise<T | null> {
  try {
    const r = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

async function get<T = any>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`${BASE}${path}`);
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

/* ── 1. Web Auditor ──────────────────────────── */
export const auditWeb = (url: string) => post<AuditResult>('/api/audit-web', { url });

export interface AuditResult {
  target: string;
  score: number;
  total_findings: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  info_count: number;
  ssl_info: SslInfo;
  dns_info: DnsInfo;
  findings: Finding[];
}

export interface SslInfo {
  valid: boolean;
  status?: string;
  issuer?: string;
  days_remaining?: number;
  details?: string;
}

export interface DnsInfo {
  spf_found: boolean;
  dmarc_found: boolean;
  dmarc_policy?: string;
  warnings?: string[];
}

export interface Finding {
  id: string;
  name: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  category: string;
  target: string;
  details: string;
  educational_card?: { code_after?: string; explanation?: string };
}

/* ── 2. Footprint / OSINT ────────────────────── */
export interface OsintMatch {
  platform: string;
  url: string;
  details: string;
}

export const scanUsername = (username: string) =>
  post<{ username: string; detected_count: number; matches: OsintMatch[] }>(
    '/api/footprint/username',
    { username },
  );

export const checkPwned = (password: string) =>
  post<{ is_leaked: boolean; count: number; prefix: string }>(
    '/api/check-pwned',
    { password },
  );

export const generateGdprLetter = (data: {
  name: string;
  id_num: string;
  email: string;
  service: string;
  user?: string;
}) => post<{ letter: string }>('/api/gdpr-letter', data);

/* ── 3. Tracker ──────────────────────────────── */
export interface TrackedAccount {
  id: string;
  platform: string;
  username: string;
  notes?: string;
  status?: string;
}

export const getTracker = () => get<TrackedAccount[]>('/api/tracker');
export const addTracker = (platform: string, username: string, notes = '') =>
  post<TrackedAccount>('/api/tracker/add', { platform, username, notes });
export const updateTracker = (id: string, status: string) =>
  post<{ success: boolean }>('/api/tracker/update', { id, status });
export const removeTracker = (id: string) =>
  post<{ success: boolean }>('/api/tracker/remove', { id });

/* ── 4. Hygiene ──────────────────────────────── */
export interface HygieneItem {
  id: string;
  title: string;
  desc: string;
  category: string;
  done: boolean;
}

export interface HygieneState {
  score: number;
  done_count: number;
  total: number;
  items: HygieneItem[];
}

export const getHygiene = () => get<HygieneState>('/api/hygiene');
export const toggleHygiene = (id: string) =>
  post<{ success: boolean; items: HygieneItem[] }>('/api/hygiene/toggle', { id });

/* ── 5. Learning Hub ─────────────────────────── */
export const getLearningHub = () => get<any[]>('/api/learning-hub');

/* ── 6. Web Fleet & 5-Role Inspector (Documents + GitHub + Live URL) ── */
export type SiteProfile = 'commercial' | 'portfolio' | 'academic';
export type SentinelRoleKey = 'ciso' | 'dpo_legal' | 'ux_a11y' | 'growth_seo' | 'infra_sre';

export interface FleetProject {
  id: string;
  name: string;
  folder_name?: string;
  local_path: string;
  rel_documents_path: string;
  entry_html?: string | null;
  stack: string;
  repo_name?: string | null;
  repo_url: string;
  pages_url: string;
  description: string;
  has_local: boolean;
  has_github: boolean;
  has_ci_workflow?: boolean;
  site_profile?: SiteProfile;
  baseline?: WebQualityReport;
}

export type HallmarkGateTier = 'floor' | 'reflex' | 'finish';

export interface QualityCheck {
  pillar: SentinelRoleKey | 'security' | 'seo' | 'a11y' | 'performance' | 'deploy';
  status: 'pass' | 'warn' | 'fail';
  title: string;
  detail: string;
  gate_tier?: HallmarkGateTier;
}

export interface QualityRecommendation {
  pillar: string;
  title: string;
  snippet: string;
}

export interface ManualLaunchItem {
  id: string;
  role: string;
  title: string;
  hint: string;
  auto_hint?: boolean;
}

export interface WebQualityReport {
  project_name: string;
  site_profile?: SiteProfile;
  local_path: string;
  live_url: string;
  html_analyzed: string;
  is_live_online: boolean;
  live_status_code: number;
  response_ms: number;
  overall_score: number;
  grade: string;
  verdict: string;
  gate_summary?: {
    floor_fails: number;
    reflex_warns: number;
    finish_notes: number;
    anti_slop_score: number;
    rendered_dom_used: boolean;
  };
  roles?: {
    ciso: number;
    dpo_legal: number;
    ux_a11y: number;
    growth_seo: number;
    infra_sre?: number;
  };
  pillars: {
    security: number;
    seo: number;
    accessibility: number;
    performance: number;
    deploy: number;
  };
  sensors?: {
    robots_ok: boolean;
    robots_found: boolean;
    sitemap_found: boolean;
    gsc_verified: boolean;
    ga4_connected: boolean;
    clarity_connected: boolean;
    meta_pixel_connected: boolean;
    cookie_consent: boolean;
    privacy_policy: boolean;
    forms_count: number;
    infra_is_fullstack?: boolean;
    auth_provider?: boolean;
    rls_detected?: boolean;
    rate_limit_detected?: boolean;
    redis_detected?: boolean;
    async_queue_detected?: boolean;
    observability_detected?: boolean;
    load_test_detected?: boolean;
  };
  meta_snapshot: {
    title: string;
    description: string;
    lang: string;
    has_og: boolean;
    has_favicon: boolean;
    img_total: number;
    img_missing_alt: number;
    large_assets_count: number;
    secrets_count: number;
  };
  checks: QualityCheck[];
  recommendations: QualityRecommendation[];
  manual_checklist?: ManualLaunchItem[];
}

export const getWebFleet = (githubOwner = '') =>
  get<{ owner: string; documents_root: string; count: number; projects: FleetProject[] }>(
    githubOwner ? `/api/fleet?github_owner=${encodeURIComponent(githubOwner)}` : '/api/fleet'
  );

export const getSavedFleetEvaluations = () =>
  get<{
    saved_at: string | null;
    count: number;
    projects: FleetProject[];
    reports: Record<string, WebQualityReport>;
  }>('/api/fleet/saved');

export const auditFleetProject = (payload: {
  project_id?: string;
  local_path?: string;
  live_url?: string;
  project_name?: string;
  site_profile?: SiteProfile;
  render_dom?: boolean;
}) => post<WebQualityReport>('/api/fleet/audit', payload);

export const auditAllFleet = (limit = 30) =>
  post<{ audited_count: number; average_score: number; reports: WebQualityReport[] }>('/api/fleet/audit-all', { limit });

export interface SmokeTestResult {
  url: string;
  total_requests: number;
  concurrency: number;
  duration_ms: number;
  rps: number;
  ok_count: number;
  rate_limited_count: number;
  client_error_count: number;
  server_error_count: number;
  network_error_count: number;
  status_breakdown: Record<string, number>;
  latency_ms: {
    min: number;
    p50: number;
    p95: number;
    max: number;
    avg: number;
  };
  headers_detected: {
    rate_limit_headers: string[];
    cache_control: string;
    cdn_cache_status: string;
    retry_after: string;
  };
  grade_tone: 'pass' | 'warn' | 'fail';
  verdict: string;
  signals: string[];
  k6_script: string;
}

export const runSmokeTest = (payload: {
  url: string;
  total_requests?: number;
  concurrency?: number;
  timeout_s?: number;
}) => post<SmokeTestResult>('/api/fleet/smoke-test', payload);

/* ── 7. Backend health probe ─────────────────── */
export const probeBackend = async (): Promise<boolean> => {
  try {
    const r = await fetch(`${BASE}/api/tracker`, { signal: AbortSignal.timeout(2000) });
    return r.ok;
  } catch {
    return false;
  }
};

function rapikanUrl(nilai) {
  return String(nilai || "").trim().replace(/\/+$/, "");
}

export function getSupabaseConfig() {
  const url = rapikanUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  return {
    url,
    anonKey,
    serviceKey,
    configured: Boolean(url && anonKey),
    adminConfigured: Boolean(url && serviceKey),
  };
}

export function supabaseBelumDikonfigurasi() {
  return !getSupabaseConfig().configured;
}

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

/**
 * Klien Supabase yang membaca sesi dari cookie HttpOnly. Aman dipakai di
 * Server Component, Route Handler, dan Server Action. Jangan pernah mengimpor
 * file ini dari komponen client.
 */
export async function buatKlienServer() {
  const { url, anonKey, configured } = getSupabaseConfig();
  if (!configured) return null;

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(daftarCookie) {
        try {
          daftarCookie.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Component tidak boleh menulis cookie. Proxy yang akan
          // memperbarui sesi; route handler tetap bisa menulis cookie.
        }
      },
    },
  });
}

/**
 * Klien service_role. Hanya untuk route handler server. Kunci ini melewati
 * RLS, jadi jangan pernah mengirimkannya ke browser.
 */
export function buatKlienAdmin() {
  const { url, serviceKey, adminConfigured } = getSupabaseConfig();
  if (!adminConfigured) return null;

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

export async function ambilUserServer() {
  const supabase = await buatKlienServer();
  if (!supabase) {
    return {
      error: "konfigurasi",
      pesan:
        "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY di .env.local, lalu jalankan ulang server.",
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { error: "sesi", pesan: "Kamu belum masuk. Silakan masuk dulu." };
  }

  return { supabase, user };
}

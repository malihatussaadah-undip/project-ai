function namaDariUser(user, profil) {
  const dariProfil = String(profil?.full_name || "").trim();
  if (dariProfil) return dariProfil;

  const dariMetadata = String(user?.user_metadata?.full_name || "").trim();
  if (dariMetadata) return dariMetadata;

  const email = String(user?.email || "");
  return email.split("@")[0].replace(/[._-]/g, " ") || "Pengguna Niagaku";
}

/**
 * Memastikan setiap user punya baris profil. Trigger di Supabase sudah
 * membuatnya saat pendaftaran; fungsi ini menjadi jaring pengaman untuk user
 * lama atau bila trigger sempat gagal.
 */
export async function ambilProfil(admin, user) {
  const { data: profil, error } = await admin
    .from("profiles")
    .select("id, email, full_name, quota, plan, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;
  if (profil) return profil;

  const baru = {
    id: user.id,
    email: String(user.email || ""),
    full_name: namaDariUser(user, null),
    quota: 3,
    plan: "free",
  };

  const { data: dibuat, error: galatBuat } = await admin
    .from("profiles")
    .insert(baru)
    .select("id, email, full_name, quota, plan, created_at")
    .single();

  if (!galatBuat) return dibuat;

  // Bisa terjadi balapan dengan request lain yang lebih dulu membuat profil.
  if (galatBuat.code === "23505") {
    const { data: ulang, error: galatUlang } = await admin
      .from("profiles")
      .select("id, email, full_name, quota, plan, created_at")
      .eq("id", user.id)
      .single();
    if (!galatUlang) return ulang;
  }

  throw galatBuat;
}

export function mapRiwayat(baris) {
  return (baris || []).map((item) => ({
    id: item.id,
    createdAt: item.created_at,
    input: {
      nama: item.product_name,
      harga: item.price,
      unggul: item.advantages,
      target: item.target || "",
      gaya: item.tone,
    },
    captions: Array.isArray(item.captions) ? item.captions : [],
  }));
}

export function mapTransaksi(baris) {
  return (baris || []).map((item) => ({
    id: item.id,
    paket: item.plan,
    namaPaket: item.plan_name,
    jumlahGenerate: item.generate_count,
    nominal: item.amount,
    metode: item.method,
    status: item.status,
    metodePembayaran: item.payment_type || "",
    snapToken: item.snap_token || "",
    snapRedirectUrl: item.snap_redirect_url || "",
    dibuatPada: item.created_at,
    dibayarPada: item.paid_at,
  }));
}

export async function ambilDataAkun(admin, user) {
  const profil = await ambilProfil(admin, user);

  const [riwayat, transaksi] = await Promise.all([
    admin
      .from("captions")
      .select(
        "id, product_name, price, advantages, target, tone, captions, created_at",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(60),
    admin
      .from("transactions")
      .select(
        "id, plan, plan_name, generate_count, amount, method, status, created_at, paid_at, snap_token, snap_redirect_url, payment_type",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  if (riwayat.error) throw riwayat.error;
  if (transaksi.error) throw transaksi.error;

  return {
    user: {
      id: user.id,
      email: profil.email || user.email || "",
      nama: namaDariUser(user, profil),
    },
    profile: {
      quota: Number(profil.quota) || 0,
      plan: profil.plan || "free",
    },
    history: mapRiwayat(riwayat.data),
    transactions: mapTransaksi(transaksi.data),
  };
}

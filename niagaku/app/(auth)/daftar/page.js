import AuthForm from "@/components/AuthForm";
import AuthAside from "@/components/AuthAside";

export const metadata = {
  title: "Daftar gratis",
  description:
    "Daftar Niagaku gratis dan dapatkan 3 kali generate caption promosi untuk UMKM.",
};

export default async function DaftarPage({ searchParams }) {
  const params = await searchParams;
  const next = typeof params?.next === "string" ? params.next : "/dashboard";
  const pesan = typeof params?.error === "string" ? params.error : "";

  return (
    <div className="auth-shell">
      <AuthAside mode="daftar" />
      <section className="auth-card">
        <AuthForm mode="daftar" nextPath={next} pesanAwal={pesan} />
      </section>
    </div>
  );
}

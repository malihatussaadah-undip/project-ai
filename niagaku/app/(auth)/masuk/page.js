import AuthForm from "@/components/AuthForm";
import AuthAside from "@/components/AuthAside";

export const metadata = {
  title: "Masuk",
  description: "Masuk ke dashboard Niagaku untuk membuat caption promosi UMKM.",
};

export default async function MasukPage({ searchParams }) {
  const params = await searchParams;
  const next = typeof params?.next === "string" ? params.next : "/dashboard";
  const pesan = typeof params?.error === "string" ? params.error : "";

  return (
    <div className="auth-shell">
      <AuthAside mode="masuk" />
      <section className="auth-card">
        <AuthForm mode="masuk" nextPath={next} pesanAwal={pesan} />
      </section>
    </div>
  );
}

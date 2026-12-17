import DashboardClient from "@/components/DashboardClient";

export const metadata = {
  title: "Dashboard",
  description:
    "Buat caption promosi, lihat sisa kuota, dan akses riwayat caption di dashboard Niagaku.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}

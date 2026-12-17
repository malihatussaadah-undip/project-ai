import PaymentClient from "@/components/PaymentClient";

export const metadata = {
  title: "Pembayaran",
  description: "Beli Paket UMKM Niagaku: 30 kali generate caption.",
};

export default function PembayaranPage() {
  // Saat ini hanya Paket UMKM yang dapat dibeli.
  return <PaymentClient paket="umkm" />;
}

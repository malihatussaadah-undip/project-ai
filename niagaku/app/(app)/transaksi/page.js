import TransactionsClient from "@/components/TransactionsClient";

export const metadata = {
  title: "Status transaksi",
  description: "Riwayat pembelian paket dan status transaksi Niagaku.",
};

export default function TransaksiPage() {
  return <TransactionsClient />;
}

import MarketingHeader from "@/components/MarketingHeader";
import Footer from "@/components/Footer";

export default function MarketingLayout({ children }) {
  return (
    <>
      <MarketingHeader />
      <main>{children}</main>
      <Footer />
    </>
  );
}

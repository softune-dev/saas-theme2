import type { Metadata } from "next";
import { getSiteHost } from "@/lib/get-site";
import { Footer } from "@/components/footer/Footer";
import { TrackOrderClient } from "./TrackOrderClient";

export const metadata: Metadata = {
  title: "Track your order",
  robots: { index: false },
};

export default async function TrackOrderPage() {
  const host = await getSiteHost();
  return (
    <>
      <TrackOrderClient host={host} />
      <Footer />
    </>
  );
}

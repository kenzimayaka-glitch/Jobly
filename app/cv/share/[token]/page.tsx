import type { Metadata } from "next";
import { CvShareView } from "@/components/CvShareView";

export const dynamic = "force-dynamic";

// Link previews can outlive a share. Never place the owner's identity or
// application details in metadata, including when a link is still valid.
export const metadata: Metadata = {
  title: "CV partagé | Jobly",
  description: "Consultez ce CV professionnel sur Jobly.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  openGraph: { title: "CV partagé | Jobly", description: "Consultez ce CV professionnel sur Jobly.", type: "website" },
};

export default async function SharedCvPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <CvShareView token={token}/>;
}

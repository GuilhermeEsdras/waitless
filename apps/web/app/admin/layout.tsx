import { NOINDEX_METADATA } from "@/lib/seo";

export const metadata = NOINDEX_METADATA;

export default function SegmentLayout({ children }: { children: React.ReactNode }) {
  return children;
}

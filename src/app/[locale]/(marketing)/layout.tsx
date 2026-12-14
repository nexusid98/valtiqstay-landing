import type { ReactNode } from "react";
import "@/styles/marketing.css";

/**
 * Public website shell. The route group preserves /{locale}/... URLs while
 * keeping the marketing experience separate from staff and guest workflows.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return <div className="marketing-root">{children}</div>;
}

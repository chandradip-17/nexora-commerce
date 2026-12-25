import type { ReactNode } from "react";

/** Remounts on navigation, which replays the entrance. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="animate-page">{children}</div>;
}

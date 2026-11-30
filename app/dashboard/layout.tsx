import type { Metadata } from "next";
import DashboardShell from "./_lib/DashboardShell";

export const metadata: Metadata = {
  title: "Dashboard | ShopeeFast Admin",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return <DashboardShell>{children}</DashboardShell>;
}

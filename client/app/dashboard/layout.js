import { AuthGuard } from "@/features/auth/auth.guard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export const metadata = {
  title: "Broker Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardLayout({ children }) {
  return (
    <AuthGuard>
      <DashboardShell>{children}</DashboardShell>
    </AuthGuard>
  );
}

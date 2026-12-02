import { BarChart3, CalendarRange, ClipboardCheck, FolderOpen, LayoutDashboard, Recycle, Settings, ShieldCheck, type LucideIcon } from "lucide-react";

export const NAV_ITEMS: { href: string; label: string; icon: LucideIcon; description: string }[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, description: "Overview of records and activities" },
  { href: "/pco", label: "Pollution Control Officer", icon: ShieldCheck, description: "Duties, officers, compliance and incidents" },
  { href: "/compliance", label: "Environmental Compliance", icon: ClipboardCheck, description: "Permits, effluent monitoring and waste policy" },
  { href: "/aop", label: "Annual Operational Plan", icon: CalendarRange, description: "2028 AOP monitoring" },
  { href: "/wacs", label: "WACS Management", icon: Recycle, description: "Waste Analysis and Characterization Study" },
  { href: "/documents", label: "Document Management", icon: FolderOpen, description: "Repository and evidence" },
  { href: "/reports", label: "Reports and Analytics", icon: BarChart3, description: "Printable, PDF and Excel reports" },
  { href: "/settings", label: "Settings", icon: Settings, description: "Lists, signatories, users and data" },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

import * as React from "react";
import { LayoutDashboard, CalendarDays, List, Plus, DoorOpen, Layers, Tag, BarChart2, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    heading: "",
    items: [{ label: "Pulpit", href: "/admin", icon: LayoutDashboard }],
  },
  {
    heading: "Rezerwacje",
    items: [
      { label: "Lista", href: "/admin/rezerwacje", icon: List },
      { label: "Kalendarz", href: "/admin/rezerwacje/kalendarz", icon: CalendarDays },
      { label: "Nowa rezerwacja", href: "/admin/rezerwacje/nowa", icon: Plus },
    ],
  },
  {
    heading: "Pokoje",
    items: [
      { label: "Lista pokoi", href: "/admin/pokoje", icon: DoorOpen },
      { label: "Typy pokoi", href: "/admin/pokoje/typy", icon: Layers },
      { label: "Sezony i ceny", href: "/admin/pokoje/sezony", icon: Tag },
    ],
  },
  {
    heading: "Raporty",
    items: [
      { label: "Obłożenie", href: "/admin/raporty", icon: BarChart2 },
      { label: "Przychody", href: "/admin/raporty/przychody", icon: TrendingUp },
    ],
  },
];

interface Props {
  currentPath: string;
}

export function AdminSidebarNav({ currentPath }: Props) {
  return (
    <nav className="flex flex-col gap-1 px-3 py-2">
      {navGroups.map((group, gi) => (
        <div key={gi} className={gi > 0 ? "mt-4" : ""}>
          {group.heading && (
            <p className="text-muted-foreground mb-1 px-2 text-[11px] font-semibold tracking-wider uppercase">
              {group.heading}
            </p>
          )}
          {group.items.map((item) => {
            const isActive = item.href === "/admin" ? currentPath === "/admin" : currentPath.startsWith(item.href);
            const Icon = item.icon;
            return (
              <a
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors",
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" />
                {item.label}
              </a>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

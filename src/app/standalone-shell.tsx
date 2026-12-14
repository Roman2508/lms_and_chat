import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  FileQuestion,
  FolderOpen,
  Home,
  LayoutGrid,
  ListChecks,
  ListPlus,
  MessageSquare,
  Moon,
  Pencil,
  Sun,
  Upload,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";
import * as React from "react";
import { NavLink, Outlet, useLocation } from "react-router";

import { Button } from "@/components/ui/common/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import { cn } from "@/lib/utils";
import { mockIdentities, type MockRoleKey } from "@/mocks/mock-runtime";

import { runtimeStore } from "./runtime-store";

type NavItem = {
  to: string;
  label: string;
  icon: typeof BookOpen;
  exact?: boolean;
  match?: "question-editor";
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const COURSE_ID = 1;

/** Навігація повторює структуру `NV` референсу. */
const NAV_GROUPS: NavGroup[] = [
  {
    label: "LMS",
    items: [
      { to: "/lms", label: "Список курсів", icon: BookOpen, exact: true },
      { to: "/lms/my", label: "Мої курси", icon: Home, exact: true },
      {
        to: "/lms/categories",
        label: "Категорія",
        icon: LayoutGrid,
        exact: true,
      },
    ],
  },
  {
    label: "Спілкування",
    items: [{ to: "/chat", label: "Чат", icon: MessageSquare }],
  },
  {
    label: "Курс «Фармакологія»",
    items: [
      {
        to: `/lms/courses/${COURSE_ID}`,
        label: "Курс",
        icon: BookOpen,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/participants`,
        label: "Учасники",
        icon: Users,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/access`,
        label: "Доступ до курсу (перегляд)",
        icon: BookOpen,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/tasks`,
        label: "Перевірка робіт",
        icon: ListChecks,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/settings`,
        label: "Налаштування курсу",
        icon: Pencil,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/import`,
        label: "Імпорт",
        icon: Upload,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/question-banks`,
        label: "Банки питань",
        icon: FolderOpen,
      },
      {
        to: `/lms/courses/${COURSE_ID}/assignments/2001`,
        label: "Завдання",
        icon: ListChecks,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/assignments/2001/review`,
        label: "Перегляд роботи",
        icon: FileText,
        exact: true,
      },
    ],
  },
  {
    label: "Тестування",
    items: [
      {
        to: `/lms/courses/${COURSE_ID}/assessments/3001/task`,
        label: "Тестове завдання",
        icon: ClipboardList,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/assessments/3001/settings`,
        label: "Налаштування тесту",
        icon: Pencil,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/assessments/3001`,
        label: "Тестування",
        icon: CheckCircle2,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/assessments/3001/questions`,
        label: "Питання тесту",
        icon: ListPlus,
        exact: true,
      },
      {
        to: `/lms/courses/${COURSE_ID}/assessments/3001/questions/new`,
        label: "Редактор питань",
        icon: FileQuestion,
        match: "question-editor",
      },
    ],
  },
];

/** Логотип і навігація — блок `aside.nv` референсу. */
function Sidebar({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const location = useLocation();

  return (
    <aside
      className={cn(
        "bg-card border-border flex h-dvh shrink-0 flex-col overflow-y-auto border-r sticky top-0",
        collapsed
          ? "hidden lg:flex lg:w-[255px]"
          : "fixed inset-y-0 left-0 z-40 w-[264px] lg:static lg:w-[255px]",
      )}
    >
      <div className="flex items-center gap-2.5 px-3 py-4">
        <span className="grid size-[34px] place-items-center rounded-[10px] bg-gradient-to-br from-indigo-500 to-violet-500 text-[13px] font-bold text-white">
          ЖБ
        </span>
        <span className="leading-tight">
          <span className="block font-bold">ЖБФФК</span>
          <span className="text-muted-foreground block text-[11px] font-medium">
            ЖОР
          </span>
        </span>
      </div>

      <nav className="px-2 pb-4" aria-label="Розділи застосунку">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="text-muted-foreground px-2.5 pt-3.5 pb-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.match === "question-editor"
                  ? /^\/lms\/courses\/\d+\/assessments\/\d+\/questions\/(new|[^/]+\/edit)$/.test(
                      location.pathname,
                    )
                  : item.exact
                    ? location.pathname === item.to
                    : location.pathname.startsWith(item.to);

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 font-medium transition-colors",
                    active
                      ? "bg-primary-light text-primary font-semibold"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
/**
 * Temporary workspace shell for the standalone preview.
 * It is not a part of the module export and is replaced by the EMS RootLayout.
 */
export function StandaloneShell() {
  const { resolvedTheme, setTheme } = useTheme();
  const { pathname } = useLocation();
  const isChatPage = pathname === "/chat";
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [role, setRole] = React.useState<MockRoleKey>(runtimeStore.getRole());

  React.useEffect(() => {
    const unsubscribe = runtimeStore.subscribe(() => {
      setRole(runtimeStore.getRole());
    });

    return unsubscribe;
  }, []);

  return (
    <div
      className={cn(
        "bg-background flex",
        isChatPage ? "h-dvh overflow-hidden" : "min-h-dvh",
      )}
    >
      {menuOpen ? (
        <button
          type="button"
          aria-label="Закрити меню"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      ) : null}

      <Sidebar collapsed={!menuOpen} onNavigate={() => setMenuOpen(false)} />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="bg-card border-border sticky top-0 z-50 flex flex-wrap items-center gap-2 border-b px-3 py-2.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Показати меню"
            className="lg:hidden"
            onClick={() => setMenuOpen((value) => !value)}
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
          </Button>

          <span className="text-muted-foreground hidden text-xs sm:inline">
            ЖБФФК · ЖОР
          </span>

          <div className="ms-auto flex items-center gap-2">
            <label
              htmlFor="role-switcher"
              className="text-muted-foreground text-xs"
            >
              Роль
            </label>
            <Select
              value={role}
              onValueChange={(value) =>
                runtimeStore.setRole(value as MockRoleKey)
              }
            >
              <SelectTrigger id="role-switcher" className="w-32 sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {mockIdentities.map((identity) => (
                  <SelectItem key={identity.key} value={identity.key}>
                    {identity.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Перемкнути тему"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            >
              {resolvedTheme === "dark" ? (
                <Sun aria-hidden="true" />
              ) : (
                <Moon aria-hidden="true" />
              )}
            </Button>
          </div>
        </header>

        <main
          className={cn(
            "min-h-0 min-w-0 flex-1 px-2 py-5 2xs:px-4 md:px-6 md:py-6",
            isChatPage ? "overflow-hidden" : "overflow-x-hidden",
          )}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}

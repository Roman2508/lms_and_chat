import * as React from "react";
import { ChevronLeft, ChevronRight, UserMinus } from "lucide-react";

import type { EmsUser } from "@/integration/contracts";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/common/avatar";
import { Badge } from "@/components/ui/common/badge";
import { initialsOf } from "../model/transforms";
import { Button } from "@/components/ui/common/button";
import { Checkbox } from "@/components/ui/common/checkbox";
import { Input } from "@/components/ui/common/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/common/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/common/alert-dialog";

const pageSize = 10;

type MemberTableProps = {
  ids: number[];
  users: EmsUser[];
  manual?: boolean;
  onRemove: (removed: ReadonlySet<number>) => void;
};

export function EnrollmentMemberTable(props: MemberTableProps) {
  return (
    <div className="overflow-x-auto border-t">
      <table aria-label={props.manual ? "Ручне зарахування" : "Самореєстрація"} className="w-full md:min-w-[600px] text-left">
        <EnrollmentMemberRows {...props} />
      </table>
    </div>
  );
}

function EnrollmentMemberRows({ ids, users, manual, onRemove }: MemberTableProps) {
  const [query, setQuery] = React.useState("");
  const [role, setRole] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<Set<number>>(() => new Set());
  const columns = 4;
  const displayName = (user?: EmsUser) => {
    if (!user) return undefined;
    if (user.teacher) {
      const { lastName, firstName, middleName } = user.teacher;
      return [lastName, firstName, middleName].filter(Boolean).join(" ") || user.name;
    }
    return user.student?.name || user.name;
  };
  const byId = new Map(users.map(user => [user.id, user]));
  const search = query.trim().toLowerCase();
  const matches = ids.filter(id => {
    const user = byId.get(id);
    if (role === "student" && !user?.student) return false;
    if (role === "teacher" && !user?.teacher) return false;
    return [displayName(user), user?.name, user?.teacher?.cycleCommission, user?.email, user?.student?.group.name, String(id)]
      .some(value => value?.toLowerCase().includes(search));
  });
  const allSelected = matches.length > 0 && matches.every(id => selected.has(id));
  const resetSelection = () => {
    setPage(1);
    setSelected(new Set());
  };
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;

  if (!ids.length) return (
    <tbody><tr className="bg-card">
      <td colSpan={columns} className="py-3 pl-8 text-muted-foreground">
        {manual ? "Вручну ще нікого не зараховано." : "Поки ніхто не зареєструвався самостійно."}
      </td>
    </tr></tbody>
  );

  return (
    <>
      <thead>
        <tr className="bg-card">
          <td colSpan={columns} className="py-2 pl-3 pr-2 md:pl-8 md:pr-4">
            <div className="flex flex-wrap items-center gap-2">
              <Input type="search" className="min-w-48 max-w-sm flex-1" placeholder="ПІБ, пошта або підрозділ"
                aria-label="Пошук за ПІБ, поштою або підрозділом" value={query}
                onChange={event => { setQuery(event.target.value); resetSelection(); }} />
              {manual && (
                <Select value={role} onValueChange={value => { setRole(value); resetSelection(); }}>
                  <SelectTrigger className="w-40 shrink-0" aria-label="Роль"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Усі ролі</SelectItem>
                    <SelectItem value="student">Студенти</SelectItem>
                    <SelectItem value="teacher">Викладачі</SelectItem>
                  </SelectContent>
                </Select>
              )}
              <Button variant="outline" size="sm" disabled={!matches.length}
                onClick={() => setSelected(new Set(allSelected ? [] : matches))}>
                {allSelected ? "Зняти вибір" : "Вибрати всіх"}
              </Button>
              {selected.size > 0 && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructiveOutline" size="sm">Відрахувати вибраних ({selected.size})</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Відрахувати вибраних користувачів?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Кількість вибраних користувачів — {selected.size}. Вони втратять доступ через {manual ? "ручне зарахування" : "самореєстрацію"}.
                        Інші способи доступу залишаться чинними.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Скасувати</AlertDialogCancel>
                      <AlertDialogAction asChild>
                        <Button variant="destructive" onClick={() => {
                          onRemove(selected);
                          resetSelection();
                        }}>Відрахувати</Button>
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </td>
        </tr>
        <tr className="border-y bg-muted text-[11.5px] text-muted-foreground tracking-wide uppercase">
          <th scope="col" className="py-2.5 pl-3 pr-2 md:pl-8 md:pr-4 !text-left font-semibold uppercase">Учасник</th>
          <th scope="col" className="hidden md:table-cell px-4 py-2.5 !text-left font-semibold uppercase">Підрозділ</th>
          <th scope="col" className="hidden md:table-cell px-4 py-2.5 !text-left font-semibold uppercase">Роль</th>
          <th scope="col" className="py-2.5 pl-1 pr-3 md:px-4 !text-right font-semibold uppercase">Дії</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {!matches.length && (
          <tr className="bg-card">
            <td colSpan={columns} className="py-3 pl-8 text-muted-foreground">Користувачів не знайдено</td>
          </tr>
        )}
        {matches.slice(start, start + pageSize).map(id => {
          const user = byId.get(id);
          const name = displayName(user) ?? `Користувач №${id}`;
          const department = user?.student?.group.name ?? user?.teacher?.cycleCommission ?? "—";
          const roleBadge = (
            <Badge variant={user?.teacher ? "tab" : "secondary"}>
              {user?.roles[0]?.name ?? (user?.teacher ? "Викладач" : user?.student ? "Студент" : "—")}
            </Badge>
          );
          return (
            <tr key={id} className="bg-card hover:bg-muted">
              <td className="py-2 pl-3 pr-2 md:pl-8 md:pr-4">
                <label className="flex cursor-pointer items-center gap-2 md:gap-3">
                  <Checkbox checked={selected.has(id)} aria-label={`Вибрати — ${name}`}
                    onCheckedChange={checked => setSelected(previous => {
                      const next = new Set(previous);
                      if (checked === true) next.add(id);
                      else next.delete(id);
                      return next;
                    })} />
                  <Avatar className="hidden xs:flex">
                    <AvatarImage src={user?.picture?.trim() || ""} alt={name} />
                    <AvatarFallback className="dark:bg-[linear-gradient(135deg,#bfd0f9,#7398f0)]">
                      {initialsOf(name.trim().replace(/\s+/g, " ")) || "КО"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="block font-medium">{name}</span>
                    <span className="block text-xs text-muted-foreground">{user?.email}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground md:hidden">
                      <span>{department}</span>
                      {roleBadge}
                    </span>
                  </span>
                </label>
              </td>
              <td className="hidden px-4 py-2 text-muted-foreground md:table-cell">{department}</td>
              <td className="hidden px-4 py-2 md:table-cell">{roleBadge}</td>
              <td className="w-px py-2 pl-1 pr-3 text-right md:w-auto md:px-4">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructiveOutline" size="sm" className="max-2xs:w-11 max-2xs:px-0"
                      title="Відрахувати" aria-label={`Відрахувати — ${name}`}>
                      <UserMinus aria-hidden="true" className="2xs:hidden" />
                      <span className="hidden 2xs:inline">Відрахувати</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Відрахувати користувача?</AlertDialogTitle>
                      <AlertDialogDescription>
                        {name} втратить доступ через {manual ? "ручне зарахування" : "самореєстрацію"}.
                        Інші способи доступу до курсу залишаться чинними.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Скасувати</AlertDialogCancel>
                      <AlertDialogAction asChild>
                        <Button variant="destructive" onClick={() => {
                          onRemove(new Set([id]));
                          setSelected(previous => {
                            const next = new Set(previous);
                            next.delete(id);
                            return next;
                          });
                        }}>Відрахувати</Button>
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </td>
            </tr>
          );
        })}
        {pages > 1 && (
          <tr className="bg-card">
            <td colSpan={columns} className="py-2 pl-3 pr-2 md:pl-8 md:pr-4">
              <div className="flex items-center justify-between">
                <span aria-live="polite">{start + 1}–{Math.min(start + pageSize, matches.length)} із {matches.length}</span>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant="outline" aria-label="Попередня сторінка" disabled={current === 1}
                    onClick={() => setPage(current - 1)}><ChevronLeft /></Button>
                  <span>{current} / {pages}</span>
                  <Button size="icon" variant="outline" aria-label="Наступна сторінка" disabled={current === pages}
                    onClick={() => setPage(current + 1)}><ChevronRight /></Button>
                </div>
              </div>
            </td>
          </tr>
        )}
      </tbody>
    </>
  );
}

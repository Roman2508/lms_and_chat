import * as React from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { EmsUser } from "@/integration/contracts";
import type { EnrollmentPreview } from "../model/enrollment-preview";
import { initialsOf } from "../model/transforms";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/common/accordion";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/common/avatar";
import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import { Checkbox } from "@/components/ui/common/checkbox";
import { DialogDescription, DialogTitle } from "@/components/ui/common/dialog";
import { Input } from "@/components/ui/common/input";
import { Switch } from "@/components/ui/common/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/common/tabs";
import { cn } from "@/lib/utils";

type Group = {
  id: number;
  name: string;
  members: EmsUser[];
  inWorkload: boolean;
  workloadSubgroup?: number | null;
};

const pageSize = 10;

function personName(user: EmsUser) {
  const t = user.teacher;
  return t
    ? [t.lastName, t.firstName, t.middleName].filter(Boolean).join(" ")
    : user.student?.name || user.name;
}

export function ManualEnrollmentPicker({
  groups,
  subgroups,
  teachers,
  enrollment,
  onCancel,
  onEnroll,
}: {
  groups: Group[];
  subgroups: { id: string; members: EmsUser[] }[];
  teachers: EmsUser[];
  enrollment: EnrollmentPreview;
  onCancel: () => void;
  onEnroll: (ids: number[]) => void;
}) {
  const [tab, setTab] = React.useState("students");
  const [source, setSource] = React.useState("workload");
  const [query, setQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState(new Set<number>());
  const students = tab === "students";
  const workload = source === "workload";
  const search = query.trim().toLowerCase();
  const enrolled = new Set([...enrollment.manual, ...enrollment.joined]);
  const subgroupByUser = new Map<number, number>();
  for (const subgroup of subgroups) {
    const connected = enrollment.subgroups.includes(subgroup.id);
    const number = Number(subgroup.id.split(":")[1]);
    for (const user of subgroup.members) {
      subgroupByUser.set(user.id, number);
      if (connected) enrolled.add(user.id);
    }
  }
  for (const group of groups) {
    if (enrollment.groups.includes(group.id)) {
      group.members.forEach((user) => enrolled.add(user.id));
    }
  }

  const matches = (user: EmsUser) =>
    [personName(user), user.email, user.name].some((value) =>
      value.toLowerCase().includes(search),
    );
  const available = groups
    .filter((group) => !workload || group.inWorkload)
    .map((group) => ({
      ...group,
      members: group.members.filter(
        (user) =>
          !workload ||
          !group.workloadSubgroup ||
          subgroupByUser.get(user.id) === group.workloadSubgroup,
      ),
    }));
  const results = available
    .map((group) => {
      const byName = group.name.toLowerCase().includes(search);
      return {
        ...group,
        byName,
        members: byName ? group.members : group.members.filter(matches),
      };
    })
    .filter((group) => group.members.length);
  const pages = Math.ceil(results.length / pageSize);
  const shown = results.slice((page - 1) * pageSize, page * pageSize);
  const staff = teachers.filter(matches);
  const staffByCommission = new Map<string, EmsUser[]>();
  for (const teacher of staff) {
    const commission =
      teacher.teacher?.cycleCommission || "Без циклової комісії";
    const members = staffByCommission.get(commission) ?? [];
    members.push(teacher);
    staffByCommission.set(commission, members);
  }
  const commissionGroups = [...staffByCommission.entries()]
    .map(([name, members]) => ({
      name,
      members: [...members].sort((a, b) =>
        personName(a).localeCompare(personName(b), "uk"),
      ),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "uk"));
  const selectable = (members: EmsUser[]) =>
    members.filter((user) => !enrolled.has(user.id));
  const allSelected = (members: EmsUser[]) =>
    members.length > 0 && members.every((user) => selected.has(user.id));
  const update = (members: EmsUser[], checked: boolean) => {
    setSelected((previous) => {
      const next = new Set(previous);
      for (const user of members) {
        if (enrolled.has(user.id)) continue;
        if (checked) next.add(user.id);
        else next.delete(user.id);
      }
      return next;
    });
  };

  const person = (user: EmsUser) => {
    const name = personName(user);
    const linked = enrolled.has(user.id);
    const subgroup = user.teacher ? undefined : subgroupByUser.get(user.id);
    return (
      <label
        key={user.id}
        className={cn(
          "flex items-center gap-2 rounded-lg px-2 py-2 text-sm",
          !linked && "cursor-pointer hover:bg-muted",
        )}
      >
        <Checkbox
          disabled={linked}
          checked={linked || selected.has(user.id)}
          onCheckedChange={(checked) => update([user], checked === true)}
        />
        <Avatar className="hidden 2xs:flex">
          <AvatarImage src={user.picture ?? ""} alt="" />
          <AvatarFallback>{initialsOf(name)}</AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{name}</span>
          <span className="block break-all text-xs text-muted-foreground">
            {user.email}
          </span>
        </span>
        <span className="flex flex-col items-end gap-1 text-xs text-muted-foreground">
          {subgroup && <span>Підгрупа {subgroup}</span>}
          {linked && <Badge variant="secondary">Зараховано</Badge>}
        </span>
      </label>
    );
  };

  return (
    <>
      <div className="max-h-[45dvh] shrink-0 space-y-3 overflow-y-auto p-4 sm:p-5">
        <div className="space-y-1">
          <DialogTitle className="pr-8">Додати користувачів</DialogTitle>
          <DialogDescription>
            Це разове зарахування. Для автооновлення складу синхронізуйте групи.
          </DialogDescription>
        </div>
        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value);
            setQuery("");
            setPage(1);
          }}
        >
          <TabsList className="w-full">
            <TabsTrigger value="students">Студенти</TabsTrigger>
            <TabsTrigger value="teachers">Викладачі</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute inset-y-0 left-3 my-auto size-4 text-muted-foreground" />
            <Input
              type="search"
              className="pl-9"
              value={query}
              aria-label="Пошук користувачів"
              placeholder={students ? "ПІБ, пошта або група" : "ПІБ або пошта"}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </div>
          {students && (
            <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
              <Switch
                checked={workload}
                onCheckedChange={(checked) => {
                  setSource(checked ? "workload" : "all");
                  setPage(1);
                }}
                aria-label="Лише моє навантаження"
              />
              <span>Лише моє навантаження</span>
            </label>
          )}
        </div>
      </div>
      <div
        key={JSON.stringify([tab, source, search, page])}
        className="min-h-0 overflow-y-auto border-y p-2 sm:p-3"
      >
        {students ? (
          <Accordion
            type="multiple"
            defaultValue={shown
              .filter((group) => !group.byName)
              .map((group) => String(group.id))}
          >
            {shown.map((group) => {
              const options = selectable(group.members);
              const count = options.filter((user) =>
                selected.has(user.id),
              ).length;
              const linked = group.members.length - options.length;
              const checked = count + linked === group.members.length;
              const numbers = [
                ...new Set(
                  group.members.map((user) => subgroupByUser.get(user.id)),
                ),
              ];
              return (
                <AccordionItem
                  key={group.id}
                  value={String(group.id)}
                  className="last:border-b-0"
                >
                  <div className="flex items-center gap-1">
                    <label
                      className={cn(
                        "flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 text-sm",
                        options.length && "cursor-pointer hover:bg-muted",
                        checked && "bg-primary-light text-primary",
                      )}
                    >
                      <Checkbox
                        disabled={!options.length}
                        checked={
                          checked || (count + linked ? "indeterminate" : false)
                        }
                        onCheckedChange={(value) =>
                          update(options, value === true)
                        }
                      />
                      <span>
                        <span className="font-semibold">{group.name}</span>
                        {workload && group.workloadSubgroup && (
                          <span> · підгрупа {group.workloadSubgroup}</span>
                        )}
                        <span className="block text-xs text-muted-foreground">
                          {options.length
                            ? `Вибрано ${count} із ${options.length}`
                            : "Усі зараховані"}
                          {!!linked &&
                            !!options.length &&
                            ` · Зараховано ${linked}`}
                        </span>
                      </span>
                    </label>
                    <AccordionTrigger
                      aria-label={`Студенти групи ${group.name}`}
                      className="size-11 items-center justify-center border-0 p-0 hover:bg-muted"
                    />
                  </div>
                  <AccordionContent className="pb-2 sm:pl-4">
                    {numbers.length > 1 && (
                      <div className="flex flex-wrap gap-2 p-2">
                        {numbers.map((number) => {
                          if (!number) return null;
                          const part = options.filter(
                            (user) => subgroupByUser.get(user.id) === number,
                          );
                          const active = allSelected(part);
                          return (
                            <Button
                              key={number}
                              size="sm"
                              variant={active ? "default" : "outline"}
                              aria-pressed={active}
                              disabled={!part.length}
                              onClick={() => update(part, !active)}
                            >
                              Підгрупа {number}
                            </Button>
                          );
                        })}
                      </div>
                    )}
                    {[...group.members]
                      .sort((a, b) =>
                        personName(a).localeCompare(personName(b), "uk"),
                      )
                      .map(person)}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        ) : (
          <Accordion type="multiple" defaultValue={[]}>
            {commissionGroups.map(({ name, members }) => {
              const options = selectable(members);
              const count = options.filter((user) =>
                selected.has(user.id),
              ).length;
              const linked = members.length - options.length;
              const checked = count + linked === members.length;
              return (
                <AccordionItem
                  key={name}
                  value={name}
                  className="last:border-b-0"
                >
                  <div className="flex items-center gap-1">
                    <label
                      className={cn(
                        "flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 text-sm",
                        options.length && "cursor-pointer hover:bg-muted",
                        checked && "bg-primary-light text-primary",
                      )}
                    >
                      <Checkbox
                        disabled={!options.length}
                        checked={
                          checked || (count + linked ? "indeterminate" : false)
                        }
                        onCheckedChange={(value) =>
                          update(options, value === true)
                        }
                      />
                      <span>
                        <span className="font-semibold">{name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {options.length
                            ? `Вибрано ${count} із ${options.length}`
                            : "Усі зараховані"}
                          {!!linked &&
                            !!options.length &&
                            ` · Зараховано ${linked}`}
                        </span>
                      </span>
                    </label>
                    <AccordionTrigger
                      aria-label={`Викладачі: ${name}`}
                      className="size-11 items-center justify-center border-0 p-0 hover:bg-muted"
                    />
                  </div>
                  <AccordionContent className="pb-2 sm:pl-4">
                    {members.map(person)}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
        {!(students ? shown : staff).length && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Нікого не знайдено
          </p>
        )}
      </div>
      <div className="shrink-0 space-y-2 p-3 sm:p-4">
        {students && pages > 1 && (
          <div className="flex items-center justify-between gap-2 text-sm">
            <Button
              variant="outline"
              size="icon"
              disabled={page === 1}
              aria-label="Попередні групи"
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft />
            </Button>
            <span>
              Сторінка {page} із {pages}
            </span>
            <Button
              variant="outline"
              size="icon"
              disabled={page === pages}
              aria-label="Наступні групи"
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <span
              className="whitespace-nowrap text-sm text-muted-foreground"
              aria-live="polite"
            >
              Вибрано: {selected.size}
            </span>
            <Button
              variant="ghost"
              disabled={!selected.size}
              onClick={() => setSelected(new Set())}
            >
              Зняти вибір
            </Button>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              className="px-3"
              variant="outline"
              onClick={onCancel}
            >
              Скасувати
            </Button>
            <Button
              className="px-3"
              disabled={!selected.size}
              onClick={() => onEnroll([...selected])}
            >
              Зарахувати ({selected.size})
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

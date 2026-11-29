import { useState } from "react";
import {
  DAYS,
  flattenSessions,
  formatHours,
  formatTimeRange,
  GROUP_DAY,
  initialsOf,
  minutesFromTime,
  paletteFor,
  shortDay,
  sortSessions,
  studentTimeLabel,
  weeklyStudentMinutes,
  type Day,
  type Session,
  type Student,
} from "../data";
import type { EditionProps } from "./edition";
import { isHappeningNow, useInsights, useNextForStudent, useNow, todayName } from "../useLive";

type View = "routes" | "board";
type DayFilter = "all" | Day;

const dayNumber: Record<Day, string> = {
  Saturday: "SAT / 01",
  Sunday: "SUN / 02",
  Monday: "MON / 03",
  Tuesday: "TUE / 04",
  Wednesday: "WED / 05",
  Thursday: "THU / 06",
  Friday: "FRI / 07",
};

function LineDot({ color, live }: { color: string; live?: boolean }) {
  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
      <span className="h-2.5 w-2.5 rounded-full border-2 border-[#0c0f13]" style={{ backgroundColor: color }} />
      {live && <span className="absolute inset-0 animate-ping rounded-full opacity-40" style={{ backgroundColor: color }} />}
    </span>
  );
}

function StripedRule({ className = "" }: { className?: string }) {
  return (
    <div
      className={`h-1.5 ${className}`}
      style={{
        backgroundImage:
          "repeating-linear-gradient(45deg, #c8f751 0px, #c8f751 7px, #0b0d0c 7px, #0b0d0c 14px)",
      }}
      aria-hidden="true"
    />
  );
}

function Station({
  session,
  student,
  group,
  onClick,
  now,
  day,
}: {
  session: Session;
  student: Student;
  group?: boolean;
  onClick: () => void;
  now: Date;
  day: Day;
}) {
  const pal = paletteFor(group ? "group" : student.color).dark;
  const live = isHappeningNow(session, day, now);
  return (
    <button
      type="button"
      onClick={onClick}
      className="group/station w-full border border-[#2a313a] bg-[#101419] px-2 py-1.5 text-left transition hover:border-[#3c4653] hover:bg-[#151a20] focus-lime"
      style={{ borderLeft: `3px solid ${pal.dot}` }}
      aria-label={`Edit ${session.subject} on ${day}`}
    >
      <span className="flex items-center justify-between gap-1">
        <span className="truncate font-display text-[10.5px] font-medium uppercase leading-tight tracking-[0.03em] text-[#e4e7df]">
          {session.subject || "Untitled"}
        </span>
        {live && <span className="h-1 w-1 shrink-0 rounded-full bg-[#c8f751] pulse-dot" />}
      </span>
      <span className="mt-0.5 flex items-center justify-between gap-1 font-mono text-[7.5px] tabular-nums text-[#8a929e]">
        <span>{formatTimeRange(session).replace(" – ", "→")}</span>
        {group && <span className="text-[#6ff2e4]">ALL</span>}
      </span>
    </button>
  );
}

export default function Terminal({
  students,
  groupSessions,
  savedAt,
  onRename,
  onEditSession,
  onAddSession,
  onEditGroup,
  onAddStudent,
  onRemoveStudent,
  onReset,
  onPrint,
  onSwitch,
}: EditionProps) {
  const [view, setView] = useState<View>("routes");
  const [focus, setFocus] = useState<string>("all");
  const [dayFilter, setDayFilter] = useState<DayFilter>("all");
  const now = useNow(1000);
  const today = todayName(now);

  const rows = flattenSessions(students, groupSessions);
  const { upcoming } = useInsights(rows, now);
  const nextByStudent = useNextForStudent(students, groupSessions, now);

  const activeFocus = focus === "all" || !students.some((student) => student.id === focus) ? "all" : focus;
  const visibleStudents = activeFocus === "all" ? students : students.filter((student) => student.id === activeFocus);
  const totalSessions =
    students.reduce((sum, student) => sum + DAYS.reduce((s, d) => s + student.sessions[d].length, 0), 0) +
    groupSessions.length;
  const totalMinutes = students.reduce((sum, student) => sum + weeklyStudentMinutes(student, groupSessions), 0);
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

  // rows already arrive day-major and chronological; keep a defensive sort
  // so the board stays tidy when a day filter is applied.
  const boardRows = rows
    .filter((row) => (activeFocus === "all" ? true : row.group || row.studentId === activeFocus))
    .filter((row) => (dayFilter === "all" ? true : row.day === dayFilter))
    .sort((a, b) => {
      if (a.day !== b.day) return DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
      const aStart = minutesFromTime(a.session.start);
      const bStart = minutesFromTime(b.session.start);
      if (aStart === null && bStart === null) return a.studentName.localeCompare(b.studentName);
      if (aStart === null) return 1;
      if (bStart === null) return -1;
      if (aStart !== bStart) return aStart - bStart;
      return a.studentName.localeCompare(b.studentName);
    });

  const next = upcoming[0];
  const nextPal = next ? paletteFor(next.color).dark : paletteFor("group").dark;
  const clock = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className="blueprint relative min-h-screen overflow-x-hidden pb-28 font-sans text-[#edefe6]">
      <div className="blueprint-fade pointer-events-none absolute inset-0 z-0 opacity-80" />
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.16]"
        style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent 0, transparent 3px, rgba(0,0,0,0.5) 3px, rgba(0,0,0,0.5) 4px)" }}
      />

      <div className="relative z-10 mx-auto max-w-[1460px] px-4 sm:px-7 lg:px-10">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262c35] py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center border border-[#c8f751] bg-[#c8f751] font-display text-[13px] font-bold text-[#0a0b0d]">
              T/07
            </div>
            <div>
              <p className="font-display text-[14px] font-semibold uppercase leading-none tracking-[0.26em]">
                Terminal 07
              </p>
              <p className="mt-1.5 font-mono text-[7.5px] uppercase tracking-[0.2em] text-[#6d7885]">
                Weekly departures · studyhouse transit
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-2 border border-[#262c35] bg-[#0c0f13]/80 px-2.5 py-1.5 md:flex">
              <span className="font-mono text-[7.5px] uppercase tracking-[0.16em] text-[#6d7885]">Local</span>
              <span className="font-mono text-[12px] tabular-nums tracking-[0.04em] text-[#c8f751]">{clock}</span>
            </div>
            <div className="hidden items-center gap-1.5 border border-[#2d333c] px-2.5 py-1.5 font-mono text-[7.5px] uppercase tracking-[0.14em] text-[#8a929e] sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c8f751] pulse-dot" />
              All lines operational
            </div>
            <button
              type="button"
              onClick={onPrint}
              aria-label="Print schedule"
              className="no-print flex h-8 w-8 items-center justify-center border border-[#2d333c] text-[#9aa4b1] transition hover:border-[#c8f751] hover:text-[#c8f751] focus-lime"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onReset}
              className="no-print border border-[#2d333c] px-2.5 py-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-[#9aa4b1] transition hover:border-[#ff7a59] hover:text-[#ff7a59] focus-lime"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={onAddStudent}
              className="no-print flex items-center gap-1.5 bg-[#c8f751] px-3 py-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.14em] text-[#0a0b0d] transition hover:bg-[#ddff86] focus-lime"
            >
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.6">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
              Passenger
            </button>
          </div>
        </header>

        <section className="grid items-stretch gap-8 py-9 lg:grid-cols-[1.5fr_0.95fr] lg:gap-10 lg:py-12">
          <div className="rise flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[8px] uppercase tracking-[0.2em] text-[#7f8a98]">
              <span className="flex h-5 items-center bg-[#c8f751] px-1.5 font-bold text-[#0a0b0d]">02</span>
              Edition signal · departures
              <span className="h-px w-7 bg-[#3a4149]" />
              Week 12
            </div>
            <h1 className="mt-4 font-display text-[50px] font-medium uppercase leading-[0.84] tracking-[-0.04em] sm:text-[72px] lg:text-[86px]">
              <span className="text-[#edefe6]">Study</span>
              <span className="outline-text">lines</span>
              <span className="ml-2 inline-block translate-y-[-4px] bg-[#c8f751] px-2 pb-1 pt-0.5 text-[26px] leading-none tracking-[0.02em] text-[#0a0b0d] sm:text-[34px]">
                24/7
              </span>
            </h1>
            <p className="mt-4 max-w-md font-mono text-[10.5px] leading-relaxed tracking-[0.01em] text-[#8a929e]">
              <span className="text-[#c8f751]">//</span> Every student is a line. Every session is a
              stop. Friday is the shared test depot — one block, all passengers. Click a station to
              rewrite the route.
            </p>

            <div className="mt-6 flex flex-wrap gap-1.5">
              <span className="mr-1 self-center font-mono text-[7.5px] uppercase tracking-[0.18em] text-[#5f6a76]">
                Lines
              </span>
              <button
                type="button"
                onClick={() => setFocus("all")}
                className={`border px-2.5 py-1.5 font-mono text-[8px] uppercase tracking-[0.12em] transition ${
                  activeFocus === "all"
                    ? "border-[#c8f751] bg-[#c8f751] text-[#0a0b0d]"
                    : "border-[#2d333c] text-[#9aa4b1] hover:border-[#6d7885]"
                }`}
              >
                All lines
              </button>
              {students.map((student) => {
                const pal = paletteFor(student.color).dark;
                const active = focus === student.id;
                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => setFocus(active ? "all" : student.id)}
                    className="flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[8px] uppercase tracking-[0.1em] transition"
                    style={{
                      borderColor: active ? pal.dot : "#2d333c",
                      backgroundColor: active ? pal.soft : "transparent",
                      color: active ? pal.ink : "#9aa4b1",
                    }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: pal.dot }} />
                    {student.name || "Unnamed"}
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="rise">
            <div className="relative overflow-hidden border border-[#2d333c] bg-[#0c0f13]">
              <div className="flex items-center justify-between border-b border-[#262c35] bg-[#0e1217] px-3 py-2">
                <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-[#9aa4b1]">Next departure</p>
                <p className="flex items-center gap-1.5 font-mono text-[7.5px] uppercase tracking-[0.14em] text-[#c8f751]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c8f751] pulse-dot" /> live
                </p>
              </div>
              <div className="relative px-4 py-4">
                <span className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-[#2d333c] bg-[#0a0b0d]" />
                <span className="absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-[#2d333c] bg-[#0a0b0d]" />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[7.5px] uppercase tracking-[0.18em] text-[#6d7885]">
                      {next ? `${next.day} · ${shortDay[next.day]}` : "No service ahead"}
                    </p>
                    <p className="mt-1 truncate font-display text-[30px] font-medium uppercase leading-none tracking-[-0.02em] text-[#edefe6]">
                      {next?.session.subject || "All clear"}
                    </p>
                    <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[#9aa4b1]">
                      {next?.studentName || "—"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-[19px] tabular-nums leading-none text-[#c8f751]">
                      {next?.session.start || "TBA"}
                    </p>
                    <p className="mt-1 font-mono text-[7px] uppercase tracking-[0.1em] text-[#5f6a76]">
                      {next?.session.end ? `→ ${next.session.end}` : "time open"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#262c35] pt-2.5">
                  <div className="flex items-center gap-1">
                    {students.slice(0, 5).map((student) => {
                      const pal = paletteFor(student.color).dark;
                      return (
                        <span
                          key={student.id}
                          className="flex h-4 w-4 items-center justify-center rounded-full text-[5.5px] font-bold"
                          style={{ backgroundColor: pal.soft, color: pal.ink }}
                          title={student.name}
                        >
                          {initialsOf(student.name)}
                        </span>
                      );
                    })}
                    {students.length > 5 && (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full border border-[#c8f751]/40 bg-[#c8f751]/10 text-[5.5px] font-bold text-[#c8f751]">
                        +{students.length - 5}
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[7.5px] uppercase tracking-[0.12em] text-[#6d7885]">
                    {next?.group ? "Group · all students" : "Gate open"}
                  </p>
                  <span
                    className="px-1.5 py-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.12em]"
                    style={{ backgroundColor: nextPal.dot, color: "#0a0b0d" }}
                  >
                    {next?.group ? "TEST" : "CLASS"}
                  </span>
                </div>
              </div>
              <StripedRule />
            </div>

            <div className="mt-2 grid grid-cols-3 gap-px border border-[#262c35] bg-[#262c35]">
              {[
                { label: "Passengers", value: students.length },
                { label: "Sessions", value: totalSessions },
                { label: "Hours", value: totalHours },
              ].map((stat) => (
                <div key={stat.label} className="bg-[#0c0f13] px-3 py-2.5">
                  <p className="font-display text-[20px] leading-none">{stat.value}</p>
                  <p className="mt-1 font-mono text-[7px] uppercase tracking-[0.14em] text-[#6d7885]">{stat.label}</p>
                </div>
              ))}
            </div>
          </aside>
        </section>

        <div className="marquee relative overflow-hidden border-y border-[#262c35] bg-[#0c0f13]/80 py-1.5">
          <div className="marquee-track flex w-max items-center gap-6 whitespace-nowrap">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex items-center gap-6" aria-hidden={copy === 1}>
                <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-[#c8f751]">● Now boarding</span>
                {upcoming.map((item) => {
                  const pal = paletteFor(item.color).dark;
                  return (
                    <span key={`${copy}-${item.key}`} className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.1em] text-[#9aa4b1]">
                      <span className="h-1 w-1 rounded-full" style={{ backgroundColor: pal.dot }} />
                      {shortDay[item.day]} {item.session.start || "TBA"} · {item.session.subject || "Session"} · {item.studentName}
                    </span>
                  );
                })}
                {students.map((student) => (
                  <span key={`${copy}-${student.id}`} className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.1em] text-[#5f6a76]">
                    <span className="h-1 w-1 rounded-full" style={{ backgroundColor: paletteFor(student.color).dark.dot }} />
                    Line {initialsOf(student.name)} · {studentTimeLabel(student, groupSessions)} · tests shared
                  </span>
                ))}
                <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-[#c8f751]">
                  Friday · tests for every passenger →
                </span>
              </div>
            ))}
          </div>
        </div>

        <section className="mt-7" aria-labelledby="terminal-map-title">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#262c35] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#c8f751]">[ 07 ]</span>
                <h2 id="terminal-map-title" className="font-display text-[18px] font-semibold uppercase tracking-[0.03em] sm:text-[22px]">
                  {view === "routes" ? "Network map" : "Departures board"}
                </h2>
                <span className="border border-[#c8f751]/40 bg-[#c8f751]/10 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.12em] text-[#c8f751]">
                  live
                </span>
              </div>
              <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.1em] text-[#6d7885]">
                {view === "routes"
                  ? "Each line runs through the week · select a station to edit"
                  : "Time · day · service · passenger · shared Friday tests included"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex border border-[#2d333c] p-0.5">
                {(["routes", "board"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setView(mode)}
                    aria-pressed={view === mode}
                    className={`px-3 py-1.5 font-mono text-[8px] uppercase tracking-[0.14em] transition ${
                      view === mode ? "bg-[#c8f751] font-bold text-[#0a0b0d]" : "text-[#9aa4b1] hover:text-[#edefe6]"
                    }`}
                  >
                    {mode === "routes" ? "Route map" : "Departures"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onEditGroup(groupSessions[0])}
                className="no-print border border-[#c8f751]/45 bg-[#c8f751]/10 px-3 py-2 font-mono text-[8px] uppercase tracking-[0.12em] text-[#c8f751] transition hover:bg-[#c8f751]/20 focus-lime"
              >
                Friday tests · all
              </button>
            </div>
          </div>

          {view === "routes" ? (
            <div className="mt-3 overflow-hidden border border-[#2a313a] bg-[#0b0e12]/90">
              <div className="signal-scroll overflow-x-auto">
                <div className="print-matrix min-w-[1140px]">
                  <div className="atelier-grid grid border-b border-[#2a313a] bg-[#0d1014]">
                    <div className="sticky left-0 z-20 border-r border-[#2a313a] bg-[#0d1014] px-3 py-2.5">
                      <p className="font-mono text-[7px] uppercase tracking-[0.18em] text-[#5f6a76]">Line / week</p>
                      <p className="mt-0.5 font-display text-[10px] uppercase tracking-[0.14em] text-[#b3bbc6]">
                        Route map
                      </p>
                    </div>
                    {DAYS.map((day) => (
                      <div
                        key={day}
                        className={`border-r border-[#1f252d] px-2 py-2.5 last:border-r-0 ${
                          day === GROUP_DAY ? "bg-[#c8f751]/[0.05]" : day === today ? "bg-[#ffffff]/[0.03]" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <p className="font-display text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#dfe3e9]">
                            {shortDay[day]}
                          </p>
                          {day === today && <span className="h-1 w-1 rounded-full bg-[#c8f751] pulse-dot" />}
                          {day === GROUP_DAY && <span className="font-mono text-[6px] text-[#c8f751]">ALL</span>}
                        </div>
                        <p className="mt-0.5 font-mono text-[6.5px] uppercase tracking-[0.08em] text-[#4a5462]">
                          {dayNumber[day]}
                        </p>
                      </div>
                    ))}
                  </div>

                  {visibleStudents.map((student, index) => {
                    const pal = paletteFor(student.color).dark;
                    return (
                      <div key={student.id} className="atelier-grid group/row grid border-b border-[#1f252d] last:border-b-0">
                        <div className="relative sticky left-0 z-20 border-r border-[#2a313a] bg-[#0c0f13] px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[8px] font-bold"
                              style={{ backgroundColor: pal.soft, color: pal.ink, border: `1px solid ${pal.line}` }}
                            >
                              {initialsOf(student.name)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <input
                                value={student.name}
                                aria-label={`Rename ${student.name || "student"}`}
                                maxLength={26}
                                onChange={(event) => onRename(student.id, event.target.value)}
                                onBlur={() => {
                                  if (!student.name.trim()) onRename(student.id, "Unnamed");
                                }}
                                className="name-input focus-lime min-w-0 font-display text-[12px] font-semibold uppercase leading-tight tracking-[0.04em]"
                                style={{ color: pal.ink }}
                              />
                              <p className="mt-0.5 font-mono text-[6.5px] uppercase tracking-[0.1em] text-[#6d7885]">
                                Line 0{index + 1} · {studentTimeLabel(student, groupSessions)}
                              </p>
                            </div>
                            {students.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onRemoveStudent(student.id)}
                                aria-label={`Remove ${student.name || "student"}`}
                                className="no-print shrink-0 text-[#3f4855] transition hover:text-[#ff7a59] sm:opacity-0 sm:group-hover/row:opacity-100"
                              >
                                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                                </svg>
                              </button>
                            )}
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-1 font-mono text-[6px] uppercase tracking-[0.1em] text-[#4a5462]">
                            <span>{nextByStudent[student.id] ? `Next · ${shortDay[nextByStudent[student.id]!.day]}` : "Terminus"}</span>
                            <button
                              type="button"
                              onClick={() => setFocus(focus === student.id ? "all" : student.id)}
                              className="text-[#6d7885] transition hover:text-[#c8f751]"
                            >
                              focus
                            </button>
                          </div>
                        </div>

                        {DAYS.map((day) => {
                          // Chronological order, earliest stop at the top.
                          const sessions = sortSessions(student.sessions[day]);
                          return (
                            <div
                              key={day}
                              className={`group/cell relative min-h-[108px] border-r border-[#1f252d] px-1.5 pb-8 pt-1.5 last:border-r-0 ${
                                day === GROUP_DAY ? "bg-[#c8f751]/[0.035]" : ""
                              }`}
                            >
                              <div className="relative z-10 space-y-1">
                                {sessions.map((session) => (
                                  <Station
                                    key={session.id}
                                    session={session}
                                    student={student}
                                    now={now}
                                    day={day}
                                    onClick={() =>
                                      onEditSession({
                                        studentId: student.id,
                                        studentName: student.name || "Unnamed",
                                        day,
                                        session,
                                      })
                                    }
                                  />
                                ))}
                                {day === GROUP_DAY && (
                                  <button
                                    type="button"
                                    onClick={() => onEditGroup(groupSessions[0])}
                                    className="w-full border border-dashed border-[#c8f751]/35 bg-[#c8f751]/[0.06] px-1.5 py-1 text-left font-mono text-[6.5px] uppercase leading-tight tracking-[0.06em] text-[#c8f751] transition hover:bg-[#c8f751]/15"
                                  >
                                    Test depot · everyone
                                  </button>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => onAddSession(student.id, day)}
                                aria-label={`Add a session for ${student.name || "student"} on ${day}`}
                                className={`no-print absolute bottom-0.5 left-1.5 right-1.5 z-10 flex items-center justify-center gap-0.5 border border-dashed border-[#2a313a] py-0.5 font-mono text-[6.5px] uppercase tracking-[0.1em] text-[#4a5462] transition hover:border-[#c8f751] hover:text-[#c8f751] ${
                                  sessions.length ? "opacity-0 group-hover/cell:opacity-100" : "opacity-100"
                                }`}
                              >
                                + stop
                              </button>
                              <div className="pointer-events-none absolute bottom-[19px] left-0 right-0 z-0 flex items-center">
                                <span className="h-px flex-1" style={{ backgroundColor: pal.line }} />
                                <LineDot color={pal.dot} />
                                <span className="h-px flex-1" style={{ backgroundColor: pal.line }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}

                  <div className="atelier-grid grid border-t border-[#2a313a] bg-[#c8f751]/[0.04]">
                    <div className="sticky left-0 z-20 border-r border-[#2a313a] bg-[#0c0f13] px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#c8f751]/50 bg-[#c8f751]/15 text-[8px] font-bold text-[#c8f751]">
                          ALL
                        </span>
                        <div>
                          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.08em] text-[#c8f751]">
                            Group line
                          </p>
                          <p className="font-mono text-[6.5px] uppercase tracking-[0.1em] text-[#6d7885]">
                            {students.length} passengers · shared
                          </p>
                        </div>
                      </div>
                    </div>
                    {DAYS.map((day) => (
                      <div
                        key={day}
                        className={`min-h-[92px] border-r border-[#1f252d] px-1.5 py-2 last:border-r-0 ${
                          day === GROUP_DAY ? "bg-[#c8f751]/[0.05]" : ""
                        }`}
                      >
                        {day === GROUP_DAY ? (
                          <div className="space-y-1">
                            {sortSessions(groupSessions).map((session) => (
                              <Station
                                key={session.id}
                                session={session}
                                student={students[0]}
                                group
                                now={now}
                                day={GROUP_DAY}
                                onClick={() => onEditGroup(session)}
                              />
                            ))}
                            <button
                              type="button"
                              onClick={() => onEditGroup()}
                              className="no-print w-full border border-dashed border-[#c8f751]/40 py-1 font-mono text-[6.5px] uppercase tracking-[0.1em] text-[#c8f751] transition hover:bg-[#c8f751]/10"
                            >
                              + group block
                            </button>
                          </div>
                        ) : (
                          <p className="pt-3 text-center font-mono text-[6.5px] uppercase tracking-[0.08em] text-[#3f4855]">
                            no group service
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2a313a] bg-[#0d1014] px-3 py-2 font-mono text-[7px] uppercase tracking-[0.12em] text-[#5f6a76]">
                <p>Schema · 07 days × {String(students.length).padStart(2, "0")} passenger lines + 01 group line</p>
                <p className="flex items-center gap-1.5 text-[#8a929e]">
                  <span className="h-1 w-1 bg-[#c8f751]" /> Friday tests apply to every student
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-3 overflow-hidden border border-[#2a313a] bg-[#0b0e12]/90">
              <div className="flex flex-wrap items-center gap-1.5 border-b border-[#262c35] bg-[#0d1014] px-3 py-2">
                <span className="mr-1 font-mono text-[7px] uppercase tracking-[0.14em] text-[#5f6a76]">Filter day</span>
                <button
                  type="button"
                  onClick={() => setDayFilter("all")}
                  className={`px-2 py-1 font-mono text-[7px] uppercase tracking-[0.1em] transition ${
                    dayFilter === "all" ? "bg-[#c8f751] text-[#0a0b0d]" : "border border-[#2d333c] text-[#9aa4b1] hover:text-[#edefe6]"
                  }`}
                >
                  All
                </button>
                {DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setDayFilter(day)}
                    className={`px-2 py-1 font-mono text-[7px] uppercase tracking-[0.1em] transition ${
                      dayFilter === day
                        ? "bg-[#c8f751] text-[#0a0b0d]"
                        : day === GROUP_DAY
                          ? "border border-[#c8f751]/35 text-[#c8f751] hover:bg-[#c8f751]/10"
                          : "border border-[#2d333c] text-[#9aa4b1] hover:text-[#edefe6]"
                    }`}
                  >
                    {shortDay[day]}
                  </button>
                ))}
                <span className="ml-auto font-mono text-[7px] uppercase tracking-[0.1em] text-[#5f6a76]">
                  {boardRows.length} services
                </span>
              </div>

              <div className="signal-scroll overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#0d1014] font-mono text-[7px] uppercase tracking-[0.14em] text-[#5f6a76]">
                      <th className="border-b border-[#262c35] px-3 py-2 font-normal">Time</th>
                      <th className="border-b border-[#262c35] px-3 py-2 font-normal">Day</th>
                      <th className="border-b border-[#262c35] px-3 py-2 font-normal">Service</th>
                      <th className="border-b border-[#262c35] px-3 py-2 font-normal">Passenger</th>
                      <th className="border-b border-[#262c35] px-3 py-2 font-normal">Gate</th>
                      <th className="border-b border-[#262c35] px-3 py-2 font-normal">Duration</th>
                      <th className="border-b border-[#262c35] px-3 py-2 text-right font-normal">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {boardRows.map((row) => {
                      const pal = paletteFor(row.color).dark;
                      const live = isHappeningNow(row.session, row.day, now);
                      const start = row.session.start;
                      const end = row.session.end;
                      let duration = "—";
                      if (start && end) {
                        const [sh, sm] = start.split(":").map(Number);
                        const [eh, em] = end.split(":").map(Number);
                        const mins = eh * 60 + em - (sh * 60 + sm);
                        if (mins > 0) duration = formatHours(mins);
                      }
                      return (
                        <tr
                          key={row.key}
                          onClick={() =>
                            row.group
                              ? onEditGroup(row.session)
                              : onEditSession({
                                  studentId: row.studentId,
                                  studentName: row.studentName,
                                  day: row.day,
                                  session: row.session,
                                })
                          }
                          tabIndex={0}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              row.group
                                ? onEditGroup(row.session)
                                : onEditSession({
                                    studentId: row.studentId,
                                    studentName: row.studentName,
                                    day: row.day,
                                    session: row.session,
                                  });
                            }
                          }}
                          className={`group/row cursor-pointer border-b border-[#1a2028] transition hover:bg-[#c8f751] focus:bg-[#c8f751] focus:outline-none ${
                            row.group ? "bg-[#c8f751]/[0.045]" : ""
                          }`}
                        >
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[10px] tabular-nums text-[#c8f751] group-hover:text-[#0a0b0d] group-focus:text-[#0a0b0d]">
                            {start || "TBA"}
                            {end && <span className="text-[#6d7885] group-hover:text-[#0a0b0d]/60"> → {end}</span>}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[8px] uppercase tracking-[0.1em] text-[#9aa4b1] group-hover:text-[#0a0b0d] group-focus:text-[#0a0b0d]">
                            {row.day}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="flex items-center gap-2 font-display text-[11px] font-medium uppercase tracking-[0.03em] text-[#e4e7df] group-hover:text-[#0a0b0d] group-focus:text-[#0a0b0d]">
                              <span className="h-1.5 w-1.5" style={{ backgroundColor: pal.dot }} />
                              {row.session.subject || "Untitled"}
                              {row.group && (
                                <span className="border border-current px-1 py-0.5 font-mono text-[6px] uppercase tracking-[0.1em]">
                                  all students
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[9px] text-[#b3bbc6] group-hover:text-[#0a0b0d] group-focus:text-[#0a0b0d]">
                            {row.studentName}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[8px] text-[#6d7885] group-hover:text-[#0a0b0d] group-focus:text-[#0a0b0d]">
                            {initialsOf(row.studentName)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[8px] text-[#8a929e] group-hover:text-[#0a0b0d] group-focus:text-[#0a0b0d]">
                            {duration}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right">
                            <span className="inline-flex items-center gap-1 border border-[#2d333c] px-1.5 py-0.5 font-mono text-[6.5px] uppercase tracking-[0.1em] text-[#8a929e] group-hover:border-[#0a0b0d] group-hover:text-[#0a0b0d] group-focus:border-[#0a0b0d] group-focus:text-[#0a0b0d]">
                              {live ? (
                                <>
                                  <span className="h-1 w-1 rounded-full bg-[#c8f751] pulse-dot group-hover:bg-[#0a0b0d]" />
                                  On now
                                </>
                              ) : row.group ? (
                                "Group test"
                              ) : (
                                "Scheduled"
                              )}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {!boardRows.length && (
                  <div className="px-6 py-10 text-center">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#5f6a76]">
                      No services match this filter.
                    </p>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2a313a] bg-[#0d1014] px-3 py-2 font-mono text-[7px] uppercase tracking-[0.12em] text-[#5f6a76]">
                <p>Click any row to edit · every change saves instantly</p>
                <p className="flex items-center gap-1.5">
                  <span className="h-1 w-1 bg-[#c8f751]" /> {savedAt ? `saved ${savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "local storage"}
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {students.map((student) => {
            const pal = paletteFor(student.color).dark;
            const minutes = weeklyStudentMinutes(student, groupSessions);
            const count = DAYS.reduce((sum, day) => sum + student.sessions[day].length, 0) + groupSessions.length;
            const next = nextByStudent[student.id];
            const active = focus === student.id;
            return (
              <article
                key={student.id}
                className={`relative overflow-hidden border bg-[#0c0f13]/85 p-3 transition ${
                  active ? "border-[#c8f751]" : "border-[#2a313a] hover:border-[#3c4653]"
                }`}
              >
                <div className="h-1 w-full" style={{ backgroundColor: pal.dot }} />
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="font-mono text-[7px] uppercase tracking-[0.16em] text-[#6d7885]">Line</span>
                  <span className="font-mono text-[8px] tabular-nums" style={{ color: pal.ink }}>
                    {studentTimeLabel(student, groupSessions)}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1">
                  <input
                    value={student.name}
                    aria-label={`Rename ${student.name || "student"}`}
                    maxLength={26}
                    onChange={(event) => onRename(student.id, event.target.value)}
                    onBlur={() => {
                      if (!student.name.trim()) onRename(student.id, "Unnamed");
                    }}
                    className="name-input focus-lime min-w-0 font-display text-[15px] font-semibold uppercase tracking-[0.02em]"
                    style={{ color: pal.ink }}
                  />
                </div>
                <p className="mt-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-[#6d7885]">
                  {count} services · {next ? `next ${shortDay[next.day]} ${next.session.start || "TBA"}` : "terminus"}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="h-1 flex-1 bg-[#1f252d]">
                    <div
                      className="h-full"
                      style={{
                        backgroundColor: pal.dot,
                        width: `${Math.max(5, (minutes / Math.max(1, ...students.map((s) => weeklyStudentMinutes(s, groupSessions)))) * 100)}%`,
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setFocus(active ? "all" : student.id)}
                    className="font-mono text-[6.5px] uppercase tracking-[0.1em] text-[#6d7885] transition hover:text-[#c8f751]"
                  >
                    {active ? "unfocus" : "focus"}
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        <footer className="mt-10 flex flex-col gap-3 border-t border-[#262c35] py-5 font-mono text-[7.5px] uppercase tracking-[0.16em] text-[#5f6a76] sm:flex-row sm:items-center sm:justify-between">
          <p>Terminal 07 · edition 02 / 02</p>
          <p className="flex items-center gap-2">
            <span className="h-1 w-1 bg-[#c8f751]" />
            Shared Friday test depot · 24-hour clock · saved locally
          </p>
          <button
            type="button"
            onClick={onSwitch}
            className="no-print inline-flex items-center gap-1.5 self-start border border-[#3a4149] px-2.5 py-1.5 uppercase tracking-[0.14em] text-[#b3bbc6] transition hover:border-[#c8f751] hover:text-[#c8f751] focus-lime sm:self-auto"
          >
            Switch to Sunroom 01
            <span aria-hidden="true">↗</span>
          </button>
        </footer>
      </div>
    </div>
  );
}

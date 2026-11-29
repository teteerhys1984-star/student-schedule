import { useState, type CSSProperties } from "react";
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
  type FlatSession,
  type Session,
  type Student,
} from "../data";
import type { EditionProps } from "./edition";
import { isHappeningNow, useInsights, useNextForStudent, useNow, todayName } from "../useLive";

type View = "board" | "table";

const tapeRotations = [
  "-rotate-[1.4deg]",
  "rotate-[1deg]",
  "-rotate-[0.6deg]",
  "rotate-[1.6deg]",
  "-rotate-[1deg]",
  "rotate-[0.7deg]",
];

function Star({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M12 2.5c.6 4.7 2.3 6.4 7 7-4.7.6-6.4 2.3-7 7-.6-4.7-2.3-6.4-7-7 4.7-.6 6.4-2.3 7-7Z" strokeLinejoin="round" />
    </svg>
  );
}

function Curl({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M3 17c9-11 18 5 27-2s18 5 27-2 18 5 27-2 15 4 30-4" />
    </svg>
  );
}

function SunMark() {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <circle cx="20" cy="20" r="8.5" fill="#e8a03c" fillOpacity="0.25" stroke="#b96a22" />
      <path d="M20 4v4M20 32v4M4 20h4M32 20h4M8.7 8.7l2.8 2.8M28.5 28.5l2.8 2.8M31.3 8.7l-2.8 2.8M11.5 28.5l-2.8 2.8" stroke="#b96a22" strokeWidth="1.4" />
    </svg>
  );
}

function StickyNote({
  session,
  student,
  onClick,
  group,
  index = 0,
  flat = false,
  now,
  day,
  groupStudents = [],
  showStudent = false,
}: {
  session: Session;
  student: Student;
  onClick: () => void;
  group?: boolean;
  index?: number;
  flat?: boolean;
  now: Date;
  day: (typeof DAYS)[number];
  groupStudents?: Student[];
  showStudent?: boolean;
}) {
  const pal = paletteFor(group ? "group" : student.color).light;
  const live = isHappeningNow(session, day, now);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group/note relative w-full rounded-[5px] border px-2.5 pb-2 pt-2.5 text-left shadow-[0_2px_0_rgba(38,49,31,0.06),0_6px_14px_-10px_rgba(38,49,31,0.5)] transition duration-200 hover:z-10 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-12px_rgba(38,49,31,0.6)] focus-ink ${
        flat ? "" : `hover:rotate-0 ${tapeRotations[index % tapeRotations.length]}`
      }`}
      style={{ backgroundColor: pal.soft, borderColor: pal.line }}
      aria-label={`Edit ${session.subject} on ${day}`}
    >
      {!flat && (
        <span
          className="absolute -top-1.5 left-1/2 h-3 w-10 -translate-x-1/2 rotate-[-2deg] border border-[#e0d4bb]/60 bg-[#eadfc6]/80 shadow-sm"
          aria-hidden="true"
        />
      )}
      <span className="flex items-start justify-between gap-1.5">
        <span className="min-w-0 truncate text-[12.5px] font-semibold leading-tight" style={{ color: pal.ink }}>
          {session.subject || "Untitled"}
        </span>
        {live && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d6532f] pulse-dot" title="Happening now" />}
      </span>
      <span className="mt-1 flex items-center justify-between gap-1">
        <span className="flex items-center gap-1 font-mono text-[9px] tabular-nums text-[#6b7566]">
          <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 opacity-60" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" strokeLinecap="round" />
          </svg>
          {formatTimeRange(session)}
        </span>
        {group ? (
          <span className="text-[7px] font-bold uppercase tracking-[0.1em]" style={{ color: pal.ink }}>Everyone</span>
        ) : showStudent ? (
          <span className="flex min-w-0 items-center gap-1 text-[7px] font-bold uppercase tracking-[0.08em]" style={{ color: pal.ink }}>
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: pal.dot }} />
            <span className="truncate">{student.name || "Unnamed"}</span>
          </span>
        ) : null}
      </span>
      {group && (
        <span className="mt-1.5 flex items-center gap-1 border-t pt-1.5" style={{ borderColor: pal.line }}>
          <span className="flex -space-x-1">
            {groupStudents.map((entry) => {
              const entryPal = paletteFor(entry.color).light;
              return (
                <span
                  key={entry.id}
                  className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#fffdf6] text-[5px] font-bold"
                  style={{ backgroundColor: entryPal.soft, color: entryPal.ink }}
                  title={entry.name}
                >
                  {initialsOf(entry.name).slice(0, 1)}
                </span>
              );
            })}
          </span>
          <span className="text-[7.5px] font-medium text-[#6b7566]">
            {groupStudents.length ? "Every student sits this" : "All students"}
          </span>
        </span>
      )}
    </button>
  );
}

export default function Sunroom({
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
  const [view, setView] = useState<View>("board");
  const [focus, setFocus] = useState<string>("all");
  const now = useNow(20000);
  const today = todayName(now);

  const activeFocus = focus === "all" || !students.some((student) => student.id === focus) ? "all" : focus;
  const visibleStudents = activeFocus === "all" ? students : students.filter((student) => student.id === activeFocus);
  const rows = flattenSessions(students, groupSessions);
  const { upcoming } = useInsights(rows, now);
  const nextByStudent = useNextForStudent(students, groupSessions, now);

  const totalSessions =
    students.reduce((sum, student) => sum + DAYS.reduce((s, d) => s + student.sessions[d].length, 0), 0) +
    groupSessions.length;
  const totalHours = students.reduce((sum, student) => sum + weeklyStudentMinutes(student, groupSessions), 0);
  const subjectSet = new Set<string>(groupSessions.map((session) => session.subject));
  students.forEach((student) =>
    DAYS.forEach((day) => student.sessions[day].forEach((session) => session.subject && subjectSet.add(session.subject))),
  );
  const perDay = DAYS.map((day) => ({
    day,
    count:
      students.reduce((sum, student) => sum + student.sessions[day].length, 0) +
      (day === GROUP_DAY ? groupSessions.length : 0),
  }));
  const maxDay = Math.max(1, ...perDay.map((entry) => entry.count));

  const groupCard = (variant: "board" | "cell") => (
    <div className="space-y-1.5">
      {groupSessions.length ? (
        sortSessions(groupSessions).map((session, index) => (
          <StickyNote
            key={session.id}
            session={session}
            student={students[0]}
            group
            groupStudents={students}
            index={index}
            flat={variant === "cell"}
            now={now}
            day={GROUP_DAY}
            onClick={() => onEditGroup(session)}
          />
        ))
      ) : (
        <p className="rounded-[5px] border border-dashed border-[#d9cdb5] bg-[#f7efdf]/60 px-2 py-2 text-[9px] leading-snug text-[#9a958a]">
          No group test added yet.
        </p>
      )}
      {(variant === "board" || groupSessions.length === 0) && (
        <button
          type="button"
          onClick={() => onEditGroup()}
          className="no-print flex w-full items-center justify-center gap-1 rounded-[5px] border border-dashed border-[#cdbfa5] py-1.5 text-[8px] font-bold uppercase tracking-[0.14em] text-[#8a9083] transition hover:border-[#3f6f6a] hover:bg-white hover:text-[#35645f]"
        >
          + Group block
        </button>
      )}
    </div>
  );

  return (
    <div className="grain relative min-h-screen overflow-x-hidden bg-[#fbf4e6] pb-28 text-[#26311f]">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[520px] bg-[radial-gradient(ellipse_at_8%_-10%,#fff9ec_0%,transparent_55%),radial-gradient(ellipse_at_92%_4%,#f2e6cd_0%,transparent_50%)]" />
      <Star className="pointer-events-none absolute left-[46%] top-40 z-0 hidden h-7 w-7 text-[#d9a441]/60 lg:block" />
      <Star className="pointer-events-none absolute right-[4%] top-[420px] z-0 hidden h-4 w-4 text-[#8ca26b]/70 lg:block" />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e3d9c4] py-4">
          <div className="flex items-center gap-2.5">
            <SunMark />
            <div>
              <p className="font-serif text-[21px] leading-none tracking-tight">Sunroom</p>
              <p className="mt-1 font-mono text-[7.5px] uppercase tracking-[0.24em] text-[#9a958a]">
                The weekly study studio
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-1 hidden items-center gap-2 rounded-full border border-[#e0d5bf] bg-white/60 px-3 py-1.5 font-mono text-[9px] tabular-nums tracking-[0.08em] text-[#6b7566] md:flex">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#8ca26b]" />
              {today.slice(0, 3)} · {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              <span className="text-[#c9bda7]">|</span>
              <span className="text-[8px] uppercase tracking-[0.14em]">
                {savedAt ? "Saved" : "Local"}
              </span>
            </div>
            <button
              type="button"
              onClick={onPrint}
              className="no-print flex items-center gap-1.5 rounded-full border border-[#cfc2aa] bg-white/40 px-3 py-2 text-[10px] font-semibold text-[#4c574b] transition hover:border-[#26311f] hover:text-[#26311f]"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Print week
            </button>
            <button
              type="button"
              onClick={onReset}
              className="no-print rounded-full px-2.5 py-2 text-[10px] font-semibold text-[#9a958a] transition hover:text-[#d6532f]"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={onAddStudent}
              className="no-print flex items-center gap-1.5 rounded-full bg-[#26311f] px-3.5 py-2 text-[10px] font-semibold text-[#fbf4e6] shadow-sm transition hover:bg-[#35645f] focus-ink"
            >
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
              New student
            </button>
          </div>
        </header>

        <section className="grid items-start gap-10 pb-8 pt-10 lg:grid-cols-[1.5fr_0.9fr] lg:gap-14 lg:pb-12 lg:pt-14">
          <div className="rise">
            <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.26em] text-[#b96a22]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#d6532f]" />
              Week twelve · spring term
            </p>
            <h1 className="mt-4 font-serif text-[46px] leading-[0.92] tracking-[-0.035em] sm:text-[62px] lg:text-[76px]">
              A good week,
              <span className="relative block italic text-[#d6532f]">
                planned together.
                <Curl className="absolute -bottom-3 left-0 h-5 w-[78%] text-[#d6532f]/60" />
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-[14px] leading-relaxed text-[#67705f]">
              Seven days of study, {students.length} students and one shared test day. Move the sticky
              notes around — change a subject, a time or a name, and the whole plan updates as you go.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2">
              <span className="mr-1 font-mono text-[8px] uppercase tracking-[0.2em] text-[#9a958a]">Focus</span>
              <button
                type="button"
                onClick={() => setFocus("all")}
                className={`rounded-full border px-3 py-1.5 text-[10.5px] font-semibold transition ${
                  activeFocus === "all"
                    ? "border-[#26311f] bg-[#26311f] text-[#fbf4e6]"
                    : "border-[#d8cbb2] bg-white/40 text-[#67705f] hover:border-[#26311f] hover:text-[#26311f]"
                }`}
              >
                Everyone
              </button>
              {students.map((student) => {
                const pal = paletteFor(student.color).light;
                const active = focus === student.id;
                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => setFocus(active ? "all" : student.id)}
                    className="flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10.5px] font-semibold transition"
                    style={{
                      borderColor: active ? pal.dot : "#d8cbb2",
                      backgroundColor: active ? pal.soft : "rgba(255,255,255,0.4)",
                      color: active ? pal.ink : "#67705f",
                    }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: pal.dot }} />
                    {student.name || "Unnamed"}
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="rise relative mx-auto w-full max-w-sm lg:mt-2">
            <div className="absolute -top-3 left-14 h-6 w-20 -rotate-3 bg-[#e6dcbf]/80 shadow-sm" />
            <div className="rotate-[1.2deg] rounded-[3px] border border-[#e2d6bd] bg-[#fffdf6] p-6 shadow-[0_24px_50px_-32px_rgba(38,49,31,0.65)]">
              <div className="flex items-start justify-between">
                <p className="font-mono text-[8px] uppercase tracking-[0.22em] text-[#a09a8b]">This week, at a glance</p>
                <Star className="h-4 w-4 text-[#d9a441]" />
              </div>
              <p className="mt-2 font-serif text-[46px] leading-none tracking-tight">
                {formatHours(totalHours).replace("h", "")}
                <span className="ml-1 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a958a]">hrs</span>
              </p>
              <p className="mt-1 text-[11px] text-[#8a9083]">Learning time across all {students.length} students</p>

              <div className="mt-4 grid grid-cols-3 gap-2 border-y border-dashed border-[#e3d9c4] py-3 text-center">
                {[
                  { label: "Students", value: students.length },
                  { label: "Sessions", value: totalSessions },
                  { label: "Subjects", value: subjectSet.size },
                ].map((stat) => (
                  <div key={stat.label}>
                    <p className="font-serif text-[22px] leading-none">{stat.value}</p>
                    <p className="mt-1 font-mono text-[7.5px] uppercase tracking-[0.14em] text-[#a09a8b]">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3.5 rounded-[3px] border border-[#c2ded8] bg-[#eaf4f1] px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#35645f]">Friday</p>
                  <div className="flex -space-x-1.5">
                    {students.slice(0, 5).map((student) => {
                      const pal = paletteFor(student.color).light;
                      return (
                        <span
                          key={student.id}
                          className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#eaf4f1] text-[6.5px] font-bold"
                          style={{ backgroundColor: pal.soft, color: pal.ink }}
                          title={student.name}
                        >
                          {initialsOf(student.name)}
                        </span>
                      );
                    })}
                    {students.length > 5 && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#eaf4f1] bg-[#d7e8e2] text-[6.5px] font-bold text-[#35645f]">
                        +{students.length - 5}
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-[#4c6b66]">
                  Tests for everyone · {groupSessions.map((s) => s.subject).join(", ") || "no block yet"}
                </p>
                <button
                  type="button"
                  onClick={() => onEditGroup(groupSessions[0])}
                  className="no-print mt-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#35645f] underline decoration-[#35645f]/30 underline-offset-2 hover:decoration-[#35645f]"
                >
                  {groupSessions.length ? "Edit the group block →" : "Add a group block →"}
                </button>
              </div>

              <p className="mt-3.5 text-right font-serif text-[12px] italic text-[#9a958a]">— see you Friday</p>
            </div>
          </aside>
        </section>

        <section aria-labelledby="sunroom-week-title">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 id="sunroom-week-title" className="font-serif text-[30px] leading-none tracking-tight sm:text-[34px]">
                  The week board
                </h2>
                <span className="rounded-full border border-[#d8cbb2] px-2 py-0.5 font-mono text-[7.5px] uppercase tracking-[0.14em] text-[#9a958a]">
                  {activeFocus === "all" ? "all students" : "focused"}
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] text-[#8a9083]">
                Tap any note to edit it. Rename students right here, or focus a single lane.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-full border border-[#d8cbb2] bg-[#f5ecda] p-1">
                {(["board", "table"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setView(mode)}
                    aria-pressed={view === mode}
                    className={`rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] transition ${
                      view === mode ? "bg-[#fffdf6] text-[#26311f] shadow-sm" : "text-[#9a958a] hover:text-[#4c574b]"
                    }`}
                  >
                    {mode === "board" ? "Sticky board" : "Table"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onAddStudent}
                className="no-print hidden items-center gap-1 rounded-full border border-[#26311f] px-3 py-2 text-[10px] font-semibold text-[#26311f] transition hover:bg-[#26311f] hover:text-[#fbf4e6] sm:flex"
              >
                + Student
              </button>
            </div>
          </div>

          {view === "board" ? (
            <>
              <div className="no-print mt-4 flex flex-wrap items-center gap-2 rounded-[12px] border border-dashed border-[#ddd0b8] bg-[#fffdf6]/70 px-2.5 py-2">
                <span className="font-mono text-[7.5px] uppercase tracking-[0.18em] text-[#a09a8b]">Roster</span>
                {students.map((student) => {
                  const pal = paletteFor(student.color).light;
                  const count =
                    DAYS.reduce((sum, day) => sum + student.sessions[day].length, 0) + groupSessions.length;
                  return (
                    <span
                      key={student.id}
                      className="group/pill flex items-center gap-1.5 rounded-full border bg-white/70 px-2.5 py-1"
                      style={{ borderColor: pal.line }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: pal.dot }} />
                      <input
                        value={student.name}
                        aria-label={`Rename ${student.name || "student"}`}
                        maxLength={26}
                        onChange={(event) => onRename(student.id, event.target.value)}
                        onBlur={() => {
                          if (!student.name.trim()) onRename(student.id, "Unnamed");
                        }}
                        className="focus-ink w-[74px] rounded-sm bg-transparent text-[10.5px] font-semibold outline-none focus:bg-white"
                        style={{ color: pal.ink }}
                      />
                      <span className="font-mono text-[7px] text-[#b3ab9c]">{count}</span>
                      {students.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveStudent(student.id)}
                          aria-label={`Remove ${student.name || "student"}`}
                          className="hidden text-[#c9bda7] transition hover:text-[#d6532f] group-hover/pill:block"
                        >
                          <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.4">
                            <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                          </svg>
                        </button>
                      )}
                    </span>
                  );
                })}
                <button
                  type="button"
                  onClick={onAddStudent}
                  className="rounded-full border border-[#d8cbb2] px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#9a958a] transition hover:border-[#26311f] hover:text-[#26311f]"
                >
                  + Student
                </button>
              </div>

              <div className="thin-scroll mt-3 overflow-x-auto pb-3">
              <div className="flex min-w-[1180px] gap-2.5">
                {DAYS.map((day, dayIndex) => {
                  const count =
                    visibleStudents.reduce((sum, student) => sum + student.sessions[day].length, 0) +
                    (day === GROUP_DAY ? groupSessions.length : 0);
                  const isToday = day === today;
                  // Chronological order for the whole day, across all students:
                  // earliest lesson first, untimed sessions last.
                  const dayEntries = visibleStudents
                    .flatMap((student) =>
                      sortSessions(student.sessions[day]).map((session) => ({ student, session })),
                    )
                    .sort((a, b) => {
                      const aStart = minutesFromTime(a.session.start);
                      const bStart = minutesFromTime(b.session.start);
                      if (aStart === null && bStart === null) {
                        // fall through
                      } else if (aStart === null) {
                        return 1;
                      } else if (bStart === null) {
                        return -1;
                      } else if (aStart !== bStart) {
                        return aStart - bStart;
                      }
                      const aEnd = minutesFromTime(a.session.end);
                      const bEnd = minutesFromTime(b.session.end);
                      if (aEnd === null && bEnd === null) {
                        // fall through
                      } else if (aEnd === null) {
                        return 1;
                      } else if (bEnd === null) {
                        return -1;
                      } else if (aEnd !== bEnd) {
                        return aEnd - bEnd;
                      }
                      const nameDiff = (a.student.name || "Unnamed").localeCompare(b.student.name || "Unnamed");
                      if (nameDiff !== 0) return nameDiff;
                      return a.session.subject.localeCompare(b.session.subject);
                    });
                  return (
                    <div
                      key={day}
                      className={`flex-1 overflow-hidden rounded-[14px] border bg-[#fffdf6]/90 ${
                        day === GROUP_DAY ? "border-[#c2ded8]" : "border-[#e2d7c2]"
                      }`}
                    >
                      <div
                        className={`relative px-3 pb-2 pt-3 ${
                          day === GROUP_DAY ? "bg-[#eaf4f1]" : isToday ? "bg-[#f6e7d9]" : "bg-[#f7efdf]"
                        }`}
                      >
                        <div className="flex items-baseline justify-between">
                          <p className="font-serif text-[17px] leading-none">{day}</p>
                          <span className="font-mono text-[8px] text-[#a09a8b]">0{dayIndex + 1}</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                          <p className="font-mono text-[7.5px] uppercase tracking-[0.14em] text-[#9a958a]">
                            {count ? `${count} note${count === 1 ? "" : "s"}` : "open day"}
                          </p>
                          {isToday && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#d6532f] px-1.5 py-0.5 text-[6.5px] font-bold uppercase tracking-[0.1em] text-[#fffdf6]">
                              Today
                            </span>
                          )}
                          {day === GROUP_DAY && (
                            <span className="rounded-full bg-[#35645f] px-1.5 py-0.5 text-[6.5px] font-bold uppercase tracking-[0.1em] text-white">
                              Group
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="min-h-[420px] space-y-2.5 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_23px,#efe6d4_23px,#efe6d4_24px)] p-2">
                        {day === GROUP_DAY ? (
                          <>
                            <p className="rounded-[3px] bg-[#eaf4f1] px-2 py-1 text-[7.5px] font-bold uppercase leading-tight tracking-[0.1em] text-[#35645f]">
                              Shared by every student
                            </p>
                            {groupCard("board")}
                          </>
                        ) : (
                          <>
                            {dayEntries.length ? (
                              dayEntries.map(({ student, session }, index) => (
                                <StickyNote
                                  key={`${student.id}-${session.id}`}
                                  session={session}
                                  student={student}
                                  index={index + dayIndex}
                                  now={now}
                                  day={day}
                                  showStudent={visibleStudents.length > 1}
                                  onClick={() =>
                                    onEditSession({
                                      studentId: student.id,
                                      studentName: student.name || "Unnamed",
                                      day,
                                      session,
                                    })
                                  }
                                />
                              ))
                            ) : (
                              <p className="rounded-[4px] border border-dashed border-[#e0d5bf] px-2 py-3 text-center text-[7.5px] uppercase tracking-[0.1em] text-[#b3ab9c]">
                                open day
                              </p>
                            )}
                            <div className="no-print flex flex-wrap gap-1 border-t border-dashed border-[#e0d5bf] pt-2">
                              {visibleStudents.map((student) => {
                                const pal = paletteFor(student.color).light;
                                return (
                                  <button
                                    key={student.id}
                                    type="button"
                                    onClick={() => onAddSession(student.id, day)}
                                    aria-label={`Add session for ${student.name || "student"} on ${day}`}
                                    title={`Add a session for ${student.name || "student"} on ${day}`}
                                    className="flex min-w-0 items-center gap-1 rounded-full border border-[#d8cbb2] bg-white/60 px-1.5 py-1 text-[7px] font-bold uppercase tracking-[0.06em] transition hover:border-[#26311f]"
                                    style={{ color: pal.ink }}
                                  >
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: pal.dot }} />
                                    <span className="truncate">+ {student.name || "Unnamed"}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              </div>
            </>
          ) : (
            <div className="mt-5 overflow-hidden rounded-[16px] border border-[#e2d7c2] bg-[#fffdf6] shadow-[0_30px_60px_-50px_rgba(38,49,31,0.8)]">
              <div className="thin-scroll overflow-x-auto">
                <div className="print-matrix min-w-[1120px]">
                  <div className="atelier-grid grid border-b border-[#e2d7c2] bg-[#f7efdf]">
                    <div className="sticky left-0 z-20 border-r border-[#e2d7c2] bg-[#f7efdf] px-4 py-3">
                      <p className="font-mono text-[7.5px] uppercase tracking-[0.2em] text-[#a09a8b]">Student</p>
                      <p className="font-serif text-[15px]">The roster</p>
                    </div>
                    {DAYS.map((day) => (
                      <div
                        key={day}
                        className={`border-r border-[#eadfcc] px-2.5 py-3 last:border-r-0 ${
                          day === GROUP_DAY ? "bg-[#eaf4f1]" : day === today ? "bg-[#f6e7d9]" : ""
                        }`}
                      >
                        <p className="font-serif text-[14px] leading-none">{day}</p>
                        <p className="mt-1 font-mono text-[7px] uppercase tracking-[0.12em] text-[#a09a8b]">
                          {day === GROUP_DAY ? "group tests" : shortDay[day]}
                        </p>
                      </div>
                    ))}
                  </div>

                  {visibleStudents.map((student) => {
                    const pal = paletteFor(student.color).light;
                    const count =
                      DAYS.reduce((sum, day) => sum + student.sessions[day].length, 0) + groupSessions.length;
                    return (
                      <div
                        key={student.id}
                        className="atelier-grid group/row grid border-b border-[#f0e8d8] last:border-b-0"
                      >
                        <div className="sticky left-0 z-20 border-r border-[#e2d7c2] bg-[#fffcf4] px-4 py-3">
                          <div className="flex items-start gap-2">
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9px] font-bold"
                              style={{ backgroundColor: pal.soft, color: pal.ink, border: `1px solid ${pal.line}` }}
                            >
                              {initialsOf(student.name)}
                            </span>
                            <div className="min-w-0 flex-1 pr-3">
                              <input
                                value={student.name}
                                aria-label={`Rename ${student.name || "student"}`}
                                maxLength={26}
                                onChange={(event) => onRename(student.id, event.target.value)}
                                onBlur={() => {
                                  if (!student.name.trim()) onRename(student.id, "Unnamed");
                                }}
                                className="name-input focus-ink font-serif text-[16px] leading-tight"
                                style={{ color: pal.ink }}
                              />
                              <p className="mt-0.5 font-mono text-[7.5px] uppercase tracking-[0.08em] text-[#a09a8b]">
                                {count} notes · {studentTimeLabel(student, groupSessions)}
                              </p>
                            </div>
                          </div>
                          {students.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onRemoveStudent(student.id)}
                              aria-label={`Remove ${student.name || "student"}`}
                              className="no-print absolute right-1.5 top-1.5 text-[#c9bda7] transition hover:text-[#d6532f] sm:opacity-0 sm:group-hover/row:opacity-100"
                            >
                              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                              </svg>
                            </button>
                          )}
                        </div>

                        {DAYS.map((day) => (
                          <div
                            key={day}
                            className={`group/cell min-h-[118px] border-r border-[#f1e9da] px-2 py-2 last:border-r-0 ${
                              day === GROUP_DAY ? "bg-[#eaf4f1]/45" : day === today ? "bg-[#f8efe1]/60" : ""
                            }`}
                          >
                            <div className="space-y-1.5">
                              {day === GROUP_DAY ? (
                                groupCard("cell")
                              ) : (
                                <>
                                  {sortSessions(student.sessions[day]).map((session, index) => (
                                    <StickyNote
                                      key={session.id}
                                      session={session}
                                      student={student}
                                      flat
                                      index={index}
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
                                  <button
                                    type="button"
                                    onClick={() => onAddSession(student.id, day)}
                                    aria-label={`Add a session for ${student.name || "student"} on ${day}`}
                                    className="no-print flex w-full items-center justify-center gap-1 rounded-[4px] border border-dashed border-[#e3d9c4] py-1.5 text-[7.5px] font-bold uppercase tracking-[0.1em] text-[#b3ab9c] transition hover:border-[#b96a22] hover:bg-white hover:text-[#b96a22]"
                                  >
                                    + note
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2d7c2] bg-[#f7efdf] px-4 py-2.5">
                <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#a09a8b]">
                  24-hour clock · Friday tests are shared with every student
                </p>
                <p className="font-serif text-[11px] italic text-[#a09a8b]">Names & notes are editable</p>
              </div>
            </div>
          )}
        </section>

        <section className="mt-12 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="rounded-[16px] border border-[#e2d7c2] bg-[#fffdf6]/90 p-5">
            <div className="flex items-center justify-between border-b border-dashed border-[#e6dbc6] pb-2.5">
              <h2 className="font-serif text-[22px] leading-none">From the desk</h2>
              <p className="font-mono text-[7.5px] uppercase tracking-[0.16em] text-[#a09a8b]">Student loads</p>
            </div>
            <div className="mt-3 space-y-2.5">
              {students.map((student) => {
                const pal = paletteFor(student.color).light;
                const minutes = weeklyStudentMinutes(student, groupSessions);
                const maxMinutes = Math.max(1, ...students.map((entry) => weeklyStudentMinutes(entry, groupSessions)));
                const next = nextByStudent[student.id];
                return (
                  <div key={student.id} className="flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[8.5px] font-bold"
                      style={{ backgroundColor: pal.soft, color: pal.ink, border: `1px solid ${pal.line}` }}
                    >
                      {initialsOf(student.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-[11px] font-semibold text-[#4c574b]">{student.name || "Unnamed"}</p>
                        <p className="shrink-0 font-mono text-[9px] text-[#8a9083]">{studentTimeLabel(student, groupSessions)}</p>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#f0e7d6]">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.max(5, (minutes / maxMinutes) * 100)}%`, backgroundColor: pal.dot }}
                          />
                        </div>
                        <p className="hidden max-w-[46%] truncate font-mono text-[8px] text-[#b3ab9c] sm:block">
                          {next ? `${shortDay[next.day]} · ${next.session.subject || "Session"}` : "week complete"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-[16px] border border-[#e2d7c2] bg-[#fffdf6]/90 p-4">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#a09a8b]">Week rhythm</p>
                <span className="rounded-full bg-[#f6e7d9] px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-[0.1em] text-[#b96a22]">
                  {today}
                </span>
              </div>
              <div className="mt-2.5 flex h-[62px] items-end gap-1.5">
                {perDay.map(({ day, count }) => (
                  <div key={day} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <div
                      className={`w-full max-w-[19px] rounded-t-[3px] ${
                        day === GROUP_DAY ? "bg-[#7fb3aa]" : day === today ? "bg-[#d6532f]" : "bg-[#ddcfb4]"
                      }`}
                      style={{ height: `${count ? Math.max(9, (count / maxDay) * 46) : 3}px` }}
                      title={`${day}: ${count}`}
                    />
                    <span className={`font-mono text-[6.5px] uppercase ${day === today ? "text-[#d6532f]" : "text-[#a9a394]"}`}>
                      {shortDay[day].slice(0, 2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[16px] border border-[#d8cbb2] bg-[#f5ecda] p-4">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#9a958a]">Coming up</p>
                <span className="flex items-center gap-1 font-mono text-[7px] uppercase tracking-[0.1em] text-[#d6532f]">
                  <span className="h-1 w-1 rounded-full bg-[#d6532f] pulse-dot" /> live
                </span>
              </div>
              <div className="mt-2 space-y-1.5">
                {upcoming.length ? (
                  upcoming.slice(0, 3).map((item: InsightSessionView) => {
                    const pal = paletteFor(item.color).light;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          item.group
                            ? onEditGroup(item.session)
                            : onEditSession({
                                studentId: item.studentId,
                                studentName: item.studentName,
                                day: item.day,
                                session: item.session,
                              })
                        }
                        className="flex w-full items-center gap-2 rounded-[5px] border border-[#e3d9c4] bg-[#fffdf6] px-2 py-1.5 text-left transition hover:border-[#b96a22]"
                      >
                        <span className="h-4 w-0.5 rounded-full" style={{ backgroundColor: pal.dot }} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[10px] font-semibold text-[#4c574b]">
                            {item.session.subject || "Session"}
                          </span>
                          <span className="block truncate font-mono text-[7.5px] text-[#a09a8b]">
                            {item.studentName} · {shortDay[item.day]} {item.session.start || "TBA"}
                          </span>
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <p className="text-[10px] italic text-[#a09a8b]">Nothing ahead — enjoy the break.</p>
                )}
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-14 flex flex-col gap-5 border-t border-[#e0d5bf] py-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-serif text-[15px] italic text-[#67705f]">Made for a calmer, clearer week.</p>
          <button
            type="button"
            onClick={onSwitch}
            className="no-print group inline-flex items-center gap-2 self-start rounded-full border border-[#26311f] px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#26311f] transition hover:bg-[#26311f] hover:text-[#fbf4e6] sm:self-auto"
          >
            Visit Terminal edition
            <svg viewBox="0 0 24 24" className="h-3 w-3 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p className="font-mono text-[7.5px] uppercase tracking-[0.2em] text-[#b3ab9c]">
            Sunroom edition · 01 / 02 · one shared plan, every student
          </p>
        </footer>
      </div>
    </div>
  );
}

type InsightSessionView = FlatSession;

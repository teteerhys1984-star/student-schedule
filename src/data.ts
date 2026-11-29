export const DAYS = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

export type Day = (typeof DAYS)[number];

export type WeekSessions = Record<Day, Session[]>;

export interface Session {
  id: string;
  subject: string;
  start: string;
  end: string;
  shared?: boolean;
}

export interface Student {
  id: string;
  name: string;
  color: string;
  sessions: WeekSessions;
}

export interface PaletteEntry {
  key: string;
  label: string;
  light: { ink: string; soft: string; line: string; dot: string };
  dark: { ink: string; soft: string; line: string; dot: string };
}

export const PALETTE: PaletteEntry[] = [
  {
    key: "clay",
    label: "Clay",
    light: { ink: "#a8442c", soft: "#f7e6dd", line: "#e7c7b8", dot: "#b94e34" },
    dark: { ink: "#ff8a68", soft: "rgba(255, 122, 89, 0.10)", line: "rgba(255, 122, 89, 0.38)", dot: "#ff7a59" },
  },
  {
    key: "olive",
    label: "Olive",
    light: { ink: "#566b37", soft: "#e9efd9", line: "#d2ddba", dot: "#5e7440" },
    dark: { ink: "#c3f06a", soft: "rgba(184, 240, 74, 0.09)", line: "rgba(184, 240, 74, 0.34)", dot: "#b8f04a" },
  },
  {
    key: "ochre",
    label: "Ochre",
    light: { ink: "#8f6520", soft: "#f7edd6", line: "#e8d6ae", dot: "#a97a2f" },
    dark: { ink: "#ffd166", soft: "rgba(255, 206, 74, 0.09)", line: "rgba(255, 206, 74, 0.34)", dot: "#ffce4a" },
  },
  {
    key: "plum",
    label: "Plum",
    light: { ink: "#6f4258", soft: "#f2e5ec", line: "#e2cad6", dot: "#7c4a63" },
    dark: { ink: "#d9a8ff", soft: "rgba(200, 155, 255, 0.10)", line: "rgba(200, 155, 255, 0.36)", dot: "#c89bff" },
  },
  {
    key: "teal",
    label: "Teal",
    light: { ink: "#35645f", soft: "#e0eeeb", line: "#c2ded8", dot: "#3f6f6a" },
    dark: { ink: "#6ff2e4", soft: "rgba(89, 225, 255, 0.10)", line: "rgba(89, 225, 255, 0.34)", dot: "#59e1ff" },
  },
  {
    key: "rose",
    label: "Rose",
    light: { ink: "#9c3f4c", soft: "#f8e2e4", line: "#eec9ce", dot: "#b44e5c" },
    dark: { ink: "#ff9db4", soft: "rgba(255, 125, 155, 0.10)", line: "rgba(255, 125, 155, 0.34)", dot: "#ff7d9b" },
  },
  {
    key: "group",
    label: "Everyone",
    light: { ink: "#2f5d54", soft: "#e6f1ed", line: "#c3ded6", dot: "#3f6f6a" },
    dark: { ink: "#9ff5e2", soft: "rgba(120, 240, 210, 0.10)", line: "rgba(120, 240, 210, 0.36)", dot: "#7af0d4" },
  },
];

export const paletteFor = (key: string) =>
  PALETTE.find((entry) => entry.key === key) ?? PALETTE[0];

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;

const emptyWeek = (): WeekSessions =>
  DAYS.reduce((acc, day) => {
    acc[day] = [];
    return acc;
  }, {} as WeekSessions);

const makeSessions = (items: Array<[Day, string, string, string, boolean?]>): WeekSessions => {
  const week = emptyWeek();
  items.forEach(([day, subject, start, end, shared]) => {
    week[day].push({ id: uid(), subject, start, end, shared });
  });
  // Keep every day in chronological order from the start, so the initial
  // roster never relies on the order items happen to be listed in.
  DAYS.forEach((day) => {
    week[day] = sortSessions(week[day]);
  });
  return week;
};

export const buildInitialStudents = (): Student[] => [
  {
    id: uid(),
    name: "Khalil",
    color: "clay",
    sessions: makeSessions([
      ["Sunday", "Algebra", "13:00", "14:00"],
      ["Sunday", "Physics", "14:00", "15:30"],
      ["Tuesday", "Geometry", "13:00", "14:30"],
      ["Tuesday", "English", "14:30", "15:30"],
      ["Thursday", "Chemistry", "13:00", "15:30"],
    ]),
  },
  {
    id: uid(),
    name: "Karam",
    color: "olive",
    sessions: makeSessions([
      ["Saturday", "Algebra", "18:00", "19:00"],
      ["Sunday", "Physics", "18:00", "19:00"],
      ["Tuesday", "Geometry", "17:00", "18:00"],
      ["Thursday", "Chemistry", "15:00", "16:00"],
    ]),
  },
  {
    id: uid(),
    name: "Hala",
    color: "ochre",
    sessions: makeSessions([
      ["Saturday", "Math", "16:00", "17:00"],
      ["Sunday", "Physics", "16:00", "17:00"],
      ["Monday", "Math", "16:00", "17:00"],
      ["Thursday", "Physics", "14:00", "15:00"],
    ]),
  },
  {
    id: uid(),
    name: "Sara",
    color: "plum",
    sessions: makeSessions([
      ["Saturday", "Math", "12:00", "13:30"],
      ["Saturday", "English", "13:30", "15:30"],
      ["Monday", "Arabic", "14:30", "15:30"],
      ["Wednesday", "Math", "14:30", "15:30"],
      ["Wednesday", "English", "14:30", "17:00"],
    ]),
  },
  {
    id: uid(),
    name: "Mahmoud",
    color: "teal",
    sessions: makeSessions([["Sunday", "English", "12:00", ""]]),
  },
  {
    id: uid(),
    name: "Mira",
    color: "rose",
    sessions: makeSessions([["Monday", "English", "12:00", ""]]),
  },
];

/** The original roster, used to fold newly added students into an existing saved plan. */
export const CORE_STUDENT_NAMES = ["Khalil", "Karam", "Hala", "Sara"];

/** Friday tests belong to the whole group — one shared block for every student. */
export const DEFAULT_GROUP_SESSIONS: Session[] = [
  { id: uid(), subject: "Tests", start: "", end: "", shared: true },
];

export const GROUP_DAY: Day = "Friday";

export interface FlatSession {
  key: string;
  studentId: string;
  studentName: string;
  color: string;
  day: Day;
  session: Session;
  group: boolean;
}

export const flattenSessions = (students: Student[], groupSessions: Session[]): FlatSession[] => {
  const rows: FlatSession[] = [];
  students.forEach((student) =>
    DAYS.forEach((day) =>
      student.sessions[day].forEach((session) =>
        rows.push({
          key: `${student.id}-${day}-${session.id}`,
          studentId: student.id,
          studentName: student.name || "Unnamed",
          color: student.color,
          day,
          session,
          group: false,
        }),
      ),
    ),
  );
  groupSessions.forEach((session) =>
    rows.push({
      key: `group-${GROUP_DAY}-${session.id}`,
      studentId: "group",
      studentName: "All students",
      color: "group",
      day: GROUP_DAY,
      session,
      group: true,
    }),
  );
  // Day-major, chronological order: Saturday first, and within each day the
  // earliest lesson first — regardless of which student it belongs to. This
  // keeps every consumer consistent even if stored order is stale.
  return rows.sort((a, b) => {
    const dayDiff = DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    const aStart = minutesFromTime(a.session.start);
    const bStart = minutesFromTime(b.session.start);
    if (aStart === null && bStart === null) {
      // fall through to the deterministic tie-breaks below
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
    const nameDiff = a.studentName.localeCompare(b.studentName);
    if (nameDiff !== 0) return nameDiff;
    return a.session.subject.localeCompare(b.session.subject);
  });
};

export const weeklyStudentMinutes = (student: Student, groupSessions: Session[]): number =>
  totalMinutes(student) + groupSessions.reduce((sum, session) => sum + durationMinutes(session), 0);

/**
 * Scheduled time label. A session with a start but no end (like Mahmoud and
 * Mira's 12:00 English) has no measurable duration yet, so we say TBA instead
 * of showing a misleading "—".
 */
export const studentTimeLabel = (student: Student, groupSessions: Session[]): string => {
  const minutes = weeklyStudentMinutes(student, groupSessions);
  const count =
    DAYS.reduce((sum, day) => sum + student.sessions[day].length, 0) + groupSessions.length;
  if (minutes === 0 && count > 0) return "TBA";
  return formatHours(minutes);
};

export const newSession = (): Session => ({
  id: uid(),
  subject: "",
  start: "",
  end: "",
});

const STUDENT_COLORS = PALETTE.filter((entry) => entry.key !== "group");

export const newStudent = (index: number): Student => ({
  id: uid(),
  name: `Student ${index + 1}`,
  color: STUDENT_COLORS[index % STUDENT_COLORS.length].key,
  sessions: emptyWeek(),
});

export const minutesFromTime = (time: string): number | null => {
  if (!time || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
};

export const durationMinutes = (session: Session): number => {
  const start = minutesFromTime(session.start);
  const end = minutesFromTime(session.end);
  if (start === null || end === null) return 0;
  return end >= start ? end - start : 0;
};

export const totalMinutes = (student: Student): number =>
  DAYS.reduce(
    (sum, day) => sum + student.sessions[day].reduce((daySum, s) => daySum + durationMinutes(s), 0),
    0,
  );

export const formatHours = (minutes: number): string => {
  if (!minutes) return "—";
  const hours = minutes / 60;
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
};

export const formatTimeRange = (session: Session): string => {
  if (!session.start && !session.end) return "Time TBA";
  if (session.start && session.end) return `${session.start} – ${session.end}`;
  return `${session.start || session.end} – end TBA`;
};

/**
 * Chronological order for a day's sessions: earliest start first, sessions
 * without a start time last. Ties break by earliest end, then subject, so
 * the order is fully deterministic and never depends on insertion order.
 */
export const sortSessions = (sessions: Session[]): Session[] =>
  [...sessions].sort((a, b) => {
    const aStart = minutesFromTime(a.start);
    const bStart = minutesFromTime(b.start);
    if (aStart === null && bStart === null) {
      // fall through to the end/subject tie-breaks
    } else if (aStart === null) {
      return 1;
    } else if (bStart === null) {
      return -1;
    } else if (aStart !== bStart) {
      return aStart - bStart;
    }
    const aEnd = minutesFromTime(a.end);
    const bEnd = minutesFromTime(b.end);
    if (aEnd === null && bEnd === null) {
      // fall through to the subject tie-break
    } else if (aEnd === null) {
      return 1;
    } else if (bEnd === null) {
      return -1;
    } else if (aEnd !== bEnd) {
      return aEnd - bEnd;
    }
    return a.subject.localeCompare(b.subject);
  });

export const countSessions = (students: Student[]): number =>
  students.reduce(
    (sum, student) => sum + DAYS.reduce((s, day) => s + student.sessions[day].length, 0),
    0,
  );

export const weekMinutes = (students: Student[]): number =>
  students.reduce((sum, student) => sum + totalMinutes(student), 0);

export const allSubjects = (students: Student[]): string[] => {
  const set = new Set<string>();
  students.forEach((student) =>
    DAYS.forEach((day) => student.sessions[day].forEach((s) => s.subject && set.add(s.subject))),
  );
  return [...set].sort();
};

export const busiestDay = (students: Student[]): { day: Day; count: number } => {
  let best: Day = DAYS[0];
  let count = -1;
  DAYS.forEach((day) => {
    const n = students.reduce((sum, s) => sum + s.sessions[day].length, 0);
    if (n > count) {
      count = n;
      best = day;
    }
  });
  return { day: best, count: count < 0 ? 0 : count };
};

export const todaysDay = (): Day => {
  const map: Day[] = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  return map[new Date().getDay()];
};

export const initialsOf = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "??";

export const shortDay: Record<Day, string> = {
  Saturday: "Sat",
  Sunday: "Sun",
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
};

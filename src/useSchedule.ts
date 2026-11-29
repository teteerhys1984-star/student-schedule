import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildInitialStudents,
  DAYS,
  DEFAULT_GROUP_SESSIONS,
  GROUP_DAY,
  newStudent,
  sortSessions,
  type Day,
  type Session,
  type Student,
} from "./data";

const STORAGE_KEY = "studyhouse.plan.v2";
const LEGACY_KEY = "studyhouse.session-planner.v1";

/**
 * Bump when the default roster grows so previously saved plans pick up the
 * new students once — without disturbing names or edits already made.
 */
const ROSTER_VERSION = 2;

export interface SessionValues {
  subject: string;
  start: string;
  end: string;
  shared: boolean;
  day: Day;
}

interface SaveArgs {
  studentId: string;
  originalDay: Day;
  sessionId?: string;
  values: SessionValues;
}

interface GroupSaveArgs {
  sessionId?: string;
  values: SessionValues;
}

const isValidStudent = (value: unknown): value is Student => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Student;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.color === "string" &&
    !!candidate.sessions &&
    DAYS.every((day) => Array.isArray(candidate.sessions[day]))
  );
};

const isValidSession = (value: unknown): value is Session => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Session;
  return typeof candidate.id === "string" && typeof candidate.subject === "string";
};

/** Friday is reserved for the shared group tests, so student lanes never carry Friday items. */
const sanitizeStudents = (students: Student[]): Student[] =>
  students.filter(isValidStudent).map((student) => ({
    ...student,
    sessions: DAYS.reduce(
      (acc, day) => {
        acc[day] =
          day === GROUP_DAY
            ? []
            : sortSessions(student.sessions[day].filter(isValidSession));
        return acc;
      },
      {} as Student["sessions"],
    ),
  }));

interface LoadedPlan {
  students: Student[];
  groupSessions: Session[];
}

interface StoredPlan extends LoadedPlan {
  roster?: number;
}

const loadPlan = (): LoadedPlan => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredPlan>;
      if (Array.isArray(parsed.students) && parsed.students.length > 0 && parsed.students.every(isValidStudent)) {
        const group = Array.isArray(parsed.groupSessions)
          ? sortSessions(parsed.groupSessions.filter(isValidSession))
          : DEFAULT_GROUP_SESSIONS;
        const savedStudents = sanitizeStudents(parsed.students);
        const rosterVersion = typeof parsed.roster === "number" ? parsed.roster : 1;
        if (rosterVersion < ROSTER_VERSION) {
          // Fold newly added default students into the existing plan.
          const existingNames = new Set(savedStudents.map((student) => student.name.trim().toLowerCase()));
          const additions = buildInitialStudents().filter(
            (student) => !existingNames.has(student.name.trim().toLowerCase()),
          );
          return { students: [...savedStudents, ...additions], groupSessions: group };
        }
        return { students: savedStudents, groupSessions: group };
      }
    }

    // Migrate the earlier flat format, folding its Friday tests into the shared block.
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isValidStudent)) {
        return { students: sanitizeStudents(parsed), groupSessions: DEFAULT_GROUP_SESSIONS };
      }
    }
  } catch {
    /* fall through to a fresh plan */
  }
  return { students: buildInitialStudents(), groupSessions: DEFAULT_GROUP_SESSIONS };
};

export function useSchedule() {
  const [plan, setPlan] = useState<LoadedPlan>(loadPlan);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const { students, groupSessions } = plan;

  useEffect(() => {
    try {
      const stored: StoredPlan = { ...plan, roster: ROSTER_VERSION };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
      setSavedAt(new Date());
    } catch {
      /* storage can be unavailable — the planner still works in memory */
    }
  }, [plan]);

  const renameStudent = useCallback((studentId: string, name: string) => {
    setPlan((prev) => ({
      ...prev,
      students: prev.students.map((student) =>
        student.id === studentId ? { ...student, name } : student,
      ),
    }));
  }, []);

  const addStudent = useCallback(() => {
    setPlan((prev) => ({ ...prev, students: [...prev.students, newStudent(prev.students.length)] }));
  }, []);

  const removeStudent = useCallback((studentId: string) => {
    setPlan((prev) =>
      prev.students.length <= 1
        ? prev
        : { ...prev, students: prev.students.filter((student) => student.id !== studentId) },
    );
  }, []);

  const saveSession = useCallback(({ studentId, originalDay, sessionId, values }: SaveArgs) => {
    setPlan((prev) => ({
      ...prev,
      students: prev.students.map((student) => {
        if (student.id !== studentId) return student;
        const nextSessions: Student["sessions"] = { ...student.sessions };
        if (sessionId) {
          nextSessions[originalDay] = nextSessions[originalDay].filter((s) => s.id !== sessionId);
        }
        const targetDay = values.day === GROUP_DAY ? GROUP_DAY : values.day;
        if (targetDay === GROUP_DAY) return student; // group day is handled separately
        const nextSession: Session = {
          id: sessionId ?? `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          subject: values.subject.trim(),
          start: values.start,
          end: values.end,
          shared: values.shared || undefined,
        };
        nextSessions[targetDay] = sortSessions([...nextSessions[targetDay], nextSession]);
        return { ...student, sessions: nextSessions };
      }),
    }));
  }, []);

  const deleteSession = useCallback((studentId: string, day: Day, sessionId: string) => {
    setPlan((prev) => ({
      ...prev,
      students: prev.students.map((student) =>
        student.id === studentId
          ? {
              ...student,
              sessions: {
                ...student.sessions,
                [day]: student.sessions[day].filter((s) => s.id !== sessionId),
              },
            }
          : student,
      ),
    }));
  }, []);

  const saveGroupSession = useCallback(({ sessionId, values }: GroupSaveArgs) => {
    setPlan((prev) => {
      const next = prev.groupSessions.filter((session) => session.id !== sessionId);
      next.push({
        id: sessionId ?? `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        subject: values.subject.trim(),
        start: values.start,
        end: values.end,
        shared: true,
      });
      return { ...prev, groupSessions: sortSessions(next) };
    });
  }, []);

  const deleteGroupSession = useCallback((sessionId: string) => {
    setPlan((prev) => ({
      ...prev,
      groupSessions: prev.groupSessions.filter((session) => session.id !== sessionId),
    }));
  }, []);

  const reset = useCallback(() => {
    setPlan({ students: buildInitialStudents(), groupSessions: DEFAULT_GROUP_SESSIONS });
  }, []);

  /**
   * Replace the whole plan from a previously exported backup.
   * Returns true when the payload was valid and applied.
   */
  const importPlan = useCallback((raw: unknown): boolean => {
    try {
      const parsed = (raw ?? {}) as Partial<StoredPlan> & { plan?: unknown };
      // Accept both a raw plan object and a full export envelope { plan: {...} }
      const candidate = (parsed.plan ?? parsed) as Partial<StoredPlan>;
      if (
        Array.isArray(candidate.students) &&
        candidate.students.length > 0 &&
        candidate.students.every(isValidStudent)
      ) {
        const group = Array.isArray(candidate.groupSessions)
          ? sortSessions(candidate.groupSessions.filter(isValidSession))
          : DEFAULT_GROUP_SESSIONS;
        setPlan({ students: sanitizeStudents(candidate.students), groupSessions: group });
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const stats = useMemo(() => {
    let sessionCount = groupSessions.length;
    let minutes = groupSessions.reduce((sum, session) => {
      const [sh, sm] = session.start.split(":").map(Number);
      const [eh, em] = session.end.split(":").map(Number);
      const diff = eh * 60 + em - (sh * 60 + sm);
      return sum + (Number.isFinite(diff) && diff > 0 ? diff : 0);
    }, 0);
    const subjects = new Set<string>(groupSessions.map((session) => session.subject).filter(Boolean));
    students.forEach((student) =>
      DAYS.forEach((day) =>
        student.sessions[day].forEach((session) => {
          sessionCount += 1;
          if (session.subject) subjects.add(session.subject);
          const [sh, sm] = session.start.split(":").map(Number);
          const [eh, em] = session.end.split(":").map(Number);
          if ([sh, sm, eh, em].every((n) => Number.isFinite(n))) {
            const diff = eh * 60 + em - (sh * 60 + sm);
            if (diff > 0) minutes += diff;
          }
        }),
      ),
    );
    return { sessionCount, minutes, subjects: subjects.size, savedAt };
  }, [students, groupSessions, savedAt]);

  return {
    students,
    groupSessions,
    stats,
    savedAt,
    renameStudent,
    addStudent,
    removeStudent,
    saveSession,
    deleteSession,
    saveGroupSession,
    deleteGroupSession,
    reset,
    importPlan,
  };
}

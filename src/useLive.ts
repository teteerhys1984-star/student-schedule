import { useEffect, useState } from "react";
import {
  DAYS,
  minutesFromTime,
  type Day,
  type FlatSession,
  type Session,
  type Student,
} from "./data";

const dayMap: Day[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const todayName = (now: Date): Day => dayMap[now.getDay()];

export function useNow(tickMs = 20000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), tickMs);
    return () => window.clearInterval(timer);
  }, [tickMs]);
  return now;
}

export const clockNow = (now: Date): number => now.getHours() * 60 + now.getMinutes();

export interface InsightSession extends FlatSession {
  offset: number;
  startMinutes: number | null;
  duration: number;
}

const buildInsights = (rows: FlatSession[], now: Date): InsightSession[] => {
  const today = todayName(now);
  const todayIdx = DAYS.indexOf(today);
  const current = clockNow(now);
  return rows
    .map((row) => {
      const startMinutes = minutesFromTime(row.session.start);
      const endMinutes = minutesFromTime(row.session.end);
      const duration = startMinutes !== null && endMinutes !== null ? Math.max(0, endMinutes - startMinutes) : 0;
      return {
        ...row,
        offset: (DAYS.indexOf(row.day) - todayIdx + 7) % 7,
        startMinutes,
        duration,
        done: false,
      };
    })
    .filter((row) => {
      const end = minutesFromTime(row.session.end);
      if (row.offset !== 0) return true;
      if (end === null) return true;
      return end > current;
    })
    .sort((a, b) => {
      if (a.offset !== b.offset) return a.offset - b.offset;
      const am = a.startMinutes ?? 24 * 60;
      const bm = b.startMinutes ?? 24 * 60;
      return am - bm;
    });
};

export const useInsights = (rows: FlatSession[], now: Date) => {
  const ordered = buildInsights(rows, now);
  return {
    upcoming: ordered.slice(0, 4),
    all: ordered,
  };
};

export const isHappeningNow = (session: Session, day: Day, now: Date): boolean => {
  if (day !== todayName(now)) return false;
  const start = minutesFromTime(session.start);
  const end = minutesFromTime(session.end);
  if (start === null || end === null) return false;
  const current = clockNow(now);
  return current >= start && current < end;
};

export const useNextForStudent = (
  students: Student[],
  groupSessions: Session[],
  now: Date,
): Record<string, FlatSession | undefined> => {
  const map: Record<string, FlatSession | undefined> = {};
  const today = todayName(now);
  const todayIdx = DAYS.indexOf(today);
  const current = clockNow(now);
  students.forEach((student) => {
    const candidates: Array<FlatSession & { offset: number; start: number }> = [];
    DAYS.forEach((day) => {
      student.sessions[day].forEach((session) => {
        const start = minutesFromTime(session.start);
        candidates.push({
          key: `${student.id}-${day}-${session.id}`,
          studentId: student.id,
          studentName: student.name,
          color: student.color,
          day,
          session,
          group: false,
          offset: (DAYS.indexOf(day) - todayIdx + 7) % 7,
          start: start ?? 24 * 60,
        });
      });
    });
    groupSessions.forEach((session) => {
      const start = minutesFromTime(session.start);
      candidates.push({
        key: `group-${session.id}`,
        studentId: "group",
        studentName: "All students",
        color: "group",
        day: "Friday",
        session,
        group: true,
        offset: (DAYS.indexOf("Friday") - todayIdx + 7) % 7,
        start: start ?? 24 * 60,
      });
    });
    map[student.id] = candidates
      .filter((candidate) => {
        const end = minutesFromTime(candidate.session.end);
        if (candidate.offset !== 0) return true;
        return end === null || end > current;
      })
      .sort((a, b) => (a.offset !== b.offset ? a.offset - b.offset : a.start - b.start))[0];
  });
  return map;
};

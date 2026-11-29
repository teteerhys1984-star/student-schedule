import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { allSubjects, GROUP_DAY, type Day, type Session } from "./data";
import { ConfirmDialog, SessionModal, type EditorTarget } from "./components/Dialogs";
import Sunroom from "./components/DesignOne";
import Terminal from "./components/DesignTwo";
import { useSchedule } from "./useSchedule";

type Edition = "sunroom" | "terminal";

const EDITION_KEY = "studyhouse.edition.v2";

const readEdition = (): Edition => {
  try {
    return localStorage.getItem(EDITION_KEY) === "terminal" ? "terminal" : "sunroom";
  } catch {
    return "sunroom";
  }
};

interface Toast {
  id: number;
  message: string;
}

export default function App() {
  const [edition, setEdition] = useState<Edition>(readEdition);
  const [target, setTarget] = useState<EditorTarget | null>(null);
  const [pendingRemove, setPendingRemove] = useState<{ id: string; name: string } | null>(null);
  const [pendingReset, setPendingReset] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const {
    students,
    groupSessions,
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
  } = useSchedule();

  const subjects = useMemo(
    () =>
      Array.from(
        new Set([...allSubjects(students), ...groupSessions.map((session) => session.subject).filter(Boolean)]),
      ).sort(),
    [students, groupSessions],
  );

  const notify = useCallback((message: string) => {
    setToast({ id: Date.now(), message });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(EDITION_KEY, edition);
    } catch {
      /* ignore storage failures */
    }
    document.body.style.backgroundColor = edition === "sunroom" ? "#fbf4e6" : "#0a0b0d";
  }, [edition]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const switchEdition = useCallback((next: Edition) => {
    setEdition(next);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const openSession = useCallback((next: EditorTarget) => setTarget(next), []);

  const addSession = useCallback(
    (studentId: string, day: Day) => {
      const student = students.find((entry) => entry.id === studentId);
      if (!student) return;
      setTarget({ studentId, studentName: student.name || "Unnamed", day });
    },
    [students],
  );

  const editGroup = useCallback(
    (session?: Session) => {
      setTarget({
        studentId: "group",
        studentName: "All students",
        day: GROUP_DAY,
        session,
        group: true,
      });
    },
    [],
  );

  const requestRemove = useCallback(
    (studentId: string) => {
      const student = students.find((entry) => entry.id === studentId);
      setPendingRemove({ id: studentId, name: student?.name || "this student" });
    },
    [students],
  );

  const handleAddStudent = useCallback(() => {
    addStudent();
    notify("New student added — click their name to rename the line.");
  }, [addStudent, notify]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = useCallback(() => {
    const payload = {
      app: "studyhouse-planner",
      version: 2,
      exportedAt: new Date().toISOString(),
      plan: { students, groupSessions, roster: 2 },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `studyhouse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify("Backup downloaded — keep it safe, restore it anytime.");
  }, [students, groupSessions, notify]);

  const handleImportFile = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const ok = importPlan(parsed);
          notify(ok ? "Backup restored — your plan is back." : "That file doesn't look like a Studyhouse backup.");
        } catch {
          notify("That file doesn't look like a Studyhouse backup.");
        }
      };
      reader.readAsText(file);
    },
    [importPlan, notify],
  );

  const common = {
    students,
    groupSessions,
    savedAt,
    onRename: renameStudent,
    onEditSession: openSession,
    onAddSession: addSession,
    onEditGroup: editGroup,
    onAddStudent: handleAddStudent,
    onRemoveStudent: requestRemove,
    onReset: () => setPendingReset(true),
    onPrint: () => window.print(),
    onSwitch: () => switchEdition(edition === "sunroom" ? "terminal" : "sunroom"),
  };

  return (
    <>
      {edition === "sunroom" ? <Sunroom {...common} /> : <Terminal {...common} />}

      <div
        className={`no-print fixed bottom-4 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-1 rounded-full border p-1.5 shadow-2xl backdrop-blur-md sm:bottom-6 ${
          edition === "sunroom"
            ? "border-[#cfc2aa] bg-[#fffdf6]/95 text-[#26311f] shadow-[#3a3223]/20"
            : "border-[#333b45] bg-[#0c0f13]/95 text-[#edefe6] shadow-black/70"
        }`}
        role="group"
        aria-label="Choose a design edition"
      >
        <span
          className={`hidden pl-2.5 pr-1 text-[7px] font-bold uppercase tracking-[0.2em] sm:block ${
            edition === "sunroom" ? "text-[#a09a8b]" : "text-[#6d7885]"
          }`}
        >
          Edition
        </span>
        <button
          type="button"
          onClick={() => switchEdition("sunroom")}
          aria-pressed={edition === "sunroom"}
          className={`flex items-center gap-2 rounded-full px-3 py-2 text-[10.5px] font-semibold transition sm:px-3.5 ${
            edition === "sunroom"
              ? "bg-[#26311f] text-[#fbf4e6]"
              : "text-[#b3bbc6] hover:bg-white/5 hover:text-white"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" strokeLinecap="round" />
          </svg>
          Sunroom
          <span className="font-mono text-[7px] opacity-60">01</span>
        </button>
        <button
          type="button"
          onClick={() => switchEdition("terminal")}
          aria-pressed={edition === "terminal"}
          className={`flex items-center gap-2 rounded-full px-3 py-2 text-[10.5px] font-semibold transition sm:px-3.5 ${
            edition === "terminal"
              ? "bg-[#c8f751] text-[#0a0b0d]"
              : edition === "sunroom"
                ? "text-[#7c8471] hover:bg-[#efe5d3] hover:text-[#26311f]"
                : "text-[#b3bbc6]"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M4 8h16M4 16h16M8 4v16M16 4v16" strokeLinecap="round" />
          </svg>
          Terminal
          <span className="font-mono text-[7px] opacity-60">02</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="no-print hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={handleImportFile}
      />
      <div
        className={`no-print fixed bottom-24 right-3 z-[70] flex flex-col items-end gap-1.5 sm:bottom-6 sm:right-6 ${
          edition === "sunroom" ? "text-[#26311f]" : "text-[#edefe6]"
        }`}
        role="group"
        aria-label="Backup and restore your plan"
      >
        <button
          type="button"
          onClick={handleExport}
          title="Download a full backup of your plan (JSON)"
          className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-[9px] font-bold uppercase tracking-[0.14em] shadow-lg backdrop-blur-md transition ${
            edition === "sunroom"
              ? "border-[#cfc2aa] bg-[#fffdf6]/95 text-[#26311f] hover:bg-[#f4ecdd]"
              : "border-[#333b45] bg-[#0c0f13]/95 text-[#edefe6] hover:border-[#c8f751]/50 hover:text-[#c8f751]"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12" />
            <path d="M7 10l5 5 5-5" />
            <path d="M4 20h16" />
          </svg>
          Backup
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Restore a previously downloaded backup"
          className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-[9px] font-bold uppercase tracking-[0.14em] shadow-lg backdrop-blur-md transition ${
            edition === "sunroom"
              ? "border-[#cfc2aa] bg-[#fffdf6]/95 text-[#26311f] hover:bg-[#f4ecdd]"
              : "border-[#333b45] bg-[#0c0f13]/95 text-[#edefe6] hover:border-[#c8f751]/50 hover:text-[#c8f751]"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 15V3" />
            <path d="M7 8l5-5 5 5" />
            <path d="M4 20h16" />
          </svg>
          Restore
        </button>
      </div>

      {toast && (
        <div
          key={toast.id}
          role="status"
          className={`no-print fixed bottom-20 left-1/2 z-[75] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 px-4 py-3 text-center text-[11px] font-medium shadow-xl sm:bottom-24 ${
            edition === "sunroom"
              ? "rounded-xl border border-[#d5ccbb] bg-[#fffdf6] text-[#26311f]"
              : "border border-[#c8f751]/40 bg-[#101318] font-mono text-[9.5px] uppercase tracking-[0.08em] text-[#c8f751]"
          }`}
        >
          {toast.message}
        </div>
      )}

      {target && (
        <SessionModal
          key={`${target.group ? "group" : target.studentId}-${target.day}-${target.session?.id ?? "new"}`}
          target={target}
          subjects={subjects}
          theme={edition === "sunroom" ? "atelier" : "signal"}
          onClose={() => setTarget(null)}
          onSave={(values) => {
            if (target.group) {
              saveGroupSession({ sessionId: target.session?.id, values });
              notify(target.session ? "Group block updated — every student sees it." : "Group block added for all students.");
            } else {
              saveSession({
                studentId: target.studentId,
                originalDay: target.day,
                sessionId: target.session?.id,
                values,
              });
              notify(target.session ? "Session updated." : "Session added to the week.");
            }
            setTarget(null);
          }}
          onDelete={
            target.session
              ? () => {
                  if (target.group) {
                    deleteGroupSession(target.session!.id);
                    notify("Group block removed for every student.");
                  } else {
                    deleteSession(target.studentId, target.day, target.session!.id);
                    notify("Session removed.");
                  }
                  setTarget(null);
                }
              : undefined
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        title={pendingRemove ? `Remove ${pendingRemove.name}?` : "Remove student?"}
        message="This clears the student's line and every session on it. The rest of the timetable stays untouched."
        confirmLabel="Remove student"
        theme={edition === "sunroom" ? "atelier" : "signal"}
        onClose={() => setPendingRemove(null)}
        onConfirm={() => {
          if (pendingRemove) {
            removeStudent(pendingRemove.id);
            notify(`${pendingRemove.name} removed from the planner.`);
          }
          setPendingRemove(null);
        }}
      />

      <ConfirmDialog
        open={pendingReset}
        title="Reset the weekly plan?"
        message="Your edits will be replaced with the original four-student schedule, including the shared Friday tests. This cannot be undone."
        confirmLabel="Reset schedule"
        theme={edition === "sunroom" ? "atelier" : "signal"}
        onClose={() => setPendingReset(false)}
        onConfirm={() => {
          reset();
          setPendingReset(false);
          notify("Schedule reset to the original plan.");
        }}
      />
    </>
  );
}

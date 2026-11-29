import { useEffect, useRef, useState, type FormEvent } from "react";
import { DAYS, durationMinutes, formatHours, GROUP_DAY, type Day, type Session } from "../data";
import type { SessionValues } from "../useSchedule";

export type Theme = "atelier" | "signal";

export interface EditorTarget {
  studentId: string;
  studentName: string;
  day: Day;
  session?: Session;
  group?: boolean;
}

interface SessionModalProps {
  target: EditorTarget;
  subjects: string[];
  theme: Theme;
  onClose: () => void;
  onSave: (values: SessionValues) => void;
  onDelete?: () => void;
}

const atelierField =
  "w-full rounded-xl border border-[#ddd5c6] bg-[#fffdf8] px-3.5 py-2.5 text-[15px] text-[#1e2a22] outline-none transition placeholder:text-[#a3a89c] focus:border-[#b94e34] focus:ring-4 focus:ring-[#b94e34]/10";
const atelierLabel =
  "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a8174]";

const signalField =
  "w-full rounded-none border border-[#2d333c] bg-[#0c0f13] px-3.5 py-2.5 font-mono text-[13px] text-[#edefe6] outline-none transition placeholder:text-[#5d6673] focus:border-[#d7ff3e] focus:ring-2 focus:ring-[#d7ff3e]/20 [color-scheme:dark]";
const signalLabel =
  "mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-[#7f8a98]";

export function SessionModal({
  target,
  subjects,
  theme,
  onClose,
  onSave,
  onDelete,
}: SessionModalProps) {
  const isAtelier = theme === "atelier";
  const isGroup = Boolean(target.group);
  const existing = target.session as Session | undefined;
  const [subject, setSubject] = useState(existing?.subject ?? "");
  const [day, setDay] = useState<Day>(isGroup ? GROUP_DAY : target.day);
  const [start, setStart] = useState(existing?.start ?? "");
  const [end, setEnd] = useState(existing?.end ?? "");
  const [shared, setShared] = useState(isGroup || Boolean(existing?.shared));
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const duration = durationMinutes({ id: "draft", subject, start, end });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!subject.trim()) {
      setError("Give this session a subject first.");
      inputRef.current?.focus();
      return;
    }
    onSave({ subject, start, end, shared: isGroup ? true : shared, day: isGroup ? GROUP_DAY : day });
  };

  const fieldClass = isAtelier ? atelierField : signalField;
  const labelClass = isAtelier ? atelierLabel : signalLabel;

  return (
    <div
      className={`fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6 ${
        isAtelier ? "bg-[#2b2418]/40 backdrop-blur-[3px]" : "bg-black/75 backdrop-blur-sm"
      }`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-editor-title"
        className={`modal-in relative max-h-[92vh] w-full overflow-y-auto shadow-2xl sm:max-w-lg ${
          isAtelier
            ? "rounded-t-[28px] border border-[#ddd5c6] bg-[#faf6ee] sm:rounded-[24px]"
            : "rounded-t-[2px] border border-[#333a44] bg-[#101318] sm:rounded-[2px]"
        }`}
      >
        <div
          className={`flex items-start justify-between gap-4 border-b px-6 py-5 ${
            isAtelier ? "border-[#e3dccd]" : "border-[#262c35]"
          }`}
        >
          <div>
            <p
              className={
                isAtelier
                  ? "text-[10px] font-semibold uppercase tracking-[0.24em] text-[#b94e34]"
                  : "font-mono text-[10px] uppercase tracking-[0.24em] text-[#d7ff3e]"
              }
            >
              {isGroup ? "Friday group block" : existing ? "Edit session" : "New session"}
            </p>
            <h2
              id="session-editor-title"
              className={
                isAtelier
                  ? "mt-1 font-serif text-2xl text-[#1e2a22]"
                  : "mt-1 font-display text-xl font-medium uppercase tracking-tight text-[#edefe6]"
              }
            >
              {isGroup ? `${existing?.subject || "Tests"} · Everyone` : target.studentName}
            </h2>
            <p
              className={
                isAtelier
                  ? "mt-0.5 text-xs text-[#7a8174]"
                  : "mt-0.5 font-mono text-[11px] text-[#7f8a98]"
              }
            >
              {isGroup
                ? "This block appears for all students"
                : `${isAtelier ? "Planning for" : "EDITING SLOT //"} ${target.day}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
              isAtelier
                ? "text-[#6b7566] hover:bg-[#e9e2d4] hover:text-[#1e2a22]"
                : "border border-[#2d333c] text-[#9aa4b1] hover:border-[#d7ff3e] hover:text-[#d7ff3e]"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          <div>
            <label htmlFor="session-subject" className={labelClass}>
              Subject
            </label>
            <input
              id="session-subject"
              ref={inputRef}
              list="subject-options"
              value={subject}
              onChange={(event) => {
                setSubject(event.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. Algebra, Physics, English…"
              className={`${fieldClass} ${error ? (isAtelier ? "!border-[#b94e34]" : "!border-[#ff7a59]") : ""}`}
            />
            <datalist id="subject-options">
              {subjects.map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
            {error && (
              <p
                className={
                  isAtelier ? "mt-1.5 text-xs text-[#b94e34]" : "mt-1.5 font-mono text-[11px] text-[#ff7a59]"
                }
              >
                {error}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="session-day" className={labelClass}>
              Day
            </label>
            {isGroup ? (
              <div
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
                  isAtelier
                    ? "rounded-xl border border-dashed border-[#c9bda7] bg-[#f3ecdd] text-[#4c574b]"
                    : "border border-dashed border-[#d7ff3e]/45 bg-[#d7ff3e]/[0.06] text-[#d7ff3e]"
                }`}
              >
                <span className={isAtelier ? "text-[15px]" : "font-mono text-[12px] uppercase tracking-[0.1em]"}>
                  Friday — fixed
                </span>
                <span
                  className={
                    isAtelier
                      ? "rounded-full bg-white/70 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#8f6520]"
                      : "border border-[#d7ff3e]/40 px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.12em]"
                  }
                >
                  Group
                </span>
              </div>
            ) : (
              <select
                id="session-day"
                value={day}
                onChange={(event) => setDay(event.target.value as Day)}
                className={fieldClass}
              >
                {DAYS.map((option) => (
                  <option key={option} value={option} disabled={option === GROUP_DAY}>
                    {option}
                    {option === GROUP_DAY ? " · shared group tests" : ""}
                  </option>
                ))}
              </select>
            )}
            {!isGroup && (
              <p className={isAtelier ? "mt-1 text-[10px] text-[#a09a8b]" : "mt-1 font-mono text-[9px] text-[#5f6a76]"}>
                Friday is reserved for the shared tests block.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="session-start" className={labelClass}>
                Start time
              </label>
              <input
                id="session-start"
                type="time"
                value={start}
                onChange={(event) => setStart(event.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="session-end" className={labelClass}>
                End time
              </label>
              <input
                id="session-end"
                type="time"
                value={end}
                onChange={(event) => setEnd(event.target.value)}
                className={fieldClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <p
              className={
                isAtelier ? "text-xs text-[#7a8174]" : "font-mono text-[11px] text-[#7f8a98]"
              }
            >
              Duration{" "}
              <span className={isAtelier ? "font-semibold text-[#1e2a22]" : "text-[#d7ff3e]"}>
                {duration ? formatHours(duration) : "not set"}
              </span>
            </p>
            {isGroup ? (
              <span
                className={
                  isAtelier
                    ? "flex items-center gap-1.5 rounded-full bg-[#eef0e2] px-2.5 py-1 text-[10px] font-semibold text-[#566b37]"
                    : "flex items-center gap-1.5 border border-[#d7ff3e]/35 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.12em] text-[#d7ff3e]"
                }
              >
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Applies to every student
              </span>
            ) : (
              <button
                type="button"
                role="switch"
                aria-checked={shared}
                onClick={() => setShared((value) => !value)}
                className={`flex items-center gap-2 text-xs font-medium transition ${
                  isAtelier ? "text-[#4c574b]" : "font-mono text-[11px] uppercase tracking-wide text-[#aab3bf]"
                }`}
              >
                <span
                  className={`relative h-5 w-9 rounded-full transition ${
                    shared
                      ? isAtelier
                        ? "bg-[#b94e34]"
                        : "bg-[#d7ff3e]"
                      : isAtelier
                        ? "bg-[#d8d0c0]"
                        : "bg-[#2d333c]"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${
                      shared ? "left-[18px]" : "left-0.5"
                    } ${isAtelier ? "bg-white" : shared ? "bg-[#0a0b0d]" : "bg-[#7f8a98]"}`}
                  />
                </span>
                Shared class
              </button>
            )}
          </div>

          <div
            className={`flex flex-wrap items-center justify-between gap-3 border-t pt-5 ${
              isAtelier ? "border-[#e3dccd]" : "border-[#262c35]"
            }`}
          >
            {existing && onDelete ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onDelete}
                    className={
                      isAtelier
                        ? "rounded-full bg-[#b94e34] px-3 py-2 text-xs font-semibold text-white"
                        : "border border-[#ff7a59] bg-[#ff7a59]/15 px-3 py-2 font-mono text-[11px] uppercase text-[#ff8a68]"
                    }
                  >
                    Confirm delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className={
                      isAtelier
                        ? "text-xs text-[#7a8174] underline"
                        : "font-mono text-[11px] uppercase text-[#7f8a98] underline"
                    }
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className={
                    isAtelier
                      ? "flex items-center gap-1.5 text-xs font-medium text-[#a8442c] hover:underline"
                      : "flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-[#ff7a59] hover:underline"
                  }
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5" strokeLinecap="round" />
                  </svg>
                  Delete
                </button>
              )
            ) : (
              <span />
            )}

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className={
                  isAtelier
                    ? "rounded-full px-4 py-2.5 text-sm font-medium text-[#6b7566] transition hover:bg-[#ece6d9] hover:text-[#1e2a22]"
                    : "border border-[#2d333c] px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-[#9aa4b1] transition hover:border-[#5d6673] hover:text-[#edefe6]"
                }
              >
                Cancel
              </button>
              <button
                type="submit"
                className={
                  isAtelier
                    ? "rounded-full bg-[#1e2a22] px-5 py-2.5 text-sm font-semibold text-[#fffdf8] shadow-sm transition hover:bg-[#b94e34] focus-ink"
                    : "bg-[#d7ff3e] px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0a0b0d] transition hover:bg-[#e4ff70] focus-lime"
                }
              >
                {existing ? "Save changes" : "Add session"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  theme: Theme;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  theme,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const isAtelier = theme === "atelier";

  return (
    <div
      className={`fixed inset-0 z-[90] flex items-center justify-center p-5 ${
        isAtelier ? "bg-[#2b2418]/45 backdrop-blur-[3px]" : "bg-black/80 backdrop-blur-sm"
      }`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className={`modal-in w-full max-w-sm p-6 shadow-2xl ${
          isAtelier
            ? "rounded-[22px] border border-[#ddd5c6] bg-[#faf6ee]"
            : "rounded-[2px] border border-[#333a44] bg-[#101318]"
        }`}
      >
        <p
          className={
            isAtelier
              ? "text-[10px] font-semibold uppercase tracking-[0.24em] text-[#b94e34]"
              : "font-mono text-[10px] uppercase tracking-[0.24em] text-[#ff7a59]"
          }
        >
          Please confirm
        </p>
        <h3
          id="confirm-title"
          className={
            isAtelier
              ? "mt-1.5 font-serif text-2xl text-[#1e2a22]"
              : "mt-1.5 font-display text-xl uppercase text-[#edefe6]"
          }
        >
          {title}
        </h3>
        <p className={isAtelier ? "mt-2 text-sm leading-relaxed text-[#6b7566]" : "mt-2 font-mono text-xs leading-relaxed text-[#9aa4b1]"}>
          {message}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={
              isAtelier
                ? "rounded-full px-4 py-2 text-sm font-medium text-[#6b7566] hover:bg-[#ece6d9]"
                : "border border-[#2d333c] px-4 py-2 font-mono text-[11px] uppercase text-[#9aa4b1] hover:text-[#edefe6]"
            }
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              isAtelier
                ? "rounded-full bg-[#b94e34] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a8442c]"
                : "bg-[#ff7a59] px-4 py-2 font-mono text-[11px] font-bold uppercase text-[#0a0b0d] hover:bg-[#ffa084]"
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

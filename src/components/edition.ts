import type { Day, Session, Student } from "../data";
import type { EditorTarget } from "./Dialogs";

export interface EditionProps {
  students: Student[];
  groupSessions: Session[];
  savedAt: Date | null;
  onRename: (studentId: string, name: string) => void;
  onEditSession: (target: EditorTarget) => void;
  onAddSession: (studentId: string, day: Day) => void;
  onEditGroup: (session?: Session) => void;
  onAddStudent: () => void;
  onRemoveStudent: (studentId: string) => void;
  onReset: () => void;
  onPrint: () => void;
  onSwitch: () => void;
}

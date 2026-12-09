// context/students-context.tsx

import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useReducer, useState } from "react";
import { STUDENTS } from "../data/students";
import { StudentsAction, StudentsState, studentsReducer } from "./students-reducer";
import { LAST_OPENED_KEY, loadStudents, saveStudents } from "./students-storage";

interface StudentsContextValue {
  students: StudentsState;
  dispatch: React.Dispatch<StudentsAction>;
  isLoading: boolean;  // true while loading from AsyncStorage
}

const StudentsContext = createContext<StudentsContextValue | null>(null);

export function StudentsProvider({ children }: { children: React.ReactNode }) {
  const [students, dispatch] = useReducer(studentsReducer, STUDENTS);
  const [isLoading, setIsLoading] = useState(true);

  // ── LOAD: read saved data from disk on mount ──────────
  useEffect(() => {
    async function init() {
      try {
        const saved = await loadStudents(); // multiGet under the hood
        if (saved) dispatch({ type: "LOAD", payload: saved });
      } catch (err) {
        console.error("AsyncStorage load error:", err);
      }
      setIsLoading(false);

      // Exercise 3: record this open, right after the list is loaded.
      try {
        await AsyncStorage.setItem(LAST_OPENED_KEY, new Date().toISOString());
      } catch (err) {
        console.error("AsyncStorage last-opened error:", err);
      }
    }
    init();
  }, []);  // [] — run once on mount only

  // ── SAVE: write to disk whenever students changes ─────
  useEffect(() => {
    // Skip saving during the initial load phase
    if (isLoading) return;
    saveStudents(students) // multiSet under the hood
      .catch((err) => console.error("AsyncStorage save error:", err));
  }, [students, isLoading]);  // re-run when students or isLoading changes

  return (
    <StudentsContext.Provider value={{ students, dispatch, isLoading }}>
      {children}
    </StudentsContext.Provider>
  );
}

export function useStudents(): StudentsContextValue {
  const ctx = useContext(StudentsContext);
  if (!ctx) throw new Error("useStudents must be inside StudentsProvider");
  return ctx;
}

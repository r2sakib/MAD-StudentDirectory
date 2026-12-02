// context/students-reducer.ts — add LOAD action
 
import { Student, STUDENTS } from "../data/students";
 
export type StudentsState = Student[];
 
export type StudentsAction =
  | { type: "ADD_STUDENT";    payload: Student }
  | { type: "REMOVE_STUDENT"; payload: string }
  | { type: "RESET" }
  | { type: "LOAD";           payload: Student[] };  // <- new
 
export function studentsReducer(
  state: StudentsState,
  action: StudentsAction
): StudentsState {
  switch (action.type) {
    case "ADD_STUDENT":
      return [action.payload, ...state];
    case "REMOVE_STUDENT":
      return state.filter((s) => s.id !== action.payload);
    case "RESET":
      return STUDENTS;
    case "LOAD":
      // Replace the entire list with the saved array from storage.
      // payload is Student[] — already parsed from JSON.
      return action.payload;
    default:
      return state;
  }
}
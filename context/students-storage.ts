// context/students-storage.ts
//
// All AsyncStorage access for the student list lives here, so the provider
// and the Statistics screen don't need to know the key layout.
//
// Layout (Exercise 2 — one key per student):
//   @student_<id>      -> JSON of a single Student
//   @students_order    -> JSON array of ids, so the list keeps its order
//                         (AsyncStorage keys have no inherent ordering)

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Student } from "../data/students";

const STUDENT_PREFIX = "@student_";
const ORDER_KEY = "@students_order";

// The old single-blob key from the first version of the lab. Still read once
// so existing installs migrate instead of silently losing their data.
// NOTE: it also starts with "@student_", so the prefix filters below treat it
// as a stale student key and delete it after the first successful save.
const LEGACY_STORAGE_KEY = "@student_directory";

export const LAST_OPENED_KEY = "@last_opened";

const studentKey = (id: string) => STUDENT_PREFIX + id;

// ── Serialise writes ─────────────────────────────────────
// save/clear are read-modify-write (getAllKeys, then set/remove). If two ran
// at once, one could delete a key the other just wrote. Chaining them on one
// promise queue makes them run strictly one after another.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task);
    queue = run.catch(() => undefined); // a failed task must not block the queue
    return run;
}

// Returns null when nothing has been saved yet (first launch).
export async function loadStudents(): Promise<Student[] | null> {
    const rawOrder = await AsyncStorage.getItem(ORDER_KEY);

    if (rawOrder) {
        const ids = JSON.parse(rawOrder) as string[];
        // multiGet returns [key, value][] in the same order as the keys we ask for
        const pairs = await AsyncStorage.multiGet(ids.map(studentKey));
        return pairs.flatMap(([, value]) => (value ? [JSON.parse(value) as Student] : []));
    }

    // No new-format data: fall back to the legacy single blob (migration)
    const legacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
    return legacy ? (JSON.parse(legacy) as Student[]) : null;
}

export function saveStudents(students: Student[]): Promise<void> {
    return enqueue(async () => {
        const entries: [string, string][] = students.map((s) => [studentKey(s.id), JSON.stringify(s)]);
        entries.push([ORDER_KEY, JSON.stringify(students.map((s) => s.id))]);

        // Write first, delete second: a crash in between leaves duplicates
        // rather than lost data.
        await AsyncStorage.multiSet(entries);

        // Remove keys of students that no longer exist (REMOVE_STUDENT / RESET)
        const wanted = new Set(students.map((s) => studentKey(s.id)));
        const existing = await AsyncStorage.getAllKeys();
        const stale = existing.filter((k) => k.startsWith(STUDENT_PREFIX) && !wanted.has(k));
        if (stale.length > 0) await AsyncStorage.multiRemove(stale);
    });
}

// Exercise 1 — wipe every student key (and the order index).
// Equivalent of removeItem(STORAGE_KEY), but there are many keys now.
export function clearStudentStorage(): Promise<void> {
    return enqueue(async () => {
        const keys = await AsyncStorage.getAllKeys();
        const toRemove = keys.filter((k) => k.startsWith(STUDENT_PREFIX) || k === ORDER_KEY);
        if (toRemove.length > 0) await AsyncStorage.multiRemove(toRemove);
    });
}

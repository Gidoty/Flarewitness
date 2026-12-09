import type { WitnessReport } from "./schema";
import { sendReport } from "./send";

/**
 * Reports waiting on this phone. Nothing here leaves the device until it is sent, and an item is
 * deleted as soon as the server accepts it. Stored: the answers, and the photo or voice note if any.
 */
export type QueuedReport = { id: string; report: WitnessReport; photo: Blob | null; voice: Blob | null; queuedAt: string; attempts: number };

const DB = "flarewitness-queue";
const STORE = "reports";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const req = run(t.objectStore(STORE));
      t.oncomplete = () => resolve(req.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

export const queueAvailable = (): boolean => typeof indexedDB !== "undefined";
export const enqueue = (item: QueuedReport) => tx("readwrite", (s) => s.put(item));
export const listQueue = () => tx<QueuedReport[]>("readonly", (s) => s.getAll());
export const dropQueued = (id: string) => tx("readwrite", (s) => s.delete(id));
export const countQueue = () => tx<number>("readonly", (s) => s.count());

let running = false;

/** Tries every queued report once. Returns how many were accepted and how many remain. */
export async function syncQueue(): Promise<{ sent: number; remaining: number }> {
  if (running || !queueAvailable()) return { sent: 0, remaining: 0 };
  running = true;
  let sent = 0;
  try {
    for (const item of await listQueue()) {
      const out = await sendReport(item.report, { photo: item.photo, voice: item.voice });
      if (out.kind === "sent" || out.kind === "rejected") {
        await dropQueued(item.id);
        if (out.kind === "sent") sent += 1;
      } else {
        await enqueue({ ...item, attempts: item.attempts + 1 });
        if (out.error === "network") break; // still offline: stop early
      }
    }
    return { sent, remaining: await countQueue() };
  } finally {
    running = false;
  }
}

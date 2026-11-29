// My music in the gazebo (Richard, 2026-11-29): "Can I play my
// own music?" — yes, six slots, "My music 1" to "My music 6".
// Like the Cozy Room photos, a visitor's own songs stay on
// their own phone, in their own browser — nothing is uploaded,
// nothing is sent to the server, no account, no tracking, no
// sharing of the file, and no points for choosing or playing.
// Audio files are too big for localStorage, so they live in
// IndexedDB on this phone only (the Cozy Room photos use
// localStorage because they are shrunk first; a song cannot be
// shrunk that way). Audio files carry no location, so there is
// nothing to strip, unlike photos. If the browser cannot keep
// a song in IndexedDB, the song still plays this visit from
// memory, and the gazebo says so plainly — it is not kept
// silently, and it is not sent anywhere instead.
// No network here at all: no fetch, no upload, no streaming,
// no catalogue — only the visitor's own files from their phone.

export const MY_MUSIC_COUNT = 6;
export const MY_MUSIC_DB_NAME = "richards-resource:my-music:v1";
export const MY_MUSIC_STORE_NAME = "songs";

// The label Richard asked for, exactly: "My music 1" to
// "My music 6" — no extra words, no period on the button.
export function myMusicLabel(slot: number): string {
  return `My music ${slot + 1}`;
}

export type MyMusicSong = {
  slot: number;
  name: string;
  type: string;
};

type MyMusicRecord = MyMusicSong & { blob: Blob };

const AUDIO_EXTENSIONS = [".mp3", ".m4a", ".aac", ".wav", ".ogg", ".oga", ".flac", ".opus", ".webm"];

// A file counts as music if the phone says it is audio, or if
// its name ends in a familiar audio ending — phones sometimes
// hand over a song with no type at all.
export function isMyMusicAudioFile(file: { type: string; name: string }): boolean {
  if (typeof file.type === "string" && file.type.toLowerCase().startsWith("audio/")) return true;
  const name = typeof file.name === "string" ? file.name.toLowerCase() : "";
  return AUDIO_EXTENSIONS.some((ext) => name.endsWith(ext));
}

function openMyMusicDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") { resolve(null); return; }
      const request = indexedDB.open(MY_MUSIC_DB_NAME, 1);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
      request.onupgradeneeded = () => {
        try {
          if (!request.result.objectStoreNames.contains(MY_MUSIC_STORE_NAME)) {
            request.result.createObjectStore(MY_MUSIC_STORE_NAME, { keyPath: "slot" });
          }
        } catch { /* the open will fail, and the caller falls back */ }
      };
      request.onsuccess = () => resolve(request.result);
    } catch { resolve(null); }
  });
}

function idbRequest<T>(request: IDBRequest<T>): Promise<T | null> {
  return new Promise((resolve) => {
    request.onerror = () => resolve(null);
    request.onsuccess = () => resolve(request.result);
  });
}

export async function loadMyMusicSongs(): Promise<MyMusicSong[]> {
  const db = await openMyMusicDb();
  if (!db) return [];
  try {
    const tx = db.transaction(MY_MUSIC_STORE_NAME, "readonly");
    const rows = await idbRequest<MyMusicRecord[]>(tx.objectStore(MY_MUSIC_STORE_NAME).getAll());
    if (!Array.isArray(rows)) return [];
    return rows
      .filter((r): r is MyMusicRecord => typeof r === "object" && r !== null
        && typeof r.slot === "number" && r.slot >= 0 && r.slot < MY_MUSIC_COUNT
        && typeof r.name === "string" && r.name.length > 0
        && r.blob instanceof Blob)
      .map((r) => ({ slot: r.slot, name: r.name, type: typeof r.type === "string" ? r.type : "" }))
      .sort((a, b) => a.slot - b.slot)
      .slice(0, MY_MUSIC_COUNT);
  } catch { return []; }
  finally { try { db.close(); } catch { /* nothing to do */ } }
}

export async function loadMyMusicBlob(slot: number): Promise<Blob | null> {
  const db = await openMyMusicDb();
  if (!db) return null;
  try {
    const tx = db.transaction(MY_MUSIC_STORE_NAME, "readonly");
    const row = await idbRequest<MyMusicRecord>(tx.objectStore(MY_MUSIC_STORE_NAME).get(slot));
    return row && row.blob instanceof Blob ? row.blob : null;
  } catch { return null; }
  finally { try { db.close(); } catch { /* nothing to do */ } }
}

// Keep a song on this phone only. Returns the song, or null
// when the browser could not keep it — the caller then keeps
// it in memory for this visit only and says so plainly.
export async function saveMyMusicSong(slot: number, file: File | Blob, name: string): Promise<MyMusicSong | null> {
  const song: MyMusicSong = {
    slot,
    name: (typeof name === "string" ? name : "").trim().slice(0, 120) || myMusicLabel(slot),
    type: typeof (file as File).type === "string" ? (file as File).type : "",
  };
  const db = await openMyMusicDb();
  if (!db) return null;
  try {
    const tx = db.transaction(MY_MUSIC_STORE_NAME, "readwrite");
    const record: MyMusicRecord = { ...song, blob: file as Blob };
    await idbRequest(tx.objectStore(MY_MUSIC_STORE_NAME).put(record));
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    });
    // The put above may have failed quietly — read it back to
    // be sure it is really kept before saying it is.
    const kept = await loadMyMusicBlob(slot);
    return kept ? song : null;
  } catch { return null; }
  finally { try { db.close(); } catch { /* nothing to do */ } }
}

export async function deleteMyMusicSong(slot: number): Promise<void> {
  const db = await openMyMusicDb();
  if (!db) return;
  try {
    const tx = db.transaction(MY_MUSIC_STORE_NAME, "readwrite");
    await idbRequest(tx.objectStore(MY_MUSIC_STORE_NAME).delete(slot));
  } catch { /* removing a song that is not kept is fine */ }
  finally { try { db.close(); } catch { /* nothing to do */ } }
}

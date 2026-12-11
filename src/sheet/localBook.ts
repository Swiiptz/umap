/** Fichier personnel : exclusivement IndexedDB, sans requête réseau. */
const DATABASE = "atlas-personal-book";
const STORE = "files";

async function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function localBook(action: "read" | "write" | "forget", file?: Blob): Promise<Blob | undefined> {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, action === "read" ? "readonly" : "readwrite");
      const store = tx.objectStore(STORE);
      const request = action === "read" ? store.get("book") : action === "write" ? store.put(file, "book") : store.delete("book");
      tx.oncomplete = () => resolve(action === "read" ? request.result as Blob | undefined : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("Stockage interrompu"));
    });
  } finally {
    db.close();
  }
}

export const pdfPage = (printedPage: number) => printedPage + 3;

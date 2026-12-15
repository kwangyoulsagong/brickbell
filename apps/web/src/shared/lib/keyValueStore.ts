/** 이름 하나에 글 하나를 넣어 두는 IndexedDB 칸 */
export interface KeyValueStore {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<void>;
}

const VERSION = 1;

const finished = <Value>(request: IDBRequest<Value>) =>
  new Promise<Value>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB 요청이 실패했다'));
  });

/** 비공개 창처럼 IndexedDB 를 막은 브라우저에서는 get · set 이 실패한다. 부르는 쪽이 처리한다 */
export function openKeyValueStore(database: string, table: string): KeyValueStore {
  let opened: Promise<IDBDatabase> | null = null;
  const open = () => {
    opened ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(database, VERSION);
      request.onupgradeneeded = () => request.result.createObjectStore(table);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB 를 열지 못했다'));
    });
    return opened;
  };
  const tableOf = async (mode: IDBTransactionMode) => (await open()).transaction(table, mode).objectStore(table);

  return {
    async get(key) {
      const value: unknown = await finished((await tableOf('readonly')).get(key));
      return typeof value === 'string' ? value : null;
    },
    async set(key, value) {
      await finished((await tableOf('readwrite')).put(value, key));
    },
  };
}

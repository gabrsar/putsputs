(() => {
 const maxTracks = 10;
 const maxBytes = 100_000_000;
 let connection;

 async function open() {
  connection ??= new Promise((resolve, reject) => {
   const request = indexedDB.open('putsputs-local-music', 1);
   request.onupgradeneeded = () => {
    request.result.createObjectStore('tracks', {keyPath: 'id', autoIncrement: true});
    request.result.createObjectStore('audio');
   };
   request.onsuccess = () => {
    const db = request.result;
    db.onversionchange = () => {
     db.close();
     connection = undefined;
    };
    resolve(db);
   };
   request.onerror = () => reject(request.error);
  }).catch(error => {
   connection = undefined;
   throw error;
  });
  return connection;
 }

 async function read(store, key) {
  const db = await open();
  return new Promise((resolve, reject) => {
   const records = db.transaction(store).objectStore(store);
   const request = key === undefined ? records.getAll() : records.get(key);
   request.onsuccess = () => resolve(request.result);
   request.onerror = () => reject(request.error);
  });
 }

 function fits(existing, added) {
  if (existing.length + added.length > maxTracks) return false;
  return [...existing, ...added].reduce((total, track) => total + track.size, 0) <= maxBytes;
 }

 async function add(files, queue) {
  if (!fits([], files)) return false;
  const db = await open();
  return new Promise((resolve, reject) => {
   const transaction = db.transaction(['tracks', 'audio'], 'readwrite');
   const tracks = transaction.objectStore('tracks');
   const audio = transaction.objectStore('audio');
   const existing = tracks.getAll();
   const ids = [];
   let saved = false;
   existing.onsuccess = () => {
    if (!fits(existing.result, files)) return;
    for (const file of files) {
     const insert = tracks.add({name: file.name, path: file.webkitRelativePath, size: file.size});
     insert.onsuccess = () => {
      ids.push(insert.result);
      audio.add(file, insert.result);
     };
    }
    saved = true;
   };
   transaction.oncomplete = () => {
    if (saved && queue) ids.forEach((id, index) => { queue[index].id = id; });
    resolve(saved);
   };
   transaction.onabort = () => reject(transaction.error);
  });
 }

 async function remove(id) {
  const db = await open();
  return new Promise((resolve, reject) => {
   const transaction = db.transaction(['tracks', 'audio'], 'readwrite');
   transaction.objectStore('tracks').delete(id);
   transaction.objectStore('audio').delete(id);
   transaction.oncomplete = () => resolve();
   transaction.onabort = () => reject(transaction.error);
  });
 }

 window.PutsLocalMusic = {list: () => read('tracks'), audio: id => read('audio', id), add, remove};
})();

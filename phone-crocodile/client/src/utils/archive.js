import { ARCHIVE_KEY } from '../constants';

export function saveToArchive(entry) {
  try {
    const archive = getArchive();
    archive.unshift({
      ...entry,
      savedAt: new Date().toISOString(),
    });
    if (archive.length > 50) archive.length = 50;
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(archive));
  } catch {
    // localStorage unavailable
  }
}

export function getArchive() {
  try {
    const data = localStorage.getItem(ARCHIVE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function clearArchive() {
  localStorage.removeItem(ARCHIVE_KEY);
}

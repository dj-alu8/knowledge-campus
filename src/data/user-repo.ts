import { randomSuffix } from '@/core/ids'
import { recordAnswer } from '@/core/quiz-record'
import { watchTables, type CampusDB } from './db'
import type { Note, Progress, UserData, UserDataRepository } from './repository'

const now = () => new Date().toISOString()
const newId = () => `${Date.now().toString(36)}-${randomSuffix()}`

export class DexieUserDataRepository implements UserDataRepository {
  constructor(private readonly db: CampusDB) {}

  async getAll(): Promise<UserData> {
    const [favorites, progress, bookmarks, notes, quiz] = await Promise.all([
      this.db.favorites.toArray(), this.db.progress.toArray(), this.db.bookmarks.toArray(), this.db.notes.toArray(), this.db.quiz.toArray(),
    ])
    return { favorites, progress, bookmarks, notes, quiz }
  }

  async toggleFavorite(bookId: string): Promise<boolean> {
    return this.db.transaction('rw', this.db.favorites, async () => {
      if (await this.db.favorites.get(bookId)) {
        await this.db.favorites.delete(bookId)
        return false
      }
      await this.db.favorites.put({ bookId, createdAt: now() })
      return true
    })
  }

  async updateProgress(bookId: string, change: (current: Progress) => Progress) {
    await this.db.transaction('rw', this.db.progress, async () => {
      const at = now()
      const current = (await this.db.progress.get(bookId)) ?? { bookId, readChapterIds: [], startedAt: at, updatedAt: at }
      await this.db.progress.put({ ...change(current), bookId, updatedAt: at })
    })
  }

  async resetProgress(bookId: string) {
    await this.db.progress.delete(bookId)
  }

  async toggleBookmark(bookId: string, chapterId: string, label: string) {
    await this.db.transaction('rw', this.db.bookmarks, async () => {
      const found = await this.db.bookmarks.where('bookId').equals(bookId).and((b) => b.chapterId === chapterId).first()
      if (found) await this.db.bookmarks.delete(found.id)
      else await this.db.bookmarks.put({ id: newId(), bookId, chapterId, label, createdAt: now() })
    })
  }

  async saveNote(note: Pick<Note, 'bookId' | 'content'> & Partial<Note>) {
    const saved: Note = { ...note, id: note.id ?? newId(), createdAt: note.createdAt ?? now(), updatedAt: now() }
    await this.db.notes.put(saved)
    return saved
  }

  async deleteNote(id: string) {
    await this.db.notes.delete(id)
  }

  async answerQuiz(key: string, correct: boolean) {
    await this.db.transaction('rw', this.db.quiz, async () => void (await this.db.quiz.put(recordAnswer(await this.db.quiz.get(key), key, correct, now()))))
  }

  async resetQuiz() {
    await this.db.quiz.clear()
  }

  subscribe(listener: () => void) {
    return watchTables(this.db.userTables, listener)
  }
}

import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { UpdateToast } from './OfflineStatus'
import { SearchPalette } from './SearchPalette'
import { currentRoute } from './route'
import { Shell } from './Shell'
import { Feedback, Loading } from './ui'

const CampusPage = lazy(() => import('@/campus/CampusPage'))
const LibraryPage = lazy(() => import('@/library/LibraryPage'))
const ReaderPage = lazy(() => import('@/reader/ReaderPage'))
const LaboratoryPage = lazy(() => import('@/viz/LaboratoryPage'))
const AcademyPage = lazy(() => import('@/cats/AcademyPage'))
const MuseumPage = lazy(() => import('@/history/MuseumPage'))
const ComparePage = lazy(() => import('@/history/ComparePage'))
const GraphPage = lazy(() => import('@/history/GraphPage'))
const SourcesPage = lazy(() => import('@/history/SourcesPage'))
const AtlasPage = lazy(() => import('@/atlas/AtlasPage'))
const SignsPage = lazy(() => import('@/atlas/SignsPage'))
const SignalsPage = lazy(() => import('@/atlas/SignalsPage'))
const MarkingsPage = lazy(() => import('@/atlas/MarkingsPage'))
const CountryPage = lazy(() => import('@/atlas/CountryPage'))
const TrafficComparePage = lazy(() => import('@/atlas/ComparePage'))
const TrafficSourcesPage = lazy(() => import('@/atlas/SourcesPage'))
const LandmarksPage = lazy(() => import('@/atlas/LandmarksPage'))
const ArenaPage = lazy(() => import('@/atlas/ArenaPage'))
const QuizPage = lazy(() => import('@/quiz/QuizPage'))
const StudyPage = lazy(() => import('@/study/StudyPage'))
const HistoryPage = lazy(() => import('@/study/HistoryPage'))
const AccountPage = lazy(() => import('@/study/AccountPage'))
const StudioPage = lazy(() => import('@/studio/StudioPage'))
const NewBookPage = lazy(() => import('@/studio/NewBookPage'))
const EditorPage = lazy(() => import('@/studio/EditorPage'))
const ImportPage = lazy(() => import('@/studio/ImportPage'))
const CollectionsPage = lazy(() => import('@/studio/CollectionsPage'))
const TagsPage = lazy(() => import('@/studio/TagsPage'))
const TrashPage = lazy(() => import('@/studio/TrashPage'))
const DataPage = lazy(() => import('@/studio/DataPage'))

const currentPath = () => currentRoute().split('?')[0]

export function App() {
  /** 搜尋面板開啟時所在的網址；null 表示未開啟 */
  const [searching, setSearching] = useState<string | null>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearching((s) => (s === null ? currentPath() : null))
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    // 頁面載入途中就開啟的面板屬於新頁，載入完成時不應被關閉
    setSearching((s) => (s === currentPath() ? s : null))
    window.scrollTo(0, 0)
  }, [pathname])

  const openSearch = () => setSearching(currentPath())
  return (
    <>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route index element={<CampusPage onSearch={openSearch} />} />
          <Route element={<Shell onSearch={openSearch} />}>
            <Route path="library/:collectionId?" element={<LibraryPage />} />
            <Route path="book/:bookKey" element={<ReaderPage />} />
            <Route path="laboratory/:pluginId?" element={<LaboratoryPage />} />
            <Route path="cat-academy" element={<AcademyPage />} />
            <Route path="museum" element={<MuseumPage />} />
            <Route path="museum/compare" element={<ComparePage />} />
            <Route path="museum/graph/:id" element={<GraphPage />} />
            <Route path="museum/sources" element={<SourcesPage />} />
            <Route path="atlas" element={<AtlasPage />} />
            <Route path="atlas/signs" element={<SignsPage />} />
            <Route path="atlas/signals" element={<SignalsPage />} />
            <Route path="atlas/markings" element={<MarkingsPage />} />
            <Route path="atlas/country/:code" element={<CountryPage />} />
            <Route path="atlas/compare" element={<TrafficComparePage />} />
            <Route path="atlas/sources" element={<TrafficSourcesPage />} />
            <Route path="atlas/landmarks" element={<LandmarksPage />} />
            <Route path="arena" element={<ArenaPage />} />
            <Route path="quiz" element={<QuizPage />} />
            <Route path="study" element={<StudyPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="studio" element={<StudioPage />} />
            <Route path="studio/new" element={<NewBookPage />} />
            <Route path="studio/edit/:id" element={<EditorPage />} />
            <Route path="studio/import" element={<ImportPage />} />
            <Route path="studio/collections" element={<CollectionsPage />} />
            <Route path="studio/tags" element={<TagsPage />} />
            <Route path="studio/trash" element={<TrashPage />} />
            <Route path="studio/data" element={<DataPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {searching !== null && <SearchPalette onClose={() => setSearching(null)} />}
      <Feedback />
      <UpdateToast />
    </>
  )
}

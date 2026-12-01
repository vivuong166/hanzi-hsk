import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadJapaneseLevel, type JapaneseGrammar, type JapaneseWord, type JLPTLevel } from './data'
import type { Appearance } from '../AppearanceMenu'
import StudyControls from '../StudyControls'
import './japanese.css'
import './dark.css'

type Tab = 'home' | 'words' | 'grammar' | 'cards' | 'practice'
type Review = { due: number; interval: number; count: number }
type Progress = { reviews: Record<string, Review>; favorites: string[]; grammar: string[]; correct: number; attempted: number }
const emptyProgress: Progress = { reviews: {}, favorites: [], grammar: [], correct: 0, attempted: 0 }
const tabs: { id: Tab; icon: string; label: string }[] = [
  { id: 'home', icon: '⌂', label: 'Tổng quan' }, { id: 'words', icon: '文', label: 'Từ vựng' },
  { id: 'grammar', icon: '⌘', label: 'Ngữ pháp' }, { id: 'cards', icon: '▤', label: 'Flashcard' },
  { id: 'practice', icon: '✓', label: 'Luyện tập' },
]
const levels: JLPTLevel[] = [5, 4, 3, 2, 1]
const storageKey = (userId: number, level: JLPTLevel) => `hanzi.japanese.v1.user-${userId}.n${level}`
const levelStorageKey = (userId: number) => `hanzi.japanese.level.user-${userId}`
function readLevel(userId: number): JLPTLevel {
  try {
    const value = Number(localStorage.getItem(levelStorageKey(userId)))
    return levels.includes(value as JLPTLevel) ? value as JLPTLevel : 5
  } catch { return 5 }
}
function readProgress(userId: number, level: JLPTLevel): Progress {
  try { return { ...emptyProgress, ...JSON.parse(localStorage.getItem(storageKey(userId, level)) || '{}') } } catch { return { ...emptyProgress } }
}
function speak(word: string) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(word); utterance.lang = 'ja-JP'; utterance.rate = 0.85
  window.speechSynthesis.speak(utterance)
}
function shuffle<T>(items: T[]): T[] { return [...items].sort(() => Math.random() - 0.5) }
function normalizeSearch(value: string) {
  return value.toLocaleLowerCase().normalize('NFD').replace(/([a-z])[\u0300-\u036f]+/g, '$1').replace(/đ/g, 'd')
}

function WordMeaning({ word }: { word: JapaneseWord }) {
  return <><p>{word.meaningVi || word.meaning}</p>{word.meaningVi ? <small>Tiếng Anh: {word.meaning}</small> : <small>Tiếng Anh · chưa có nghĩa tiếng Việt</small>}</>
}

function WordExample({ word }: { word: JapaneseWord }) {
  if (!word.example) return null
  return <small><span lang="ja">{word.example}</span><br />{word.translationVi ? <>Tiếng Việt: {word.translationVi}</> : <>Chưa có bản dịch ví dụ tiếng Việt</>}{word.translation && <><br />Tiếng Anh: {word.translation}</>}</small>
}

export default function JapaneseApp({ userId, onBack, appearance, appearanceMenu }: { userId: number; onBack: () => void; appearance: Appearance; appearanceMenu: ReactNode }) {
  const [level, setLevel] = useState<JLPTLevel>(() => readLevel(userId))
  const [tab, setTab] = useState<Tab>('home')
  const [data, setData] = useState<{ words: JapaneseWord[]; grammar: JapaneseGrammar[] } | null>(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [progress, setProgress] = useState<Progress>(() => readProgress(userId, readLevel(userId)))
  const [search, setSearch] = useState('')
  const [onlySaved, setOnlySaved] = useState(false)
  const [visible, setVisible] = useState(30)
  const [cardIndex, setCardIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [quizIndex, setQuizIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [quizSeed, setQuizSeed] = useState(0)
  useEffect(() => {
    let active = true
    setData(null); setError(false)
    loadJapaneseLevel(level).then((result) => { if (active) setData(result) }).catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [level, retry])
  useEffect(() => { localStorage.setItem(storageKey(userId, level), JSON.stringify(progress)) }, [progress, userId, level])
  useEffect(() => { try { localStorage.setItem(levelStorageKey(userId), String(level)) } catch { /* Keep learning when local storage is unavailable. */ } }, [userId, level])
  const changeLevel = (next: JLPTLevel) => {
    setProgress(readProgress(userId, next)); setLevel(next); setSearch(''); setOnlySaved(false); setVisible(30); setCardIndex(0); setFlipped(false); setQuizIndex(0); setSelected(null); setQuizSeed((n) => n + 1)
  }
  const words = data?.words ?? []
  const grammar = data?.grammar ?? []
  const filteredWords = useMemo(() => {
    const q = normalizeSearch(search.trim())
    return words.filter((word) => (!onlySaved || progress.favorites.includes(word.id)) && (!q || normalizeSearch(`${word.word} ${word.reading} ${word.meaningVi ?? ''} ${word.meaning}`).includes(q)))
  }, [words, search, onlySaved, progress.favorites])
  const filteredGrammar = useMemo(() => {
    const q = search.trim().toLocaleLowerCase()
    return grammar.filter((item) => !q || `${item.title} ${item.meaning} ${item.explanation}`.toLocaleLowerCase().includes(q))
  }, [grammar, search])
  const cardWords = useMemo(() => {
    const now = Date.now()
    const rank = (word: JapaneseWord) => !progress.reviews[word.id] ? 1 : progress.reviews[word.id].due <= now ? 0 : 2
    return [...words].sort((a, b) => rank(a) - rank(b) || (progress.reviews[a.id]?.due ?? 0) - (progress.reviews[b.id]?.due ?? 0))
  }, [words, progress.reviews])
  const due = words.filter((word) => progress.reviews[word.id] && progress.reviews[word.id].due <= Date.now()).length
  const learned = words.filter((word) => progress.reviews[word.id]).length
  const currentCard = cardWords[cardIndex % Math.max(cardWords.length, 1)]
  // Quiz in one language only, with one choice per distinct Vietnamese gloss.
  const quizWords = useMemo(() => {
    const unique = new Map<string, JapaneseWord>()
    for (const word of words) {
      const key = word.meaningVi?.trim().toLocaleLowerCase()
      if (key && !unique.has(key)) unique.set(key, word)
    }
    return [...unique.values()]
  }, [words])
  const questions = useMemo(() => quizWords.length >= 4 ? shuffle(quizWords).slice(0, 10) : [], [quizWords, quizSeed])
  const question = questions[quizIndex]
  const options = useMemo(() => question ? shuffle([question, ...shuffle(quizWords.filter((word) => word.id !== question.id)).slice(0, 3)]) : [], [question, quizWords])
  const toggleSaved = (id: string) => setProgress((p) => ({ ...p, favorites: p.favorites.includes(id) ? p.favorites.filter((item) => item !== id) : [...p.favorites, id] }))
  const rate = (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (!currentCard) return
    const old = progress.reviews[currentCard.id]
    const interval = rating === 'again' ? 1 / 6 : rating === 'hard' ? Math.max(12, (old?.interval ?? 0) * 1.25) : rating === 'good' ? Math.max(24, (old?.interval ?? 0) * 2.4) : Math.max(72, (old?.interval ?? 0) * 3.3)
    setProgress((p) => ({ ...p, reviews: { ...p.reviews, [currentCard.id]: { due: Date.now() + interval * 3600000, interval, count: (old?.count ?? 0) + 1 } } }))
    setCardIndex(0); setFlipped(false)
  }
  const chooseAnswer = (answer: JapaneseWord) => {
    if (!question || selected) return
    setSelected(answer.id)
    setProgress((p) => ({ ...p, attempted: p.attempted + 1, correct: p.correct + (answer.id === question.id ? 1 : 0) }))
  }
  const go = (next: Tab) => { setTab(next); setSearch(''); setVisible(30) }
  return <div className={`jp-app font-${appearance.fontFamily} ${appearance.theme === 'dark' ? 'dark' : ''} ${appearance.fontScale === 'large' ? 'font-large' : ''}`}>
    <aside className="jp-sidebar">
      <button className="jp-brand" onClick={() => go('home')}><span>日</span><div><strong>NIHONGO</strong><small>Hành trình tiếng Nhật</small></div></button>
      <p className="jp-side-label">KHÔNG GIAN HỌC TẬP</p>
      <nav aria-label="Điều hướng tiếng Nhật">{tabs.map((item) => <button key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => go(item.id)}><i>{item.icon}</i>{item.label}</button>)}</nav>
      <div className="jp-side-bottom"><div className="jp-side-tip"><span>✦</span><b>Mỗi ngày một chút</b><p>Kiên trì là chìa khóa để chinh phục tiếng Nhật.</p></div></div>
    </aside>
    <main className="jp-main">
      <header className="jp-topbar"><div className="jp-breadcrumb"><span className="jp-top-dot" /> TIẾNG NHẬT <span className="jp-top-divider">/</span> {tabs.find((item) => item.id === tab)?.label}</div><StudyControls levelLabel={`JLPT N${level}`} levelAriaLabel="Chọn cấp độ JLPT" levelValue={String(level)} levels={levels.map((l) => ({ value: String(l), label: `JLPT N${l}` }))} onLevelChange={(value) => changeLevel(Number(value) as JLPTLevel)} language="ja" onLanguageChange={(language) => { if (language === 'zh') onBack() }} appearanceMenu={appearanceMenu} /></header>
      <div className="jp-mobile-nav">{tabs.map((item) => <button key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => go(item.id)}>{item.label}</button>)}</div>
      <div className="jp-content">
        {error ? <div className="jp-empty"><span>☁</span><h2>Chưa tải được dữ liệu N{level}</h2><p>Vui lòng kiểm tra kết nối mạng rồi thử lại.</p><button className="jp-primary" onClick={() => setRetry((n) => n + 1)}>Thử lại</button></div> : !data ? <div className="jp-empty"><span>◌</span><h2>Đang chuẩn bị bài học N{level}…</h2><p>Dữ liệu đang được tải từ nguồn mở.</p></div> : <>
          {tab === 'home' && <><section className="jp-hero"><div><p className="jp-eyebrow">日本語を学ぼう · JLPT N{level}</p><h1>Hành trình tiếng Nhật<br /><em>bắt đầu từ hôm nay.</em></h1><p>Xây nền vững vàng, luyện tập mỗi ngày và tiến gần hơn đến mục tiêu JLPT của bạn.</p><button className="jp-primary" onClick={() => go('cards')}>Bắt đầu học <span>→</span></button></div><div className="jp-hero-art" aria-hidden="true"><span className="jp-sun" /><span className="jp-character">日</span><span className="jp-art-note">一歩ずつ<br />tiến từng bước</span></div></section>
            <div className="jp-section-heading"><div><p className="jp-eyebrow">NHỊP HỌC CỦA BẠN</p><h2>Hôm nay học gì?</h2></div><span>Tiến độ N{level} của bạn</span></div>
            <div className="jp-stats"><button onClick={() => go('words')}><span className="jp-stat-icon mint">文</span><strong>{words.length.toLocaleString()}</strong><small>từ vựng trong bộ</small><b>Khám phá →</b></button><button onClick={() => go('cards')}><span className="jp-stat-icon peach">↻</span><strong>{due}</strong><small>thẻ đến hạn ôn</small><b>Ôn tập →</b></button><button onClick={() => go('grammar')}><span className="jp-stat-icon lilac">⌘</span><strong>{grammar.length.toLocaleString()}</strong><small>điểm ngữ pháp</small><b>Vào bài học →</b></button><button onClick={() => go('practice')}><span className="jp-stat-icon blue">✓</span><strong>{progress.attempted ? `${Math.round(progress.correct / progress.attempted * 100)}%` : '—'}</strong><small>độ chính xác</small><b>Luyện tập →</b></button></div>
            <div className="jp-home-grid"><section className="jp-panel jp-progress-panel"><p className="jp-eyebrow">TIẾN ĐỘ TỪ VỰNG</p><h2>Từng bước, vững vàng hơn</h2><p>Bạn đã học <b>{learned}</b> / {words.length} từ trong bộ N{level}.</p><div className="jp-progress-track"><span style={{ width: `${words.length ? learned / words.length * 100 : 0}%` }} /></div><small>Đánh giá flashcard để theo dõi những từ đã học.</small></section><section className="jp-panel jp-note-panel"><span>あ</span><div><h3>Học theo cách của bạn</h3><p>Tra từ và ôn bằng flashcard với nghĩa tiếng Việt khi có; ngữ pháp hiện dùng dữ liệu tiếng Anh.</p></div></section></div></>}
          {tab === 'words' && <><div className="jp-page-heading"><div><p className="jp-eyebrow">KHO TỪ VỰNG · N{level}</p><h1>Mỗi từ là một khởi đầu.</h1><p>Khám phá cách viết, cách đọc và ý nghĩa của từ vựng JLPT.</p></div><span className="jp-count">{filteredWords.length.toLocaleString()} từ</span></div><div className="jp-toolbar"><label className="jp-search"><span>⌕</span><input value={search} onChange={(event) => { setSearch(event.target.value); setVisible(30) }} placeholder="Tìm chữ Nhật, cách đọc, nghĩa Việt hoặc Anh…" /></label><button className={onlySaved ? 'jp-filter active' : 'jp-filter'} onClick={() => { setOnlySaved(!onlySaved); setVisible(30) }}>☆ Đã lưu {progress.favorites.length > 0 && `(${progress.favorites.length})`}</button></div><p className="jp-data-caption">Nghĩa tiếng Việt được ưu tiên; mục chưa có bản dịch sẽ ghi rõ tiếng Anh · nhấn loa để nghe phát âm</p><div className="jp-word-list">{filteredWords.slice(0, visible).map((word) => <article className="jp-word-row" key={word.id}><div className="jp-word-main"><strong>{word.word}</strong><span>{word.reading}</span></div><div className="jp-word-detail"><WordMeaning word={word} /><WordExample word={word} /></div><div className="jp-word-actions"><button onClick={() => speak(word.word)} aria-label={`Phát âm ${word.word}`}>♫</button><button onClick={() => toggleSaved(word.id)} aria-label={progress.favorites.includes(word.id) ? 'Bỏ lưu từ' : 'Lưu từ'} className={progress.favorites.includes(word.id) ? 'saved' : ''}>{progress.favorites.includes(word.id) ? '★' : '☆'}</button></div></article>)}</div>{filteredWords.length === 0 && <div className="jp-empty"><h2>Không tìm thấy từ phù hợp</h2><p>Thử tìm kiếm khác hoặc bỏ bộ lọc đã lưu.</p></div>}{visible < filteredWords.length && <button className="jp-load-more" onClick={() => setVisible((n) => n + 30)}>Xem thêm từ vựng</button>}</>}
          {tab === 'grammar' && <><div className="jp-page-heading"><div><p className="jp-eyebrow">NGỮ PHÁP · N{level}</p><h1>Hiểu cấu trúc, nói tự nhiên.</h1><p>Học từng mẫu câu và theo dõi những điểm bạn đã hoàn thành.</p></div><span className="jp-count">{progress.grammar.length} / {grammar.length} đã học</span></div><div className="jp-toolbar"><label className="jp-search"><span>⌕</span><input value={search} onChange={(event) => { setSearch(event.target.value); setVisible(30) }} placeholder="Tìm mẫu câu hoặc ý nghĩa tiếng Anh…" /></label></div><p className="jp-data-caption">Giải thích và ví dụ ngữ pháp hiện bằng tiếng Anh theo nguồn dữ liệu.</p><div className="jp-grammar-list">{filteredGrammar.slice(0, visible).map((item) => <article className="jp-grammar-card" key={item.id}><div className="jp-grammar-top"><span className="jp-tag">JLPT N{level}</span><button className={progress.grammar.includes(item.id) ? 'jp-done done' : 'jp-done'} onClick={() => setProgress((p) => ({ ...p, grammar: p.grammar.includes(item.id) ? p.grammar.filter((id) => id !== item.id) : [...p.grammar, item.id] }))}>{progress.grammar.includes(item.id) ? '✓ Đã học' : '○ Đánh dấu đã học'}</button></div><h2>{item.title}</h2><strong>{item.meaning}</strong>{item.explanation && <p>{item.explanation}</p>}{item.example && <div className="jp-example"><small>VÍ DỤ</small><p>{item.example}</p>{item.translation && <span>{item.translation}</span>}</div>}</article>)}</div>{filteredGrammar.length === 0 && <div className="jp-empty"><h2>Không tìm thấy mẫu câu</h2><p>Thử tìm với từ khóa khác.</p></div>}{visible < filteredGrammar.length && <button className="jp-load-more" onClick={() => setVisible((n) => n + 30)}>Xem thêm ngữ pháp</button>}</>}
          {tab === 'cards' && <><div className="jp-page-heading"><div><p className="jp-eyebrow">FLASHCARD · N{level}</p><h1>Nhớ lâu hơn, mỗi ngày.</h1><p>Lật thẻ, tự đánh giá và để lịch ôn giúp bạn ghi nhớ.</p></div><span className="jp-count">{learned} từ đã học · {due} đến hạn</span></div>{currentCard ? <div className="jp-study"><p className="jp-study-label">{flipped ? 'MẶT SAU' : 'MẶT TRƯỚC'} <span>·</span> {cardIndex + 1} / {words.length}</p><button className="jp-flashcard" onClick={() => setFlipped(!flipped)}><span className="jp-tag">JLPT N{level}</span><strong>{currentCard.word}</strong>{flipped ? <><span className="jp-reading">{currentCard.reading}</span><WordMeaning word={currentCard} /><WordExample word={currentCard} /></> : <small>Nhấn để lật thẻ ↻</small>}</button>{flipped ? <><p className="jp-rating-label">Bạn nhớ từ này thế nào?</p><div className="jp-ratings"><button onClick={() => rate('again')}>Học lại <small>10 phút</small></button><button onClick={() => rate('hard')}>Khó <small>≥ 12 giờ</small></button><button onClick={() => rate('good')}>Nhớ <small>≥ 1 ngày</small></button><button onClick={() => rate('easy')}>Dễ <small>≥ 3 ngày</small></button></div></> : <div className="jp-study-actions"><button onClick={() => speak(currentCard.word)}>♫ Nghe phát âm</button><button onClick={() => { setCardIndex((n) => (n + 1) % cardWords.length); setFlipped(false) }}>Bỏ qua →</button></div>}</div> : <div className="jp-empty"><h2>Chưa có thẻ để học</h2></div>}</>}
          {tab === 'practice' && <><div className="jp-page-heading"><div><p className="jp-eyebrow">LUYỆN TẬP · N{level}</p><h1>Biến kiến thức thành phản xạ.</h1><p>Chọn nghĩa tiếng Việt đúng cho mỗi từ. Mỗi lượt gồm tối đa 10 câu.</p></div><span className="jp-count">{progress.correct} / {progress.attempted} câu đúng</span></div>{question ? <div className="jp-quiz"><div className="jp-quiz-meta"><span>CÂU {quizIndex + 1} / {questions.length}</span><span>CHỌN NGHĨA ĐÚNG</span></div><div className="jp-progress-track"><span style={{ width: `${(quizIndex + 1) / questions.length * 100}%` }} /></div><h2>{question.word}</h2><p className="jp-reading">{question.reading}</p><div className="jp-options">{options.map((option, index) => <button key={option.id} disabled={!!selected} className={selected ? option.id === question.id ? 'correct' : option.id === selected ? 'incorrect' : '' : ''} onClick={() => chooseAnswer(option)}><span>{String.fromCharCode(65 + index)}</span>{option.meaningVi}</button>)}</div>{selected && <div className="jp-answer"><p>{selected === question.id ? '✓ Chính xác! Tiếp tục phát huy nhé.' : `Chưa đúng. Đáp án: ${question.meaningVi}`}</p><button className="jp-primary" onClick={() => { setSelected(null); setQuizIndex((n) => n + 1) }}>{quizIndex + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp theo'} →</button></div>}</div> : <div className="jp-empty"><span>✦</span><h2>{questions.length ? 'Bạn đã hoàn thành lượt luyện tập!' : 'Chưa đủ nghĩa tiếng Việt để tạo câu hỏi'}</h2><p>Bài tập chỉ dùng từ có nghĩa tiếng Việt; độ chính xác được lưu trên trình duyệt này.</p><button className="jp-primary" onClick={() => { setQuizIndex(0); setSelected(null); setQuizSeed((n) => n + 1) }}>Luyện tập lượt mới →</button></div>}</>}
        </>}
        <footer className="jp-footer">Dữ liệu tham khảo từ <a href="https://github.com/evanclan/OpenJLPT" target="_blank" rel="noreferrer">OpenJLPT</a> và <a href="https://github.com/bunchaway/tu-dien-nhat-viet" target="_blank" rel="noreferrer">Từ điển Nhật–Việt Bunchaway</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>. Ghi nhận JMdict/KANJIDIC2 (EDRDG), Jonathan Waller và <a href="https://tatoeba.org/en/downloads" target="_blank" rel="noreferrer">Tatoeba</a>; xem <a href={`${import.meta.env.BASE_URL}japanese/openjlpt/NOTICE.md`} target="_blank" rel="noreferrer">nguồn OpenJLPT</a>, <a href={`${import.meta.env.BASE_URL}japanese/vietnamese/NOTICE.md`} target="_blank" rel="noreferrer">nguồn nghĩa Việt</a> và <a href={`${import.meta.env.BASE_URL}japanese/tatoeba-vi/NOTICE.md`} target="_blank" rel="noreferrer">nguồn ví dụ</a>. Tiến độ tiếng Nhật lưu trên trình duyệt này.</footer>
      </div>
    </main>
  </div>
}

import { useEffect, useRef, useState } from 'react'
import './appearance-menu.css'

export type Appearance = { theme: 'light' | 'dark'; fontFamily: 'sans' | 'serif'; fontScale: 'default' | 'large' }

export default function AppearanceMenu({ appearance, onChange, onLogout }: { appearance: Appearance; onChange: (change: Partial<Appearance>) => void; onLogout: () => void }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', keydown) }
  }, [open])
  return <div className={`appearance-menu ${appearance.theme === 'dark' ? 'appearance-dark' : ''}`} ref={root}>
    <button ref={trigger} className="appearance-trigger" type="button" aria-label="Cài đặt giao diện và tài khoản" aria-expanded={open} aria-controls="appearance-panel" onClick={() => setOpen(!open)}><span aria-hidden="true">☰</span></button>
    {open && <section id="appearance-panel" className="appearance-panel" aria-label="Cài đặt giao diện">
      <div className="appearance-heading"><div><strong>Cài đặt</strong><p>Tùy chỉnh không gian học</p></div><button type="button" className="appearance-close" aria-label="Đóng cài đặt" onClick={() => { setOpen(false); trigger.current?.focus() }}>×</button></div>
      <fieldset><legend>Giao diện</legend><div className="appearance-options"><button type="button" aria-pressed={appearance.theme === 'light'} onClick={() => onChange({ theme: 'light' })}>☼ Sáng</button><button type="button" aria-pressed={appearance.theme === 'dark'} onClick={() => onChange({ theme: 'dark' })}>☾ Tối</button></div></fieldset>
      <fieldset><legend>Kiểu chữ</legend><div className="appearance-options"><button type="button" aria-pressed={appearance.fontFamily === 'sans'} onClick={() => onChange({ fontFamily: 'sans' })}>Không chân</button><button type="button" aria-pressed={appearance.fontFamily === 'serif'} onClick={() => onChange({ fontFamily: 'serif' })}>Có chân</button></div></fieldset>
      <fieldset><legend>Cỡ chữ</legend><div className="appearance-options"><button type="button" aria-pressed={appearance.fontScale === 'default'} onClick={() => onChange({ fontScale: 'default' })}>Tiêu chuẩn</button><button type="button" aria-pressed={appearance.fontScale === 'large'} onClick={() => onChange({ fontScale: 'large' })}>Lớn hơn</button></div></fieldset>
      <button type="button" className="appearance-logout" onClick={() => { setOpen(false); onLogout() }}>Đăng xuất</button>
    </section>}
  </div>
}

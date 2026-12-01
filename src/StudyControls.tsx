import type { ReactNode } from 'react'
import './study-controls.css'

export type StudyControlsProps = {
  levelLabel: string
  levelAriaLabel: string
  levelCaption?: string
  levelValue: string
  levels: { value: string; label: string }[]
  onLevelChange: (value: string) => void
  language: 'zh' | 'ja'
  onLanguageChange: (language: 'zh' | 'ja') => void
  appearanceMenu: ReactNode
}

/** Shared language, level and appearance controls for every learning space. */
export default function StudyControls({ levelLabel, levelAriaLabel, levelCaption = 'Cấp độ', levelValue, levels, onLevelChange, language, onLanguageChange, appearanceMenu }: StudyControlsProps) {
  return <div className="study-controls">
    <label className="study-control study-control-level">
      <span className="study-control-caption">{levelCaption}</span>
      <span className="study-control-display" aria-hidden="true">{levelLabel}</span>
      <select aria-label={levelAriaLabel} value={levelValue} onChange={(event) => onLevelChange(event.currentTarget.value)}>
        {levels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
      </select>
    </label>
    <label className="study-control study-control-language">
      <span className="study-control-caption">Ngôn ngữ</span>
      <span className="study-control-display" aria-hidden="true">{language === 'zh' ? 'Tiếng Trung' : 'Tiếng Nhật'}</span>
      <select aria-label="Chọn ngôn ngữ muốn học" value={language} onChange={(event) => onLanguageChange(event.currentTarget.value as 'zh' | 'ja')}>
        <option value="zh">Tiếng Trung</option><option value="ja">Tiếng Nhật</option>
      </select>
    </label>
    {appearanceMenu}
  </div>
}

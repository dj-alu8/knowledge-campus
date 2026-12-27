import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react'

/**
 * 內容存在網址的文字框。網址更新會晚一點才回到畫面，若直接當成輸入框的值，
 * 注音等輸入法組字到一半會被舊內容蓋掉，打過的字就重複出現。
 * 因此輸入框用自己的狀態，組字完成才寫入網址；網址由別處改變（返回、清除篩選）時才跟著更新。
 */
export function UrlInput({ value, onValue, ...rest }: { value: string; onValue(v: string): void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [text, setText] = useState(value)
  const composing = useRef(false)
  /** 已寫入、還沒從網址回來的值；它們回來時不是外部的改變 */
  const sent = useRef<string[]>([])
  const commit = (v: string) => {
    if (v === (sent.current.at(-1) ?? value)) return
    sent.current.push(v)
    onValue(v)
  }
  useEffect(() => {
    const i = sent.current.lastIndexOf(value)
    if (i >= 0) sent.current.splice(0, i + 1)
    else {
      sent.current = []
      if (!composing.current) setText(value)
    }
  }, [value])
  return (
    <input
      {...rest}
      value={text}
      onChange={(e) => {
        setText(e.target.value)
        if (!composing.current) commit(e.target.value)
      }}
      onCompositionStart={() => { composing.current = true }}
      onCompositionEnd={(e) => {
        composing.current = false
        setText(e.currentTarget.value)
        commit(e.currentTarget.value)
      }}
    />
  )
}

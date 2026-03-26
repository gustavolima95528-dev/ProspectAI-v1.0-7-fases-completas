'use client'

import { useState, KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TagInputProps {
  value: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
  className?: string
}

export function TagInput({ value, onChange, placeholder = 'Adicionar...', className }: TagInputProps) {
  const [input, setInput] = useState('')

  function adicionar() {
    const trimmed = input.trim()
    if (trimmed && !value.includes(trimmed)) {
      onChange([...value, trimmed])
    }
    setInput('')
  }

  function remover(tag: string) {
    onChange(value.filter((t) => t !== tag))
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      adicionar()
    } else if (e.key === 'Backspace' && input === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div
      className={cn(
        'flex flex-wrap gap-1.5 min-h-[2.5rem] px-3 py-2 rounded-md border border-gray-600 bg-gray-800 focus-within:border-gray-400 transition-colors cursor-text',
        className
      )}
      onClick={() => document.getElementById('tag-input-' + placeholder)?.focus()}
    >
      {value.map((tag) => (
        <span
          key={tag}
          className="flex items-center gap-1 text-xs bg-gray-700 text-gray-200 px-2 py-0.5 rounded border border-gray-600"
        >
          {tag}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); remover(tag) }}
            className="text-gray-500 hover:text-gray-200 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      <input
        id={'tag-input-' + placeholder}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={adicionar}
        placeholder={value.length === 0 ? placeholder : ''}
        className="flex-1 min-w-[8rem] bg-transparent text-sm text-gray-200 placeholder-gray-600 outline-none"
      />
    </div>
  )
}

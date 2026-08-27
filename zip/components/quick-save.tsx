'use client'

import { useState } from 'react'
import { Check, Link2, Loader2, Plus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Kbd } from '@/components/ui/kbd'
import { cn } from '@/lib/utils'

type Phase = 'idle' | 'fetching' | 'analyzing' | 'done'

const phaseCopy: Record<Exclude<Phase, 'idle'>, string> = {
  fetching: '正在读取页面内容',
  analyzing: 'AI 正在生成摘要与 Topic',
  done: '已收藏到「AI Agent 开发」',
}

export function QuickSave() {
  const [value, setValue] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')

  function submit() {
    if (!value.trim() || phase === 'fetching' || phase === 'analyzing') return
    setPhase('fetching')
    window.setTimeout(() => setPhase('analyzing'), 900)
    window.setTimeout(() => {
      setPhase('done')
      toast.success('已加入知识库', {
        description: 'AI 已生成摘要，并为它匹配了 3 个标签。',
      })
    }, 2000)
    window.setTimeout(() => {
      setPhase('idle')
      setValue('')
    }, 4200)
  }

  const busy = phase === 'fetching' || phase === 'analyzing'

  return (
    <div className="flex w-full flex-col gap-2">
      <InputGroup className="h-10 bg-card">
        <InputGroupAddon>
          <Link2 className="text-muted-foreground" />
        </InputGroupAddon>
        <InputGroupInput
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' &&
              !event.nativeEvent.isComposing &&
              event.keyCode !== 229
            ) {
              submit()
            }
          }}
          placeholder="粘贴任意网址，AI 会自动抓取标题、摘要与 Topic…"
          aria-label="快速收藏网址"
          className="text-sm"
        />
        <InputGroupAddon align="inline-end" className="gap-1.5">
          <Kbd className="hidden sm:inline-flex">⌘</Kbd>
          <Kbd className="hidden sm:inline-flex">V</Kbd>
          <InputGroupButton
            onClick={submit}
            disabled={!value.trim() || busy}
            variant="default"
            className="ml-1"
          >
            {busy ? (
              <Loader2 className="animate-spin" data-icon="inline-start" />
            ) : (
              <Plus data-icon="inline-start" />
            )}
            收藏
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>

      <div
        className={cn(
          'flex items-center gap-2 overflow-hidden text-xs text-muted-foreground transition-all duration-300',
          phase === 'idle' ? 'h-0 opacity-0' : 'h-6 opacity-100',
        )}
        aria-live="polite"
      >
        {phase === 'done' ? (
          <Check className="size-3.5 text-primary" />
        ) : (
          <Sparkles className="size-3.5 animate-pulse text-primary" />
        )}
        <span>{phase === 'idle' ? '' : phaseCopy[phase]}</span>
        {phase === 'done' ? (
          <div className="flex gap-1">
            {['agent', 'orchestration', 'tools'].map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="font-mono text-[10px] font-normal"
              >
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}
        {phase === 'done' ? (
          <Button variant="link" size="xs" className="h-auto p-0 text-xs">
            撤销
          </Button>
        ) : null}
      </div>
    </div>
  )
}

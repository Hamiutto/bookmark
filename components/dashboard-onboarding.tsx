import { BookMarked, Link2, Sparkles } from 'lucide-react'
import { QuickSave } from '@/components/quick-save'

const steps = [
  { icon: Link2, text: '贴入一个网址' },
  { icon: Sparkles, text: '藏阅抓取正文' },
  { icon: BookMarked, text: '之后随时回来重读' },
]

export function DashboardOnboarding() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 py-12">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <BookMarked className="size-6" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">
          把值得回头看的，留在这里
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
          藏阅会抓取网页标题与正文，归档成 Markdown，之后随时回来重读。
        </p>
      </div>

      <QuickSave />

      <ol className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        {steps.map((step, i) => (
          <li
            key={step.text}
            className="flex items-center gap-2 text-[13px] text-muted-foreground"
          >
            <span className="font-mono text-[10px] text-muted-foreground/60 tabular-nums">
              {String(i + 1).padStart(2, '0')}
            </span>
            <step.icon className="size-3.5" />
            {step.text}
          </li>
        ))}
      </ol>
    </div>
  )
}

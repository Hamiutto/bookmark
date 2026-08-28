import { Empty, EmptyDescription, EmptyTitle } from '@/components/ui/empty'

export function KnowledgeTrajectory({
  ready,
  trajectory,
}: {
  ready: boolean
  trajectory: { period: string; topic: string }[]
}) {
  const latest = trajectory[trajectory.length - 1]

  return (
    <section className="flex flex-col gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/8">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium tracking-tight">收藏轨迹</h2>
        <p className="text-[13px] text-muted-foreground">看你的关注重点，如何随时间变化。</p>
      </div>

      {!ready || trajectory.length === 0 ? (
        <Empty className="border border-border py-8">
          <EmptyTitle>数据积累中</EmptyTitle>
          <EmptyDescription>之后这里会呈现你关注主题的变化。</EmptyDescription>
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            {trajectory.map((t) => (
              <div key={t.period} className="flex items-baseline gap-3">
                <span className="w-8 shrink-0 font-mono text-[11px] text-muted-foreground">
                  {t.period}
                </span>
                <span className="text-sm">{t.topic}</span>
              </div>
            ))}
          </div>
          {latest ? (
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              最近一段时间，你收藏的内容更多集中在「{latest.topic}」。
            </p>
          ) : null}
        </div>
      )}
    </section>
  )
}

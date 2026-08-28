import { requireUser } from '@/lib/auth'
import { getKnowledgeData } from '@/lib/data'
import { KnowledgeOverview } from '@/components/knowledge/knowledge-overview'
import { KnowledgeTopics } from '@/components/knowledge/knowledge-topics'
import { KnowledgeHabits } from '@/components/knowledge/knowledge-habits'
import { KnowledgeTrajectory } from '@/components/knowledge/knowledge-trajectory'
import { KnowledgeHousekeeping } from '@/components/knowledge/knowledge-housekeeping'

export default async function KnowledgePage() {
  const user = await requireUser()
  const data = await getKnowledgeData(user.id)

  return (
    <div className="flex flex-col gap-8">
      <KnowledgeOverview user={user} data={data} />
      <KnowledgeTopics topics={data.topics} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <KnowledgeHabits sites={data.topSites} hours={data.topHours} />
        <KnowledgeTrajectory ready={data.trajectoryReady} trajectory={data.trajectory} />
      </div>
      <KnowledgeHousekeeping
        untagged={data.untagged}
        noreason={data.noreason}
        unread={data.unread}
        dormant={data.dormant}
      />
    </div>
  )
}

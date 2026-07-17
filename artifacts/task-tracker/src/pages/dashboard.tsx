import { 
  useGetTaskSummary, 
  useGetRecentTasks, 
  useGetOverdueTasks,
  useListTasks,
} from '@workspace/api-client-react';
import { TaskCard } from '@/components/task-card';
import { TaskQuickAdd } from '@/components/task-quick-add';
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ListTodo,
  Activity,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { TaskStatus, TaskPriority } from '@workspace/api-client-react';

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetTaskSummary();
  const { data: recentTasks = [], isLoading: isLoadingRecent } = useGetRecentTasks({ limit: 5 });
  const { data: overdueTasks = [], isLoading: isLoadingOverdue } = useGetOverdueTasks();
  const { data: urgentTasks = [], isLoading: isLoadingUrgent } = useListTasks({ priority: TaskPriority.urgent });

  // Merge overdue + urgent (not done), deduplicated by id
  const attentionTasks = (() => {
    const seen = new Set<number>();
    return [...overdueTasks, ...urgentTasks]
      .filter(t => t.status !== TaskStatus.done)
      .filter(t => { if (seen.has(t.id)) return false; seen.add(t.id); return true; });
  })();
  const isLoadingAttention = isLoadingOverdue || isLoadingUrgent;

  const completionRate = summary ? Math.round(summary.completionRate * 100) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1 text-sm font-mono tracking-wide uppercase">Command Center</p>
      </header>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard 
          title="Total Tasks" 
          value={isLoadingSummary ? '-' : summary?.total} 
          icon={ListTodo} 
          className="border-border/50"
        />
        <StatCard 
          title="To Do" 
          value={isLoadingSummary ? '-' : summary?.todo} 
          icon={Circle} 
          className="border-border/50"
        />
        <StatCard 
          title="In Progress" 
          value={isLoadingSummary ? '-' : summary?.inProgress} 
          icon={Clock} 
          className="text-primary border-primary/20 bg-primary/5"
        />
        <StatCard 
          title="Completion Rate" 
          value={isLoadingSummary ? '-' : `${completionRate}%`} 
          icon={CheckCircle2} 
          className={cn(
            "border-border/50 transition-colors",
            completionRate === 100 ? "text-primary border-primary/30" : ""
          )}
        />
      </div>

      {/* Overdue / Urgent Alert Area */}
      {!isLoadingSummary && summary && (summary.overdue > 0 || summary.urgent > 0) && (
        <div className="flex gap-4 p-4 rounded-xl border border-destructive/20 bg-destructive/5 text-sm">
          <div className="mt-0.5 text-destructive">
            <AlertCircle size={18} />
          </div>
          <div>
            <h3 className="font-semibold text-destructive">Attention Required</h3>
            <p className="text-muted-foreground mt-1">
              You have {summary.overdue > 0 ? <strong className="text-foreground">{summary.overdue} overdue</strong> : null} 
              {summary.overdue > 0 && summary.urgent > 0 ? ' and ' : ''}
              {summary.urgent > 0 ? <strong className="text-foreground">{summary.urgent} urgent</strong> : null} 
              {summary.overdue + summary.urgent === 1 ? ' task' : ' tasks'} that need your attention.
            </p>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="grid md:grid-cols-[1fr_350px] gap-8 items-start">
        <div className="space-y-6">
          <section>
            <TaskQuickAdd />
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2 border-b border-border/50 pb-2">
              <Activity size={16} className="text-muted-foreground" />
              <h2 className="text-lg font-semibold tracking-tight">Recent Activity</h2>
            </div>
            
            <div className="space-y-2">
              {isLoadingRecent ? (
                Array(3).fill(0).map((_, i) => <SkeletonTask key={i} />)
              ) : recentTasks.length > 0 ? (
                recentTasks.map(task => (
                  <TaskCard key={task.id} task={task} />
                ))
              ) : (
                <EmptyState message="No recent tasks. Start organizing." />
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-border/50 pb-2">
              <div className="flex items-center gap-2">
                <AlertCircle size={16} className={attentionTasks.length > 0 ? "text-destructive" : "text-muted-foreground"} />
                <h2 className="text-lg font-semibold tracking-tight">Attention Required</h2>
              </div>
              <span className="text-xs font-mono bg-secondary px-2 py-0.5 rounded text-muted-foreground">
                {attentionTasks.length}
              </span>
            </div>
            
            <div className="space-y-2">
              {isLoadingAttention ? (
                Array(2).fill(0).map((_, i) => <SkeletonTask key={i} />)
              ) : attentionTasks.length > 0 ? (
                attentionTasks.map(task => (
                  <TaskCard key={task.id} task={task} />
                ))
              ) : (
                <EmptyState message="All clear. Nothing needs attention." />
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

// Icon helper missing from lucide imports
function Circle(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10"/>
    </svg>
  );
}

function StatCard({ title, value, icon: Icon, className }: { title: string, value: React.ReactNode, icon: any, className?: string }) {
  return (
    <div className={cn("p-4 rounded-xl border bg-card/50 flex flex-col justify-between min-h-[100px]", className)}>
      <div className="flex justify-between items-start text-muted-foreground">
        <h3 className="text-xs font-mono uppercase tracking-wider">{title}</h3>
        <Icon size={14} className="opacity-70" />
      </div>
      <div className="text-3xl font-bold tracking-tight mt-2">{value}</div>
    </div>
  );
}

function SkeletonTask() {
  return (
    <div className="h-16 rounded-lg border border-border/50 bg-secondary/10 animate-pulse" />
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center border border-dashed border-border/50 rounded-lg bg-card/30">
      <div className="w-10 h-10 rounded-full bg-secondary/50 flex items-center justify-center mb-3">
        <CheckCircle2 size={18} className="text-muted-foreground/50" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
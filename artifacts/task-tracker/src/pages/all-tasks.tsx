import { useState } from 'react';
import { useListTasks, useListProjects } from '@workspace/api-client-react';
import { TaskCard } from '@/components/task-card';
import { TaskQuickAdd } from '@/components/task-quick-add';
import { TaskStatus, TaskPriority, ListTasksStatus, ListTasksPriority } from '@workspace/api-client-react';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AllTasks() {
  const [statusFilter, setStatusFilter] = useState<ListTasksStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<ListTasksPriority | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState<string | 'all'>('all');

  const { data: projects = [] } = useListProjects();

  const params: any = {};
  if (statusFilter !== 'all') params.status = statusFilter;
  if (priorityFilter !== 'all') params.priority = priorityFilter;
  if (projectFilter !== 'all') params.projectId = parseInt(projectFilter);

  const { data: tasks = [], isLoading } = useListTasks(params);

  const hasFilters = statusFilter !== 'all' || priorityFilter !== 'all' || projectFilter !== 'all';

  const clearFilters = () => {
    setStatusFilter('all');
    setPriorityFilter('all');
    setProjectFilter('all');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">All Tasks</h1>
          <p className="text-muted-foreground mt-1 text-sm font-mono tracking-wide uppercase">Global View</p>
        </div>
      </header>

      <div className="bg-card border border-border/50 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-center z-10 relative">
        <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium shrink-0">
          <Filter size={16} />
          Filters
        </div>
        
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
          <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <SelectTrigger className="w-full bg-background">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value={TaskStatus.todo}>To Do</SelectItem>
              <SelectItem value={TaskStatus.in_progress}>In Progress</SelectItem>
              <SelectItem value={TaskStatus.done}>Done</SelectItem>
            </SelectContent>
          </Select>

          <Select value={priorityFilter} onValueChange={(v: any) => setPriorityFilter(v)}>
            <SelectTrigger className="w-full bg-background">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value={TaskPriority.urgent}>Urgent</SelectItem>
              <SelectItem value={TaskPriority.high}>High</SelectItem>
              <SelectItem value={TaskPriority.medium}>Medium</SelectItem>
              <SelectItem value={TaskPriority.low}>Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={projectFilter} onValueChange={setProjectFilter}>
            <SelectTrigger className="w-full bg-background">
              <SelectValue placeholder="Project" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projects.map(p => (
                <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasFilters && (
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={clearFilters}
            className="shrink-0 text-muted-foreground hover:text-foreground"
            title="Clear filters"
          >
            <X size={16} />
          </Button>
        )}
      </div>

      <div className="space-y-6">
        <TaskQuickAdd projectId={projectFilter !== 'all' ? parseInt(projectFilter) : undefined} />
        
        <div className="space-y-2">
          {isLoading ? (
            Array(5).fill(0).map((_, i) => (
              <div key={i} className="h-16 rounded-lg border border-border/50 bg-secondary/10 animate-pulse" />
            ))
          ) : tasks.length > 0 ? (
            tasks.map(task => (
              <TaskCard key={task.id} task={task} />
            ))
          ) : (
            <div className="py-12 text-center text-muted-foreground border border-dashed border-border/50 rounded-xl bg-card/30">
              <p>No tasks match these filters.</p>
              {hasFilters && (
                <Button variant="link" onClick={clearFilters} className="mt-2 text-primary">
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
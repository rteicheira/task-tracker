import { useState, useEffect } from 'react';
import { 
  useGetProject, 
  useListTasks, 
  useUpdateProject, 
  useDeleteProject,
  getGetProjectQueryKey,
  getListTasksQueryKey,
  getListProjectsQueryKey
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { useRoute, useLocation } from 'wouter';
import { TaskCard } from '@/components/task-card';
import { TaskQuickAdd } from '@/components/task-quick-add';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Settings, Trash2, ArrowLeft, CheckCircle2, Filter, X } from 'lucide-react';
import { TaskStatus, TaskPriority } from '@workspace/api-client-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const PROJECT_COLORS = [
  'hsl(45 100% 50%)', // Primary amber
  'hsl(0 100% 60%)',  // Red
  'hsl(30 100% 55%)', // Orange
  'hsl(160 100% 50%)',// Green
  'hsl(210 100% 60%)',// Blue
  'hsl(280 100% 70%)',// Purple
  'hsl(330 100% 70%)',// Pink
  'hsl(240 5% 65%)',  // Gray
];

export default function ProjectDetail() {
  const [, params] = useRoute('/projects/:id');
  const [, setLocation] = useLocation();
  const projectId = params?.id ? parseInt(params.id) : null;
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const { data: project, isLoading: isLoadingProject } = useGetProject(projectId!, {
    query: { enabled: !!projectId, queryKey: projectId ? getGetProjectQueryKey(projectId) : ['project', -1] }
  });

  const taskParams: any = { projectId: projectId || undefined };
  if (priorityFilter !== 'all') taskParams.priority = priorityFilter;

  const { data: tasks = [], isLoading: isLoadingTasks } = useListTasks(
    taskParams,
    { query: { enabled: !!projectId, queryKey: projectId ? getListTasksQueryKey(taskParams) : ['tasks', 'project', -1] } }
  );

  if (isLoadingProject) {
    return <div className="p-8 flex justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!project) {
    return <div className="p-8 text-center text-muted-foreground">Project not found</div>;
  }

  const todoTasks = tasks.filter(t => t.status === TaskStatus.todo || t.status === TaskStatus.in_progress);
  const doneTasks = tasks.filter(t => t.status === TaskStatus.done);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/50 pb-6">
        <div className="space-y-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setLocation('/projects')}
            className="text-muted-foreground -ml-3 h-8"
          >
            <ArrowLeft size={14} className="mr-1" /> Back to Projects
          </Button>
          <div className="flex items-center gap-3">
            <div 
              className="w-6 h-6 rounded-full shadow-inner" 
              style={{ backgroundColor: project.color }}
            />
            <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
          </div>
        </div>
        
        <Button variant="outline" size="sm" onClick={() => setIsSettingsOpen(true)} className="gap-2">
          <Settings size={14} /> Project Settings
        </Button>
      </header>

      <div className="bg-card border border-border/50 rounded-xl p-4 flex items-center gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium shrink-0">
          <Filter size={16} />
          Priority
        </div>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-48 bg-background">
            <SelectValue placeholder="All Priorities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value={TaskPriority.urgent}>Urgent</SelectItem>
            <SelectItem value={TaskPriority.high}>High</SelectItem>
            <SelectItem value={TaskPriority.medium}>Medium</SelectItem>
            <SelectItem value={TaskPriority.low}>Low</SelectItem>
          </SelectContent>
        </Select>
        {priorityFilter !== 'all' && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setPriorityFilter('all')}
            className="shrink-0 text-muted-foreground hover:text-foreground"
            title="Clear filter"
          >
            <X size={16} />
          </Button>
        )}
      </div>

      <div className="space-y-6">
        <TaskQuickAdd projectId={project.id} />
        
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-sm font-mono tracking-wider text-muted-foreground uppercase">To Do ({todoTasks.length})</h2>
            <div className="space-y-2">
              {isLoadingTasks ? (
                Array(3).fill(0).map((_, i) => <div key={i} className="h-16 rounded-lg border border-border/50 bg-secondary/10 animate-pulse" />)
              ) : todoTasks.length > 0 ? (
                todoTasks.map(task => (
                  <TaskCard key={task.id} task={task} />
                ))
              ) : (
                <div className="py-8 text-center text-muted-foreground border border-dashed border-border/50 rounded-xl bg-card/30">
                  <div className="w-10 h-10 rounded-full bg-secondary/50 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 size={18} className="text-muted-foreground/50" />
                  </div>
                  <p className="text-sm">No pending tasks.</p>
                </div>
              )}
            </div>
          </section>

          {doneTasks.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-mono tracking-wider text-muted-foreground uppercase opacity-70">Completed ({doneTasks.length})</h2>
              <div className="space-y-2 opacity-70">
                {doneTasks.map(task => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <ProjectSettingsDialog 
        project={project} 
        open={isSettingsOpen} 
        onOpenChange={setIsSettingsOpen} 
      />
    </div>
  );
}

function ProjectSettingsDialog({ project, open, onOpenChange }: { project: any, open: boolean, onOpenChange: (open: boolean) => void }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('');
  const [, setLocation] = useLocation();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open && project) {
      setName(project.name);
      setColor(project.color);
    }
  }, [open, project]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    updateProject.mutate({
      id: project.id,
      data: { name: name.trim(), color }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(project.id) });
        queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
        onOpenChange(false);
      }
    });
  };

  const handleDelete = () => {
    if (confirm(`Are you sure you want to delete "${project.name}"? All tasks in this project will become unassigned.`)) {
      deleteProject.mutate({ id: project.id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
          onOpenChange(false);
          setLocation('/projects');
        }
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-card border-border">
        <DialogHeader>
          <DialogTitle>Project Settings</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="space-y-2">
            <Label htmlFor="name">Project Name</Label>
            <Input 
              id="name" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              className="bg-background"
            />
          </div>
          
          <div className="space-y-3">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-3">
              {PROJECT_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
                  style={{ backgroundColor: c }}
                >
                  {color === c && (
                    <div className="w-3 h-3 bg-background rounded-full mix-blend-overlay" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-border/50 flex justify-between items-center">
            <Button 
              type="button" 
              variant="ghost" 
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={handleDelete}
              disabled={deleteProject.isPending}
            >
              <Trash2 size={16} className="mr-2" />
              Delete Project
            </Button>
            
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim() || updateProject.isPending}>
                Save Changes
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
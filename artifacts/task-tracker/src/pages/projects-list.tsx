import { useState } from 'react';
import { useListProjects, useCreateProject, getListProjectsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'wouter';
import { FolderGit2, Plus, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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

export default function ProjectsList() {
  const { data: projects = [], isLoading } = useListProjects();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground mt-1 text-sm font-mono tracking-wide uppercase">Workspaces</p>
        </div>
        
        <CreateProjectDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => (
            <div key={i} className="h-32 rounded-xl border border-border/50 bg-secondary/10 animate-pulse" />
          ))
        ) : projects.length > 0 ? (
          projects.map(project => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <div className="group h-full p-5 rounded-xl border border-border/50 bg-card hover:border-primary/50 transition-all cursor-pointer flex flex-col justify-between hover-elevate">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div 
                      className="w-4 h-4 rounded-full shadow-inner" 
                      style={{ backgroundColor: project.color }}
                    />
                    <h3 className="font-semibold text-lg">{project.name}</h3>
                  </div>
                </div>
                
                <div className="flex items-center justify-between mt-4 text-sm">
                  <div className="text-muted-foreground flex items-center gap-1.5">
                    <FolderGit2 size={14} />
                    <span>{project.taskCount} tasks</span>
                  </div>
                  <ArrowRight size={16} className="text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:text-primary transition-all translate-x-[-10px] group-hover:translate-x-0" />
                </div>
              </div>
            </Link>
          ))
        ) : (
          <div className="col-span-full py-12 text-center border border-dashed border-border/50 rounded-xl bg-card/30">
            <div className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center mx-auto mb-4">
              <FolderGit2 size={24} className="text-muted-foreground/50" />
            </div>
            <h3 className="font-semibold mb-1">No projects yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Create your first project to organize your tasks.</p>
            <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
              <Plus size={16} /> New Project
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function CreateProjectDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const createProject = useCreateProject();
  const queryClient = useQueryClient();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createProject.mutate({
      data: { name: name.trim(), color }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        setName('');
        setColor(PROJECT_COLORS[0]);
        onOpenChange(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus size={16} /> New Project
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] bg-card border-border">
        <DialogHeader>
          <DialogTitle>Create Project</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          <div className="space-y-2">
            <Label htmlFor="name">Project Name</Label>
            <Input 
              id="name" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="e.g. Website Redesign"
              autoFocus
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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || createProject.isPending}>
              {createProject.isPending ? 'Creating...' : 'Create Project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
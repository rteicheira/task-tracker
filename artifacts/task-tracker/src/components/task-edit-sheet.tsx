import { useEffect, useState, useRef } from 'react';
import { 
  useGetTask, 
  useUpdateTask, 
  useDeleteTask,
  useListProjects,
  getGetTaskQueryKey,
  getListTasksQueryKey,
  getGetTaskSummaryQueryKey,
  getGetRecentTasksQueryKey,
  getGetOverdueTasksQueryKey,
  getGetProjectQueryKey
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { TaskStatus, TaskPriority } from '@workspace/api-client-react';
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle,
  SheetDescription 
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { 
  Calendar as CalendarIcon, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  Circle,
  AlertCircle,
  FolderGit2
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface TaskEditSheetProps {
  taskId: number | null;
  onClose: () => void;
}

export function TaskEditSheet({ taskId, onClose }: TaskEditSheetProps) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  
  // Local state for debounced saves
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const initializedForId = useRef<number | null>(null);
  
  const { data: task, isLoading } = useGetTask(taskId!, { 
    query: { 
      enabled: !!taskId,
      queryKey: taskId ? getGetTaskQueryKey(taskId) : ['task', -1]
    } 
  });
  
  const { data: projects = [] } = useListProjects();
  
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  useEffect(() => {
    if (taskId) {
      setIsOpen(true);
    } else {
      setIsOpen(false);
      // Reset initialization when closed
      initializedForId.current = null;
    }
  }, [taskId]);

  // Sync local state when task data loads (only once per task ID)
  useEffect(() => {
    if (task && taskId && initializedForId.current !== taskId) {
      setTitle(task.title);
      setDescription(task.description || '');
      initializedForId.current = taskId;
    }
  }, [task, taskId]);

  const handleOpenChange = (open: boolean) => {
    if (!open) onClose();
  };

  const invalidateLists = () => {
    queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetTaskSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetRecentTasksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetOverdueTasksQueryKey() });
    if (task?.projectId) {
      queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(task.projectId) });
    }
  };

  const handleUpdate = (updates: any) => {
    if (!taskId) return;
    
    updateTask.mutate({ 
      id: taskId, 
      data: updates 
    }, {
      onSuccess: () => {
        invalidateLists();
        queryClient.invalidateQueries({ queryKey: getGetTaskQueryKey(taskId) });
      }
    });
  };

  // Debounced save for title/description
  useEffect(() => {
    if (!taskId || initializedForId.current !== taskId || !task) return;
    
    const timeoutId = setTimeout(() => {
      if (title !== task.title || description !== (task.description || '')) {
        handleUpdate({ title, description });
      }
    }, 1000);
    
    return () => clearTimeout(timeoutId);
  }, [title, description, taskId, task]);

  const handleDelete = () => {
    if (!taskId) return;
    if (confirm('Are you sure you want to delete this task?')) {
      deleteTask.mutate({ id: taskId }, {
        onSuccess: () => {
          invalidateLists();
          onClose();
        }
      });
    }
  };

  if (!taskId) return null;

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      <SheetContent className="w-full sm:max-w-md border-l-border bg-card/95 backdrop-blur-xl p-0 flex flex-col gap-0">
        {isLoading || !task ? (
          <div className="p-6 h-full flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <SheetHeader className="p-6 pb-2 border-b border-border/50 text-left">
              <SheetTitle className="sr-only">Edit Task</SheetTitle>
              <SheetDescription className="sr-only">Make changes to your task here.</SheetDescription>
              
              <div className="flex items-start gap-3">
                <button
                  onClick={() => handleUpdate({ status: task.status === TaskStatus.done ? TaskStatus.todo : TaskStatus.done })}
                  className={cn(
                    "mt-1 flex-shrink-0 w-6 h-6 rounded-md border flex items-center justify-center transition-all shadow-sm",
                    task.status === TaskStatus.done 
                      ? "bg-primary border-primary text-primary-foreground" 
                      : "border-muted-foreground/50 bg-background hover:border-primary text-transparent hover:text-primary/50"
                  )}
                >
                  <CheckCircle2 size={16} className={task.status === TaskStatus.done ? "text-primary-foreground" : "text-inherit"} />
                </button>
                
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={cn(
                    "text-xl font-bold bg-transparent border-none outline-none focus:ring-0 p-0 w-full placeholder:text-muted-foreground",
                    task.status === TaskStatus.done && "line-through text-muted-foreground"
                  )}
                  placeholder="Task title"
                />
              </div>
            </SheetHeader>
            
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
              {/* Properties Grid */}
              <div className="grid grid-cols-[100px_1fr] gap-y-4 gap-x-4 text-sm items-center">
                {/* Status */}
                <div className="text-muted-foreground flex items-center gap-2">
                  <Circle size={14} /> Status
                </div>
                <div>
                  <Select
                    value={task.status}
                    onValueChange={(val) => handleUpdate({ status: val })}
                  >
                    <SelectTrigger className="w-[140px] h-8 bg-transparent border-border/50 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={TaskStatus.todo}>To Do</SelectItem>
                      <SelectItem value={TaskStatus.in_progress}>In Progress</SelectItem>
                      <SelectItem value={TaskStatus.done}>Done</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Priority */}
                <div className="text-muted-foreground flex items-center gap-2">
                  <AlertCircle size={14} /> Priority
                </div>
                <div>
                  <Select
                    value={task.priority}
                    onValueChange={(val) => handleUpdate({ priority: val })}
                  >
                    <SelectTrigger className="w-[140px] h-8 bg-transparent border-border/50 text-xs font-mono uppercase tracking-wider">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={TaskPriority.low} className="font-mono text-xs uppercase text-low">Low</SelectItem>
                      <SelectItem value={TaskPriority.medium} className="font-mono text-xs uppercase text-medium">Medium</SelectItem>
                      <SelectItem value={TaskPriority.high} className="font-mono text-xs uppercase text-high">High</SelectItem>
                      <SelectItem value={TaskPriority.urgent} className="font-mono text-xs uppercase text-urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Project */}
                <div className="text-muted-foreground flex items-center gap-2">
                  <FolderGit2 size={14} /> Project
                </div>
                <div>
                  <Select
                    value={task.projectId ? task.projectId.toString() : 'none'}
                    onValueChange={(val) => handleUpdate({ projectId: val === 'none' ? null : parseInt(val) })}
                  >
                    <SelectTrigger className="w-[200px] h-8 bg-transparent border-border/50 text-xs">
                      <SelectValue placeholder="No project" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none" className="text-muted-foreground italic">No project</SelectItem>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id.toString()}>
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                            {p.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Due Date */}
                <div className="text-muted-foreground flex items-center gap-2">
                  <CalendarIcon size={14} /> Due Date
                </div>
                <div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-[140px] h-8 justify-start text-left font-normal bg-transparent border-border/50 text-xs",
                          !task.dueDate && "text-muted-foreground"
                        )}
                      >
                        {task.dueDate ? format(new Date(task.dueDate), "MMM d, yyyy") : <span>No date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={task.dueDate ? new Date(task.dueDate) : undefined}
                        onSelect={(date) => {
                          // Format to YYYY-MM-DD
                          const formattedDate = date ? format(date, 'yyyy-MM-dd') : null;
                          handleUpdate({ dueDate: formattedDate });
                        }}
                        initialFocus
                      />
                      {task.dueDate && (
                        <div className="p-2 border-t border-border">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="w-full text-xs h-7" 
                            onClick={() => handleUpdate({ dueDate: null })}
                          >
                            Clear date
                          </Button>
                        </div>
                      )}
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="h-px bg-border/50 w-full" />

              {/* Description */}
              <div className="flex-1 flex flex-col min-h-[200px]">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add a description..."
                  className="w-full flex-1 resize-none bg-transparent border-none outline-none focus:ring-0 p-0 text-sm placeholder:text-muted-foreground/50 leading-relaxed"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-border/50 flex justify-between items-center text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Clock size={12} />
                Created {format(new Date(task.createdAt), "MMM d")}
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={handleDelete}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
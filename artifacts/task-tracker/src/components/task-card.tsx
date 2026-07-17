import { Task, TaskStatus, TaskPriority } from '@workspace/api-client-react';
import { useToggleTaskComplete } from '@workspace/api-client-react';
import { Check, Clock, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { getListTasksQueryKey, getGetTaskSummaryQueryKey, getGetRecentTasksQueryKey, getGetOverdueTasksQueryKey } from '@workspace/api-client-react';
import { format, isPast, isToday } from 'date-fns';
import { useTaskDialog } from './task-dialog-provider';

interface TaskCardProps {
  task: Task;
}

export function TaskCard({ task }: TaskCardProps) {
  const queryClient = useQueryClient();
  const toggleComplete = useToggleTaskComplete();
  const { openTask } = useTaskDialog();

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleComplete.mutate({ id: task.id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetTaskSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetRecentTasksQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetOverdueTasksQueryKey() });
      }
    });
  };

  const priorityColors = {
    [TaskPriority.urgent]: 'text-urgent border-urgent/30 bg-urgent/10',
    [TaskPriority.high]: 'text-high border-high/30 bg-high/10',
    [TaskPriority.medium]: 'text-medium border-medium/30 bg-medium/10',
    [TaskPriority.low]: 'text-low border-low/30 bg-low/10',
  };

  const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== TaskStatus.done && !isToday(new Date(task.dueDate));

  return (
    <div 
      onClick={() => openTask(task.id)}
      className={cn(
        "group relative flex items-start gap-3 p-3 rounded-lg border bg-card transition-all cursor-pointer",
        task.status === TaskStatus.done ? "opacity-60 border-border" : "border-border/50 hover:border-border hover:bg-secondary/20"
      )}
    >
      <button 
        onClick={handleToggle}
        className={cn(
          "mt-0.5 flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center transition-colors shadow-sm",
          task.status === TaskStatus.done 
            ? "bg-primary border-primary text-primary-foreground" 
            : "border-muted-foreground/50 bg-background hover:border-primary text-transparent hover:text-primary/50"
        )}
      >
        <Check size={14} className={task.status === TaskStatus.done ? "text-primary-foreground" : "text-inherit"} />
      </button>

      <div className="flex-1 min-w-0">
        <h4 className={cn(
          "text-sm font-medium leading-tight",
          task.status === TaskStatus.done && "line-through text-muted-foreground"
        )}>
          {task.title}
        </h4>
        
        {task.description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{task.description}</p>
        )}

        <div className="flex flex-wrap items-center gap-2 mt-2.5">
          <span className={cn(
            "text-[9px] font-mono px-1.5 py-0.5 rounded border uppercase tracking-wider",
            priorityColors[task.priority]
          )}>
            {task.priority}
          </span>
          
          {task.projectName && (
            <div className="flex items-center gap-1 text-[11px] text-muted-foreground bg-secondary/30 px-1.5 py-0.5 rounded border border-border/50">
              <span 
                className="w-1.5 h-1.5 rounded-full" 
                style={{ backgroundColor: task.projectColor || 'hsl(var(--primary))' }} 
              />
              {task.projectName}
            </div>
          )}

          {task.dueDate && (
            <div className={cn(
              "flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded border",
              isOverdue 
                ? "text-urgent border-urgent/30 bg-urgent/10 font-medium" 
                : "text-muted-foreground border-border/50 bg-secondary/30"
            )}>
              {isOverdue ? <AlertCircle size={10} /> : <Clock size={10} />}
              {format(new Date(task.dueDate), 'MMM d')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
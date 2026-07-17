import { useState } from 'react';
import { useCreateTask } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { getListTasksQueryKey, getGetTaskSummaryQueryKey, getGetRecentTasksQueryKey } from '@workspace/api-client-react';
import { Plus } from 'lucide-react';
import { TaskInputPriority, TaskInputStatus } from '@workspace/api-client-react';

export function TaskQuickAdd({ projectId }: { projectId?: number }) {
  const [title, setTitle] = useState('');
  const createTask = useCreateTask();
  const queryClient = useQueryClient();

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && title.trim()) {
      e.preventDefault();
      createTask.mutate({
        data: {
          title: title.trim(),
          priority: TaskInputPriority.medium,
          status: TaskInputStatus.todo,
          projectId
        }
      }, {
        onSuccess: () => {
          setTitle('');
          queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetTaskSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRecentTasksQueryKey() });
        }
      });
    }
  };

  return (
    <div className="relative group">
      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
        <Plus size={16} className="text-muted-foreground group-focus-within:text-primary transition-colors" />
      </div>
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Quick add task... [Press Enter]"
        className="w-full bg-card border border-border rounded-lg py-3 pl-9 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all placeholder:text-muted-foreground/70 disabled:opacity-50"
        disabled={createTask.isPending}
      />
    </div>
  );
}
import React, { createContext, useContext, useState } from 'react';
import { TaskEditSheet } from './task-edit-sheet';

interface TaskDialogContextType {
  openTask: (id: number) => void;
  closeTask: () => void;
}

const TaskDialogContext = createContext<TaskDialogContextType | undefined>(undefined);

export function TaskDialogProvider({ children }: { children: React.ReactNode }) {
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);

  const openTask = (id: number) => setActiveTaskId(id);
  const closeTask = () => setActiveTaskId(null);

  return (
    <TaskDialogContext.Provider value={{ openTask, closeTask }}>
      {children}
      <TaskEditSheet taskId={activeTaskId} onClose={closeTask} />
    </TaskDialogContext.Provider>
  );
}

export function useTaskDialog() {
  const context = useContext(TaskDialogContext);
  if (context === undefined) {
    throw new Error('useTaskDialog must be used within a TaskDialogProvider');
  }
  return context;
}
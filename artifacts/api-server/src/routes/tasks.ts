import { Router, type IRouter } from "express";
import { eq, desc, and, lt, lte, isNull, or, sql } from "drizzle-orm";
import { db, tasksTable, projectsTable } from "@workspace/db";
import {
  CreateTaskBody,
  UpdateTaskBody,
  GetTaskParams,
  UpdateTaskParams,
  DeleteTaskParams,
  ToggleTaskCompleteParams,
  ListTasksQueryParams,
  GetRecentTasksQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

const taskWithProject = {
  id: tasksTable.id,
  title: tasksTable.title,
  description: tasksTable.description,
  status: tasksTable.status,
  priority: tasksTable.priority,
  projectId: tasksTable.projectId,
  projectName: projectsTable.name,
  projectColor: projectsTable.color,
  dueDate: tasksTable.dueDate,
  completedAt: tasksTable.completedAt,
  tags: tasksTable.tags,
  createdAt: tasksTable.createdAt,
  updatedAt: tasksTable.updatedAt,
};

router.get("/tasks/summary", async (_req, res): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().split("T")[0];

  const [summary] = await db
    .select({
      total: sql<number>`cast(count(*) as int)`,
      todo: sql<number>`cast(sum(case when ${tasksTable.status} = 'todo' then 1 else 0 end) as int)`,
      inProgress: sql<number>`cast(sum(case when ${tasksTable.status} = 'in_progress' then 1 else 0 end) as int)`,
      done: sql<number>`cast(sum(case when ${tasksTable.status} = 'done' then 1 else 0 end) as int)`,
      overdue: sql<number>`cast(sum(case when ${tasksTable.dueDate} < ${todayStr} and ${tasksTable.status} != 'done' then 1 else 0 end) as int)`,
      urgent: sql<number>`cast(sum(case when ${tasksTable.priority} = 'urgent' and ${tasksTable.status} != 'done' then 1 else 0 end) as int)`,
      dueToday: sql<number>`cast(sum(case when ${tasksTable.dueDate} = ${todayStr} and ${tasksTable.status} != 'done' then 1 else 0 end) as int)`,
    })
    .from(tasksTable);

  const total = summary?.total ?? 0;
  const done = summary?.done ?? 0;
  const completionRate = total > 0 ? done / total : 0;

  res.json({
    total,
    todo: summary?.todo ?? 0,
    inProgress: summary?.inProgress ?? 0,
    done,
    overdue: summary?.overdue ?? 0,
    urgent: summary?.urgent ?? 0,
    dueToday: summary?.dueToday ?? 0,
    completionRate,
  });
});

router.get("/tasks/recent", async (req, res): Promise<void> => {
  const params = GetRecentTasksQueryParams.safeParse(req.query);
  const limit = params.success ? (params.data.limit ?? 10) : 10;

  const tasks = await db
    .select(taskWithProject)
    .from(tasksTable)
    .leftJoin(projectsTable, eq(tasksTable.projectId, projectsTable.id))
    .orderBy(desc(tasksTable.updatedAt))
    .limit(limit);

  res.json(tasks);
});

router.get("/tasks/overdue", async (_req, res): Promise<void> => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().split("T")[0];

  const tasks = await db
    .select(taskWithProject)
    .from(tasksTable)
    .leftJoin(projectsTable, eq(tasksTable.projectId, projectsTable.id))
    .where(
      and(
        lt(tasksTable.dueDate, todayStr),
        sql`${tasksTable.status} != 'done'`
      )
    )
    .orderBy(tasksTable.dueDate);

  res.json(tasks);
});

router.get("/tasks", async (req, res): Promise<void> => {
  const params = ListTasksQueryParams.safeParse(req.query);

  const conditions = [];

  if (params.success) {
    if (params.data.projectId != null) {
      conditions.push(eq(tasksTable.projectId, params.data.projectId));
    }
    if (params.data.status) {
      conditions.push(eq(tasksTable.status, params.data.status));
    }
    if (params.data.priority) {
      conditions.push(eq(tasksTable.priority, params.data.priority));
    }
  }

  const tasks = await db
    .select(taskWithProject)
    .from(tasksTable)
    .leftJoin(projectsTable, eq(tasksTable.projectId, projectsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(tasksTable.updatedAt));

  res.json(tasks);
});

router.post("/tasks", async (req, res): Promise<void> => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { dueDate: rawDueDate, ...rest } = parsed.data;
  const [task] = await db
    .insert(tasksTable)
    .values({
      ...rest,
      status: parsed.data.status ?? "todo",
      priority: parsed.data.priority ?? "medium",
      tags: parsed.data.tags ?? [],
      ...(rawDueDate != null ? { dueDate: rawDueDate instanceof Date ? rawDueDate.toISOString().split("T")[0] : String(rawDueDate) } : {}),
    })
    .returning();

  let projectName = null;
  let projectColor = null;
  if (task.projectId) {
    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, task.projectId));
    projectName = project?.name ?? null;
    projectColor = project?.color ?? null;
  }

  res.status(201).json({ ...task, projectName, projectColor });
});

router.get("/tasks/:id", async (req, res): Promise<void> => {
  const params = GetTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .select(taskWithProject)
    .from(tasksTable)
    .leftJoin(projectsTable, eq(tasksTable.projectId, projectsTable.id))
    .where(eq(tasksTable.id, params.data.id));

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(task);
});

router.patch("/tasks/:id", async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };

  if (parsed.data.status === "done") {
    updateData.completedAt = new Date();
  } else if (parsed.data.status != null) {
    updateData.completedAt = null;
  }

  const [task] = await db
    .update(tasksTable)
    .set(updateData)
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  let projectName = null;
  let projectColor = null;
  if (task.projectId) {
    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, task.projectId));
    projectName = project?.name ?? null;
    projectColor = project?.color ?? null;
  }

  res.json({ ...task, projectName, projectColor });
});

router.patch("/tasks/:id/toggle-complete", async (req, res): Promise<void> => {
  const params = ToggleTaskCompleteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  const isDone = existing.status === "done";
  const newStatus = isDone ? "todo" : "done";
  const completedAt = isDone ? null : new Date();

  const [task] = await db
    .update(tasksTable)
    .set({ status: newStatus, completedAt, updatedAt: new Date() })
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  let projectName = null;
  let projectColor = null;
  if (task.projectId) {
    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, task.projectId));
    projectName = project?.name ?? null;
    projectColor = project?.color ?? null;
  }

  res.json({ ...task, projectName, projectColor });
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .delete(tasksTable)
    .where(eq(tasksTable.id, params.data.id))
    .returning();

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;

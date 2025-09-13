"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import { aiService } from "@/lib/ai-service"

export interface Task {
  id: string
  title: string
  description?: string
  category: "academic" | "work" | "personal" | "project"
  priority: "low" | "medium" | "high" | "urgent"
  status: "in-progress" | "completed" | "overdue"
  dueDate?: Date
  estimatedTime?: number // in minutes
  actualTime?: number // in minutes
  tags: string[]
  createdAt: Date
  completedAt?: Date
  procrastinationScore?: number // AI-calculated score
  difficultyLevel?: "easy" | "medium" | "hard"
}

interface RawTaskData {
  id: string
  title: string
  description?: string
  category: "academic" | "work" | "personal" | "project"
  priority: "low" | "medium" | "high" | "urgent"
  status: "in-progress" | "completed" | "overdue"
  dueDate?: string
  estimatedTime?: number
  actualTime?: number
  tags: string[]
  createdAt: string
  completedAt?: string
  procrastinationScore?: number
  difficultyLevel?: "easy" | "medium" | "hard"
}

interface TaskContextType {
  tasks: Task[]
  addTask: (task: Omit<Task, "id" | "createdAt">) => void
  updateTask: (id: string, updates: Partial<Task>) => void
  deleteTask: (id: string) => void
  sortTasks: (sortBy: "priority" | "dueDate" | "created" | "title") => void
  sortOrder: "asc" | "desc"
  setSortOrder: (order: "asc" | "desc") => void
  getTasksByCategory: (category: Task["category"]) => Task[]
  getTasksByStatus: (status: Task["status"]) => Task[]
  getOverdueTasks: () => Task[]
  getTasksForToday: () => Task[]
  getTasksForWeek: () => Task[]
}

const TaskContext = createContext<TaskContextType | undefined>(undefined)

function isValidRawTask(data: unknown): data is RawTaskData {
  if (typeof data !== "object" || data === null) return false
  const task = data as Record<string, unknown>

  return (
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    ["academic", "work", "personal", "project"].includes(task.category as string) &&
    ["low", "medium", "high", "urgent"].includes(task.priority as string) &&
    ["in-progress", "completed", "overdue"].includes(task.status as string) &&
    Array.isArray(task.tags) &&
    typeof task.createdAt === "string"
  )
}

function safeParseTasksFromStorage(): Task[] {
  try {
    const savedTasks = localStorage.getItem("studyflow-tasks")
    if (!savedTasks) return []

    const rawData = JSON.parse(savedTasks)
    if (!Array.isArray(rawData)) return []

    const validTasks = rawData.filter(isValidRawTask).map(
      (task: RawTaskData): Task => ({
        ...task,
        createdAt: new Date(task.createdAt),
        dueDate: task.dueDate ? new Date(task.dueDate) : undefined,
        completedAt: task.completedAt ? new Date(task.completedAt) : undefined,
      }),
    )

    return validTasks
  } catch (error) {
    console.error("Failed to parse tasks from localStorage:", error)
    return []
  }
}

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")

  useEffect(() => {
    const parsedTasks = safeParseTasksFromStorage()

    if (parsedTasks.length > 0) {
      setTasks(parsedTasks)
    } else {
      // Initialize with sample data for demo
      const sampleTasks: Task[] = [
        {
          id: "1",
          title: "Complete Database Assignment",
          description: "Design and implement a relational database for the university library system",
          category: "academic",
          priority: "high",
          status: "in-progress",
          dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
          estimatedTime: 180,
          tags: ["database", "sql", "assignment"],
          createdAt: new Date(),
          procrastinationScore: 3,
          difficultyLevel: "hard",
        },
        {
          id: "2",
          title: "Part-time Job Interview Prep",
          description: "Research company and prepare answers for common interview questions",
          category: "work",
          priority: "medium",
          status: "in-progress",
          dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // tomorrow
          estimatedTime: 90,
          tags: ["interview", "preparation", "job"],
          createdAt: new Date(),
          procrastinationScore: 2,
          difficultyLevel: "medium",
        },
        {
          id: "3",
          title: "Group Project Meeting",
          description: "Discuss project timeline and assign tasks to team members",
          category: "project",
          priority: "high",
          status: "in-progress",
          dueDate: new Date(Date.now() + 3 * 60 * 60 * 1000), // 3 hours from now
          estimatedTime: 60,
          tags: ["meeting", "teamwork", "planning"],
          createdAt: new Date(),
          procrastinationScore: 1,
          difficultyLevel: "easy",
        },
      ]
      setTasks(sampleTasks)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem("studyflow-tasks", JSON.stringify(tasks))
    } catch (error) {
      console.error("Failed to save tasks to localStorage:", error)
    }
  }, [tasks])

  useEffect(() => {
    const updateProcrastinationScores = async () => {
      const updatedTasks = tasks.map((task) => ({
        ...task,
        procrastinationScore: aiService.calculateProcrastinationScore(task),
      }))

      const hasChanges = updatedTasks.some(
        (task, index) => task.procrastinationScore !== tasks[index]?.procrastinationScore,
      )

      if (hasChanges) {
        setTasks(updatedTasks)
      }
    }

    if (tasks.length > 0) {
      updateProcrastinationScores()
    }
  }, [tasks.length])

  useEffect(() => {
    const updateTaskStatuses = () => {
      const now = new Date()
      const updatedTasks = tasks.map((task) => {
        if (task.dueDate && task.dueDate < now && task.status === "in-progress") {
          return { ...task, status: "overdue" as const }
        }
        return task
      })

      const hasChanges = updatedTasks.some((task, index) => task.status !== tasks[index]?.status)
      if (hasChanges) {
        setTasks(updatedTasks)
      }
    }

    const interval = setInterval(updateTaskStatuses, 60000)
    updateTaskStatuses()

    return () => clearInterval(interval)
  }, [tasks])

  const addTask = (taskData: Omit<Task, "id" | "createdAt">) => {
    const newTask: Task = {
      ...taskData,
      id: Date.now().toString(),
      createdAt: new Date(),
      status: "in-progress",
    }
    setTasks((prev) => [...prev, newTask])
  }

  const updateTask = (id: string, updates: Partial<Task>) => {
    setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, ...updates } : task)))
  }

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id))
  }

  const sortTasks = (sortBy: "priority" | "dueDate" | "created" | "title") => {
    setTasks((prev) => {
      const sorted = [...prev].sort((a, b) => {
        let comparison = 0

        switch (sortBy) {
          case "priority":
            const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
            comparison = priorityOrder[b.priority] - priorityOrder[a.priority]
            break
          case "dueDate":
            if (a.dueDate && b.dueDate) {
              comparison = a.dueDate.getTime() - b.dueDate.getTime()
            } else if (a.dueDate) {
              comparison = -1
            } else if (b.dueDate) {
              comparison = 1
            }
            break
          case "created":
            comparison = b.createdAt.getTime() - a.createdAt.getTime()
            break
          case "title":
            comparison = a.title.localeCompare(b.title)
            break
        }

        return sortOrder === "asc" ? comparison : -comparison
      })

      return sorted
    })
  }

  const getTasksByCategory = (category: Task["category"]) => {
    return tasks.filter((task) => task.category === category)
  }

  const getTasksByStatus = (status: Task["status"]) => {
    return tasks.filter((task) => task.status === status)
  }

  const getOverdueTasks = () => {
    return tasks.filter((task) => task.status === "overdue")
  }

  const getTasksForToday = () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    return tasks.filter((task) => task.dueDate && task.dueDate >= today && task.dueDate < tomorrow)
  }

  const getTasksForWeek = () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const nextWeek = new Date(today)
    nextWeek.setDate(nextWeek.getDate() + 7)

    return tasks.filter((task) => task.dueDate && task.dueDate >= today && task.dueDate < nextWeek)
  }

  return (
    <TaskContext.Provider
      value={{
        tasks,
        addTask,
        updateTask,
        deleteTask,
        sortTasks,
        sortOrder,
        setSortOrder,
        getTasksByCategory,
        getTasksByStatus,
        getOverdueTasks,
        getTasksForToday,
        getTasksForWeek,
      }}
    >
      {children}
    </TaskContext.Provider>
  )
}

export function useTask() {
  const context = useContext(TaskContext)
  if (context === undefined) {
    throw new Error("useTask must be used within a TaskProvider")
  }
  return context
}

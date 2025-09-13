"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useTask } from "@/contexts/task-context"
import { useMemo } from "react"
import {
  BookOpen,
  Briefcase,
  User,
  FolderOpen,
  Calendar,
  BarChart3,
  Clock,
  AlertTriangle,
  Brain,
  Timer,
} from "lucide-react"

interface SidebarProps {
  currentView: "tasks" | "calendar" | "analytics" | "ai-insights" | "time-management"
  onViewChange: (view: "tasks" | "calendar" | "analytics" | "ai-insights" | "time-management") => void
}

export function Sidebar({ currentView, onViewChange }: SidebarProps) {
  const { tasks, getTasksByCategory, getTasksByStatus, getOverdueTasks, getTasksForToday } = useTask()

  const sidebarData = useMemo(() => {
    const academicTasks = getTasksByCategory("academic")
    const workTasks = getTasksByCategory("work")
    const personalTasks = getTasksByCategory("personal")
    const projectTasks = getTasksByCategory("project")
    const todoTasks = getTasksByStatus("completed")
    const inProgressTasks = getTasksByStatus("in-progress")
    const overdueTasks = getOverdueTasks()
    const todayTasks = getTasksForToday()

    return {
      academicTasks,
      workTasks,
      personalTasks,
      projectTasks,
      todoTasks,
      inProgressTasks,
      overdueTasks,
      todayTasks,
    }
  }, [tasks, getTasksByCategory, getTasksByStatus, getOverdueTasks, getTasksForToday])

  const navigationItems = [
    {
      id: "tasks",
      label: "Tasks",
      icon: FolderOpen,
      count: tasks.length,
    },
    {
      id: "calendar",
      label: "Calendar",
      icon: Calendar,
      count: sidebarData.todayTasks.length,
    },
    {
      id: "analytics",
      label: "Analytics",
      icon: BarChart3,
      count: null,
    },
    {
      id: "ai-insights",
      label: "AI Insights",
      icon: Brain,
      count: null,
    },
    {
      id: "time-management",
      label: "Time Tools",
      icon: Timer,
      count: null,
    },
  ] as const

  const categoryItems = [
    {
      id: "academic",
      label: "Academic",
      icon: BookOpen,
      count: sidebarData.academicTasks.length,
      color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    },
    {
      id: "work",
      label: "Work",
      icon: Briefcase,
      count: sidebarData.workTasks.length,
      color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    },
    {
      id: "personal",
      label: "Personal",
      icon: User,
      count: sidebarData.personalTasks.length,
      color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
    },
    {
      id: "project",
      label: "Projects",
      icon: FolderOpen,
      count: sidebarData.projectTasks.length,
      color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
    },
  ]

  const statusItems = [
    {
      id: "todo",
      label: "To Do",
      count: sidebarData.todoTasks.length,
      color: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
    },
    {
      id: "in-progress",
      label: "In Progress",
      count: sidebarData.inProgressTasks.length,
      color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    },
    {
      id: "overdue",
      label: "Overdue",
      count: sidebarData.overdueTasks.length,
      color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    },
  ]

  return (
    <aside className="w-64 h-screen bg-sidebar border-r border-sidebar-border flex flex-col overflow-hidden">
      {/* Navigation */}
      <div className="p-4 flex-shrink-0">
        <nav className="space-y-2" role="navigation" aria-label="Main navigation">
          {navigationItems.map((item) => (
            <Button
              key={item.id}
              variant={currentView === item.id ? "default" : "ghost"}
              className="w-full justify-start transition-all hover:bg-sidebar-accent"
              onClick={() => onViewChange(item.id as any)}
              aria-current={currentView === item.id ? "page" : undefined}
            >
              <item.icon className="mr-2 h-4 w-4" aria-hidden="true" />
              {item.label}
              {item.count !== null && (
                <Badge variant="secondary" className="ml-auto">
                  {item.count}
                </Badge>
              )}
            </Button>
          ))}
        </nav>
      </div>

      {/* Quick Stats */}
      <div className="px-4 pb-4 flex-shrink-0">
        <div className="bg-primary/10 rounded-lg p-3 space-y-2">
          <div className="flex items-center text-sm">
            <Clock className="mr-2 h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-sidebar-foreground">Today: {sidebarData.todayTasks.length} tasks</span>
          </div>
          {sidebarData.overdueTasks.length > 0 && (
            <div className="flex items-center text-sm">
              <AlertTriangle className="mr-2 h-4 w-4 text-destructive" aria-hidden="true" />
              <span className="text-destructive">{sidebarData.overdueTasks.length} overdue</span>
            </div>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="px-4 pb-4 space-y-6">
          {/* Categories */}
          <div>
            <h3 className="text-sm font-medium text-sidebar-foreground mb-2">Categories</h3>
            <div className="space-y-1">
              {categoryItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-1">
                  <div className="flex items-center">
                    <item.icon className="mr-2 h-4 w-4 text-sidebar-foreground" aria-hidden="true" />
                    <span className="text-sm text-sidebar-foreground">{item.label}</span>
                  </div>
                  <Badge className={item.color}>{item.count}</Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Status Overview */}
          <div>
            <h3 className="text-sm font-medium text-sidebar-foreground mb-2">Status</h3>
            <div className="space-y-1">
              {statusItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-1">
                  <span className="text-sm text-sidebar-foreground">{item.label}</span>
                  <Badge className={item.color}>{item.count}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ScrollArea>
    </aside>
  )
}

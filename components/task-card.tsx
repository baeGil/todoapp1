"use client"

import { useState } from "react"
import { useTask } from "@/contexts/task-context"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { EditTaskDialog } from "@/components/edit-task-dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Clock, Calendar, Tag, MoreVertical, Edit, Trash2, Play, CheckCircle, AlertTriangle } from "lucide-react"
import type { Task } from "@/contexts/task-context"

interface TaskCardProps {
  task: Task
}

export function TaskCard({ task }: TaskCardProps) {
  const { updateTask, deleteTask } = useTask()
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)

  const handleStatusChange = async (checked: boolean) => {
    setIsUpdating(true)
    try {
      if (checked) {
        updateTask(task.id, {
          status: "completed",
          completedAt: new Date(),
        })
      } else {
        updateTask(task.id, {
          status: "in-progress",
          completedAt: undefined,
        })
      }
    } finally {
      setIsUpdating(false)
    }
  }

  const handleStatusUpdate = (status: Task["status"]) => {
    updateTask(task.id, {
      status,
      completedAt: status === "completed" ? new Date() : undefined,
    })
  }

  const getPriorityColor = (priority: Task["priority"]) => {
    switch (priority) {
      case "urgent":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-red-200 dark:border-red-800"
      case "high":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 border-orange-200 dark:border-orange-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-yellow-200 dark:border-yellow-800"
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-green-200 dark:border-green-800"
    }
  }

  const getCategoryColor = (category: Task["category"]) => {
    switch (category) {
      case "academic":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
      case "work":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      case "personal":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
      case "project":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"
    }
  }

  const getStatusIcon = (status: Task["status"]) => {
    switch (status) {
      case "in-progress":
        return <Play className="h-4 w-4" />
      case "completed":
        return <CheckCircle className="h-4 w-4" />
      case "overdue":
        return <AlertTriangle className="h-4 w-4" />
    }
  }

  const isOverdue = task.status === "overdue"
  const isDueToday = task.dueDate && task.dueDate.toDateString() === new Date().toDateString()
  const isDueSoon = task.dueDate && task.dueDate.getTime() - Date.now() < 24 * 60 * 60 * 1000 && !isDueToday

  return (
    <>
      <Card
        className={`transition-all duration-200 hover:shadow-md hover:shadow-primary/5 border-l-4 group ${
          task.status === "completed"
            ? "opacity-75 border-l-green-500"
            : isOverdue
              ? "border-l-red-500"
              : isDueToday
                ? "border-l-orange-500"
                : isDueSoon
                  ? "border-l-yellow-500"
                  : "border-l-primary"
        }`}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1">
              <Checkbox
                checked={task.status === "completed"}
                onCheckedChange={handleStatusChange}
                disabled={isUpdating}
                className="mt-1 transition-all"
              />
              <div className="flex-1 min-w-0">
                <h3
                  className={`font-medium text-card-foreground transition-all ${
                    task.status === "completed" ? "line-through text-muted-foreground" : ""
                  }`}
                >
                  {task.title}
                </h3>
                {task.description && (
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{task.description}</p>
                )}
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <MoreVertical className="h-4 w-4" />
                  <span className="sr-only">Open task menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
                {task.status === "in-progress" && (
                  <DropdownMenuItem onClick={() => handleStatusUpdate("completed")}>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Complete
                  </DropdownMenuItem>
                )}
                {task.status === "overdue" && (
                  <DropdownMenuItem onClick={() => handleStatusUpdate("in-progress")}>
                    <Play className="mr-2 h-4 w-4" />
                    Resume
                  </DropdownMenuItem>
                )}
                {task.status === "completed" && (
                  <DropdownMenuItem onClick={() => handleStatusUpdate("in-progress")}>
                    <Play className="mr-2 h-4 w-4" />
                    Reopen
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => deleteTask(task.id)} className="text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge className={getCategoryColor(task.category)}>{task.category}</Badge>
            <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
            <div className="flex items-center text-muted-foreground">
              {getStatusIcon(task.status)}
              <span className="ml-1 text-xs capitalize">{task.status.replace("-", " ")}</span>
            </div>
          </div>

          {task.dueDate && (
            <div
              className={`flex items-center text-sm mb-2 ${
                isOverdue
                  ? "text-destructive"
                  : isDueToday
                    ? "text-orange-600"
                    : isDueSoon
                      ? "text-yellow-600"
                      : "text-muted-foreground"
              }`}
            >
              {isOverdue && <AlertTriangle className="mr-1 h-4 w-4" />}
              <Calendar className="mr-1 h-4 w-4" />
              <span>
                Due {task.dueDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                {isDueToday && " (Today)"}
                {isOverdue && " (Overdue)"}
                {isDueSoon && " (Soon)"}
              </span>
            </div>
          )}

          {task.estimatedTime && (
            <div className="flex items-center text-sm text-muted-foreground mb-2">
              <Clock className="mr-1 h-4 w-4" />
              <span>
                Estimated: {Math.floor(task.estimatedTime / 60)}h {task.estimatedTime % 60}m
                {task.actualTime && (
                  <span className="ml-2">
                    | Actual: {Math.floor(task.actualTime / 60)}h {task.actualTime % 60}m
                  </span>
                )}
              </span>
            </div>
          )}

          {task.tags.length > 0 && (
            <div className="flex items-center flex-wrap gap-1">
              <Tag className="h-3 w-3 text-muted-foreground" />
              {task.tags.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <EditTaskDialog task={task} open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen} />
    </>
  )
}

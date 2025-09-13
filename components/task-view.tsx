"use client"

import type React from "react"

import { useState, useMemo, useCallback, Suspense, lazy } from "react"
import { useTask } from "@/contexts/task-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { TaskFilters } from "@/components/task-filters"
import { EmptyState } from "@/components/ui/empty-state"
import { TaskSkeleton } from "@/components/task-skeleton"
import { Plus, Search, FolderOpen, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { Task } from "@/contexts/task-context"

const TaskCard = lazy(() => import("@/components/task-card").then((mod) => ({ default: mod.TaskCard })))
const AddTaskDialog = lazy(() => import("@/components/add-task-dialog").then((mod) => ({ default: mod.AddTaskDialog })))

function VirtualizedTaskList({ tasks }: { tasks: Task[] }) {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: Math.min(20, tasks.length) })

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const scrollTop = e.currentTarget.scrollTop
      const itemHeight = 120 // Approximate height of each task card
      const containerHeight = e.currentTarget.clientHeight

      const start = Math.floor(scrollTop / itemHeight)
      const end = Math.min(start + Math.ceil(containerHeight / itemHeight) + 5, tasks.length)

      setVisibleRange({ start, end })
    },
    [tasks.length],
  )

  const visibleTasks = tasks.slice(visibleRange.start, visibleRange.end)
  const totalHeight = tasks.length * 120
  const offsetY = visibleRange.start * 120

  return (
    <div className="relative" style={{ height: totalHeight }} onScroll={handleScroll}>
      <div className="space-y-4" style={{ transform: `translateY(${offsetY}px)` }}>
        <Suspense fallback={<TaskSkeleton />}>
          {visibleTasks.map((task, index) => (
            <div
              key={task.id}
              className="animate-in fade-in-0 slide-in-from-bottom-2"
              style={{ animationDelay: `${index * 20}ms` }}
            >
              <TaskCard task={task} />
            </div>
          ))}
        </Suspense>
      </div>
    </div>
  )
}

export function TaskView() {
  const { tasks, sortTasks, sortOrder, setSortOrder } = useTask()
  const [searchQuery, setSearchQuery] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [filters, setFilters] = useState({
    category: "all" as Task["category"] | "all",
    status: "all" as Task["status"] | "all",
    priority: "all" as Task["priority"] | "all",
  })

  const filteredAndSortedTasks = useMemo(() => {
    const filteredTasks = tasks.filter((task) => {
      const matchesSearch =
        searchQuery === "" ||
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()))

      const matchesCategory = filters.category === "all" || task.category === filters.category
      const matchesStatus = filters.status === "all" || task.status === filters.status
      const matchesPriority = filters.priority === "all" || task.priority === filters.priority

      return matchesSearch && matchesCategory && matchesStatus && matchesPriority
    })

    return filteredTasks.sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority]

      if (priorityDiff !== 0) return priorityDiff

      if (a.dueDate && b.dueDate) {
        return sortOrder === "asc"
          ? a.dueDate.getTime() - b.dueDate.getTime()
          : b.dueDate.getTime() - a.dueDate.getTime()
      }
      if (a.dueDate) return -1
      if (b.dueDate) return 1

      return 0
    })
  }, [tasks, searchQuery, filters, sortOrder])

  const hasActiveFilters = filters.category !== "all" || filters.status !== "all" || filters.priority !== "all"

  const clearFilters = useCallback(() => {
    setSearchQuery("")
    setFilters({ category: "all", status: "all", priority: "all" })
  }, [])

  const handleSort = (sortBy: "priority" | "dueDate" | "created" | "title") => {
    sortTasks(sortBy)
  }

  const toggleSortOrder = () => {
    setSortOrder(sortOrder === "asc" ? "desc" : "asc")
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 md:p-6 border-b border-border bg-card/50 backdrop-blur-sm flex-shrink-0">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-4">
          <div>
            <h2 className="text-xl font-semibold text-foreground">My Tasks</h2>
            <p className="text-sm text-muted-foreground">
              {filteredAndSortedTasks.length} of {tasks.length} tasks
              {hasActiveFilters && " (filtered)"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <ArrowUpDown className="mr-2 h-4 w-4" />
                  Sort
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleSort("priority")}>By Priority</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleSort("dueDate")}>By Due Date</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleSort("created")}>By Created Date</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleSort("title")}>By Title</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="outline" size="sm" onClick={toggleSortOrder}>
              {sortOrder === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
            </Button>

            <Button
              onClick={() => setIsAddDialogOpen(true)}
              className="bg-primary hover:bg-primary/90 shadow-sm transition-all hover:shadow-md"
            >
              <Plus className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Add Task</span>
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tasks, descriptions, or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 transition-all focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Filters */}
        <TaskFilters filters={filters} onFiltersChange={setFilters} />
      </div>

      <div className="flex-1 min-h-0">
        {isLoading ? (
          <div className="p-4 md:p-6 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <TaskSkeleton key={i} />
            ))}
          </div>
        ) : filteredAndSortedTasks.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="h-12 w-12" />}
            title={
              searchQuery || hasActiveFilters
                ? "No tasks match your filters"
                : tasks.length === 0
                  ? "No tasks yet"
                  : "No tasks found"
            }
            description={
              searchQuery || hasActiveFilters
                ? "Try adjusting your search or filter criteria to find what you're looking for."
                : "Create your first task to get started with StudyFlow and boost your productivity."
            }
            action={{
              label: searchQuery || hasActiveFilters ? "Clear filters" : "Create your first task",
              onClick: () => {
                if (searchQuery || hasActiveFilters) {
                  clearFilters()
                } else {
                  setIsAddDialogOpen(true)
                }
              },
            }}
          />
        ) : (
          <ScrollArea className="h-full">
            <div className="p-4 md:p-6">
              {filteredAndSortedTasks.length > 50 ? (
                <VirtualizedTaskList tasks={filteredAndSortedTasks} />
              ) : (
                <div className="space-y-4">
                  <Suspense fallback={<TaskSkeleton />}>
                    {filteredAndSortedTasks.map((task, index) => (
                      <div
                        key={task.id}
                        className="animate-in fade-in-0 slide-in-from-bottom-2"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <TaskCard task={task} />
                      </div>
                    ))}
                  </Suspense>
                </div>
              )}
            </div>
          </ScrollArea>
        )}
      </div>

      <Suspense fallback={null}>
        <AddTaskDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} />
      </Suspense>
    </div>
  )
}

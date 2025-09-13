"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import type { Task } from "@/contexts/task-context"

interface TaskFiltersProps {
  filters: {
    category: Task["category"] | "all"
    status: Task["status"] | "all"
    priority: Task["priority"] | "all"
  }
  onFiltersChange: (filters: TaskFiltersProps["filters"]) => void
}

function isValidCategoryFilter(value: string): value is Task["category"] | "all" {
  return ["all", "academic", "work", "personal", "project"].includes(value)
}

function isValidStatusFilter(value: string): value is Task["status"] | "all" {
  return ["all", "todo", "in-progress", "completed"].includes(value)
}

function isValidPriorityFilter(value: string): value is Task["priority"] | "all" {
  return ["all", "urgent", "high", "medium", "low"].includes(value)
}

export function TaskFilters({ filters, onFiltersChange }: TaskFiltersProps) {
  const hasActiveFilters = filters.category !== "all" || filters.status !== "all" || filters.priority !== "all"

  const clearFilters = () => {
    onFiltersChange({
      category: "all",
      status: "all",
      priority: "all",
    })
  }

  const handleCategoryChange = (value: string) => {
    if (isValidCategoryFilter(value)) {
      onFiltersChange({ ...filters, category: value })
    }
  }

  const handleStatusChange = (value: string) => {
    if (isValidStatusFilter(value)) {
      onFiltersChange({ ...filters, status: value })
    }
  }

  const handlePriorityChange = (value: string) => {
    if (isValidPriorityFilter(value)) {
      onFiltersChange({ ...filters, priority: value })
    }
  }

  return (
    <div className="flex items-center gap-4 flex-wrap">
      <Select value={filters.category} onValueChange={handleCategoryChange}>
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Categories</SelectItem>
          <SelectItem value="academic">Academic</SelectItem>
          <SelectItem value="work">Work</SelectItem>
          <SelectItem value="personal">Personal</SelectItem>
          <SelectItem value="project">Projects</SelectItem>
        </SelectContent>
      </Select>

      <Select value={filters.status} onValueChange={handleStatusChange}>
        <SelectTrigger className="w-[130px]">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Status</SelectItem>
          <SelectItem value="todo">To Do</SelectItem>
          <SelectItem value="in-progress">In Progress</SelectItem>
          <SelectItem value="completed">Completed</SelectItem>
        </SelectContent>
      </Select>

      <Select value={filters.priority} onValueChange={handlePriorityChange}>
        <SelectTrigger className="w-[120px]">
          <SelectValue placeholder="Priority" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Priority</SelectItem>
          <SelectItem value="urgent">Urgent</SelectItem>
          <SelectItem value="high">High</SelectItem>
          <SelectItem value="medium">Medium</SelectItem>
          <SelectItem value="low">Low</SelectItem>
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button variant="outline" size="sm" onClick={clearFilters}>
          <X className="mr-1 h-3 w-3" />
          Clear
        </Button>
      )}
    </div>
  )
}

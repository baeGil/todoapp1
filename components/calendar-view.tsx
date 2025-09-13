"use client"

import { useState, useMemo, useCallback, useRef, useEffect } from "react"
import { useTask } from "@/contexts/task-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ChevronLeft, ChevronRight, Calendar, Clock, AlertTriangle } from "lucide-react"
import { getVietnamTime, formatVietnamTime, isToday as isVietnamToday } from "@/lib/timezone-utils"

export function CalendarView() {
  const { tasks } = useTask()
  const [currentDate, setCurrentDate] = useState(getVietnamTime())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [visibleCells, setVisibleCells] = useState(new Set<number>())
  const calendarRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const cellIndex = Number.parseInt(entry.target.getAttribute("data-cell-index") || "0")
            setVisibleCells((prev) => new Set([...prev, cellIndex]))
          }
        })
      },
      { threshold: 0.1 },
    )

    if (calendarRef.current) {
      const cells = calendarRef.current.querySelectorAll("[data-cell-index]")
      cells.forEach((cell) => observer.observe(cell))
    }

    return () => observer.disconnect()
  }, [currentDate])

  const calendarData = useMemo(() => {
    const vietnamDate = getVietnamTime(currentDate)
    const firstDayOfMonth = new Date(vietnamDate.getFullYear(), vietnamDate.getMonth(), 1)
    const lastDayOfMonth = new Date(vietnamDate.getFullYear(), vietnamDate.getMonth() + 1, 0)
    const firstDayOfWeek = firstDayOfMonth.getDay()
    const daysInMonth = lastDayOfMonth.getDate()

    const calendarDays = []

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfWeek; i++) {
      calendarDays.push(null)
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      calendarDays.push(new Date(vietnamDate.getFullYear(), vietnamDate.getMonth(), day))
    }

    return { calendarDays, firstDayOfMonth, lastDayOfMonth }
  }, [currentDate])

  const sidebarData = useMemo(() => {
    const today = getVietnamTime()
    today.setHours(0, 0, 0, 0)

    const targetDate = selectedDate || today

    const upcomingTasks = tasks
      .filter((task) => task.dueDate && task.dueDate >= today && task.status !== "completed")
      .sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime())

    const overdueTasks = tasks.filter((task) => task.status === "overdue")

    const todayTasks = tasks.filter((task) => {
      if (!task.dueDate) return false
      const taskDate = getVietnamTime(task.dueDate)
      return (
        taskDate.getDate() === targetDate.getDate() &&
        taskDate.getMonth() === targetDate.getMonth() &&
        taskDate.getFullYear() === targetDate.getFullYear()
      )
    })

    return { upcomingTasks, overdueTasks, todayTasks, targetDate }
  }, [tasks, selectedDate])

  const navigateMonth = useCallback((direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const newDate = getVietnamTime(prev)
      if (direction === "prev") {
        newDate.setMonth(newDate.getMonth() - 1)
      } else {
        newDate.setMonth(newDate.getMonth() + 1)
      }
      return newDate
    })
    setVisibleCells(new Set())
  }, [])

  const getTasksForDate = useCallback(
    (date: Date) => {
      return tasks.filter((task) => {
        if (!task.dueDate) return false
        const taskDate = getVietnamTime(task.dueDate)
        const targetDate = getVietnamTime(date)
        return (
          taskDate.getDate() === targetDate.getDate() &&
          taskDate.getMonth() === targetDate.getMonth() &&
          taskDate.getFullYear() === targetDate.getFullYear()
        )
      })
    },
    [tasks],
  )

  const isToday = useCallback((date: Date) => {
    return isVietnamToday(date)
  }, [])

  const handleDateClick = useCallback((date: Date) => {
    setSelectedDate(date)
  }, [])

  const goToToday = useCallback(() => {
    const today = getVietnamTime()
    setCurrentDate(today)
    setSelectedDate(null)
  }, [])

  const monthNames = [
    "Tháng 1",
    "Tháng 2",
    "Tháng 3",
    "Tháng 4",
    "Tháng 5",
    "Tháng 6",
    "Tháng 7",
    "Tháng 8",
    "Tháng 9",
    "Tháng 10",
    "Tháng 11",
    "Tháng 12",
  ]

  const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"]

  const TaskList = ({
    tasks,
    title,
    icon: Icon,
    maxHeight = "300px",
  }: {
    tasks: any[]
    title: string
    icon: any
    maxHeight?: string
  }) => (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center">
          <Icon className="mr-2 h-5 w-5" />
          {title}
          {selectedDate && title === "Công việc hôm nay" && (
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              ({formatVietnamTime(selectedDate, { month: "short", day: "numeric" })})
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-[300px]" style={{ maxHeight }}>
          <div className="space-y-2 pr-2">
            {tasks.map((task, index) => (
              <div
                key={task.id}
                className="flex items-center justify-between py-2 border-b border-border last:border-0 animate-in fade-in-0 duration-300"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-card-foreground truncate">{task.title}</p>
                  <div className="flex items-center mt-1 gap-2">
                    <Badge variant={task.status === "overdue" ? "destructive" : "secondary"}>
                      {task.status.replace("-", " ")}
                    </Badge>
                    {task.dueDate && (
                      <span className="text-xs text-muted-foreground">
                        Hạn {formatVietnamTime(task.dueDate, { month: "short", day: "numeric" })}
                      </span>
                    )}
                    {task.priority && (
                      <Badge
                        variant={
                          task.priority === "urgent"
                            ? "destructive"
                            : task.priority === "high"
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {task.priority}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {tasks.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {selectedDate
                  ? `Không có công việc ngày ${formatVietnamTime(selectedDate, { month: "short", day: "numeric" })}`
                  : `Không có ${title.toLowerCase()}`}
              </p>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )

  return (
    <div className="flex flex-col lg:flex-row h-full">
      {/* Calendar */}
      <div className="flex-1 p-4 lg:p-6">
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-4">
            <h2 className="text-xl lg:text-2xl font-bold text-foreground">
              {monthNames[getVietnamTime(currentDate).getMonth()]} {getVietnamTime(currentDate).getFullYear()}
            </h2>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={() => navigateMonth("prev")}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={goToToday}>
                Hôm nay
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigateMonth("next")}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* {selectedDate && (
            <div className="mb-4 p-3 bg-primary/10 rounded-lg border border-primary/20">
              <p className="text-sm text-primary font-medium">
                Đang xem:{" "}
                {formatVietnamTime(selectedDate, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-2 h-auto p-1 text-xs"
                  onClick={() => setSelectedDate(null)}
                >
                  Xóa lựa chọn
                </Button>
              </p>
            </div>
          )} */}

          {/* Calendar Grid */}
          <div className="bg-card rounded-lg border border-border overflow-hidden">
            {/* Day headers */}
            <div className="grid grid-cols-7 bg-muted">
              {dayNames.map((day) => (
                <div key={day} className="p-2 lg:p-3 text-center text-sm font-medium text-muted-foreground">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7" ref={calendarRef}>
              {calendarData.calendarDays.map((date, index) => {
                const tasksForDate = date ? getTasksForDate(date) : []
                const hasOverdue = tasksForDate.some((task) => task.status === "overdue")
                const hasCompleted = tasksForDate.some((task) => task.status === "completed")
                const hasInProgress = tasksForDate.some((task) => task.status === "in-progress")
                const isSelected =
                  selectedDate &&
                  date &&
                  date.getDate() === selectedDate.getDate() &&
                  date.getMonth() === selectedDate.getMonth() &&
                  date.getFullYear() === selectedDate.getFullYear()

                return (
                  <div
                    key={index}
                    data-cell-index={index}
                    className={`min-h-[80px] lg:min-h-[120px] p-2 border-r border-b border-border transition-all duration-200 ${
                      date && isToday(date)
                        ? "bg-primary/10"
                        : isSelected
                          ? "bg-accent/50 ring-2 ring-primary/30"
                          : "bg-card hover:bg-accent/20"
                    } ${date ? "cursor-pointer" : ""}`}
                    onClick={() => date && handleDateClick(date)}
                  >
                    {date && visibleCells.has(index) && (
                      <div className="animate-in fade-in-0 duration-300">
                        <div
                          className={`text-sm font-medium mb-2 ${
                            isToday(date) ? "text-primary font-bold" : "text-card-foreground"
                          }`}
                        >
                          {date.getDate()}
                        </div>
                        {tasksForDate.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {hasOverdue && <div className="w-2 h-2 rounded-full bg-red-500" title="Quá hạn" />}
                            {hasInProgress && (
                              <div className="w-2 h-2 rounded-full bg-blue-500" title="Đang thực hiện" />
                            )}
                            {hasCompleted && <div className="w-2 h-2 rounded-full bg-green-500" title="Hoàn thành" />}
                            {tasksForDate.length > 3 && (
                              <div className="text-xs text-muted-foreground">+{tasksForDate.length - 3}</div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                    {date && !visibleCells.has(index) && (
                      <div className="animate-pulse">
                        <div className="h-4 w-6 bg-muted rounded mb-2"></div>
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-muted rounded-full"></div>
                          <div className="w-2 h-2 bg-muted rounded-full"></div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-80 p-4 lg:p-6 border-t lg:border-t-0 lg:border-l border-border bg-muted/30">
        <ScrollArea className="h-[500px] lg:h-[calc(100vh-8rem)]">
          <div className="space-y-6">
            <TaskList
              tasks={sidebarData.todayTasks}
              title={selectedDate ? "Công việc ngày được chọn" : "Công việc hôm nay"}
              icon={Calendar}
              maxHeight="200px"
            />

            {sidebarData.overdueTasks.length > 0 && (
              <TaskList tasks={sidebarData.overdueTasks} title="Quá hạn" icon={AlertTriangle} maxHeight="200px" />
            )}

            <TaskList tasks={sidebarData.upcomingTasks} title="Sắp tới" icon={Clock} maxHeight="400px" />
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

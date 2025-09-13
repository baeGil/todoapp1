"use client"

import { useState, useEffect } from "react"
import { useTask } from "@/contexts/task-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { AlertTriangle, Calendar, Clock, CheckCircle, Bell, BellOff } from "lucide-react"
import { getVietnamTime, formatVietnamTime } from "@/lib/timezone-utils"

interface DeadlineAlert {
  id: string
  taskId: string
  type: "overdue" | "due-today" | "due-soon" | "reminder"
  message: string
  priority: "high" | "medium" | "low"
  dismissed: boolean
}

export function DeadlineManager() {
  const { tasks, updateTask } = useTask()
  const [alerts, setAlerts] = useState<DeadlineAlert[]>([])
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)

  useEffect(() => {
    // Check notification permission
    if ("Notification" in window) {
      setNotificationsEnabled(Notification.permission === "granted")
    }

    generateDeadlineAlerts()

    // Set up periodic checks for deadline alerts
    const interval = setInterval(generateDeadlineAlerts, 60000) // Check every minute

    return () => clearInterval(interval)
  }, [tasks])

  const generateDeadlineAlerts = () => {
    const now = getVietnamTime()
    const today = getVietnamTime()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextWeek = new Date(today)
    nextWeek.setDate(nextWeek.getDate() + 7)

    const newAlerts: DeadlineAlert[] = []

    tasks.forEach((task) => {
      if (!task.dueDate || task.status === "completed") return

      const dueDate = getVietnamTime(task.dueDate)
      const dueDateOnly = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate())

      // Overdue tasks
      if (dueDate < now) {
        const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))
        newAlerts.push({
          id: `overdue-${task.id}`,
          taskId: task.id,
          type: "overdue",
          message: `"${task.title}" đã quá hạn ${daysOverdue} ngày`,
          priority: "high",
          dismissed: false,
        })
      }
      // Due today
      else if (dueDateOnly.getTime() === today.getTime()) {
        newAlerts.push({
          id: `due-today-${task.id}`,
          taskId: task.id,
          type: "due-today",
          message: `"${task.title}" hết hạn hôm nay`,
          priority: "high",
          dismissed: false,
        })
      }
      // Due tomorrow
      else if (dueDateOnly.getTime() === tomorrow.getTime()) {
        newAlerts.push({
          id: `due-soon-${task.id}`,
          taskId: task.id,
          type: "due-soon",
          message: `"${task.title}" hết hạn ngày mai`,
          priority: "medium",
          dismissed: false,
        })
      }
      // Due within a week
      else if (dueDate <= nextWeek) {
        const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        newAlerts.push({
          id: `due-soon-${task.id}`,
          taskId: task.id,
          type: "due-soon",
          message: `"${task.title}" hết hạn trong ${daysUntilDue} ngày`,
          priority: "low",
          dismissed: false,
        })
      }
    })

    // Send browser notifications for new high-priority alerts
    if (notificationsEnabled) {
      newAlerts
        .filter((alert) => alert.priority === "high" && !alerts.some((existing) => existing.id === alert.id))
        .forEach((alert) => {
          new Notification("StudyFlow - Nhắc nhở deadline", {
            body: alert.message,
            icon: "/favicon.ico",
          })
        })
    }

    setAlerts(newAlerts)
  }

  const requestNotificationPermission = async () => {
    if ("Notification" in window) {
      const permission = await Notification.requestPermission()
      setNotificationsEnabled(permission === "granted")
    }
  }

  const dismissAlert = (alertId: string) => {
    setAlerts((prev) => prev.map((alert) => (alert.id === alertId ? { ...alert, dismissed: true } : alert)))
  }

  const getAlertColor = (priority: "high" | "medium" | "low") => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-red-200 dark:border-red-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-yellow-200 dark:border-yellow-800"
      case "low":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-200 dark:border-blue-800"
    }
  }

  const getAlertIcon = (type: DeadlineAlert["type"]) => {
    switch (type) {
      case "overdue":
        return <AlertTriangle className="h-4 w-4" />
      case "due-today":
        return <Clock className="h-4 w-4" />
      case "due-soon":
        return <Calendar className="h-4 w-4" />
      default:
        return <Bell className="h-4 w-4" />
    }
  }

  const activeAlerts = alerts.filter((alert) => !alert.dismissed)
  const overdueTasks = tasks.filter(
    (task) => task.dueDate && getVietnamTime(task.dueDate) < getVietnamTime() && task.status !== "completed",
  )
  const dueTodayTasks = tasks.filter((task) => {
    if (!task.dueDate || task.status === "completed") return false
    const today = getVietnamTime()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const taskDueDate = getVietnamTime(task.dueDate)
    return taskDueDate >= today && taskDueDate < tomorrow
  })

  const upcomingTasks = tasks
    .filter((task) => {
      if (!task.dueDate || task.status === "completed") return false
      const now = getVietnamTime()
      const nextWeek = new Date(now)
      nextWeek.setDate(nextWeek.getDate() + 7)
      const taskDueDate = getVietnamTime(task.dueDate)
      return taskDueDate > now && taskDueDate <= nextWeek
    })
    .sort((a, b) => getVietnamTime(a.dueDate!).getTime() - getVietnamTime(b.dueDate!).getTime())

  return (
    <div className="space-y-6">
      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <Bell className="mr-2 h-5 w-5" />
              Thông báo deadline
            </div>
            <Button variant="outline" size="sm" onClick={requestNotificationPermission} disabled={notificationsEnabled}>
              {notificationsEnabled ? (
                <>
                  <Bell className="mr-2 h-4 w-4" />
                  Đã bật
                </>
              ) : (
                <>
                  <BellOff className="mr-2 h-4 w-4" />
                  Bật thông báo
                </>
              )}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {notificationsEnabled
              ? "Bạn sẽ nhận được thông báo trình duyệt cho các deadline quan trọng."
              : "Bật thông báo để nhận cảnh báo về các deadline sắp tới."}
          </p>
        </CardContent>
      </Card>

      {/* Active Alerts */}
      {activeAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5 text-destructive" />
              Cảnh báo ({activeAlerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto scroll-panel">
              {activeAlerts.map((alert) => (
                <div key={alert.id} className={`p-3 rounded-lg border ${getAlertColor(alert.priority)}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start">
                      {getAlertIcon(alert.type)}
                      <div className="ml-2">
                        <p className="text-sm font-medium">{alert.message}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline">
                            {alert.type.replace("-", " ")}
                          </Badge>
                          <Badge variant="outline">
                            {alert.priority === "high" ? "cao" : alert.priority === "medium" ? "trung bình" : "thấp"}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => dismissAlert(alert.id)}>
                      ×
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Deadline Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center text-destructive">
              <AlertTriangle className="mr-2 h-5 w-5" />
              Quá hạn
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive mb-2">{overdueTasks.length}</div>
            {overdueTasks.slice(0, 3).map((task) => (
              <div key={task.id} className="text-sm text-muted-foreground mb-1 truncate">
                {task.title}
              </div>
            ))}
            {overdueTasks.length > 3 && (
              <div className="text-xs text-muted-foreground">+{overdueTasks.length - 3} khác</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center text-orange-600">
              <Clock className="mr-2 h-5 w-5" />
              Hôm nay
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600 mb-2">{dueTodayTasks.length}</div>
            {dueTodayTasks.slice(0, 3).map((task) => (
              <div key={task.id} className="text-sm text-muted-foreground mb-1 truncate">
                {task.title}
              </div>
            ))}
            {dueTodayTasks.length > 3 && (
              <div className="text-xs text-muted-foreground">+{dueTodayTasks.length - 3} khác</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center text-blue-600">
              <Calendar className="mr-2 h-5 w-5" />
              Tuần này
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600 mb-2">{upcomingTasks.length}</div>
            {upcomingTasks.slice(0, 3).map((task) => (
              <div key={task.id} className="text-sm text-muted-foreground mb-1 truncate">
                {task.title}
              </div>
            ))}
            {upcomingTasks.length > 3 && (
              <div className="text-xs text-muted-foreground">+{upcomingTasks.length - 3} khác</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Deadlines Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="mr-2 h-5 w-5" />
            Deadline sắp tới
          </CardTitle>
        </CardHeader>
        <CardContent>
          {upcomingTasks.length > 0 ? (
            <div className="space-y-3">
              {upcomingTasks.slice(0, 8).map((task) => {
                const daysUntilDue = Math.ceil(
                  (getVietnamTime(task.dueDate!).getTime() - getVietnamTime().getTime()) / (1000 * 60 * 60 * 24),
                )
                const progress = task.estimatedTime
                  ? Math.min(((task.actualTime || 0) / task.estimatedTime) * 100, 100)
                  : task.status === "in-progress"
                    ? 50
                    : 0

                return (
                  <div key={task.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium text-card-foreground truncate">{task.title}</p>
                        <Badge
                          variant="outline"
                          className={
                            daysUntilDue <= 1
                              ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                              : daysUntilDue <= 3
                                ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          }
                        >
                          {daysUntilDue === 0 ? "Hôm nay" : daysUntilDue === 1 ? "Ngày mai" : `${daysUntilDue} ngày`}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-muted-foreground">
                          Hạn:{" "}
                          {formatVietnamTime(task.dueDate!, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        <Badge variant="outline">
                          {task.priority}
                        </Badge>
                      </div>
                      {task.estimatedTime && (
                        <div className="mt-2">
                          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                            <span>Tiến độ</span>
                            <span>{Math.round(progress)}%</span>
                          </div>
                          <Progress value={progress} className="h-1" />
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-6">
              <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Không có deadline nào tuần này</p>
              <p className="text-xs text-muted-foreground">Bạn đã hoàn thành tất cả!</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

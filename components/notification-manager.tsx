"use client"

import { useState, useEffect } from "react"
import { useTask } from "@/contexts/task-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Bell, BellOff, Clock, AlertTriangle, CheckCircle } from "lucide-react"

interface NotificationSettings {
  enabled: boolean
  dueTodayReminders: boolean
  overdueAlerts: boolean
  completionCelebrations: boolean
  reminderTime: string // HH:MM format
}

export function NotificationManager() {
  const { tasks } = useTask()
  const [settings, setSettings] = useState<NotificationSettings>({
    enabled: false,
    dueTodayReminders: true,
    overdueAlerts: true,
    completionCelebrations: true,
    reminderTime: "09:00",
  })

  useEffect(() => {
    // Load settings from localStorage
    const savedSettings = localStorage.getItem("studyflow-notifications")
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings))
      } catch (error) {
        console.error("Failed to parse notification settings:", error)
      }
    }

    // Check notification permission
    if ("Notification" in window) {
      setSettings((prev) => ({
        ...prev,
        enabled: Notification.permission === "granted",
      }))
    }
  }, [])

  useEffect(() => {
    // Save settings to localStorage
    localStorage.setItem("studyflow-notifications", JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    if (!settings.enabled) return

    const checkNotifications = () => {
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

      // Due today reminders
      if (settings.dueTodayReminders) {
        const dueTodayTasks = tasks.filter((task) => {
          if (!task.dueDate || task.status === "completed") return false
          const dueDate = new Date(task.dueDate)
          const dueDateOnly = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate())
          return dueDateOnly.getTime() === today.getTime()
        })

        dueTodayTasks.forEach((task) => {
          new Notification("Task Due Today", {
            body: `"${task.title}" is due today`,
            icon: "/favicon.ico",
            tag: `due-today-${task.id}`,
          })
        })
      }

      // Overdue alerts
      if (settings.overdueAlerts) {
        const overdueTasks = tasks.filter((task) => task.status === "overdue" && task.dueDate && task.dueDate < now)

        overdueTasks.forEach((task) => {
          const daysOverdue = Math.floor((now.getTime() - task.dueDate!.getTime()) / (1000 * 60 * 60 * 24))
          new Notification("Overdue Task", {
            body: `"${task.title}" is ${daysOverdue} day${daysOverdue > 1 ? "s" : ""} overdue`,
            icon: "/favicon.ico",
            tag: `overdue-${task.id}`,
          })
        })
      }
    }

    // Set up daily reminder at specified time
    const scheduleReminder = () => {
      const [hours, minutes] = settings.reminderTime.split(":").map(Number)
      const reminderTime = new Date()
      reminderTime.setHours(hours, minutes, 0, 0)

      if (reminderTime <= new Date()) {
        reminderTime.setDate(reminderTime.getDate() + 1)
      }

      const timeUntilReminder = reminderTime.getTime() - Date.now()

      setTimeout(() => {
        checkNotifications()
        scheduleReminder() // Schedule next day
      }, timeUntilReminder)
    }

    scheduleReminder()

    // Also check every hour for overdue tasks
    const hourlyCheck = setInterval(
      () => {
        if (settings.overdueAlerts) {
          checkNotifications()
        }
      },
      60 * 60 * 1000,
    )

    return () => clearInterval(hourlyCheck)
  }, [tasks, settings])

  const requestNotificationPermission = async () => {
    if ("Notification" in window) {
      const permission = await Notification.requestPermission()
      setSettings((prev) => ({
        ...prev,
        enabled: permission === "granted",
      }))
    }
  }

  const testNotification = () => {
    if (settings.enabled) {
      new Notification("StudyFlow Test", {
        body: "Notifications are working correctly!",
        icon: "/favicon.ico",
      })
    }
  }

  const updateSetting = (key: keyof NotificationSettings, value: boolean | string) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <Bell className="mr-2 h-5 w-5" />
            Notification Settings
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={settings.enabled ? testNotification : requestNotificationPermission}
          >
            {settings.enabled ? (
              <>
                <Bell className="mr-2 h-4 w-4" />
                Test
              </>
            ) : (
              <>
                <BellOff className="mr-2 h-4 w-4" />
                Enable
              </>
            )}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">Browser Notifications</p>
            <p className="text-sm text-muted-foreground">
              {settings.enabled
                ? "Receive notifications for important deadlines and reminders"
                : "Enable browser notifications to get alerts"}
            </p>
          </div>
          <Switch
            checked={settings.enabled}
            onCheckedChange={() => requestNotificationPermission()}
            disabled={!("Notification" in window)}
          />
        </div>

        {settings.enabled && (
          <>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <Clock className="mr-2 h-4 w-4 text-blue-500" />
                  <div>
                    <p className="font-medium">Due Today Reminders</p>
                    <p className="text-sm text-muted-foreground">Get notified about tasks due today</p>
                  </div>
                </div>
                <Switch
                  checked={settings.dueTodayReminders}
                  onCheckedChange={(checked) => updateSetting("dueTodayReminders", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <AlertTriangle className="mr-2 h-4 w-4 text-red-500" />
                  <div>
                    <p className="font-medium">Overdue Alerts</p>
                    <p className="text-sm text-muted-foreground">Get alerts for overdue tasks</p>
                  </div>
                </div>
                <Switch
                  checked={settings.overdueAlerts}
                  onCheckedChange={(checked) => updateSetting("overdueAlerts", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                  <div>
                    <p className="font-medium">Completion Celebrations</p>
                    <p className="text-sm text-muted-foreground">Celebrate when you complete tasks</p>
                  </div>
                </div>
                <Switch
                  checked={settings.completionCelebrations}
                  onCheckedChange={(checked) => updateSetting("completionCelebrations", checked)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Daily Reminder Time</label>
              <input
                type="time"
                value={settings.reminderTime}
                onChange={(e) => updateSetting("reminderTime", e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
              />
              <p className="text-xs text-muted-foreground">Time to receive daily task reminders</p>
            </div>
          </>
        )}

        {/* Notification Status */}
        <div className="pt-4 border-t border-border">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Notification Status</span>
            <Badge variant={settings.enabled ? "default" : "secondary"}>
              {settings.enabled ? "Active" : "Disabled"}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

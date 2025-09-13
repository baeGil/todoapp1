"use client"

import { useState } from "react"
import { useTask } from "@/contexts/task-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Clock, Play, Square, TrendingUp, Target, AlertCircle } from "lucide-react"
import dynamic from "next/dynamic"

const BarChart = dynamic(() => import("recharts").then((mod) => ({ default: mod.BarChart })), { ssr: false })
const Bar = dynamic(() => import("recharts").then((mod) => ({ default: mod.Bar })), { ssr: false })
const XAxis = dynamic(() => import("recharts").then((mod) => ({ default: mod.XAxis })), { ssr: false })
const YAxis = dynamic(() => import("recharts").then((mod) => ({ default: mod.YAxis })), { ssr: false })
const CartesianGrid = dynamic(() => import("recharts").then((mod) => ({ default: mod.CartesianGrid })), { ssr: false })
const Tooltip = dynamic(() => import("recharts").then((mod) => ({ default: mod.Tooltip })), { ssr: false })
const ResponsiveContainer = dynamic(() => import("recharts").then((mod) => ({ default: mod.ResponsiveContainer })), {
  ssr: false,
})

export function TimeTrackingPanel() {
  const { tasks, updateTask } = useTask()
  const [activeTimer, setActiveTimer] = useState<{
    taskId: string
    startTime: Date
    elapsedTime: number
  } | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<string>("")

  const incompleteTasks = tasks.filter((task) => task.status !== "completed")
  const completedTasks = tasks.filter((task) => task.status === "completed")

  // Calculate time tracking statistics
  const totalEstimatedTime = tasks.reduce((sum, task) => sum + (task.estimatedTime || 0), 0)
  const totalActualTime = tasks.reduce((sum, task) => sum + (task.actualTime || 0), 0)
  const timeAccuracy =
    totalEstimatedTime > 0
      ? (Math.min(totalEstimatedTime, totalActualTime) / Math.max(totalEstimatedTime, totalActualTime)) * 100
      : 0

  // Prepare chart data
  const chartData = tasks
    .filter((task) => task.estimatedTime && task.actualTime)
    .map((task) => ({
      name: task.title.length > 15 ? task.title.substring(0, 15) + "..." : task.title,
      estimated: Math.floor(task.estimatedTime! / 60),
      actual: Math.floor(task.actualTime! / 60),
      accuracy:
        (Math.min(task.estimatedTime!, task.actualTime!) / Math.max(task.estimatedTime!, task.actualTime!)) * 100,
    }))
    .slice(0, 5)

  const startTimer = (taskId: string) => {
    if (activeTimer) {
      stopTimer()
    }
    setActiveTimer({
      taskId,
      startTime: new Date(),
      elapsedTime: 0,
    })

    // Update task status to in-progress
    updateTask(taskId, { status: "in-progress" })
  }

  const stopTimer = () => {
    if (activeTimer) {
      const task = tasks.find((t) => t.id === activeTimer.taskId)
      if (task) {
        const totalElapsed = Math.floor((Date.now() - activeTimer.startTime.getTime()) / 1000 / 60) // Convert to minutes
        updateTask(activeTimer.taskId, {
          actualTime: (task.actualTime || 0) + totalElapsed,
        })
      }
    }
    setActiveTimer(null)
  }

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
  }

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 80) return "text-green-600"
    if (accuracy >= 60) return "text-yellow-600"
    return "text-red-600"
  }

  const getAccuracyBadgeColor = (accuracy: number) => {
    if (accuracy >= 80) return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
    if (accuracy >= 60) return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
    return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
  }

  return (
    <div className="space-y-6">
      {/* Active Timer */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Clock className="mr-2 h-5 w-5" />
            Time Tracker
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!activeTimer ? (
            <div>
              <label className="text-sm font-medium text-card-foreground mb-2 block">Select Task to Track</label>
              <div className="flex gap-2">
                <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Choose a task..." />
                  </SelectTrigger>
                  <SelectContent>
                    {incompleteTasks.map((task) => (
                      <SelectItem key={task.id} value={task.id}>
                        {task.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={() => selectedTaskId && startTimer(selectedTaskId)}
                  disabled={!selectedTaskId}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Play className="mr-2 h-4 w-4" />
                  Start
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-primary/10 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-card-foreground">
                    {tasks.find((t) => t.id === activeTimer.taskId)?.title}
                  </span>
                  <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    <Clock className="mr-1 h-3 w-3" />
                    Active
                  </Badge>
                </div>
                <div className="text-2xl font-mono font-bold text-primary">
                  {formatTime(Math.floor((Date.now() - activeTimer.startTime.getTime()) / 1000 / 60))}
                </div>
                <div className="text-sm text-muted-foreground">
                  Started at {activeTimer.startTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <Button onClick={stopTimer} variant="outline" className="w-full bg-transparent">
                <Square className="mr-2 h-4 w-4" />
                Stop Timer
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Time Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="mr-2 h-5 w-5" />
            Time Statistics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{formatTime(totalActualTime)}</div>
              <div className="text-sm text-muted-foreground">Total Tracked</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{formatTime(totalEstimatedTime)}</div>
              <div className="text-sm text-muted-foreground">Total Estimated</div>
            </div>
            <div className="text-center">
              <div className={`text-2xl font-bold ${getAccuracyColor(timeAccuracy)}`}>{Math.round(timeAccuracy)}%</div>
              <div className="text-sm text-muted-foreground">Accuracy</div>
            </div>
          </div>

          {chartData.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-card-foreground mb-4">Estimated vs Actual Time</h4>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="estimated" fill="hsl(var(--muted))" name="Estimated (hours)" />
                  <Bar dataKey="actual" fill="hsl(var(--primary))" name="Actual (hours)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Task Time Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Target className="mr-2 h-5 w-5" />
            Task Time Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-96 overflow-y-auto scroll-panel">
            {tasks
              .filter((task) => task.actualTime || task.estimatedTime)
              .sort((a, b) => (b.actualTime || 0) - (a.actualTime || 0))
              .slice(0, 8)
              .map((task) => {
                const estimated = task.estimatedTime || 0
                const actual = task.actualTime || 0
                const accuracy = estimated > 0 ? (Math.min(estimated, actual) / Math.max(estimated, actual)) * 100 : 0

                return (
                  <div key={task.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-card-foreground truncate">{task.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">
                            Est: {formatTime(estimated)} | Actual: {formatTime(actual)}
                          </span>
                          {accuracy > 0 && (
                            <Badge className={getAccuracyBadgeColor(accuracy)}>
                              {Math.round(accuracy)}%
                            </Badge>
                          )}
                        </div>
                      </div>
                      {task.status !== "completed" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startTimer(task.id)}
                          disabled={!!activeTimer}
                        >
                          <Play className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                    {estimated > 0 && <Progress value={Math.min((actual / estimated) * 100, 100)} className="h-1" />}
                  </div>
                )
              })}

            {tasks.filter((task) => task.actualTime || task.estimatedTime).length === 0 && (
              <div className="text-center py-6">
                <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No time tracking data yet</p>
                <p className="text-xs text-muted-foreground">Start tracking time on your tasks to see insights here</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

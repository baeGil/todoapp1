"use client"

import { useTask } from "@/contexts/task-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart"
import { TrendingUp, Clock, Target, AlertTriangle, CheckCircle } from "lucide-react"
import { Suspense, lazy, useMemo } from "react"

const BarChart = lazy(() => import("recharts").then((mod) => ({ default: mod.BarChart })))
const Bar = lazy(() => import("recharts").then((mod) => ({ default: mod.Bar })))
const XAxis = lazy(() => import("recharts").then((mod) => ({ default: mod.XAxis })))
const YAxis = lazy(() => import("recharts").then((mod) => ({ default: mod.YAxis })))
const CartesianGrid = lazy(() => import("recharts").then((mod) => ({ default: mod.CartesianGrid })))
const PieChart = lazy(() => import("recharts").then((mod) => ({ default: mod.PieChart })))
const Pie = lazy(() => import("recharts").then((mod) => ({ default: mod.Pie })))
const Cell = lazy(() => import("recharts").then((mod) => ({ default: mod.Cell })))

function ChartSkeleton() {
  return (
    <div className="w-full h-[200px] bg-muted/20 rounded-lg animate-pulse flex items-center justify-center">
      <div className="text-muted-foreground text-sm">Loading chart...</div>
    </div>
  )
}

export function AnalyticsView() {
  const { tasks, getTasksByCategory, getTasksByStatus, getOverdueTasks } = useTask()

  const analytics = useMemo(() => {
    const completedTasks = getTasksByStatus("completed")
    const totalTasks = tasks.length
    const completionRate = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0

    const tasksWithTime = completedTasks.filter((task) => task.actualTime || task.estimatedTime)
    const avgCompletionTime =
      tasksWithTime.length > 0
        ? Math.round(
            tasksWithTime.reduce((sum, task) => sum + (task.actualTime || task.estimatedTime || 0), 0) /
              tasksWithTime.length,
          )
        : 0

    const categoryData = [
      { name: "Academic", value: getTasksByCategory("academic").length, fill: "hsl(var(--chart-1))" },
      { name: "Work", value: getTasksByCategory("work").length, fill: "hsl(var(--chart-2))" },
      { name: "Personal", value: getTasksByCategory("personal").length, fill: "hsl(var(--chart-3))" },
      { name: "Projects", value: getTasksByCategory("project").length, fill: "hsl(var(--chart-4))" },
    ].filter((item) => item.value > 0)

    const priorityData = [
      { name: "Urgent", value: tasks.filter((t) => t.priority === "urgent").length, fill: "hsl(var(--destructive))" },
      { name: "High", value: tasks.filter((t) => t.priority === "high").length, fill: "hsl(15 80% 50%)" },
      { name: "Medium", value: tasks.filter((t) => t.priority === "medium").length, fill: "hsl(45 80% 50%)" },
      { name: "Low", value: tasks.filter((t) => t.priority === "low").length, fill: "hsl(120 60% 50%)" },
    ].filter((item) => item.value > 0)

    const weeklyData = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dayName = date.toLocaleDateString("en-US", { weekday: "short" })
      const completedOnDay = completedTasks.filter((task) => {
        if (!task.completedAt) return false
        return task.completedAt.toDateString() === date.toDateString()
      }).length

      weeklyData.push({
        day: dayName,
        completed: completedOnDay,
      })
    }

    const procrastinationTasks = tasks.filter((task) => task.procrastinationScore && task.procrastinationScore > 2)
    const avgProcrastinationScore =
      tasks.length > 0
        ? Math.round((tasks.reduce((sum, task) => sum + (task.procrastinationScore || 0), 0) / tasks.length) * 10) / 10
        : 0

    const tasksWithBothTimes = completedTasks.filter((task) => task.estimatedTime && task.actualTime)
    const timeAccuracy =
      tasksWithBothTimes.length > 0
        ? Math.round(
            (tasksWithBothTimes.reduce((sum, task) => {
              const accuracy =
                Math.min(task.estimatedTime!, task.actualTime!) / Math.max(task.estimatedTime!, task.actualTime!)
              return sum + accuracy
            }, 0) /
              tasksWithBothTimes.length) *
              100,
          )
        : 0

    const overdueTasks = getOverdueTasks()

    return {
      completedTasks,
      totalTasks,
      completionRate,
      avgCompletionTime,
      categoryData,
      priorityData,
      weeklyData,
      procrastinationTasks,
      avgProcrastinationScore,
      timeAccuracy,
      overdueTasks,
    }
  }, [tasks, getTasksByCategory, getTasksByStatus, getOverdueTasks])

  const categoryChartConfig = {
    academic: {
      label: "Academic",
      color: "hsl(var(--chart-1))",
    },
    work: {
      label: "Work",
      color: "hsl(var(--chart-2))",
    },
    personal: {
      label: "Personal",
      color: "hsl(var(--chart-3))",
    },
    projects: {
      label: "Projects",
      color: "hsl(var(--chart-4))",
    },
  }

  return (
    <ScrollArea className="h-[calc(100vh-4rem)]">
      <div className="p-4 lg:p-6 space-y-6">
        <div>
          <h2 className="text-xl lg:text-2xl font-bold text-foreground mb-2">Analytics Dashboard</h2>
          <p className="text-muted-foreground">Insights into your productivity and task management patterns</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{analytics.completionRate}%</div>
              <p className="text-xs text-muted-foreground">
                {analytics.completedTasks.length} of {analytics.totalTasks} tasks completed
              </p>
              <Progress value={analytics.completionRate} className="mt-2" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Task Time</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">
                {Math.floor(analytics.avgCompletionTime / 60)}h {analytics.avgCompletionTime % 60}m
              </div>
              <p className="text-xs text-muted-foreground">Average completion time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Time Accuracy</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{analytics.timeAccuracy}%</div>
              <p className="text-xs text-muted-foreground">Estimation vs actual time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{analytics.overdueTasks.length}</div>
              <p className="text-xs text-muted-foreground">Tasks past due date</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Completion Trend */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="mr-2 h-5 w-5" />
                Weekly Completion Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Suspense fallback={<ChartSkeleton />}>
                <ChartContainer
                  config={{ completed: { label: "Completed", color: "hsl(var(--primary))" } }}
                  className="h-[200px]"
                >
                  <BarChart data={analytics.weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="completed" fill="hsl(var(--primary))" radius={4} />
                  </BarChart>
                </ChartContainer>
              </Suspense>
            </CardContent>
          </Card>

          {/* Category Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Task Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <Suspense fallback={<ChartSkeleton />}>
                <ChartContainer config={categoryChartConfig} className="h-[200px]">
                  <PieChart>
                    <Pie
                      data={analytics.categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {analytics.categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <ChartLegend content={<ChartLegendContent payload={undefined} />} />
                  </PieChart>
                </ChartContainer>
              </Suspense>
            </CardContent>
          </Card>
        </div>

        {/* Additional Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Priority Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Priority Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[200px]">
                <div className="space-y-3 pr-4">
                  {analytics.priorityData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full mr-3" style={{ backgroundColor: item.fill }} />
                        <span className="text-sm font-medium">{item.name}</span>
                      </div>
                      <Badge variant="secondary">{item.value}</Badge>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Productivity Insights */}
          <Card>
            <CardHeader>
              <CardTitle>Productivity Insights</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[200px]">
                <div className="space-y-4 pr-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Procrastination Score</span>
                    <Badge
                      variant={
                        analytics.avgProcrastinationScore > 3
                          ? "destructive"
                          : analytics.avgProcrastinationScore > 2
                            ? "secondary"
                            : "default"
                      }
                    >
                      {analytics.avgProcrastinationScore}/5
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Most Productive Day</span>
                    <Badge variant="outline">
                      {analytics.weeklyData.reduce(
                        (max, day) => (day.completed > max.completed ? day : max),
                        analytics.weeklyData[0],
                      )?.day || "N/A"}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Tasks This Week</span>
                    <Badge variant="outline">{analytics.weeklyData.reduce((sum, day) => sum + day.completed, 0)}</Badge>
                  </div>

                  {analytics.procrastinationTasks.length > 0 && (
                    <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                      <p className="text-sm text-yellow-800 dark:text-yellow-200">
                        <AlertTriangle className="inline h-4 w-4 mr-1" />
                        {analytics.procrastinationTasks.length} tasks show high procrastination patterns
                      </p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </ScrollArea>
  )
}

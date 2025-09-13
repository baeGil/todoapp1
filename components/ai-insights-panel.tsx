"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react"
import { useTask, type Task } from "@/contexts/task-context"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { analyzeTaskPatterns, generateTaskSuggestions, generateScheduleSuggestions } from "@/lib/ai-actions"
import { Brain, Lightbulb, TrendingUp, Calendar, Loader2, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react"

interface AIInsights {
  suggestions: string[]
  procrastinationRisk: number
  productivityTrends: string[]
}

interface ScheduleSuggestions {
  todayTasks: Task[]
  weekPlan: { day: string; tasks: Task[] }[]
  recommendations: string[]
}

const InsightSection = ({
  title,
  icon: Icon,
  children,
  maxHeight = "300px",
}: {
  title: string
  icon: any
  children: React.ReactNode
  maxHeight?: string
}) => (
  <Card>
    <CardHeader>
      <CardTitle className="flex items-center">
        <Icon className="mr-2 h-5 w-5" />
        {title}
      </CardTitle>
    </CardHeader>
    <CardContent>
      <ScrollArea className="max-h-[300px]" style={{ maxHeight }}>
        {children}
      </ScrollArea>
    </CardContent>
  </Card>
)

export function AIInsightsPanel() {
  const { tasks, addTask } = useTask()
  const [insights, setInsights] = useState<AIInsights | null>(null)
  const [taskSuggestions, setTaskSuggestions] = useState<string[]>([])
  const [scheduleSuggestions, setScheduleSuggestions] = useState<ScheduleSuggestions | null>(null)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const getProcrastinationRiskColor = (risk: number): string => {
    if (risk <= 2) return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
    if (risk <= 3) return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
    return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
  }

  const getProcrastinationRiskText = (risk: number): string => {
    if (risk <= 2) return "Low Risk"
    if (risk <= 3) return "Medium Risk"
    return "High Risk"
  }

  const memoizedInsights = useMemo(() => {
    if (!insights) return null
    return {
      ...insights,
      riskColor: getProcrastinationRiskColor(insights.procrastinationRisk),
      riskText: getProcrastinationRiskText(insights.procrastinationRisk),
    }
  }, [insights])

  useEffect(() => {
    if (tasks.length > 0) {
      generateInsights()
    }
  }, [tasks])

  const generateInsights = async () => {
    setLoading(true)
    try {
      const [patterns, suggestions, schedule] = await Promise.all([
        analyzeTaskPatterns(tasks),
        generateTaskSuggestions(tasks),
        generateScheduleSuggestions(tasks),
      ])

      setInsights(patterns)
      setTaskSuggestions(suggestions)
      setScheduleSuggestions(schedule)
    } catch (error) {
      console.error("Failed to generate AI insights:", error)
    } finally {
      setLoading(false)
    }
  }

  const refreshInsights = async () => {
    setRefreshing(true)
    await generateInsights()
    setRefreshing(false)
  }

  const addSuggestedTask = (suggestion: string) => {
    addTask({
      title: suggestion,
      category: "personal",
      priority: "medium",
      status: "in-progress",
      tags: ["ai-suggested"],
      procrastinationScore: 1,
      difficultyLevel: "medium",
    })
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2 flex items-center">
            <Brain className="mr-2 h-6 w-6 text-primary" />
            AI Insights
          </h2>
          <p className="text-muted-foreground">Powered by intelligent analysis of your task patterns</p>
        </div>
        <Button variant="outline" size="sm" onClick={refreshInsights} disabled={refreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <ScrollArea className="h-[calc(100vh-12rem)]">
        <div className="space-y-6 pr-4">
          {/* Procrastination Risk Assessment */}
          {memoizedInsights && (
            <InsightSection title="Procrastination Risk Assessment" icon={AlertTriangle} maxHeight="250px">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-muted-foreground">Current Risk Level</span>
                <Badge className={memoizedInsights.riskColor}>
                  {memoizedInsights.riskText} ({memoizedInsights.procrastinationRisk}/5)
                </Badge>
              </div>
              <div className="space-y-2">
                {memoizedInsights.suggestions.map((suggestion, index) => (
                  <div key={index} className="flex items-start">
                    <Lightbulb className="mr-2 h-4 w-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-card-foreground">{suggestion}</p>
                  </div>
                ))}
              </div>
            </InsightSection>
          )}

          {/* Productivity Trends */}
          {memoizedInsights && memoizedInsights.productivityTrends.length > 0 && (
            <InsightSection title="Productivity Trends" icon={TrendingUp} maxHeight="200px">
              <div className="space-y-2">
                {memoizedInsights.productivityTrends.map((trend, index) => (
                  <div key={index} className="flex items-start">
                    <CheckCircle className="mr-2 h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-card-foreground">{trend}</p>
                  </div>
                ))}
              </div>
            </InsightSection>
          )}

          {/* Smart Task Suggestions */}
          <InsightSection title="Smart Task Suggestions" icon={Lightbulb} maxHeight="400px">
            <div className="space-y-3">
              {taskSuggestions.map((suggestion, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <span className="text-sm text-card-foreground flex-1 mr-3">{suggestion}</span>
                  <Button size="sm" variant="outline" onClick={() => addSuggestedTask(suggestion)}>
                    Add Task
                  </Button>
                </div>
              ))}
              {taskSuggestions.length === 0 && !loading && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No suggestions available. Add more tasks to get personalized recommendations.
                </p>
              )}
            </div>
          </InsightSection>

          {/* Today's AI Schedule */}
          {scheduleSuggestions && (
            <InsightSection title="AI-Optimized Schedule" icon={Calendar} maxHeight="350px">
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-card-foreground mb-2">Recommended for Today</h4>
                  <div className="space-y-2">
                    {scheduleSuggestions.todayTasks.slice(0, 5).map((task, index) => (
                      <div key={task.id} className="flex items-center justify-between p-2 bg-primary/10 rounded">
                        <div className="flex items-center">
                          <span className="text-xs font-medium text-primary mr-2">#{index + 1}</span>
                          <span className="text-sm text-card-foreground">{task.title}</span>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {task.priority}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium text-card-foreground mb-2">AI Recommendations</h4>
                  <div className="space-y-1">
                    {scheduleSuggestions.recommendations.map((rec, index) => (
                      <p key={index} className="text-xs text-muted-foreground flex items-start">
                        <span className="mr-1">•</span>
                        {rec}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </InsightSection>
          )}

          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2 text-muted-foreground">Generating AI insights...</span>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

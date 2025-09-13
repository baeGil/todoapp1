"use client"

import { useState, useEffect } from "react"
import { TaskProvider } from "@/contexts/task-context"
import { Sidebar } from "@/components/sidebar"
import { TaskView } from "@/components/task-view"
import { CalendarView } from "@/components/calendar-view"
import { AnalyticsView } from "@/components/analytics-view"
import { AIInsightsPanel } from "@/components/ai-insights-panel"
import { PomodoroTimer } from "@/components/pomodoro-timer"
import { TimeTrackingPanel } from "@/components/time-tracking-panel"
import { DeadlineManager } from "@/components/deadline-manager"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { Moon, Sun, Menu, X } from "lucide-react"

type ViewType = "tasks" | "calendar" | "analytics" | "ai-insights" | "time-management"

export default function HomePage() {
  const [currentView, setCurrentView] = useState<ViewType>("tasks")
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check for saved theme preference or default to light mode
    const savedTheme = localStorage.getItem("theme")
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches

    if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
      setIsDarkMode(true)
      document.documentElement.classList.add("dark")
    }

    // Simulate initial loading
    const timer = setTimeout(() => setIsLoading(false), 1000)
    return () => clearTimeout(timer)
  }, [])

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode)
    if (!isDarkMode) {
      document.documentElement.classList.add("dark")
      localStorage.setItem("theme", "dark")
    } else {
      document.documentElement.classList.remove("dark")
      localStorage.setItem("theme", "light")
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center space-y-4">
          <LoadingSpinner size="lg" className="text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-foreground mb-2">StudyFlow</h1>
            <p className="text-muted-foreground">Loading your productivity dashboard...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <TaskProvider>
      <div className="flex h-screen bg-background overflow-hidden">
        {/* Mobile Sidebar Overlay */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar */}
        <div
          className={`${
            isSidebarOpen ? "translate-x-0" : "-translate-x-full"
          } fixed lg:relative lg:translate-x-0 z-50 transition-transform duration-300 ease-in-out`}
        >
          <Sidebar currentView={currentView} onViewChange={setCurrentView} />
        </div>

        <main className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <header className="border-b border-border bg-card/80 backdrop-blur-sm px-4 lg:px-6 py-4 sticky top-0 z-30">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Button
                  variant="ghost"
                  size="sm"
                  className="lg:hidden mr-2"
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  aria-label="Toggle sidebar"
                >
                  {isSidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </Button>
                <div>
                  <h1 className="text-xl lg:text-2xl font-bold text-foreground">StudyFlow</h1>
                  <p className="text-xs lg:text-sm text-muted-foreground hidden sm:block">
                    Smart task management for students
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="icon"
                onClick={toggleTheme}
                className="ml-auto bg-transparent transition-all hover:bg-accent"
                aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            </div>
          </header>

          {/* Main Content */}
          <div className="flex-1 overflow-hidden">
            {currentView === "tasks" && <TaskView />}
            {currentView === "calendar" && <CalendarView />}
            {currentView === "analytics" && <AnalyticsView />}
            {currentView === "ai-insights" && <AIInsightsPanel />}
            {currentView === "time-management" && (
              <div className="h-full overflow-y-auto">
                <Tabs defaultValue="pomodoro" className="h-full">
                  <div className="border-b border-border px-4 lg:px-6 py-4 bg-card/50">
                    <TabsList className="grid w-full grid-cols-3 max-w-md">
                      <TabsTrigger value="pomodoro" className="text-xs lg:text-sm">
                        Pomodoro
                      </TabsTrigger>
                      <TabsTrigger value="tracking" className="text-xs lg:text-sm">
                        Tracking
                      </TabsTrigger>
                      <TabsTrigger value="deadlines" className="text-xs lg:text-sm">
                        Deadlines
                      </TabsTrigger>
                    </TabsList>
                  </div>
                  <TabsContent value="pomodoro" className="p-4 lg:p-6 mt-0">
                    <PomodoroTimer />
                  </TabsContent>
                  <TabsContent value="tracking" className="p-4 lg:p-6 mt-0">
                    <TimeTrackingPanel />
                  </TabsContent>
                  <TabsContent value="deadlines" className="p-4 lg:p-6 mt-0">
                    <DeadlineManager />
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </div>
        </main>
      </div>
    </TaskProvider>
  )
}

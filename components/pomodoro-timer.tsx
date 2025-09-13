"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTask } from "@/contexts/task-context"
import { Play, Pause, Square, RotateCcw, Clock, Coffee, Target } from "lucide-react"

interface PomodoroSession {
  taskId?: string
  type: "work" | "short-break" | "long-break"
  duration: number
  completed: boolean
  startTime: Date
  endTime?: Date
}

export function PomodoroTimer() {
  const { tasks, updateTask } = useTask()
  const [isRunning, setIsRunning] = useState(false)
  const [timeLeft, setTimeLeft] = useState(25 * 60) // 25 minutes in seconds
  const [currentSession, setCurrentSession] = useState<PomodoroSession | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<string>("none") // Updated default value to "none"
  const [sessionCount, setSessionCount] = useState(0)
  const [sessionHistory, setSessionHistory] = useState<PomodoroSession[]>([])
  const [sessionType, setSessionType] = useState<"work" | "short-break" | "long-break">("work")

  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const sessionDurations = {
    work: 25 * 60, // 25 minutes
    "short-break": 5 * 60, // 5 minutes
    "long-break": 15 * 60, // 15 minutes
  }

  useEffect(() => {
    // Create audio element for notifications
    audioRef.current = new Audio(
      "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTuR2O/Eeyw=",
    )
    audioRef.current.volume = 0.3

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleSessionComplete()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isRunning, timeLeft])

  const handleSessionComplete = () => {
    setIsRunning(false)

    // Play notification sound
    if (audioRef.current) {
      audioRef.current.play().catch(() => {
        // Ignore audio play errors (browser restrictions)
      })
    }

    // Show browser notification
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Pomodoro Session Complete!", {
        body: sessionType === "work" ? "Time for a break!" : "Time to get back to work!",
        icon: "/favicon.ico",
      })
    }

    if (currentSession) {
      const completedSession: PomodoroSession = {
        ...currentSession,
        completed: true,
        endTime: new Date(),
      }

      setSessionHistory((prev) => [...prev, completedSession])

      // Update task with actual time if it was a work session
      if (sessionType === "work" && selectedTaskId !== "none") {
        const task = tasks.find((t) => t.id === selectedTaskId)
        if (task) {
          const sessionDuration = Math.floor(sessionDurations[sessionType] / 60) // Convert to minutes
          updateTask(selectedTaskId, {
            actualTime: (task.actualTime || 0) + sessionDuration,
          })
        }
      }

      if (sessionType === "work") {
        setSessionCount((prev) => prev + 1)
        // Auto-suggest break type
        const nextBreakType = (sessionCount + 1) % 4 === 0 ? "long-break" : "short-break"
        setSessionType(nextBreakType)
        setTimeLeft(sessionDurations[nextBreakType])
      } else {
        setSessionType("work")
        setTimeLeft(sessionDurations.work)
      }
    }

    setCurrentSession(null)
  }

  const startSession = () => {
    // Request notification permission
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission()
    }

    const session: PomodoroSession = {
      taskId: selectedTaskId !== "none" ? selectedTaskId : undefined,
      type: sessionType,
      duration: sessionDurations[sessionType],
      completed: false,
      startTime: new Date(),
    }

    setCurrentSession(session)
    setIsRunning(true)
  }

  const pauseSession = () => {
    setIsRunning(false)
  }

  const stopSession = () => {
    setIsRunning(false)
    setTimeLeft(sessionDurations[sessionType])
    setCurrentSession(null)
  }

  const resetTimer = () => {
    setIsRunning(false)
    setTimeLeft(sessionDurations[sessionType])
    setCurrentSession(null)
  }

  const switchSessionType = (type: "work" | "short-break" | "long-break") => {
    if (!isRunning) {
      setSessionType(type)
      setTimeLeft(sessionDurations[type])
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const getProgress = () => {
    const totalDuration = sessionDurations[sessionType]
    return ((totalDuration - timeLeft) / totalDuration) * 100
  }

  const incompleteTasks = tasks.filter((task) => task.status !== "completed")
  const selectedTask = tasks.find((task) => task.id === selectedTaskId)

  const getSessionIcon = (type: "work" | "short-break" | "long-break") => {
    switch (type) {
      case "work":
        return <Target className="h-4 w-4" />
      case "short-break":
        return <Coffee className="h-4 w-4" />
      case "long-break":
        return <Coffee className="h-4 w-4" />
    }
  }

  const getSessionColor = (type: "work" | "short-break" | "long-break") => {
    switch (type) {
      case "work":
        return "bg-primary text-primary-foreground"
      case "short-break":
        return "bg-green-500 text-white"
      case "long-break":
        return "bg-blue-500 text-white"
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Clock className="mr-2 h-5 w-5" />
            Pomodoro Timer
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Session Type Selector */}
          <div className="flex gap-2">
            {(["work", "short-break", "long-break"] as const).map((type) => (
              <Button
                key={type}
                variant={sessionType === type ? "default" : "outline"}
                size="sm"
                onClick={() => switchSessionType(type)}
                disabled={isRunning}
                className={sessionType === type ? getSessionColor(type) : ""}
              >
                {getSessionIcon(type)}
                <span className="ml-1 capitalize">{type.replace("-", " ")}</span>
              </Button>
            ))}
          </div>

          {/* Task Selection for Work Sessions */}
          {sessionType === "work" && (
            <div>
              <label className="text-sm font-medium text-card-foreground mb-2 block">Select Task (Optional)</label>
              <Select value={selectedTaskId} onValueChange={setSelectedTaskId} disabled={isRunning}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a task to work on..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No specific task</SelectItem> {/* Updated value to "none" */}
                  {incompleteTasks.map((task) => (
                    <SelectItem key={task.id} value={task.id}>
                      {task.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedTask && (
                <div className="mt-2 p-2 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Working on: <span className="font-medium text-card-foreground">{selectedTask.title}</span>
                  </p>
                  {selectedTask.estimatedTime && (
                    <p className="text-xs text-muted-foreground">
                      Estimated: {Math.floor(selectedTask.estimatedTime / 60)}h {selectedTask.estimatedTime % 60}m
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Timer Display */}
          <div className="text-center space-y-4">
            <div className="text-6xl font-mono font-bold text-card-foreground">{formatTime(timeLeft)}</div>
            <Progress value={getProgress()} className="h-2" />
            <div className="flex items-center justify-center gap-2">
              <Badge className={getSessionColor(sessionType)}>
                {getSessionIcon(sessionType)}
                <span className="ml-1 capitalize">{sessionType.replace("-", " ")}</span>
              </Badge>
              {currentSession && <Badge variant="outline">Session {sessionCount + 1}</Badge>}
            </div>
          </div>

          {/* Timer Controls */}
          <div className="flex justify-center gap-2">
            {!isRunning ? (
              <Button onClick={startSession} className="bg-primary hover:bg-primary/90">
                <Play className="mr-2 h-4 w-4" />
                Start
              </Button>
            ) : (
              <Button onClick={pauseSession} variant="outline">
                <Pause className="mr-2 h-4 w-4" />
                Pause
              </Button>
            )}
            <Button onClick={stopSession} variant="outline">
              <Square className="mr-2 h-4 w-4" />
              Stop
            </Button>
            <Button onClick={resetTimer} variant="outline">
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Session Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Today's Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{sessionCount}</div>
              <div className="text-sm text-muted-foreground">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {Math.floor((sessionCount * 25) / 60)}h {(sessionCount * 25) % 60}m
              </div>
              <div className="text-sm text-muted-foreground">Focus Time</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {sessionHistory.filter((s) => s.type !== "work").length}
              </div>
              <div className="text-sm text-muted-foreground">Breaks</div>
            </div>
          </div>

          {sessionHistory.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-card-foreground">Recent Sessions</h4>
              <div className="space-y-1 max-h-32 overflow-y-auto scroll-panel">
                {sessionHistory
                  .slice(-5)
                  .reverse()
                  .map((session, index) => (
                    <div key={index} className="flex items-center justify-between text-sm p-2 bg-muted/50 rounded">
                      <div className="flex items-center">
                        {getSessionIcon(session.type)}
                        <span className="ml-2 capitalize">{session.type.replace("-", " ")}</span>
                        {session.taskId && (
                          <span className="ml-2 text-muted-foreground">
                            - {tasks.find((t) => t.id === session.taskId)?.title}
                          </span>
                        )}
                      </div>
                      <span className="text-muted-foreground">
                        {session.startTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

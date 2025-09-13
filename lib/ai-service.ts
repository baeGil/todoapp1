import type { Task } from "@/contexts/task-context"
import { getVietnamTime } from "@/lib/timezone-utils"

export class AIService {
  private static instance: AIService

  private constructor() {
    // No API key handling on client side
  }

  static getInstance(): AIService {
    if (!AIService.instance) {
      AIService.instance = new AIService()
    }
    return AIService.instance
  }

  // Calculate procrastination score for a task (client-side safe calculation)
  calculateProcrastinationScore(task: Task): number {
    let score = 0

    const now = getVietnamTime()
    const createdAt = getVietnamTime(task.createdAt)

    // Time since creation
    const daysSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
    if (daysSinceCreation > 7) score += 2
    if (daysSinceCreation > 14) score += 1

    // Priority vs status
    if ((task.priority === "high" || task.priority === "urgent") && task.status === "in-progress") {
      score += 2
    }

    // Due date proximity
    if (task.dueDate) {
      const dueDate = getVietnamTime(task.dueDate)
      const daysUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      if (daysUntilDue < 1 && task.status !== "completed") score += 3
      if (daysUntilDue < 3 && task.status === "in-progress") score += 1
    }

    // Difficulty vs progress
    if (task.difficultyLevel === "hard" && task.status === "in-progress") {
      score += 1
    }

    return Math.min(score, 5)
  }
}

export const aiService = AIService.getInstance()

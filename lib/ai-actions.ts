"use server"

import type { Task } from "@/contexts/task-context"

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

interface CacheEntry {
  data: any
  timestamp: number
  tasksHash: string
}

class ServerAIService {
  private apiKey: string | null = null
  private maxRetries = 2
  private baseDelay = 2000
  private cache = new Map<string, CacheEntry>()
  private cacheTimeout = 30 * 60 * 1000
  private dailyQuotaUsed = 0
  private maxDailyQuota = 45
  private lastResetDate = new Date().toDateString()

  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || null
  }

  private checkQuota(): boolean {
    const currentDate = new Date().toDateString()
    if (currentDate !== this.lastResetDate) {
      this.dailyQuotaUsed = 0
      this.lastResetDate = currentDate
    }

    return this.dailyQuotaUsed < this.maxDailyQuota
  }

  private generateTasksHash(tasks: Task[]): string {
    const taskData = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate?.getTime(),
      completedAt: t.completedAt?.getTime(),
    }))
    return JSON.stringify(taskData)
  }

  private getCachedData(key: string, tasksHash: string): any | null {
    const cached = this.cache.get(key)
    if (!cached) return null

    const isExpired = Date.now() - cached.timestamp > this.cacheTimeout
    const isStale = cached.tasksHash !== tasksHash

    if (isExpired || isStale) {
      this.cache.delete(key)
      return null
    }

    console.log(`[v0] Using cached data for ${key}`)
    return cached.data
  }

  private setCachedData(key: string, data: any, tasksHash: string): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      tasksHash,
    })
  }

  private async callGeminiAPI(prompt: string, retryCount = 0): Promise<any> {
    if (!this.apiKey) {
      console.warn("[v0] Gemini API key not configured, using fallback")
      throw new Error("Gemini API key not configured")
    }

    if (!this.checkQuota()) {
      console.warn(`[v0] Daily quota exceeded (${this.dailyQuotaUsed}/${this.maxDailyQuota}), using fallback`)
      throw new Error("Daily quota exceeded")
    }

    try {
      this.dailyQuotaUsed++
      console.log(`[v0] Making API call (${this.dailyQuotaUsed}/${this.maxDailyQuota} quota used)`)

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + this.apiKey,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: prompt }],
              },
            ],
            generationConfig: {
              temperature: 0.7,
              topK: 40,
              topP: 0.95,
              maxOutputTokens: 512,
            },
          }),
        },
      )

      const responseJson = await response.json()

      if (!response.ok) {
        if (response.status === 429) {
          console.error(`[v0] Quota exhausted or rate limited: ${JSON.stringify(responseJson)}`)
          this.dailyQuotaUsed = this.maxDailyQuota
          throw new Error(`Quota exhausted: ${JSON.stringify(responseJson)}`)
        }

        if (response.status === 503 && retryCount < this.maxRetries) {
          const delay = this.baseDelay * Math.pow(2, retryCount)
          console.warn(
            `[v0] Gemini API 503 error, retrying in ${delay}ms (attempt ${retryCount + 1}/${this.maxRetries})`,
          )
          await this.delay(delay)
          return this.callGeminiAPI(prompt, retryCount + 1)
        }

        throw new Error(`Gemini API error: ${response.status} - ${JSON.stringify(responseJson)}`)
      }

      if (!responseJson.candidates || responseJson.candidates.length === 0) {
        throw new Error(`Gemini API returned no candidates: ${JSON.stringify(responseJson)}`)
      }

      return responseJson.candidates[0].content.parts[0].text
    } catch (error) {
      this.dailyQuotaUsed = Math.max(0, this.dailyQuotaUsed - 1)

      if (
        retryCount < this.maxRetries &&
        (
          error instanceof TypeError ||
          (typeof error === "object" && error !== null && "message" in error && typeof (error as any).message === "string" && (error as any).message.includes("fetch"))
        )
      ) {
        const delay = this.baseDelay * Math.pow(2, retryCount)
        console.warn(`[v0] Network error, retrying in ${delay}ms (attempt ${retryCount + 1}/${this.maxRetries})`)
        await this.delay(delay)
        return this.callGeminiAPI(prompt, retryCount + 1)
      }

      console.error("[v0] Gemini API call failed:", error)
      throw error
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  async getComprehensiveAIInsights(tasks: Task[]): Promise<{
    insights: AIInsights
    suggestions: string[]
    schedule: ScheduleSuggestions
  }> {
    const tasksHash = this.generateTasksHash(tasks)
    const cacheKey = "comprehensive-insights"

    const cached = this.getCachedData(cacheKey, tasksHash)
    if (cached) {
      return cached
    }

    try {
      console.log("[v0] Generating comprehensive AI insights")
      const vietnamTime = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
      const incompleteTasks = tasks.filter((t) => t.status !== "completed")

      const prompt = `
Phân tích toàn diện cho sinh viên Việt Nam (${vietnamTime}):

Dữ liệu công việc:
${JSON.stringify(
  tasks.map((t) => ({
    title: t.title,
    category: t.category,
    priority: t.priority,
    status: t.status,
    dueDate: t.dueDate,
    estimatedTime: t.estimatedTime,
  })),
  null,
  2,
)}

Hãy cung cấp phân tích toàn diện bao gồm:
1. Đánh giá mức độ trì hoãn (1-5)
2. 3 gợi ý cải thiện
3. 2 xu hướng năng suất
4. 4 đề xuất công việc mới phù hợp
5. Top 3 công việc nên làm hôm nay
6. 3 lời khuyên tối ưu lịch trình

Trả lời JSON format:
{
  "procrastinationRisk": number,
  "suggestions": ["gợi ý 1", "gợi ý 2", "gợi ý 3"],
  "productivityTrends": ["xu hướng 1", "xu hướng 2"],
  "taskSuggestions": ["công việc 1", "công việc 2", "công việc 3", "công việc 4"],
  "todayTaskTitles": ["task title 1", "task title 2", "task title 3"],
  "scheduleRecommendations": ["lời khuyên 1", "lời khuyên 2", "lời khuyên 3"]
}
`

      const aiResponse = await this.callGeminiAPI(prompt)
      console.log("[v0] Comprehensive AI response received")

      try {
        const jsonMatch = aiResponse.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0])

          const todayTasks = (parsed.todayTaskTitles || [])
            .map((title: string) => tasks.find((t) => t.title.includes(title) || title.includes(t.title)))
            .filter(Boolean)
            .slice(0, 3)

          const result = {
            insights: {
              suggestions: parsed.suggestions || [],
              procrastinationRisk: Math.min(Math.max(parsed.procrastinationRisk || 1, 1), 5),
              productivityTrends: parsed.productivityTrends || [],
            },
            suggestions: parsed.taskSuggestions || [],
            schedule: {
              todayTasks,
              weekPlan: this.generateWeekPlan(tasks),
              recommendations: parsed.scheduleRecommendations || [],
            },
          }

          this.setCachedData(cacheKey, result, tasksHash)
          console.log("[v0] Comprehensive AI analysis cached successfully")
          return result
        }
      } catch (parseError) {
        console.error("[v0] Failed to parse comprehensive AI response:", parseError)
      }

      console.log("[v0] Using comprehensive fallback analysis")
      return this.getComprehensiveFallback(tasks)
    } catch (error) {
      console.error("[v0] Comprehensive AI analysis failed, using fallback:", error)
      return this.getComprehensiveFallback(tasks)
    }
  }

  async analyzeTaskPatterns(tasks: Task[]): Promise<AIInsights> {
    const comprehensive = await this.getComprehensiveAIInsights(tasks)
    return comprehensive.insights
  }

  async generateTaskSuggestions(tasks: Task[], category?: Task["category"]): Promise<string[]> {
    const comprehensive = await this.getComprehensiveAIInsights(tasks)
    return comprehensive.suggestions
  }

  async generateScheduleSuggestions(tasks: Task[]): Promise<ScheduleSuggestions> {
    const comprehensive = await this.getComprehensiveAIInsights(tasks)
    return comprehensive.schedule
  }

  private getComprehensiveFallback(tasks: Task[]) {
    const insights = this.fallbackAnalysis(tasks)
    const suggestions = this.fallbackSuggestions()
    const schedule = this.fallbackSchedule(tasks)

    return { insights, suggestions, schedule }
  }

  private fallbackAnalysis(tasks: Task[]): AIInsights {
    const completedTasks = tasks.filter((t) => t.status === "completed")
    const overdueTasks = tasks.filter((t) => t.dueDate && t.dueDate < new Date() && t.status !== "completed")

    let procrastinationRisk = 1
    const suggestions = []

    if (completedTasks.length / tasks.length < 0.6) {
      suggestions.push("Chia nhỏ công việc lớn thành các phần nhỏ dễ quản lý hơn")
      procrastinationRisk += 2
    }

    if (overdueTasks.length > 3) {
      suggestions.push("Thiết lập nhắc nhở deadline để tránh trễ hạn")
      procrastinationRisk += 2
    }

    suggestions.push("Tập trung vào công việc ưu tiên cao trước khi làm việc khác")

    return {
      suggestions: suggestions.slice(0, 3),
      procrastinationRisk: Math.min(procrastinationRisk, 5),
      productivityTrends: ["Hãy tiếp tục theo dõi tiến độ để cải thiện năng suất"],
    }
  }

  private fallbackSuggestions(category?: Task["category"]): string[] {
    const suggestions = {
      academic: [
        "Ôn tập bài giảng tuần này",
        "Chuẩn bị cho kỳ thi giữa kỳ",
        "Hoàn thành bài tập về nhà",
        "Tham gia nhóm học tập",
      ],
      work: [
        "Cập nhật CV với dự án gần đây",
        "Tìm kiếm cơ hội thực tập",
        "Hoàn thành timesheet tuần này",
        "Chuẩn bị cho cuộc họp đánh giá",
      ],
      personal: [
        "Lên kế hoạch hoạt động cuối tuần",
        "Đặt lịch khám sức khỏe",
        "Gọi điện cho gia đình",
        "Tập thể dục hoặc đi bộ",
      ],
      project: [
        "Xem xét timeline và milestone dự án",
        "Lên lịch họp nhóm tuần tới",
        "Nghiên cứu công cụ mới cho dự án",
        "Ghi chép tiến độ và bài học",
      ],
    }

    return category ? suggestions[category] || suggestions.personal : suggestions.personal
  }

  private fallbackSchedule(tasks: Task[]): ScheduleSuggestions {
    const sortedTasks = tasks.sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    })

    return {
      todayTasks: sortedTasks.slice(0, 3),
      weekPlan: this.generateWeekPlan(tasks),
      recommendations: [
        "Bắt đầu với công việc ưu tiên cao khi năng lượng tốt nhất",
        "Chia công việc lớn thành các phiên 25 phút (Pomodoro)",
        "Dành thời gian buffer giữa các công việc",
      ],
    }
  }

  private generateWeekPlan(tasks: Task[]) {
    const dayNames = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"]
    const today = new Date()

    return dayNames.map((day, index) => {
      const targetDate = new Date(today)
      targetDate.setDate(today.getDate() + index)

      const dayTasks = tasks
        .filter((task) => {
          if (!task.dueDate) return false
          const taskDate = new Date(task.dueDate)
          return taskDate.toDateString() === targetDate.toDateString()
        })
        .slice(0, 2)

      return { day, tasks: dayTasks }
    })
  }
}

const serverAIService = new ServerAIService()

export async function analyzeTaskPatterns(tasks: Task[]): Promise<AIInsights> {
  return serverAIService.analyzeTaskPatterns(tasks)
}

export async function generateTaskSuggestions(tasks: Task[], category?: Task["category"]): Promise<string[]> {
  return serverAIService.generateTaskSuggestions(tasks, category)
}

export async function generateScheduleSuggestions(tasks: Task[]): Promise<ScheduleSuggestions> {
  return serverAIService.generateScheduleSuggestions(tasks)
}

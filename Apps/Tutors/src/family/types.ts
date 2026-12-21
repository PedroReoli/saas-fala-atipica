export type Child = { id: string; name: string }
export type Session = { token: string; user: Child & { email: string; role: 'tutor' }; expiresAt: string }
export type Attempt = {
  id: string
  game: string
  level: number
  correct: number
  wrong: number
  score: number
  playedAt: string
  seconds: number
}
export type Appointment = {
  id: string
  childId: string
  proId: string
  startsAt: string
  endsAt: string
  durationMinutes: number
  confirmed: boolean
  state: 'planned' | 'started' | 'finished' | 'cancelled'
  version: number
}
export type Report = {
  id: string
  appointmentId: string
  childId: string
  proId: string
  tutorId: string
  version: number
  summary: string
  guidance: string | null
  updatedAt: string
}
export type Message = {
  id: string
  senderId: string
  recipientId: string
  requestId: string
  text: string
  createdAt: string
}
export type Overview = {
  attempts: Attempt[]
  total: number
  average: number | null
  achievements: string[]
  appointments: Appointment[]
  next: Appointment | null
  reports: Report[]
  contacts: Child[]
  messages: Message[]
}

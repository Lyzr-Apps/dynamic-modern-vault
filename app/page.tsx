'use client'

import { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Send,
  Clock,
  AlertCircle,
  CheckCircle2,
  MessageSquare,
  BarChart3,
  Menu,
  X,
  Loader2,
  ChevronDown,
  Zap,
  TrendingUp
} from 'lucide-react'

// Types
interface Message {
  id: string
  sender: 'customer' | 'ai' | 'agent'
  content: string
  timestamp: Date
  sources?: Array<{ title: string; url: string; relevance: number }>
}

interface Ticket {
  id: string
  customerId: string
  customerName: string
  customerEmail: string
  query: string
  category: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'new' | 'in_progress' | 'resolved' | 'escalated'
  createdAt: Date
  updatedAt: Date
  messages: Message[]
  aiSuggestions?: AISuggestion[]
}

interface AISuggestion {
  rank: number
  response: string
  confidence: number
  reasoning: string
  tone: string
}

interface MetricCard {
  label: string
  value: string | number
  trend: string
  color: string
}

// Sample data
const SAMPLE_TICKETS: Ticket[] = [
  {
    id: 'TKT_2024_001',
    customerId: 'CUST_001',
    customerName: 'Sarah Johnson',
    customerEmail: 'sarah@example.com',
    query: 'I was charged twice for my subscription this month',
    category: 'billing',
    priority: 'high',
    status: 'new',
    createdAt: new Date(Date.now() - 15 * 60000),
    updatedAt: new Date(Date.now() - 15 * 60000),
    messages: [
      {
        id: '1',
        sender: 'customer',
        content: 'I was charged twice for my subscription this month',
        timestamp: new Date(Date.now() - 15 * 60000)
      }
    ]
  },
  {
    id: 'TKT_2024_002',
    customerId: 'CUST_002',
    customerName: 'Michael Chen',
    customerEmail: 'michael@example.com',
    query: 'Product keeps crashing when I try to export data',
    category: 'technical',
    priority: 'urgent',
    status: 'in_progress',
    createdAt: new Date(Date.now() - 2 * 60 * 60000),
    updatedAt: new Date(Date.now() - 5 * 60000),
    messages: [
      {
        id: '1',
        sender: 'customer',
        content: 'Product keeps crashing when I try to export data',
        timestamp: new Date(Date.now() - 2 * 60 * 60000)
      },
      {
        id: '2',
        sender: 'agent',
        content: 'Thanks for reporting this. Can you tell me what format you\'re trying to export to?',
        timestamp: new Date(Date.now() - 1 * 60 * 60000)
      },
      {
        id: '3',
        sender: 'customer',
        content: 'CSV format. This started happening after the latest update.',
        timestamp: new Date(Date.now() - 45 * 60000)
      }
    ]
  },
  {
    id: 'TKT_2024_003',
    customerId: 'CUST_003',
    customerName: 'Emma Davis',
    customerEmail: 'emma@example.com',
    query: 'How do I change my subscription plan?',
    category: 'account',
    priority: 'low',
    status: 'resolved',
    createdAt: new Date(Date.now() - 24 * 60 * 60000),
    updatedAt: new Date(Date.now() - 1 * 60 * 60000),
    messages: [
      {
        id: '1',
        sender: 'customer',
        content: 'How do I change my subscription plan?',
        timestamp: new Date(Date.now() - 24 * 60 * 60000)
      },
      {
        id: '2',
        sender: 'agent',
        content: 'You can change your plan in Settings > Subscription > Change Plan. Select your new plan and confirm.',
        timestamp: new Date(Date.now() - 23 * 60 * 60000)
      }
    ]
  }
]

const SAMPLE_QUERIES = [
  'How do I reset my password?',
  'I was charged twice for my subscription',
  'How do I export my data?',
  'The app keeps crashing when I try to log in',
  'Can I change my subscription plan to annual?'
]

// Customer Chat Interface Component
function CustomerChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      content: 'Hello! I\'m here to help with your questions. What can I assist you with today?',
      timestamp: new Date()
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  const handleSubmitQuery = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'customer',
      content: inputValue,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Customer query: ${inputValue}`,
          agent_id: '6908c55b40006cfb21b18790'
        })
      })

      const data = await response.json()

      if (data.success) {
        let aiResponse = data.response?.customer_response?.message || data.response?.result || 'Processing your query...'
        let aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          content: aiResponse,
          timestamp: new Date(),
          sources: data.response?.sub_agent_response?.sources
        }

        if (data.response?.sub_agent_response?.resolution_type === 'escalated' ||
            data.response?.query_analysis?.complexity_level === 'complex') {
          const ticketId = data.response?.sub_agent_response?.ticket_id || `TKT_2024_${Math.random().toString(36).substr(2, 9).toUpperCase()}`
          setSelectedTicketId(ticketId)
          aiMessage.content = `Your query has been escalated to our support team.\n\nTicket ID: ${ticketId}\n\nA support agent will assist you shortly. You can track your ticket status here.`
        }

        setMessages(prev => [...prev, aiMessage])
      }
    } catch (error) {
      console.error('Error submitting query:', error)
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        content: 'Sorry, I encountered an error processing your query. Please try again.',
        timestamp: new Date()
      }])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4">
        <h1 className="text-2xl font-bold">Customer Support</h1>
        <p className="text-blue-100 text-sm">AI-powered instant assistance</p>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div ref={scrollAreaRef} className="space-y-4 pr-4">
          {messages.map(msg => (
            <div key={msg.id} className={`flex ${msg.sender === 'customer' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xs lg:max-w-md xl:max-w-lg rounded-lg p-3 ${
                msg.sender === 'customer'
                  ? 'bg-blue-600 text-white rounded-br-none'
                  : 'bg-gray-100 text-gray-900 rounded-bl-none'
              }`}>
                <p className="text-sm">{msg.content}</p>
                <p className="text-xs mt-1 opacity-70">{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-opacity-20 border-white">
                    <p className="text-xs font-semibold mb-1">Sources:</p>
                    {msg.sources.map((source, idx) => (
                      <a key={idx} href={source.url} className="text-xs underline block hover:opacity-80">
                        {source.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 text-gray-900 rounded-lg rounded-bl-none p-3">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <p className="text-sm">AI is analyzing your query...</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <Separator />

      <form onSubmit={handleSubmitQuery} className="p-4 space-y-3">
        {selectedTicketId && (
          <Alert className="bg-green-50 border-green-200">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-900">Ticket Created</AlertTitle>
            <AlertDescription className="text-green-700">
              Your support ticket {selectedTicketId} has been created. A support agent will review it shortly.
            </AlertDescription>
          </Alert>
        )}
        <div className="flex gap-2">
          <Textarea
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder="Describe your issue or ask a question..."
            className="resize-none h-16"
            disabled={isLoading}
          />
          <Button
            type="submit"
            disabled={isLoading || !inputValue.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white self-end"
          >
            <Send className="w-4 h-4 mr-2" />
            Submit
          </Button>
        </div>
        <p className="text-xs text-gray-500">Try: {SAMPLE_QUERIES[Math.floor(Math.random() * SAMPLE_QUERIES.length)]}</p>
      </form>
    </div>
  )
}

// Support Agent Dashboard Component
function SupportAgentDashboard() {
  const [tickets, setTickets] = useState<Ticket[]>(SAMPLE_TICKETS)
  const [selectedTicket, setSelectedTicket] = useState<Ticket>(SAMPLE_TICKETS[0])
  const [agentResponse, setAgentResponse] = useState('')
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)
  const [aiSuggestions, setAISuggestions] = useState<AISuggestion[]>([])
  const [showResolutionDialog, setShowResolutionDialog] = useState(false)

  const handleGetSuggestions = async () => {
    setIsLoadingSuggestions(true)
    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Ticket: ${selectedTicket.id}, Customer: ${selectedTicket.customerName}, Query: ${selectedTicket.query}, Category: ${selectedTicket.category}, Priority: ${selectedTicket.priority}`,
          agent_id: '6908c51b40006cfb21b1878f'
        })
      })

      const data = await response.json()
      if (data.success && data.response?.suggested_responses) {
        setAISuggestions(data.response.suggested_responses)
      }
    } catch (error) {
      console.error('Error getting suggestions:', error)
    } finally {
      setIsLoadingSuggestions(false)
    }
  }

  const handleRespondWithSuggestion = (suggestion: AISuggestion) => {
    setAgentResponse(suggestion.response)
  }

  const handleMarkResolved = () => {
    if (!agentResponse.trim()) return

    const updatedTickets = tickets.map(t => {
      if (t.id === selectedTicket.id) {
        return {
          ...t,
          status: 'resolved' as const,
          updatedAt: new Date(),
          messages: [...t.messages, {
            id: (Date.now()).toString(),
            sender: 'agent' as const,
            content: agentResponse,
            timestamp: new Date()
          }]
        }
      }
      return t
    })

    setTickets(updatedTickets)
    const resolved = updatedTickets.find(t => t.id === selectedTicket.id)!
    setSelectedTicket(resolved)
    setAgentResponse('')
    setResolutionNotes('')
    setAISuggestions([])
    setShowResolutionDialog(false)
  }

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'bg-blue-100 text-blue-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    }
    return colors[priority] || colors.medium
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      new: 'bg-purple-100 text-purple-800',
      in_progress: 'bg-blue-100 text-blue-800',
      resolved: 'bg-green-100 text-green-800',
      escalated: 'bg-red-100 text-red-800'
    }
    return colors[status] || colors.new
  }

  const timeElapsed = (date: Date) => {
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    return `${Math.floor(hours / 24)}d ago`
  }

  const newTickets = tickets.filter(t => t.status === 'new').length
  const inProgressTickets = tickets.filter(t => t.status === 'in_progress').length

  return (
    <div className="flex gap-4 h-full bg-gray-50">
      {/* Ticket Queue */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4">
          <h2 className="text-xl font-bold">Ticket Queue</h2>
          <div className="flex gap-4 mt-2 text-sm">
            <div className="flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              <span>{newTickets} New</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>{inProgressTickets} In Progress</span>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-2">
            {tickets.map(ticket => (
              <button
                key={ticket.id}
                onClick={() => setSelectedTicket(ticket)}
                className={`w-full text-left p-3 rounded-lg border-2 transition-all ${
                  selectedTicket.id === ticket.id
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start justify-between mb-1">
                  <span className="font-semibold text-sm text-gray-900">{ticket.id}</span>
                  <Badge className={`text-xs ${getStatusColor(ticket.status)}`}>
                    {ticket.status.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-gray-600 font-medium mb-1">{ticket.customerName}</p>
                <p className="text-xs text-gray-600 line-clamp-2 mb-2">{ticket.query}</p>
                <div className="flex items-center justify-between">
                  <Badge className={`text-xs ${getPriorityColor(ticket.priority)}`}>
                    {ticket.priority}
                  </Badge>
                  <span className="text-xs text-gray-500">{timeElapsed(ticket.createdAt)}</span>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Ticket Detail */}
      <div className="flex-1 flex flex-col gap-4">
        {/* Header */}
        <Card className="bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl">{selectedTicket.id}</CardTitle>
                <p className="text-sm text-gray-600 mt-1">{selectedTicket.customerName} ({selectedTicket.customerEmail})</p>
              </div>
              <div className="flex gap-2">
                <Badge className={`text-xs ${getPriorityColor(selectedTicket.priority)}`}>
                  {selectedTicket.priority}
                </Badge>
                <Badge className={`text-xs ${getStatusColor(selectedTicket.status)}`}>
                  {selectedTicket.status.replace('_', ' ')}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700">{selectedTicket.query}</p>
            <div className="flex gap-4 mt-3 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                Created: {selectedTicket.createdAt.toLocaleString()}
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                Updated: {selectedTicket.updatedAt.toLocaleString()}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex-1 grid grid-cols-3 gap-4 min-h-0">
          {/* Conversation */}
          <div className="col-span-2 flex flex-col gap-0">
            <Card className="bg-white flex-1 flex flex-col overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Conversation History</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-hidden">
                <ScrollArea className="h-full pr-4">
                  <div className="space-y-3">
                    {selectedTicket.messages.map(msg => (
                      <div key={msg.id} className={`flex ${msg.sender === 'customer' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs rounded-lg p-3 ${
                          msg.sender === 'customer'
                            ? 'bg-blue-600 text-white rounded-br-none'
                            : 'bg-gray-100 text-gray-900 rounded-bl-none'
                        }`}>
                          <p className="text-sm">{msg.content}</p>
                          <p className="text-xs mt-1 opacity-70">{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Agent Response */}
            <Card className="bg-white mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Your Response</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={agentResponse}
                  onChange={e => setAgentResponse(e.target.value)}
                  placeholder="Type your response to the customer..."
                  className="h-20 resize-none"
                />
                <div className="flex gap-2">
                  <Button
                    onClick={handleGetSuggestions}
                    disabled={isLoadingSuggestions}
                    variant="outline"
                    className="flex-1"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    {isLoadingSuggestions ? 'Getting Suggestions...' : 'Get AI Suggestions'}
                  </Button>
                  <Button
                    onClick={() => setShowResolutionDialog(true)}
                    disabled={!agentResponse.trim()}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Mark Resolved
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* AI Suggestions */}
          <Card className="bg-white overflow-hidden flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="w-4 h-4 text-yellow-500" />
                AI Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden">
              {aiSuggestions.length > 0 ? (
                <ScrollArea className="h-full pr-4">
                  <div className="space-y-3">
                    {aiSuggestions.map(suggestion => (
                      <div key={suggestion.rank} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50">
                        <div className="flex items-start justify-between mb-2">
                          <Badge variant="outline" className="text-xs">
                            #{suggestion.rank}
                          </Badge>
                          <Badge className="text-xs bg-green-100 text-green-800">
                            {Math.round(suggestion.confidence * 100)}%
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-700 mb-2">{suggestion.response}</p>
                        <p className="text-xs text-gray-500 italic mb-2">{suggestion.reasoning}</p>
                        <Button
                          onClick={() => handleRespondWithSuggestion(suggestion)}
                          size="sm"
                          variant="outline"
                          className="w-full text-xs"
                        >
                          Use This
                        </Button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="h-full flex items-center justify-center text-center">
                  <div>
                    <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs text-gray-500">Click "Get AI Suggestions" to load recommendations</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Resolution Dialog */}
      <Dialog open={showResolutionDialog} onOpenChange={setShowResolutionDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mark Ticket as Resolved</DialogTitle>
            <DialogDescription>Add any notes about how you resolved this issue</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Resolution Category</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="solved">Issue Solved</SelectItem>
                  <SelectItem value="unable">Unable to Reproduce</SelectItem>
                  <SelectItem value="workaround">Workaround Provided</SelectItem>
                  <SelectItem value="awaiting">Awaiting Customer Response</SelectItem>
                  <SelectItem value="duplicate">Duplicate Ticket</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">Resolution Notes</label>
              <Textarea
                value={resolutionNotes}
                onChange={e => setResolutionNotes(e.target.value)}
                placeholder="Add internal notes about this resolution..."
                className="h-24 resize-none"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowResolutionDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleMarkResolved}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                Confirm Resolution
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Analytics Dashboard Component
function AnalyticsDashboard() {
  const metrics: MetricCard[] = [
    { label: 'Total Queries', value: '2,847', trend: '+12%', color: 'blue' },
    { label: 'AI Resolution Rate', value: '78%', trend: '+5%', color: 'green' },
    { label: 'Avg Resolution Time', value: '14m', trend: '-3m', color: 'purple' },
    { label: 'Escalation Rate', value: '22%', trend: '-8%', color: 'orange' }
  ]

  const resolutionData = [
    { name: 'AI Resolved', value: 78, color: 'fill-green-600' },
    { name: 'Human Resolved', value: 18, color: 'fill-blue-600' },
    { name: 'Pending', value: 4, color: 'fill-gray-300' }
  ]

  const chartData = [
    { week: 'Week 1', ai: 65, improvement: 3 },
    { week: 'Week 2', ai: 68, improvement: 2 },
    { week: 'Week 3', ai: 72, improvement: 5 },
    { week: 'Week 4', ai: 78, improvement: 4 }
  ]

  return (
    <div className="space-y-6 bg-gray-50 p-6 h-full overflow-auto">
      {/* Metrics Grid */}
      <div className="grid grid-cols-4 gap-4">
        {metrics.map((metric, idx) => (
          <Card key={idx} className="bg-white">
            <CardContent className="p-4">
              <p className="text-xs text-gray-600 uppercase tracking-wide">{metric.label}</p>
              <div className="flex items-end justify-between mt-2">
                <div>
                  <p className="text-3xl font-bold text-gray-900">{metric.value}</p>
                  <p className="text-xs text-green-600 font-semibold mt-1">{metric.trend}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg bg-${metric.color}-100 flex items-center justify-center`}>
                  <TrendingUp className={`w-5 h-5 text-${metric.color}-600`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Resolution Breakdown */}
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>Resolution Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {resolutionData.map((item, idx) => (
                <div key={idx}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-900">{item.name}</span>
                    <span className="text-sm font-bold text-gray-900">{item.value}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color}`}
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Improvement Tracker */}
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>AI Resolution Rate Improvement</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {chartData.map((data, idx) => (
                <div key={idx}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-medium text-gray-600">{data.week}</span>
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-900">{data.ai}%</p>
                      <p className="text-xs text-green-600">+{data.improvement}%</p>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-blue-600"
                      style={{ width: `${data.ai}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { action: 'Ticket #2024_001 resolved', type: 'resolved', time: '5 min ago' },
              { action: 'AI resolution rate improved to 78%', type: 'improvement', time: '2 hours ago' },
              { action: 'Feedback loop updated KB with new billing resolution', type: 'learning', time: '3 hours ago' },
              { action: 'Ticket #2024_002 escalated to Level 2 support', type: 'escalated', time: '1 day ago' }
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 pb-3 border-b border-gray-100 last:border-0">
                <div className={`w-2 h-2 rounded-full mt-1.5 ${
                  item.type === 'resolved' ? 'bg-green-500' :
                  item.type === 'improvement' ? 'bg-blue-500' :
                  item.type === 'learning' ? 'bg-purple-500' :
                  'bg-orange-500'
                }`} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{item.action}</p>
                  <p className="text-xs text-gray-500">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Main App Component
export default function HomePage() {
  const [activeTab, setActiveTab] = useState('customer')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg lg:hidden"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">AI Customer Service Platform</h1>
              <p className="text-sm text-gray-600">Intelligent support with instant AI responses and human escalation</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 flex items-center justify-center text-white font-semibold">
              SA
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="bg-white border-b border-gray-200 rounded-none px-6 py-0 w-full justify-start gap-8">
            <TabsTrigger value="customer" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600">
              <MessageSquare className="w-4 h-4 mr-2" />
              Customer Chat
            </TabsTrigger>
            <TabsTrigger value="agent" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600">
              <BarChart3 className="w-4 h-4 mr-2" />
              Agent Dashboard
            </TabsTrigger>
            <TabsTrigger value="analytics" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-600">
              <TrendingUp className="w-4 h-4 mr-2" />
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="customer" className="flex-1 overflow-hidden m-0">
            <CustomerChatInterface />
          </TabsContent>

          <TabsContent value="agent" className="flex-1 overflow-hidden m-0">
            <SupportAgentDashboard />
          </TabsContent>

          <TabsContent value="analytics" className="flex-1 overflow-hidden m-0">
            <AnalyticsDashboard />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

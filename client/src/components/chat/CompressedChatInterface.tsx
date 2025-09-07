import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useAuth, logout } from '@/hooks/useAuth';
import { useTheme } from '@/contexts/ThemeContext';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Plus,
  Send,
  Bot,
  User,
  Search,
  MessageSquare,
  Settings,
  LogOut,
  Sparkles,
  Loader2,
  Mic,
  MicOff,
  TrendingUp,
  Calculator,
  Brain,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  X,
  Copy,
  Star,
  Download,
  MoreVertical,
  Edit3,
  Trash2,
  ThumbsUp,
  ThumbsDown,
  RotateCcw
} from 'lucide-react';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  model?: string;
  responseTime?: number;
}

interface Conversation {
  id: string;
  title: string;
  lastMessage?: string;
  updatedAt: Date;
  messageCount: number;
}

interface CompressedChatInterfaceProps {
  userId: string;
  advisorId: string;
}

export default function CompressedChatInterface({ userId, advisorId }: CompressedChatInterfaceProps) {
  // State management
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [canStopGeneration, setCanStopGeneration] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [editingConversationId, setEditingConversationId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  
  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const speechRecognition = useRef<any>(null);
  const hasInitialized = useRef(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      speechRecognition.current = new (window as any).webkitSpeechRecognition();
      speechRecognition.current.continuous = false;
      speechRecognition.current.interimResults = false;
      speechRecognition.current.lang = 'en-US';

      speechRecognition.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => prev + ' ' + transcript);
        setIsListening(false);
      };

      speechRecognition.current.onerror = () => {
        setIsListening(false);
        toast({
          title: "Speech Recognition Error",
          description: "Unable to process speech. Please try again.",
          variant: "destructive",
        });
      };
    }
  }, [toast]);

  // Fetch conversations list
  const { data: conversations = [], isLoading: isLoadingConversations } = useQuery({
    queryKey: ['/api/chat/conversations', userId, advisorId],
    queryFn: async () => {
      const response = await fetch(`/api/chat/conversations?userId=${userId}&advisorId=${advisorId}`);
      if (!response.ok) return [];
      const data = await response.json();
      return data.map((conv: any) => ({
        id: conv.id,
        title: conv.title || 'New Chat',
        lastMessage: conv.lastMessage || '',
        updatedAt: new Date(conv.updatedAt),
        messageCount: conv.messageCount || 0,
      }));
    },
    enabled: !!userId && !!advisorId,
  });

  // Fetch messages for current conversation
  const { data: currentMessages = [] } = useQuery({
    queryKey: ['/api/chat/messages', currentConversationId],
    queryFn: async () => {
      if (!currentConversationId) return [];
      const timestamp = Date.now();
      const response = await fetch(`/api/chat/messages/${currentConversationId}?t=${timestamp}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (!response.ok) return [];
      const data = await response.json();
      return data.map((msg: any) => ({
        id: msg.id,
        content: msg.message,
        role: msg.sender === 'user' ? 'user' : 'assistant',
        timestamp: new Date(msg.createdAt),
        model: msg.metadata?.modelUsed,
        responseTime: msg.metadata?.responseTimeMs
      }));
    },
    enabled: !!currentConversationId,
    staleTime: 0,
    gcTime: 0,
  });

  // Update messages when current conversation changes
  useEffect(() => {
    setMessages(currentMessages as Message[]);
  }, [currentMessages]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        startNewConversation();
      } else if (e.key === 'Escape') {
        if (canStopGeneration) {
          stopGeneration();
        } else {
          if (editingConversationId) {
            setEditingConversationId(null);
            setEditingTitle('');
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyboard);
    return () => document.removeEventListener('keydown', handleKeyboard);
  }, [canStopGeneration, editingConversationId]);

  // Start new conversation
  const startNewConversation = useCallback(async () => {
    if (isCreatingConversation) return;
    
    try {
      setIsCreatingConversation(true);
      const response = await fetch('/api/chat/conversations/new', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, advisorId, title: 'New Chat' })
      });

      if (!response.ok) throw new Error('Failed to create conversation');
      
      const newConversation = await response.json();
      setCurrentConversationId(newConversation.id);
      setMessages([]);
      
      queryClient.invalidateQueries({ queryKey: ['/api/chat/conversations'] });
      
      toast({
        title: "New Chat Started",
        description: "You can now start chatting with your AI advisor.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start new conversation.",
        variant: "destructive",
      });
    } finally {
      setIsCreatingConversation(false);
    }
  }, [userId, advisorId, isCreatingConversation, queryClient, toast]);

  // Select conversation
  const selectConversation = (conversationId: string) => {
    setCurrentConversationId(conversationId);
  };

  // Stop generation function
  const stopGeneration = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
    setIsLoading(false);
    setCanStopGeneration(false);
    
    toast({
      title: "Generation Stopped",
      description: "AI response generation has been stopped.",
    });
  };

  // Send message with real data and stop functionality
  const sendMessage = async () => {
    if (!input.trim() || isLoading || !currentConversationId) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input,
      role: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const userInput = input;
    setInput('');
    setIsLoading(true);
    setCanStopGeneration(true);
    
    // Create abort controller for stopping generation
    const controller = new AbortController();
    setAbortController(controller);

    try {
      // Use enhanced chat with real-time data integration
      const response = await fetch('/api/chat/send-with-snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: currentConversationId,
          message: userInput,
          userId,
          advisorId
        }),
        signal: controller.signal
      });

      if (!response.ok) throw new Error('Failed to send message');
      
      const data = await response.json();
      
      if (!data.success) throw new Error(data.message || 'Failed to process message');
      
      // Add AI response immediately (no streaming simulation)
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.response,
        role: 'assistant',
        timestamp: new Date(),
        model: data.model || 'gpt-4o',
        responseTime: data.responseTime,
      };

      setMessages(prev => [...prev, aiMessage]);
      
      // Invalidate queries to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['/api/chat/messages', currentConversationId] });
      queryClient.invalidateQueries({ queryKey: ['/api/chat/conversations'] });

    } catch (error: any) {
      if (error.name === 'AbortError') {
        return;
      }
      
      console.error('Chat error:', error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setCanStopGeneration(false);
      setAbortController(null);
    }
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Toggle speech recognition
  const toggleSpeechRecognition = () => {
    if (!speechRecognition.current) return;
    
    if (isListening) {
      speechRecognition.current.stop();
      setIsListening(false);
    } else {
      speechRecognition.current.start();
      setIsListening(true);
    }
  };

  // Copy message to clipboard
  const copyMessage = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      toast({
        title: "Message Copied",
        description: "Message copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy message to clipboard",
        variant: "destructive",
      });
    }
  };

  // Delete conversation
  const deleteConversation = async (conversationId: string) => {
    try {
      const response = await fetch(`/api/chat/conversations/${conversationId}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Failed to delete conversation');

      queryClient.invalidateQueries({ queryKey: ['/api/chat/conversations'] });
      
      if (currentConversationId === conversationId) {
        setCurrentConversationId(null);
        setMessages([]);
      }

      toast({
        title: "Conversation Deleted",
        description: "Conversation has been permanently deleted",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete conversation",
        variant: "destructive",
      });
    }
  };

  // Toggle sidebar collapse
  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  // Handle logout
  const handleLogout = () => {
    const confirmed = window.confirm('Are you sure you want to logout?');
    if (confirmed) {
      logout();
    }
  };

  // Auto-start first conversation or create new one (only once)
  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true;
      
      if (conversations.length > 0 && !currentConversationId) {
        setCurrentConversationId(conversations[0].id);
      } else if (conversations.length === 0 && !currentConversationId) {
        const createInitialConversation = async () => {
          try {
            setIsCreatingConversation(true);
            const response = await fetch('/api/chat/conversations/new', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId, advisorId, title: 'New Chat' })
            });

            if (!response.ok) throw new Error('Failed to create conversation');

            const newConversation = await response.json();
            setCurrentConversationId(newConversation.id);
            setMessages([]);

            queryClient.invalidateQueries({ queryKey: ['/api/chat/conversations'] });
          } catch (error) {
            toast({
              title: "Error",
              description: "Failed to start new conversation.",
              variant: "destructive",
            });
          } finally {
            setIsCreatingConversation(false);
          }
        };
        
        createInitialConversation();
      }
    }
  }, [conversations, currentConversationId, userId, advisorId, queryClient, toast]);

  return (
    <div className="h-screen flex bg-background relative">
      {/* Left Sidebar */}
      <div className={`${sidebarCollapsed ? 'w-16 min-w-16' : 'w-80 min-w-80'} bg-muted/30 border-r border-border flex flex-col transition-all duration-300`}>
        {/* Header with Branding */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-center mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleSidebar}
              className="h-8 w-8 p-0"
            >
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
          
          <div className={`flex items-center gap-3 mb-4 ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <div className="p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg text-white">
              <Brain className="h-6 w-6" />
            </div>
            {!sidebarCollapsed && (
              <div>
                <h1 className="text-lg font-bold">Reptile Agent</h1>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  Online • Ready to help
                </div>
              </div>
            )}
          </div>
          
          <Button
            onClick={startNewConversation}
            disabled={isCreatingConversation}
            className={`w-full h-12 bg-primary hover:bg-primary/90 ${
              sidebarCollapsed ? 'justify-center px-0' : 'justify-start gap-2'
            }`}
            title={sidebarCollapsed ? 'New Chat' : ''}
          >
            <Plus className="w-4 h-4" />
            {!sidebarCollapsed && 'New Chat'}
          </Button>
        </div>

        {/* Search */}
        {!sidebarCollapsed && (
          <div className="p-4 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        )}

        {/* Chat History */}
        <div className="flex-1 overflow-hidden">
          {!sidebarCollapsed && (
            <div className="px-4 py-2">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                Chat History
              </h3>
            </div>
          )}
          <ScrollArea className="h-full px-2">
            <div className="pb-4">
              {isLoadingConversations ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="p-3 rounded-lg border space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-full" />
                    </div>
                  ))}
                </div>
              ) : conversations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Start your first conversation</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {conversations
                    .filter((conv: Conversation) => 
                      searchQuery === '' || 
                      conv.title.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map((conversation: Conversation) => (
                    <button
                      key={conversation.id}
                      onClick={() => selectConversation(conversation.id)}
                      className={`w-full text-left rounded-lg border transition-all hover:bg-accent ${
                        currentConversationId === conversation.id
                          ? 'bg-accent border-primary'
                          : 'border-transparent hover:border-border'
                      } ${sidebarCollapsed ? 'p-2 flex justify-center' : 'p-3'}`}
                      title={sidebarCollapsed ? conversation.title : ''}
                    >
                      {sidebarCollapsed ? (
                        <MessageSquare className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <>
                          <div className="flex items-center gap-2 mb-1">
                            <MessageSquare className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                            <span className="font-medium text-sm truncate flex-1">
                              {conversation.title}
                            </span>
                          </div>
                          {conversation.lastMessage && (
                            <p className="text-xs text-muted-foreground mb-1 truncate">
                              {conversation.lastMessage}
                            </p>
                          )}
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>{conversation.messageCount} messages</span>
                            <span>{conversation.updatedAt.toLocaleDateString()}</span>
                          </div>
                        </>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* User Profile Section */}
        <div className="p-4 border-t border-border">
          <div className={`flex items-center gap-3 mb-3 ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <Avatar className="h-10 w-10">
              <AvatarImage src={(user as any)?.profileImageUrl} />
              <AvatarFallback>
                {(user as any)?.firstName?.[0] || 'U'}{(user as any)?.lastName?.[0] || ''}
              </AvatarFallback>
            </Avatar>
            {!sidebarCollapsed && (
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {(user as any)?.firstName || 'User'} {(user as any)?.lastName || ''}
                </p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            )}
          </div>
          
          <div className={`space-y-1 ${sidebarCollapsed ? 'flex flex-col items-center' : 'grid grid-cols-3 gap-2'}`}>
            <Button 
              variant="ghost" 
              size="sm" 
              className={`h-8 text-xs ${sidebarCollapsed ? 'w-8 justify-center p-0' : 'justify-center'}`}
              onClick={() => setShowSettings(true)}
              title={sidebarCollapsed ? 'Settings' : ''}
            >
              <Settings className={`w-3 h-3 ${!sidebarCollapsed ? 'mr-1' : ''}`} />
              {!sidebarCollapsed && 'Settings'}
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              className={`h-8 text-xs ${sidebarCollapsed ? 'w-8 justify-center p-0' : 'justify-center'}`}
              onClick={toggleTheme}
              title={sidebarCollapsed ? 'Toggle Theme' : ''}
            >
              {theme === 'dark' ? 
                <Sun className={`w-3 h-3 ${!sidebarCollapsed ? 'mr-1' : ''}`} /> : 
                <Moon className={`w-3 h-3 ${!sidebarCollapsed ? 'mr-1' : ''}`} />
              }
              {!sidebarCollapsed && 'Theme'}
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              className={`h-8 text-xs ${sidebarCollapsed ? 'w-8 justify-center p-0' : 'justify-center'}`}
              onClick={handleLogout}
              title={sidebarCollapsed ? 'Logout' : ''}
            >
              <LogOut className={`w-3 h-3 ${!sidebarCollapsed ? 'mr-1' : ''}`} />
              {!sidebarCollapsed && 'Logout'}
            </Button>
          </div>
        </div>
      </div>

      {/* Right Panel - Active Chat */}
      <div className="flex-1 flex flex-col">
        {currentConversationId ? (
          <>
            {/* Chat Header */}
            <div className="border-b border-border bg-muted/30">
              <div className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg text-white">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">Reptile Agent</h3>
                    <p className="text-sm text-muted-foreground">Online • Ready to help</p>
                  </div>
                  <Badge className="bg-green-500 text-white">GPT-4o</Badge>
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4 max-w-4xl mx-auto">
                {messages.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="p-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                      <Sparkles className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Start a new conversation</h3>
                    <p className="text-muted-foreground mb-6">
                      Ask me anything about finance, investments, budgeting, or financial planning.
                    </p>
                    <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto">
                      <Button
                        variant="outline"
                        className="h-auto p-4 text-left hover:shadow-lg transition-all duration-200"
                        onClick={() => setInput("I need help with investment advice")}
                      >
                        <TrendingUp className="w-5 h-5 mb-2 text-green-600" />
                        <div>
                          <div className="font-medium">Investment advice</div>
                          <div className="text-xs text-muted-foreground">Get started with investing</div>
                        </div>
                      </Button>
                      <Button
                        variant="outline"
                        className="h-auto p-4 text-left hover:shadow-lg transition-all duration-200"
                        onClick={() => setInput("Help me create a personal budget")}
                      >
                        <Calculator className="w-5 h-5 mb-2 text-blue-600" />
                        <div>
                          <div className="font-medium">Budget planning</div>
                          <div className="text-xs text-muted-foreground">Create a personal budget</div>
                        </div>
                      </Button>
                    </div>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`group flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {message.role === 'assistant' && (
                        <Avatar className="h-8 w-8 mt-2">
                          <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                            <Bot className="h-4 w-4" />
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div className={`max-w-[70%] ${message.role === 'user' ? 'flex flex-col items-end' : ''}`}>
                        <div
                          className={`p-3 rounded-2xl ${
                            message.role === 'user'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted'
                          }`}
                        >
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {message.content}
                            </ReactMarkdown>
                          </div>
                          <div className="text-xs opacity-70 mt-2">
                            {message.timestamp.toLocaleTimeString([], { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                            {message.model && message.responseTime && (
                              <span className="ml-2">
                                {message.model} • {message.responseTime}ms
                              </span>
                            )}
                          </div>
                        </div>
                        
                        {/* Message Actions */}
                        <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2"
                            onClick={() => copyMessage(message.content)}
                            title="Copy message"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      {message.role === 'user' && (
                        <Avatar className="h-8 w-8 mt-2">
                          <AvatarFallback>
                            <User className="h-4 w-4" />
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  ))
                )}
                
                {/* Simple Thinking Indicator - Non-intrusive */}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                          <Bot className="h-4 w-4" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg border-l-4 border-primary max-w-sm">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-full bg-primary/10">
                            <Loader2 className="w-3 h-3 animate-spin text-primary" />
                          </div>
                          <span className="text-sm text-muted-foreground">
                            Processing your request...
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input Area */}
            <div className="p-4 border-t border-border bg-muted/30">
              <div className="max-w-4xl mx-auto">
                <div className="flex gap-2 items-end">
                  <div className="flex-1 relative">
                    <Textarea
                      ref={textareaRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder="Type your message..."
                      className="min-h-[44px] max-h-32 resize-none pr-12"
                      disabled={isLoading}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
                      onClick={toggleSpeechRecognition}
                      disabled={!speechRecognition.current}
                    >
                      {isListening ? (
                        <MicOff className="h-4 w-4 text-red-500" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  {canStopGeneration ? (
                    <Button
                      onClick={stopGeneration}
                      variant="destructive"
                      className="h-11 px-4"
                    >
                      <X className="h-4 w-4" />
                      Stop
                    </Button>
                  ) : (
                    <Button
                      onClick={sendMessage}
                      disabled={!input.trim() || isLoading}
                      className="h-11 px-4"
                    >
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
                <div className="text-xs text-muted-foreground text-center mt-2">
                  Press Enter to send, Shift + Enter for new line • Press Escape to stop generation
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="p-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <MessageSquare className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No conversation selected</h3>
              <p className="text-muted-foreground">
                Select a conversation from the list or start a new chat.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowSettings(false)}>
          <div className="bg-background rounded-lg border shadow-lg max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Settings</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSettings(false)}
                className="h-6 w-6 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="p-4 space-y-4">
              <div>
                <h3 className="text-sm font-medium mb-2">Appearance</h3>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Theme</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleTheme}
                    className="gap-2"
                  >
                    {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    {theme === 'dark' ? 'Light' : 'Dark'}
                  </Button>
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-medium mb-2">Account</h3>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{(user as any)?.firstName || 'User'} {(user as any)?.lastName || ''}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setShowSettings(false);
                      handleLogout();
                    }}
                    className="text-destructive hover:text-destructive gap-2"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
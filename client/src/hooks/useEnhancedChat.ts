import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface SendMessageOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  advisorId?: string;
  userId?: string;
  userProfile?: any;
  decisionPath?: any[];
}

interface OpenAIResponse {
  response: string;
  model: string;
  responseTime: number;
  intent?: any;
  realTimeData?: any;
  messageId?: string;
}

interface UseEnhancedChatReturn {
  sendMessageWithSnapshot: (
    message: string,
    conversationId: string,
    options?: SendMessageOptions
  ) => Promise<OpenAIResponse | null>;
  testIntent: (
    message: string
  ) => Promise<any | null>;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
}

const useEnhancedChat = (): UseEnhancedChatReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const sendMessageWithSnapshot = useCallback(async (
    message: string,
    conversationId: string,
    options: SendMessageOptions = {}
  ): Promise<OpenAIResponse | null> => {
    if (!message.trim()) {
      setError('Message cannot be empty');
      return null;
    }

    if (!conversationId) {
      setError('Conversation ID is required');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const requestData = {
        conversationId,
        message: message.trim(),
        userId: options.userId || '1',
        advisorId: options.advisorId || 'financial',
        model: options.model || 'gpt-4o',
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 800,
      };

      const response = await apiRequest('POST', '/api/chat/send-with-snapshot', requestData);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to send message');
      }

      return {
        response: data.response,
        model: data.model || requestData.model,
        responseTime: data.responseTime || 0,
        intent: data.intent,
        realTimeData: data.realTimeData,
        messageId: data.messageId,
      };

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMessage);

      toast({
        title: "Enhanced Chat Error",
        description: errorMessage,
        variant: "destructive",
      });

      return null;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const testIntent = useCallback(async (
    message: string
  ): Promise<any | null> => {
    if (!message.trim()) {
      setError('Message cannot be empty');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const requestData = {
        message: message.trim(),
      };

      const response = await apiRequest('POST', '/api/chat/test-intent', requestData);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to test intent');
      }

      return data.intent;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMessage);

      toast({
        title: "Intent Testing Error",
        description: errorMessage,
        variant: "destructive",
      });

      return null;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  return {
    sendMessageWithSnapshot,
    testIntent,
    isLoading,
    error,
    clearError,
  };
};

export default useEnhancedChat;

import React from 'react';
import { Loader2 } from 'lucide-react';

interface SimpleThinkingIndicatorProps {
  message?: string;
  className?: string;
  showDetailedSteps?: boolean;
}

export default function SimpleThinkingIndicator({ 
  message = "Processing your request...", 
  className = "",
  showDetailedSteps = false
}: SimpleThinkingIndicatorProps) {
  // ALWAYS show simple version - ignore showDetailedSteps completely
  return (
    <div className={`flex items-center gap-3 p-3 bg-muted/30 rounded-lg border-l-4 border-primary ${className}`}>
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-full bg-primary/10">
          <Loader2 className="w-3 h-3 animate-spin text-primary" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm text-muted-foreground">
            {message}
          </span>
        </div>
      </div>
    </div>
  );
}
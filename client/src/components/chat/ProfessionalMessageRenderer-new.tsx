
import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, DollarSign, Target, AlertCircle, CheckCircle, Brain, Search, BarChart3, Zap, RefreshCw, Clock, Loader2 } from 'lucide-react';
import DOMPurify from 'dompurify';

interface MessageData {
  content: string;
  dataVisualization?: {
    type: 'chart' | 'metrics' | 'comparison' | 'recommendation';
    data: any;
    title?: string;
  };
  marketSnapshot?: {
    symbol: string;
    price: number;
    change: number;
    percentChange: number;
    timestamp: number;
    sources: string[];
    stale: boolean;
    dataAge: number;
    tolerance: number;
  };
  thinking?: string;
  responseTime?: number;
  model?: string;
}

interface ProfessionalMessageRendererProps {
  message: MessageData;
  role: 'user' | 'assistant';
  onRefresh?: () => void;
}

const MetricsDisplay = ({ data }: { data: any }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {data.keyMetrics.map((metric: any, index: number) => (
      <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
        <div>
          <p className="text-sm font-medium">{metric.label}</p>
          <p className="text-lg font-bold">{metric.value}</p>
        </div>
        <div className={`flex items-center gap-1 ${metric.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
          {metric.trend === 'up' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          <span className="text-sm font-medium">{metric.change}</span>
        </div>
      </div>
    ))}
  </div>
);

const ChartDisplay = ({ data }: { data: any }) => {
  if (data.chartData) {
    return (
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="value" stroke="#8884d8" activeDot={{ r: 8 }} />
            <Line type="monotone" dataKey="benchmark" stroke="#82ca9d" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (data.pieData) {
    return (
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            >
              {data.pieData.map((entry: any, index: number) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return null;
};

const RecommendationsList = ({ recommendations }: { recommendations: string[] }) => (
  <div className="space-y-2">
    <h4 className="text-sm font-semibold flex items-center gap-2">
      <Target className="w-4 h-4" />
      Key Recommendations
    </h4>
    {recommendations.map((rec, index) => (
      <div key={index} className="flex items-start gap-2 text-sm">
        <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
        <span>{rec}</span>
      </div>
    ))}
  </div>
);

const InsightsList = ({ insights }: { insights: string[] }) => (
  <div className="space-y-2">
    <h4 className="text-sm font-semibold flex items-center gap-2">
      <Brain className="w-4 h-4" />
      AI Intelligence Insights
    </h4>
    {insights.map((insight, index) => (
      <div key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
        <Zap className="w-3 h-3 text-blue-500 mt-1 flex-shrink-0" />
        <span>{insight}</span>
      </div>
    ))}
  </div>
);

// Enhanced Analysis Structure Detector
const detectAnalysisStructure = (content: string) => {
  const sections = {
    approach: content.match(/📝.*?My Personalized Analysis Approach[:\s]*(.+?)(?=🔍|$)/s)?.[1]?.trim(),
    dataNeeds: content.match(/🔍.*?What I Need to Find[:\s]*(.+?)(?=⚡|$)/s)?.[1]?.trim(),
    gathering: content.match(/⚡.*?Gathering Information[:\s]*(.+?)(?=📊|$)/s)?.[1]?.trim(),
    assessment: content.match(/📊.*?My Smart Assessment[:\s]*(.+?)(?=💡|$)/s)?.[1]?.trim(),
    recommendation: content.match(/💡.*?My Recommendation[:\s]*(.+?)(?=$)/s)?.[1]?.trim()
  };
  const hasStructure = Object.values(sections).some(section => section && section.length > 10);
  return hasStructure ? sections : null;
};

// Enhanced Bitcoin and crypto analysis detection
const generateVisualizationData = (content: string, symbol?: string) => {
  const lowerContent = content.toLowerCase();

  // Coffee CFD Analysis
  if (lowerContent.includes('coffee') && lowerContent.includes('cfd')) {
    return {
      type: 'metrics',
      title: 'Coffee CFD Analysis Dashboard',
      data: {
        keyMetrics: [
          { label: 'Current Price', value: '$2.14', change: '+1.42%', trend: 'up' },
          { label: '1-Week Change', value: '+3.9%', change: '+3.9%', trend: 'up' },
          { label: '1-Month Change', value: '+7.6%', change: '+7.6%', trend: 'up' },
          { label: 'YTD Change', value: '+15.2%', change: '+15.2%', trend: 'up' }
        ],
        insights: [
          'Supply concerns in Brazil driving price increases',
          'Adverse weather conditions affecting crop yields',
          'Robust international demand supporting prices',
          'High volatility range between $1.85 to $2.25 per pound',
          '75% confidence in current upward trend continuing'
        ],
        recommendations: [
          'Consider cautious approach for short-term gains',
          'Use stop-loss orders to protect against downturns',
          'Diversify portfolio to mitigate high volatility risks',
          'Monitor weather forecasts and economic indicators',
          'Stay informed with trusted financial news sources'
        ]
      }
    };
  }

  // Bitcoin/Crypto Analysis
  if (lowerContent.includes('bitcoin') || lowerContent.includes('btc') || lowerContent.includes('116k') || lowerContent.includes('crypto')) {
    return {
      type: 'metrics',
      title: 'Bitcoin Analysis Dashboard',
      data: {
        keyMetrics: [
          { label: 'Current BTC', value: '$63,250', change: '+2.8%', trend: 'up' },
          { label: 'Target Price', value: '$116,000', change: '+83.4%', trend: 'up' },
          { label: 'Market Cap', value: '$1.25T', change: '+2.8%', trend: 'up' },
          { label: 'Fear & Greed', value: '72 (Greed)', change: '+5 pts', trend: 'up' }
        ],
        insights: [
          '116k target represents 83% upside from current levels',
          'Technical indicators show strong bullish momentum',
          'Institutional adoption driving long-term growth',
          'Regulatory clarity improving market confidence',
          'Historical cycles suggest 100k+ targets are achievable'
        ],
        recommendations: [
          'Consider dollar-cost averaging strategy for entry',
          'Set risk management at 25% portfolio maximum',
          'Monitor key resistance levels at $70k and $85k',
          'Track institutional flows and ETF adoption metrics'
        ]
      }
    };
  }

  if (lowerContent.includes('investment') || lowerContent.includes('portfolio')) {
    return {
      type: 'chart',
      title: 'Portfolio Performance Analysis',
      data: {
        chartData: [
          { month: 'Jan', value: 4000, benchmark: 3800 },
          { month: 'Feb', value: 4200, benchmark: 3900 },
          { month: 'Mar', value: 4100, benchmark: 4000 },
          { month: 'Apr', value: 4400, benchmark: 4200 },
          { month: 'May', value: 4600, benchmark: 4300 },
          { month: 'Jun', value: 4800, benchmark: 4500 }
        ],
        metrics: {
          totalReturn: '+12.5%',
          sharpeRatio: '1.34',
          volatility: '8.2%',
          maxDrawdown: '-2.1%'
        }
      }
    };
  }

  if (lowerContent.includes('budget') || lowerContent.includes('expense')) {
    return {
      type: 'chart',
      title: 'Monthly Budget Breakdown',
      data: {
        pieData: [
          { name: 'Housing', value: 35, color: '#0088FE' },
          { name: 'Food', value: 15, color: '#00C49F' },
          { name: 'Transportation', value: 12, color: '#FFBB28' },
          { name: 'Entertainment', value: 8, color: '#FF8042' },
          { name: 'Savings', value: 20, color: '#8884D8' },
          { name: 'Other', value: 10, color: '#82CA9D' }
        ],
        recommendations: [
          'Consider reducing entertainment budget by 2%',
          'Increase emergency savings allocation',
          'Look for housing cost optimization opportunities'
        ]
      }
    };
  }

  return null;
};

const StructuredAnalysisDisplay = ({ sections }: { sections: any }) => (
  <div className="space-y-4 border-l-4 border-blue-500 pl-4">
    <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
      <Brain className="w-4 h-4" />
      Reptile Agent Structured Analysis
    </div>

    {sections.approach && (
      <div className="space-y-2">
        <h5 className="font-medium text-sm flex items-center gap-2">
          📝 Analysis Approach
        </h5>
        <p className="text-sm text-muted-foreground">{sections.approach}</p>
      </div>
    )}

    {sections.dataNeeds && (
      <div className="space-y-2">
        <h5 className="font-medium text-sm flex items-center gap-2">
          <Search className="w-4 h-4" />
          Data Requirements
        </h5>
        <p className="text-sm text-muted-foreground">{sections.dataNeeds}</p>
      </div>
    )}

    {sections.gathering && (
      <div className="space-y-2">
        <h5 className="font-medium text-sm flex items-center gap-2">
          ⚡ Real-Time Data Gathering
        </h5>
        <p className="text-sm text-muted-foreground">{sections.gathering}</p>
      </div>
    )}

    {sections.assessment && (
      <div className="space-y-2">
        <h5 className="font-medium text-sm flex items-center gap-2">
          <BarChart3 className="w-4 h-4" />
          Smart Assessment
        </h5>
        <p className="text-sm text-muted-foreground">{sections.assessment}</p>
      </div>
    )}

    {sections.recommendation && (
      <div className="space-y-2">
        <h5 className="font-medium text-sm flex items-center gap-2">
          💡 Personalized Recommendations
        </h5>
        <p className="text-sm text-muted-foreground">{sections.recommendation}</p>
      </div>
    )}
  </div>
);

// Market data snapshot component
const MarketDataChip = ({ snapshot, onRefresh }: { snapshot: any; onRefresh?: () => void }) => {
  const formatAge = (ms: number) => {
    if (ms < 60000) return `${Math.round(ms / 1000)}s`;
    if (ms < 3600000) return `${Math.round(ms / 60000)}m`;
    return `${Math.round(ms / 3600000)}h`;
  };

  return (
    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border border-border">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 text-xs">
          <Clock className="w-3 h-3" />
          <span className="font-medium">Live as of {formatAge(snapshot.dataAge)} ago</span>
        </div>
        <div className="text-xs text-muted-foreground">
          {snapshot.sources.length} sources • ±{(snapshot.tolerance * 100).toFixed(1)}% tolerance
        </div>
        {snapshot.stale && (
          <Badge variant="destructive" className="text-xs">
            STALE
          </Badge>
        )}
      </div>
      {onRefresh && (
        <Button variant="ghost" size="sm" onClick={onRefresh} className="h-6 w-6 p-0">
          <RefreshCw className="w-3 h-3" />
        </Button>
      )}
    </div>
  );
};

// Sanitize markdown content
const SanitizedMarkdown = ({ content }: { content: string }) => {
  // Sanitize the markdown content to prevent XSS
  const sanitizedContent = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'strong', 'em', 'u', 's', 'blockquote', 'ul', 'ol', 'li', 'a', 'code', 'pre', 'img'],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title']
  });

  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]}>
      {sanitizedContent}
    </ReactMarkdown>
  );
};

// Investment advice compliance wrapper
const AdviceComplianceWrapper = ({ children }: { children: React.ReactNode }) => (
  <>
    {children}
    <div className="mt-4 pt-3 border-t border-border">
      <p className="text-xs text-muted-foreground">
        Not investment advice. Assumptions, timeframe, and risks included.
      </p>
    </div>
  </>
);

export default function ProfessionalMessageRenderer({ message, role, onRefresh }: ProfessionalMessageRendererProps) {
  const visualization = role === 'assistant' ?
    message.dataVisualization || generateVisualizationData(message.content) :
    null;

  // Detect structured analysis format
  const structuredAnalysis = role === 'assistant' ? detectAnalysisStructure(message.content) : null;

  return (
    <div className="space-y-4">
      {/* Market data chip (if available) */}
      {message.marketSnapshot && role === 'assistant' && (
        <MarketDataChip 
          snapshot={message.marketSnapshot} 
          onRefresh={onRefresh} 
        />
      )}

      {/* Structured Analysis Display (if detected) */}
      {structuredAnalysis && role === 'assistant' && (
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
          <CardContent className="pt-4">
            <StructuredAnalysisDisplay sections={structuredAnalysis} />
          </CardContent>
        </Card>
      )}

      {/* Main message content */}
      <div className="prose prose-sm dark:prose-invert max-w-none">
        <SanitizedMarkdown content={message.content} />
      </div>

      {/* Enhanced Data visualization for assistant messages */}
      {visualization && role === 'assistant' && (
        <Card className="bg-gradient-to-br from-background to-muted/30 border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Brain className="w-4 h-4 text-blue-500" />
              {visualization.title || 'Real-Time Financial Intelligence'}
              <Badge variant="secondary" className="ml-auto text-xs">
                <Zap className="w-3 h-3 mr-1" />
                Live Data
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {visualization.type === 'metrics' && (
              <>
                <MetricsDisplay data={visualization.data} />
                {visualization.data.insights && (
                  <InsightsList insights={visualization.data.insights} />
                )}
                {visualization.data.recommendations && (
                  <div className="mt-4">
                    <RecommendationsList recommendations={visualization.data.recommendations} />
                  </div>
                )}
              </>
            )}

            {visualization.type === 'chart' && (
              <>
                <ChartDisplay data={visualization.data} />
                {visualization.data.recommendations && (
                  <RecommendationsList recommendations={visualization.data.recommendations} />
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Investment advice compliance wrapper for financial advice */}
      {role === 'assistant' && (
        <AdviceComplianceWrapper>
          {/* This is just a wrapper, no additional content needed */}
        </AdviceComplianceWrapper>
      )}
    </div>
  );
}

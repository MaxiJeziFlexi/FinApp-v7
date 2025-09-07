import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ThinkingAnimation from './ThinkingAnimation';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, DollarSign, Target, AlertCircle, CheckCircle, Brain, Search, BarChart3, Zap, RefreshCw, Clock, Loader2 } from 'lucide-react';
import DOMPurify from 'dompurify';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

interface FinancialVisualization {
  type: '3DChart';
  chart: string;
  nodes: Array<{id: string, value: number, position: [number, number, number]}>;
  edges: Array<{from: string, to: string, label: string}>;
  suggestions: string[];
}

interface MessageData {
  content: string;
  visualization?: FinancialVisualization;
  dataVisualization?: {
    type: 'chart' | 'metrics' | 'comparison' | 'recommendation';
    data: any;
    title?: string;
  };
  marketSnapshot?: {
    symbol: string;
    price: number;
    change24hPct: number;
    volume24h: number;
    marketCap: number;
    timestamp: number;
    sources: string[];
    tolerancePct: number;
    stale: boolean;
  };
  analysis?: {
    methodology: string;
    dataRequirements: string[];
    gathering: string;
    assessment: string;
    recommendation: string;
  };
  visuals?: {
    metrics: Array<{
      label: string;
      value: string;
    }>;
    charts: Array<{
      type: string;
      title: string;
      xKey: string;
      yKey: string;
      data: any[];
    }>;
  };
  thinking?: string;
  responseTime?: number;
  model?: string;
  metadata?: {
    processingStages?: {
      analyzing?: boolean;
      gatheringData?: boolean;
      synthesizing?: boolean;
      responding?: boolean;
    };
  };
}

const ThreeJSVisualization = ({ visualization }: { visualization: FinancialVisualization }) => {
  return (
    <div className="w-full h-96 bg-gray-50 rounded-lg overflow-hidden">
      <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} />
        {visualization.nodes.map((node) => (
          <mesh key={node.id} position={node.position}>
            <sphereGeometry args={[0.2 + (node.value / 10000), 16, 16]} />
            <meshStandardMaterial color="#3b82f6" />
          </mesh>
        ))}
        <OrbitControls enableZoom={true} enablePan={true} />
      </Canvas>
      {visualization.suggestions.length > 0 && (
        <div className="p-4 bg-white border-t">
          <h4 className="font-medium mb-2">AI Suggestions:</h4>
          <ul className="space-y-1">
            {visualization.suggestions.map((suggestion, i) => (
              <li key={i} className="text-sm">• {suggestion}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

interface ProfessionalMessageRendererProps {
  message: MessageData;
  role: 'user' | 'assistant';
  onRefresh?: (messageId: string) => void;
  messageId?: string;
  settings?: {
    showThinkingProcess?: boolean;
    showActions?: boolean;
    showAnalysisSteps?: boolean;
  };
}

const MetricsDisplay = ({ data }: { data: any }) => {
  if (!data || !data.keyMetrics || !Array.isArray(data.keyMetrics)) {
    return null;
  }
  
  return (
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
};

const generateVisualizationData = (content: string) => {
  const lowerContent = content.toLowerCase();
  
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
          'Allocate 5-10% of portfolio to crypto assets',
          'Set stop-loss at $58,000 support level',
          'Rebalance quarterly to maintain target allocation'
        ]
      }
    };
  }

  return null;
};

export default function ProfessionalMessageRenderer({ 
  message, 
  role, 
  onRefresh,
  settings = {
    showThinkingProcess: true,
    showActions: true,
    showAnalysisSteps: true
  }
}: ProfessionalMessageRendererProps) {
  const visualization = role === 'assistant' ? message.visualization : null;
  const structuredAnalysis = role === 'assistant' ? message.analysis : null;
  const visuals = message.visuals || null;
  const actions = message.metadata?.actionsTaken || [];

  return (
    <div className="space-y-4">
      {role === 'assistant' && message.visualization && (
        <ThreeJSVisualization visualization={message.visualization} />
      )}
      
      {visuals?.metrics && <MetricsDisplay data={visuals} />}
      
      <div className="prose prose-sm dark:prose-invert max-w-none">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {message.content}
        </ReactMarkdown>
      </div>

      {structuredAnalysis && (
        <div className="space-y-4">
          <h3 className="font-semibold">Analysis Breakdown</h3>
          <div className="grid gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Methodology</CardTitle>
              </CardHeader>
              <CardContent>
                <p>{structuredAnalysis.methodology}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Recommendation</CardTitle>
              </CardHeader>
              <CardContent>
                <p>{structuredAnalysis.recommendation}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {actions.length > 0 && settings.showActions && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Zap className="w-4 h-4 text-green-500" />
            <span>Actions Taken</span>
          </div>
          <div className="space-y-2 pl-6">
            {actions.map((action, index) => (
              <div key={index} className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-500" />
                <span className="text-sm">{action.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

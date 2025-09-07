import React from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

interface FinancialVisualization {
  type: '3DChart';
  chart: string;
  nodes: Array<{id: string, value: number, position: [number, number, number]}>;
  edges: Array<{from: string, to: string, label: string}>;
  suggestions: string[];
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

const VisualizationTest = () => {
  const testVisualizations = {
    budgetAllocation: {
      type: '3DChart',
      chart: 'budgetAllocation',
      nodes: [
        { id: 'revenue', value: 120000, position: [0, 1, 0] },
        { id: 'expenses', value: 80000, position: [2, -1, 0] },
        { id: 'salaries', value: 40000, position: [1, -2, 1] },
        { id: 'marketing', value: 15000, position: [3, -1, -1] },
        { id: 'rd', value: 10000, position: [1, 1, 1] },
        { id: 'profit', value: 40000, position: [0, 3, 0] }
      ],
      edges: [
        { from: 'revenue', to: 'expenses', label: 'cash flow' },
        { from: 'expenses', to: 'salaries', label: '40%' },
        { from: 'expenses', to: 'marketing', label: '15%' },
        { from: 'expenses', to: 'rd', label: '10%' },
        { from: 'revenue', to: 'profit', label: 'net' }
      ],
      suggestions: [
        "Reduce marketing expenses by 10% to increase profit margin",
        "Consider reallocating 5% from salaries to R&D for long-term growth"
      ]
    },
    marketTrends: {
      type: '3DChart',
      chart: 'marketTrends',
      nodes: [
        { id: 'btc', value: 63000, position: [0, 0, 0] },
        { id: 'eth', value: 3400, position: [1, 1, 0] },
        { id: 'sp500', value: 5200, position: [0, 2, 1] },
        { id: 'gold', value: 2300, position: [-1, 1, 0] },
        { id: 'oil', value: 85, position: [0, -1, -1] }
      ],
      edges: [
        { from: 'btc', to: 'eth', label: 'corr 0.85' },
        { from: 'sp500', to: 'gold', label: 'corr -0.45' },
        { from: 'oil', to: 'sp500', label: 'corr -0.72' }
      ],
      suggestions: [
        "Bitcoin and Ethereum show strong positive correlation",
        "Consider hedging S&P 500 exposure with gold",
        "Oil prices negatively correlated with equities"
      ]
    }
  };

  return (
    <div className="p-4 space-y-8">
      <h1 className="text-2xl font-bold">Financial Visualization Tests</h1>
      
      <div>
        <h2 className="text-xl font-semibold mb-2">Budget Allocation</h2>
        <ThreeJSVisualization visualization={testVisualizations.budgetAllocation} />
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-2">Market Trends</h2>
        <ThreeJSVisualization visualization={testVisualizations.marketTrends} />
      </div>
    </div>
  );
};

export default VisualizationTest;

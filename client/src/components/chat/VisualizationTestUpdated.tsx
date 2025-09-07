import React from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useAuth } from '@/hooks/useAuth';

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
  const { user } = useAuth();
  const isAdvisor = user?.systemRole === 'ADVISOR';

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

  // Normal user response
  const normalUserResponse = (
    <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
      <div className="flex">
        <div className="ml-3">
          <p className="text-sm text-yellow-700">
            However, I must reiterate that as an AI, I am unable to access or present real-time data. Various software and platforms out there can provide you with 3D visualization of real-time financial data. Tools like Tableau, Power BI, or D3.js are often used for these purposes.
          </p>
          <p className="text-sm text-yellow-700 mt-2">
            These tools allow you to plot the data on a three-dimensional graph, with axes typically representing factors like time, price, volume of transactions, or any other relevant parameter. This three-dimensional view can provide a more detailed and dynamic understanding of the data.
          </p>
          <p className="text-sm text-yellow-700 mt-2">
            Please remember, the accuracy and reliability of the data depend heavily on the source from which it's obtained. Always ensure you're using a reliable source for your data, and interpret the visualizations in the context of broader market trends and your individual financial goals.
          </p>
          <p className="text-sm text-yellow-700 mt-2">
            As with any financial decisions, I strongly recommend consulting with a certified financial advisor to understand the implications and risks. They can provide personalized advice based on your individual financial situation and goals.
          </p>
        </div>
      </div>
    </div>
  );

  // Advisor response
  const advisorResponse = (
    <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6">
      <div className="flex">
        <div className="ml-3">
          <p className="text-sm text-blue-700">
            Yes, from a coding perspective, it is indeed possible to create a 3D visualization of real-time financial data. You would need to integrate your application with a real-time financial data API and then use a data visualization library to create the graph. Here's a broad outline of the process:
          </p>
          <p className="text-sm text-blue-700 mt-2 font-medium">Choose Data API:</p>
          <p className="text-sm text-blue-700">
            First, you'll need to decide on a data provider. Financial data APIs like Alpha Vantage, IEX Cloud, or Intrinio provide real-time stock prices, historical data, and various other financial metrics.
          </p>
          <p className="text-sm text-blue-700 mt-2 font-medium">Set Up API in Your Application:</p>
          <p className="text-sm text-blue-700">
            Once you've chosen an API, you'll need to include the appropriate SDK or library in your Visual Studio project and configure an API key for authentication.
          </p>
          <p className="text-sm text-blue-700 mt-2 font-medium">Fetch and Process Data:</p>
          <p className="text-sm text-blue-700">
            Write code to fetch and process data from the API. Typically, this involves making HTTP requests and parsing the returned JSON data.
          </p>
          <p className="text-sm text-blue-700 mt-2 font-medium">Choose Visualization Library:</p>
          <p className="text-sm text-blue-700">
            Choose a data visualization library that supports 3D graphs. D3.js is a powerful option, but it has a steep learning curve. Three.js is another option that's specifically designed for 3D visuals. There are also plugins for these libraries that make creating 3D graphs easier.
          </p>
          <p className="text-sm text-blue-700 mt-2 font-medium">Create the Graph:</p>
          <p className="text-sm text-blue-700">
            Use the visualization library to create the 3D graph. This will involve mapping your financial data to the graph's axes and potentially animating the graph to show changes over time.
          </p>
          <p className="text-sm text-blue-700 mt-2 font-medium">Testing:</p>
          <p className="text-sm text-blue-700">
            Test your application thoroughly to ensure the visualization is accurate and updates correctly with real-time data.
          </p>
          <p className="text-sm text-blue-700 mt-2">
            Remember, while this process will give you a real-time 3D visualization of financial data, it won't provide any sort of analysis or predictions. Interpreting financial data is complex and requires a deep understanding of the markets. Always consult with a financial advisor before making investment decisions based on these visualizations.
          </p>
          <p className="text-sm text-blue-700 mt-2">
            Also, keep in mind that real-time data APIs often have usage limits, especially for free accounts, and may not be suitable for applications that require high-frequency data updates.
          </p>
          <p className="text-sm text-blue-700 mt-2">
            <strong>Sources:</strong> OpenAI Knowledge Base, Alpha Vantage, IEX Cloud, Intrinio, D3.js, Three.js.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-4 space-y-8">
      <h1 className="text-2xl font-bold">Financial Visualization Tests</h1>

      {isAdvisor ? advisorResponse : normalUserResponse}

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

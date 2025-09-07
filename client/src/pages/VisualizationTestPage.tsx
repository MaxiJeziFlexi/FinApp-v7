import React from 'react';
import VisualizationTest from '../components/chat/VisualizationTestUpdated';

const VisualizationTestPage = () => {
  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">3D Financial Visualization Test</h1>
        <p className="mt-2 text-gray-600">
          This page demonstrates the 3D financial visualization capabilities of the application.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Test Instructions</h2>
        <ul className="list-disc pl-5 space-y-2 mb-6">
          <li>Rotate the visualization by clicking and dragging with your mouse</li>
          <li>Zoom in/out using your mouse scroll wheel</li>
          <li>Pan the view by right-clicking and dragging</li>
          <li>Check the AI suggestions below each visualization</li>
          <li>Verify that all nodes and edges are rendered correctly</li>
        </ul>

        <VisualizationTest />
      </div>
    </div>
  );
};

export default VisualizationTestPage;

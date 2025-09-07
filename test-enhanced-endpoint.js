// Simple test script to verify the enhanced LLM chat endpoint
const fetch = require('node-fetch');

async function testEnhancedEndpoint() {
  try {
    console.log('Testing enhanced LLM chat endpoint...');

    const response = await fetch('http://localhost:5000/api/chat/enhanced-llm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        conversationId: 'test-conversation-123',
        message: 'Can you show me a 3D visualization of my portfolio allocation with stocks, bonds, and real estate?',
        userId: 1,
        advisorId: 1
      })
    });

    const data = await response.json();
    console.log('Response status:', response.status);
    console.log('Response data:', JSON.stringify(data, null, 2));

    if (data.success && data.visualization) {
      console.log('\n✅ Success! Visualization generated:');
      console.log('Visualization type:', data.visualization.type);
      console.log('Chart type:', data.visualization.chart);
      console.log('Number of nodes:', data.visualization.nodes?.length || 0);
      console.log('Number of edges:', data.visualization.edges?.length || 0);
      console.log('Suggestions:', data.visualization.suggestions);
    } else {
      console.log('\n❌ No visualization generated or request failed');
    }
  } catch (error) {
    console.error('Error testing endpoint:', error);
  }
}

testEnhancedEndpoint();

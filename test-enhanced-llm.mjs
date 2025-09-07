// Comprehensive test suite for enhanced LLM capabilities
import fetch from 'node-fetch';

// Configuration
const SERVER_URL = 'http://localhost:5000';
const API_ENDPOINT = '/api/chat/enhanced-llm';

// Test cases
const testCases = [
  {
    name: 'Portfolio Visualization',
    message: 'Can you show me a 3D visualization of my portfolio allocation with stocks, bonds, and real estate?',
    expected: {
      hasVisualization: true,
      visualizationType: '3DChart',
      chartType: 'portfolioAllocation'
    }
  },
  {
    name: 'Market Trends Analysis',
    message: 'Show me current market trends for tech stocks and create a 3D visualization of their performance.',
    expected: {
      hasVisualization: true,
      visualizationType: '3DChart',
      chartType: 'marketTrends'
    }
  },
  {
    name: 'Budget Analysis',
    message: 'I have $120,000 annual revenue and $80,000 expenses. Can you visualize my budget allocation?',
    expected: {
      hasVisualization: true,
      visualizationType: '3DChart',
      chartType: 'budgetFlow'
    }
  },
  {
    name: 'Business Process Visualization',
    message: 'Create a 3D visualization of a business process for a startup company.',
    expected: {
      hasVisualization: true,
      visualizationType: '3DChart',
      chartType: 'businessProcess'
    }
  },
  {
    name: 'Real-time Stock Data',
    message: 'What is the current price of Apple stock and can you show me its performance in a 3D chart?',
    expected: {
      hasVisualization: true,
      hasRealTimeData: true
    }
  },
  {
    name: 'Deep Financial Analysis',
    message: 'Analyze the impact of recent interest rate changes on the housing market with 3D visualization.',
    expected: {
      hasVisualization: true,
      hasDeepAnalysis: true
    }
  },
  {
    name: 'Cryptocurrency Analysis',
    message: 'Show me a 3D visualization comparing Bitcoin, Ethereum, and other major cryptocurrencies.',
    expected: {
      hasVisualization: true,
      visualizationType: '3DChart'
    }
  },
  {
    name: 'Commodity Trading',
    message: 'Visualize the price trends of gold, silver, and oil in a 3D chart.',
    expected: {
      hasVisualization: true,
      visualizationType: '3DChart'
    }
  }
];

// Test runner
async function runTests() {
  console.log('🚀 Starting Enhanced LLM Test Suite\n');

  const results = {
    passed: 0,
    failed: 0,
    details: []
  };

  for (const testCase of testCases) {
    console.log(`🔍 Running test: ${testCase.name}`);

    try {
      const response = await fetch(`${SERVER_URL}${API_ENDPOINT}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversationId: `test-${Date.now()}`,
          message: testCase.message,
          userId: 1,
          advisorId: 1
        })
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(`API request failed: ${data.message || 'Unknown error'}`);
      }

      // Test results
      const testResult = {
        name: testCase.name,
        passed: true,
        details: {},
        errors: []
      };

      // Check if visualization was generated
      if (testCase.expected.hasVisualization) {
        testResult.details.hasVisualization = !!data.visualization;
        if (!data.visualization) {
          testResult.passed = false;
          testResult.errors.push('Expected visualization but none was generated');
        }
      }

      // Check visualization type
      if (testCase.expected.visualizationType && data.visualization) {
        testResult.details.visualizationType = data.visualization.type === testCase.expected.visualizationType;
        if (data.visualization.type !== testCase.expected.visualizationType) {
          testResult.passed = false;
          testResult.errors.push(`Expected visualization type ${testCase.expected.visualizationType} but got ${data.visualization.type}`);
        }
      }

      // Check chart type
      if (testCase.expected.chartType && data.visualization) {
        testResult.details.chartType = data.visualization.chart === testCase.expected.chartType;
        if (data.visualization.chart !== testCase.expected.chartType) {
          testResult.passed = false;
          testResult.errors.push(`Expected chart type ${testCase.expected.chartType} but got ${data.visualization.chart}`);
        }
      }

      // Check if real-time data was used
      if (testCase.expected.hasRealTimeData) {
        testResult.details.hasRealTimeData = !!(data.metadata && data.metadata.comprehensiveData && data.metadata.comprehensiveData.marketData);
        if (!testResult.details.hasRealTimeData) {
          testResult.passed = false;
          testResult.errors.push('Expected real-time data but none was found');
        }
      }

      // Check if deep analysis was performed
      if (testCase.expected.hasDeepAnalysis) {
        testResult.details.hasDeepAnalysis = (data.metadata && data.metadata.analysisDepth === 'advanced');
        if (!testResult.details.hasDeepAnalysis) {
          testResult.passed = false;
          testResult.errors.push('Expected deep analysis but analysis depth was not advanced');
        }
      }

      // Log test results
      if (testResult.passed) {
        console.log(`  ✅ PASSED: ${testCase.name}`);
        results.passed++;
      } else {
        console.log(`  ❌ FAILED: ${testCase.name}`);
        console.log(`     Errors: ${testResult.errors.join(', ')}`);
        results.failed++;
      }

      // Log detailed results
      console.log(`     Visualization: ${testResult.details.hasVisualization ? 'Yes' : 'No'}`);
      if (data.visualization) {
        console.log(`     Type: ${data.visualization.type}`);
        console.log(`     Chart: ${data.visualization.chart}`);
        console.log(`     Nodes: ${data.visualization.nodes?.length || 0}`);
        console.log(`     Edges: ${data.visualization.edges?.length || 0}`);
      }
      if (data.metadata) {
        console.log(`     Analysis Depth: ${data.metadata.analysisDepth || 'unknown'}`);
        console.log(`     Response Time: ${data.metadata.responseTime || 'unknown'}ms`);
      }
      console.log(`     Response Length: ${data.response?.length || 0} characters`);
      console.log('');

      results.details.push(testResult);

    } catch (error) {
      console.log(`  ❌ ERROR: ${testCase.name} - ${error.message}`);
      results.failed++;

      results.details.push({
        name: testCase.name,
        passed: false,
        details: {},
        errors: [error.message]
      });
    }
  }

  // Summary
  console.log('\n📊 Test Summary');
  console.log('================');
  console.log(`Total Tests: ${testCases.length}`);
  console.log(`Passed: ${results.passed}`);
  console.log(`Failed: ${results.failed}`);
  console.log(`Success Rate: ${Math.round((results.passed / testCases.length) * 100)}%`);

  // Detailed results
  console.log('\n📋 Detailed Results');
  console.log('==================');
  results.details.forEach(result => {
    console.log(`${result.passed ? '✅' : '❌'} ${result.name}`);
    if (result.errors.length > 0) {
      console.log(`   Errors: ${result.errors.join(', ')}`);
    }
  });

  return results;
}

// Intent recognition test
async function testIntentRecognition() {
  console.log('\n🧠 Testing Intent Recognition\n');

  const testMessages = [
    'Show me my portfolio',
    'What is the current price of Bitcoin?',
    'Analyze the market trends',
    'Create a budget for me',
    'Help me plan my retirement',
    'Should I invest in stocks now?',
    'How is the real estate market doing?',
    'Show me commodity prices'
  ];

  for (const message of testMessages) {
    try {
      const response = await fetch(`${SERVER_URL}/api/chat/test-enhanced-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message
        })
      });

      const data = await response.json();

      if (data.success && data.intent) {
        console.log(`🔍 "${message}"`);
        console.log(`   Intent: ${data.intent.primaryIntent}`);
        console.log(`   Confidence: ${data.intent.confidence}`);
        console.log(`   Needs Real-time Data: ${data.intent.needsRealTimeData}`);
        console.log(`   Supports Visualization: ${data.intent.supportsVisualization}`);
        console.log('');
      } else {
        console.log(`❌ Failed to recognize intent for: "${message}"`);
        console.log('');
      }
    } catch (error) {
      console.log(`❌ Error testing intent for "${message}": ${error.message}`);
      console.log('');
    }
  }
}

// Performance test
async function testPerformance() {
  console.log('\n⏱️ Testing Performance\n');

  const message = 'Show me a 3D visualization of a diversified investment portfolio.';
  const iterations = 5;
  const responseTimes = [];

  for (let i = 0; i < iterations; i++) {
    try {
      const startTime = Date.now();

      const response = await fetch(`${SERVER_URL}${API_ENDPOINT}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversationId: `perf-test-${Date.now()}-${i}`,
          message,
          userId: 1,
          advisorId: 1
        })
      });

      const data = await response.json();
      const endTime = Date.now();

      if (data.success) {
        const responseTime = endTime - startTime;
        responseTimes.push(responseTime);
        console.log(`✅ Request ${i+1}: ${responseTime}ms`);
      } else {
        console.log(`❌ Request ${i+1}: Failed - ${data.message}`);
      }
    } catch (error) {
      console.log(`❌ Request ${i+1}: Error - ${error.message}`);
    }
  }

  if (responseTimes.length > 0) {
    const avgTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
    const minTime = Math.min(...responseTimes);
    const maxTime = Math.max(...responseTimes);

    console.log('\n📊 Performance Metrics');
    console.log('====================');
    console.log(`Average Response Time: ${avgTime.toFixed(2)}ms`);
    console.log(`Minimum Response Time: ${minTime}ms`);
    console.log(`Maximum Response Time: ${maxTime}ms`);
    console.log(`Successful Requests: ${responseTimes.length}/${iterations}`);
  }
}

// Run all tests
async function runAllTests() {
  try {
    await runTests();
    await testIntentRecognition();
    await testPerformance();

    console.log('\n🎉 All tests completed!');
  } catch (error) {
    console.error('❌ Test suite failed:', error);
  }
}

// Export test functions
export {
  runTests,
  testIntentRecognition,
  testPerformance,
  runAllTests
};

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllTests();
}

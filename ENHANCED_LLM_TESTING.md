# Enhanced LLM Testing Suite

This document provides instructions for testing the enhanced LLM capabilities of your financial advisor agent.

## Prerequisites

1. Make sure your server is running on `http://localhost:5000`
2. Ensure you have Node.js installed
3. Install required dependencies:
   ```bash
   npm install node-fetch
   ```

## Test Suite Overview

The test suite (`test-enhanced-llm.js`) includes three main testing components:

1. **Functional Tests** - Verifies that the enhanced LLM capabilities are working correctly
2. **Intent Recognition Tests** - Tests the agent's ability to correctly identify user intents
3. **Performance Tests** - Measures response times and reliability

## Running the Tests

### Run All Tests

To run the complete test suite:

```bash
node test-enhanced-llm.js
```

### Run Specific Tests

You can also run specific test components programmatically:

```javascript
const { runTests, testIntentRecognition, testPerformance } = require('./test-enhanced-llm');

// Run only functional tests
runTests();

// Run only intent recognition tests
testIntentRecognition();

// Run only performance tests
testPerformance();
```

## Test Cases

### Functional Tests

The functional tests include the following test cases:

1. **Portfolio Visualization** - Tests 3D portfolio allocation visualization
2. **Market Trends Analysis** - Tests market trends visualization with real-time data
3. **Budget Analysis** - Tests budget flow visualization
4. **Business Process Visualization** - Tests business process visualization
5. **Real-time Stock Data** - Tests real-time stock data visualization
6. **Deep Financial Analysis** - Tests deep analysis capabilities
7. **Cryptocurrency Analysis** - Tests cryptocurrency comparison visualization
8. **Commodity Trading** - Tests commodity price trend visualization

### Intent Recognition Tests

Tests the agent's ability to correctly identify various financial intents:

- Portfolio management
- Price inquiries
- Market analysis
- Budget planning
- Retirement planning
- Investment advice
- Real estate inquiries
- Commodity prices

### Performance Tests

Measures response times and reliability by running multiple requests and calculating:

- Average response time
- Minimum and maximum response times
- Success rate

## Interpreting Results

### Functional Test Results

Each functional test will show:
- ✅ PASSED or ❌ FAILED
- Whether a visualization was generated
- Visualization type and chart type
- Number of nodes and edges in the visualization
- Analysis depth
- Response time
- Response length

### Intent Recognition Results

Each intent test will show:
- The recognized intent
- Confidence level
- Whether real-time data is needed
- Whether visualization is supported

### Performance Test Results

Performance tests will show:
- Response time for each request
- Average, minimum, and maximum response times
- Success rate

## Troubleshooting

### Common Issues

1. **Server Not Running**
   - Make sure your server is running on `http://localhost:5000`
   - Check that the enhanced LLM endpoint is available

2. **Missing Dependencies**
   - Install `node-fetch`: `npm install node-fetch`

3. **API Key Issues**
   - Verify your OpenAI and Perplexity API keys are correctly set in your `.env` file
   - Check that the keys are valid and have sufficient credits

4. **Test Failures**
   - Check the server logs for error messages
   - Verify that the enhanced LLM service is properly integrated

### Expected Results

A fully functional enhanced LLM system should:

1. Generate appropriate 3D visualizations for financial queries
2. Use real-time data when requested
3. Perform deep analysis when needed
4. Correctly identify user intents with high confidence
5. Respond within a reasonable time (typically under 10 seconds)

## Next Steps

After running the tests:

1. Analyze the results to identify any issues
2. Check failed tests and review error messages
3. Optimize performance if response times are too high
4. Improve intent recognition if confidence scores are low
5. Enhance visualization quality if needed

## Customizing Tests

You can customize the test suite by:

1. Adding new test cases to the `testCases` array
2. Modifying expected results for existing tests
3. Adding new test messages for intent recognition
4. Adjusting performance test parameters (iterations, etc.)

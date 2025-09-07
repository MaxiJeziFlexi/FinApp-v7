# Financial Visualization Enhanced Chat

This document describes the enhanced chat functionality with financial visualization capabilities.

## Overview

The Financial Visualization Enhanced Chat feature transforms the standard chat interface into an interactive financial planning and analysis tool. It provides real-time 3D visualizations of financial data, allowing users to better understand their financial situation and make informed decisions.

## Key Features

1. **Advanced Financial Reasoning**
   - Analyzes user financial data from the database
   - Detects trends (Bull/Bear markets), liquidity, savings progress, debt levels, and investment performance
   - Provides business strategies, budget allocations, hedging options, and scenario planning

2. **Real-Time 3D Visualizations**
   - Generates interactive 3D models in JSON format for rendering via React Three Fiber + Three.js
   - Supports multiple visualization types:
     - Financial charts (3D bar, pie, flow)
     - Budget allocation maps
     - Business process flows
     - Market trend graphs
     - Interactive project planning boards

3. **AI-Supported Collaboration**
   - Works with multiple users in real-time via WebSockets
   - Suggests modifications directly on 3D visualizations
   - Provides reasoning behind each suggestion

4. **Context Awareness**
   - Adapts behavior based on role-based access control (RBAC)
   - Maintains session continuity to recall previous decisions and visualizations

## API Endpoints

### Main Chat Endpoint
- **URL**: `/api/chat/send-with-visualization`
- **Method**: POST
- **Description**: Send a message to the financial AI agent and receive a response with optional visualization

#### Request Body
```json
{
  "conversationId": "string",
  "message": "string",
  "userId": "number",
  "advisorId": "number"
}
```

#### Response
```json
{
  "success": true,
  "response": "string",
  "model": "string",
  "messageId": "number",
  "intent": {
    "primaryIntent": "string",
    "confidence": "number",
    "needsRealTimeData": "boolean",
    "entities": "array",
    "queryType": "string",
    "userLevel": "string",
    "urgency": "string",
    "sentiment": "string",
    "financialInstruments": "array"
  },
  "realTimeData": "object",
  "visualization": {
    "type": "3DChart",
    "chart": "budgetFlow",
    "nodes": [
      {
        "id": "string",
        "value": "number",
        "position": [number, number, number],
        "label": "string",
        "color": "string",
        "size": "number"
      }
    ],
    "edges": [
      {
        "from": "string",
        "to": "string",
        "label": "string",
        "value": "number",
        "color": "string"
      }
    ],
    "suggestions": ["string"]
  },
  "responseTime": "number"
}
```

### Test Intent Recognition
- **URL**: `/api/chat/test-intent-visualization`
- **Method**: POST
- **Description**: Test the intent recognition functionality

#### Request Body
```json
{
  "message": "string"
}
```

#### Response
```json
{
  "success": true,
  "intent": {
    "primaryIntent": "string",
    "confidence": "number",
    "needsRealTimeData": "boolean",
    "entities": "array",
    "queryType": "string",
    "userLevel": "string",
    "urgency": "string",
    "sentiment": "string",
    "financialInstruments": "array"
  }
}
```

## Implementation Details

The visualization-enhanced chat functionality is implemented across several files:

1. **Financial Visualization Service** (`server/services/financialVisualizationService.ts`)
   - Handles the generation of 3D visualizations based on financial data
   - Supports different visualization types: budgetFlow, marketTrends, portfolioAllocation, businessProcess

2. **Enhanced Chat with Visualization Service** (`server/services/enhancedChatWithVisualizationService.ts`)
   - Extends the basic chat service with visualization capabilities
   - Integrates with the financial visualization service

3. **Routes Handler** (`server/routes-enhanced-chat-visualization.ts`)
   - Defines the API endpoints for the visualization-enhanced chat
   - Handles WebSocket updates for real-time feedback

4. **Main Routes** (`server/routes-with-visualization.ts`)
   - Includes the visualization-enhanced chat endpoints in the application

## Usage Examples

### Budget Analysis
When a user asks for budget analysis, the system will:
1. Analyze the user's intent
2. Fetch relevant financial data
3. Generate a 3D budget flow visualization
4. Provide recommendations based on the analysis

### Portfolio Analysis
When a user requests portfolio analysis, the system will:
1. Identify the user's investment holdings
2. Fetch current market data
3. Generate a 3D portfolio allocation visualization
4. Provide insights on diversification and performance

### Business Planning
When a user asks for business planning assistance, the system will:
1. Understand the business context
2. Generate a 3D business process flow
3. Provide suggestions for optimization

## Frontend Integration

The frontend should:
1. Use the `/api/chat/send-with-visualization` endpoint for chat interactions
2. Check for the presence of a visualization object in the response
3. If present, render the 3D visualization using React Three Fiber + Three.js
4. Display the suggestions provided by the AI agent

## Future Enhancements

Potential future improvements include:
1. More visualization types and customization options
2. Interactive manipulation of visualizations
3. Integration with more data sources
4. Enhanced collaboration features

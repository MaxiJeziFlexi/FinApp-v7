const EnhancedChatService = require('../services/enhancedChatService');

async function testChatSystem() {
  const chatService = new EnhancedChatService();

  const testMessages = [
    "I need help with investment advice",
    "CFD Coffee price",
    "What's happening with Bitcoin today?",
    "Apple stock price and should I buy?"
  ];

  for (const message of testMessages) {
    console.log(`\n🧪 Testing: "${message}"`);

    try {
      const response = await chatService.processUserMessage(message);
      console.log(`✅ Success:`, response.metadata.intent);
      console.log(`📊 Real-time data:`, Object.keys(response.metadata.realTimeData || {}));
    } catch (error) {
      console.error(`❌ Error:`, error.message);
    }
  }
}

testChatSystem();

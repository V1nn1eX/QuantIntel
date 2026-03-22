
import { MessageValidator } from './websocketService';

const tests = [
  {
    name: 'Valid Depth Message Envelope',
    test: () => MessageValidator.isValidEnvelope({ stream: 'btcusdt@depth20', data: {} }),
    expected: true
  },
  {
    name: 'Invalid Envelope (Missing stream)',
    test: () => MessageValidator.isValidEnvelope({ data: {} }),
    expected: false
  },
  {
    name: 'Invalid Envelope (Missing data)',
    test: () => MessageValidator.isValidEnvelope({ stream: 'btcusdt@depth20' }),
    expected: false
  },
  {
    name: 'Valid Depth Data',
    test: () => MessageValidator.isDepthMessage({
      bids: [['100', '1']],
      asks: [['101', '1']],
      lastUpdateId: 12345
    }),
    expected: true
  },
  {
    name: 'Invalid Depth Data (Missing bids)',
    test: () => MessageValidator.isDepthMessage({
      asks: [['101', '1']],
      lastUpdateId: 12345
    }),
    expected: false
  },
  {
    name: 'Valid Trade Data',
    test: () => MessageValidator.isTradeMessage({
      a: 123,
      p: '100.0',
      q: '1.0',
      T: 1600000000000,
      m: true
    }),
    expected: true
  },
  {
    name: 'Invalid Trade Data (Wrong types)',
    test: () => MessageValidator.isTradeMessage({
      a: '123', // Should be number
      p: 100.0, // Should be string
      q: '1.0',
      T: 1600000000000,
      m: 'true' // Should be boolean
    }),
    expected: false
  }
];

let failed = false;
console.log('Running WebSocket Validator Tests...');
tests.forEach(t => {
  const result = t.test();
  if (result === t.expected) {
    console.log(`✅ PASSED: ${t.name}`);
  } else {
    console.error(`❌ FAILED: ${t.name}. Expected ${t.expected}, got ${result}`);
    failed = true;
  }
});

if (failed) {
  process.exit(1);
} else {
  console.log('\nAll tests passed successfully!');
}

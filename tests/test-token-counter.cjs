/**
 * Token Counter Test
 *
 * Tests the /v1/messages/count_tokens endpoint
 * Requires the proxy server to be running on port 8080
 */

const http = require('http');

const BASE_URL = 'localhost';
const PORT = 8080;

/**
 * Make a POST request to count_tokens endpoint
 */
function countTokensRequest(body) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const req = http.request({
            host: BASE_URL,
            port: PORT,
            path: '/v1/messages/count_tokens',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': 'test',
                'anthropic-version': '2023-06-01',
                'Content-Length': Buffer.byteLength(data)
            }
        }, res => {
            let fullData = '';
            res.on('data', chunk => fullData += chunk.toString());
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(fullData);
                    resolve({ ...parsed, statusCode: res.statusCode });
                } catch (e) {
                    reject(new Error(`Parse error: ${e.message}\nRaw: ${fullData.substring(0, 500)}`));
                }
            });
        });
        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

async function runTests() {
    console.log('=== Token Counter Tests ===\n');

    let passed = 0;
    let failed = 0;

    // Test 1: Basic token counting
    console.log('Test 1: Basic token counting with simple message');
    try {
        const result = await countTokensRequest({
            model: 'gemini-3-flash',
            messages: [
                { role: 'user', content: 'Hello, how are you?' }
            ]
        });

        if (result.statusCode === 200 && typeof result.input_tokens === 'number' && result.input_tokens > 0) {
            console.log(`  ✓ PASSED - Token count: ${result.input_tokens}`);
            passed++;
        } else {
            console.log(`  ✗ FAILED - Unexpected response:`, JSON.stringify(result).substring(0, 200));
            failed++;
        }
    } catch (error) {
        console.log(`  ✗ FAILED - Error: ${error.message}`);
        failed++;
    }

    // Test 2: Token counting with system prompt
    console.log('\nTest 2: Token counting with system prompt');
    try {
        const result = await countTokensRequest({
            model: 'gemini-3-flash',
            messages: [
                { role: 'user', content: 'Write a haiku about coding.' }
            ],
            system: 'You are a helpful assistant that writes poetry.'
        });

        if (result.statusCode === 200 && typeof result.input_tokens === 'number' && result.input_tokens > 0) {
            console.log(`  ✓ PASSED - Token count: ${result.input_tokens}`);
            passed++;
        } else {
            console.log(`  ✗ FAILED - Unexpected response:`, JSON.stringify(result).substring(0, 200));
            failed++;
        }
    } catch (error) {
        console.log(`  ✗ FAILED - Error: ${error.message}`);
        failed++;
    }

    // Test 3: Token counting with longer conversation
    console.log('\nTest 3: Token counting with multi-turn conversation');
    try {
        const result = await countTokensRequest({
            model: 'claude-sonnet-4-5-thinking',
            messages: [
                { role: 'user', content: 'What is the capital of France?' },
                { role: 'assistant', content: 'The capital of France is Paris.' },
                { role: 'user', content: 'What is its population?' }
            ]
        });

        if (result.statusCode === 200 && typeof result.input_tokens === 'number' && result.input_tokens > 0) {
            console.log(`  ✓ PASSED - Token count: ${result.input_tokens}`);
            passed++;
        } else {
            console.log(`  ✗ FAILED - Unexpected response:`, JSON.stringify(result).substring(0, 200));
            failed++;
        }
    } catch (error) {
        console.log(`  ✗ FAILED - Error: ${error.message}`);
        failed++;
    }

    // Test 4: Token counting with invalid request (missing messages)
    console.log('\nTest 4: Token counting with invalid request (missing messages)');
    try {
        const result = await countTokensRequest({
            model: 'gemini-3-flash'
        });

        if (result.statusCode === 400 && result.error?.type === 'invalid_request_error') {
            console.log(`  ✓ PASSED - Correctly rejected invalid request`);
            passed++;
        } else {
            console.log(`  ✗ FAILED - Should have returned 400 error:`, JSON.stringify(result).substring(0, 200));
            failed++;
        }
    } catch (error) {
        console.log(`  ✗ FAILED - Error: ${error.message}`);
        failed++;
    }

    // Test 5: Token counting with large content
    console.log('\nTest 5: Token counting with large content');
    try {
        const largeContent = 'Lorem ipsum dolor sit amet. '.repeat(100);
        const result = await countTokensRequest({
            model: 'gemini-3-flash',
            messages: [
                { role: 'user', content: largeContent }
            ]
        });

        if (result.statusCode === 200 && typeof result.input_tokens === 'number' && result.input_tokens > 100) {
            console.log(`  ✓ PASSED - Token count: ${result.input_tokens} (expected > 100 for large content)`);
            passed++;
        } else {
            console.log(`  ✗ FAILED - Unexpected response:`, JSON.stringify(result).substring(0, 200));
            failed++;
        }
    } catch (error) {
        console.log(`  ✗ FAILED - Error: ${error.message}`);
        failed++;
    }

    // Summary
    console.log('\n=== Test Summary ===');
    console.log(`Passed: ${passed}/${passed + failed}`);
    console.log(`Failed: ${failed}/${passed + failed}`);

    process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(error => {
    console.error('Test runner error:', error);
    process.exit(1);
});

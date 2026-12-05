#!/usr/bin/env node

/**
 * End-to-End Feature Test Script
 * Tests all 5 features with real API calls
 */

const BASE_URL = "http://localhost:8500";

// Test data
let authToken = null;
let testContactId = null;
let testCompanyId = null;
let testDealId = null;
let testTaskId = null;

async function makeRequest(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok && response.status !== 401) {
    const text = await response.text();
    throw new Error(`Request failed: ${response.status} ${text}`);
  }

  return response;
}

async function testLogin() {
  console.log("\n=== Testing Login ===");
  try {
    // Try to login with test credentials
    const response = await makeRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "test@example.com",
        password: "test123",
      }),
    });

    if (response.status === 401) {
      console.log("⚠️  Login failed - using existing token from browser");
      // We'll need to get a token from the browser
      return false;
    }

    const data = await response.json();
    authToken = data.token;
    console.log("✅ Login successful");
    return true;
  } catch (error) {
    console.log("⚠️  Login error:", error.message);
    return false;
  }
}

async function testDashboardStats() {
  console.log("\n=== Testing Dashboard Stats ===");
  try {
    const response = await makeRequest("/api/dashboard/stats");
    const data = await response.json();
    
    console.log("✅ Dashboard stats retrieved:");
    console.log(`   - Contacts: ${data.contacts}`);
    console.log(`   - Companies: ${data.companies}`);
    console.log(`   - Deals: ${data.deals.total} (Open: ${data.deals.open}, Closed: ${data.deals.closed})`);
    console.log(`   - Tasks: ${data.tasks.total} (Completed: ${data.tasks.completed}, Overdue: ${data.tasks.overdue})`);
    
    return true;
  } catch (error) {
    console.log("❌ Dashboard stats failed:", error.message);
    return false;
  }
}

async function testActivityFeed() {
  console.log("\n=== Testing Activity Feed ===");
  try {
    const response = await makeRequest("/api/dashboard/activity?limit=5");
    const data = await response.json();
    
    console.log(`✅ Activity feed retrieved: ${data.activity.length} items`);
    data.activity.slice(0, 3).forEach((item, i) => {
      console.log(`   ${i + 1}. ${item.type}: ${item.title}`);
    });
    
    return true;
  } catch (error) {
    console.log("❌ Activity feed failed:", error.message);
    return false;
  }
}

async function testAISuggestions() {
  console.log("\n=== Testing AI Suggestions ===");
  try {
    const response = await makeRequest("/api/ai/suggestions");
    const data = await response.json();
    
    console.log(`✅ AI suggestions retrieved: ${data.suggestions.length} suggestions`);
    data.suggestions.slice(0, 3).forEach((suggestion, i) => {
      console.log(`   ${i + 1}. [${suggestion.priority}] ${suggestion.title}`);
    });
    
    return true;
  } catch (error) {
    console.log("❌ AI suggestions failed:", error.message);
    return false;
  }
}

async function testAdvancedSearch() {
  console.log("\n=== Testing Advanced Search ===");
  try {
    const response = await makeRequest("/api/search", {
      method: "POST",
      body: JSON.stringify({
        query: "",
        type: "",
        limit: 10,
      }),
    });
    const data = await response.json();
    
    console.log("✅ Search results:");
    console.log(`   - Contacts: ${data.contacts.length}`);
    console.log(`   - Companies: ${data.companies.length}`);
    console.log(`   - Deals: ${data.deals.length}`);
    console.log(`   - Tasks: ${data.tasks.length}`);
    console.log(`   - Total: ${data.total}`);
    
    // Store IDs for bulk operations test
    if (data.contacts.length > 0) testContactId = data.contacts[0].id;
    if (data.companies.length > 0) testCompanyId = data.companies[0].id;
    if (data.deals.length > 0) testDealId = data.deals[0].id;
    if (data.tasks.length > 0) testTaskId = data.tasks[0].id;
    
    return true;
  } catch (error) {
    console.log("❌ Advanced search failed:", error.message);
    return false;
  }
}

async function testBulkOperations() {
  console.log("\n=== Testing Bulk Operations ===");
  
  if (!testContactId && !testCompanyId && !testDealId && !testTaskId) {
    console.log("⚠️  No test data available for bulk operations");
    return false;
  }
  
  try {
    // Test bulk update on tasks (mark as completed)
    if (testTaskId) {
      const response = await makeRequest("/api/bulk/tasks/update", {
        method: "POST",
        body: JSON.stringify({
          ids: [testTaskId],
          updates: { status: "completed" },
        }),
      });
      const data = await response.json();
      console.log(`✅ Bulk update tasks: ${data.message}`);
    }
    
    return true;
  } catch (error) {
    console.log("❌ Bulk operations failed:", error.message);
    return false;
  }
}

async function testExport() {
  console.log("\n=== Testing Export ===");
  try {
    // Test CSV export
    const response = await makeRequest("/api/export/contacts?format=csv");
    
    if (response.status === 200) {
      const contentType = response.headers.get("content-type");
      console.log(`✅ Export successful (Content-Type: ${contentType})`);
      
      // Don't read the full CSV, just verify it works
      return true;
    } else {
      console.log(`❌ Export failed: ${response.status}`);
      return false;
    }
  } catch (error) {
    console.log("❌ Export failed:", error.message);
    return false;
  }
}

async function runTests() {
  console.log("🚀 Starting End-to-End Feature Tests\n");
  console.log("=" .repeat(50));
  
  // Try to login first
  const loggedIn = await testLogin();
  
  if (!loggedIn) {
    console.log("\n⚠️  Could not authenticate. Tests will use unauthenticated requests.");
    console.log("   This will show 401 errors, which is expected behavior.\n");
  }
  
  const results = {
    dashboard: await testDashboardStats(),
    activity: await testActivityFeed(),
    ai: await testAISuggestions(),
    search: await testAdvancedSearch(),
    bulk: await testBulkOperations(),
    export: await testExport(),
  };
  
  console.log("\n" + "=".repeat(50));
  console.log("📊 Test Results Summary:");
  console.log("=".repeat(50));
  
  Object.entries(results).forEach(([feature, passed]) => {
    console.log(`${passed ? "✅" : "❌"} ${feature.charAt(0).toUpperCase() + feature.slice(1)}`);
  });
  
  const passed = Object.values(results).filter(Boolean).length;
  const total = Object.keys(results).length;
  
  console.log("\n" + "=".repeat(50));
  console.log(`Total: ${passed}/${total} tests passed`);
  console.log("=".repeat(50));
}

// Run tests
runTests().catch(console.error);
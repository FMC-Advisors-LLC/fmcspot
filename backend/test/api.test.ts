/**
 * FMCSpot API Test Suite — Sprint 1
 * Run: npx tsx test/api.test.ts
 * All tests run against running backend at http://localhost:3000
 */

const BASE = "http://localhost:3000";
let token = "";
let userId = "";
let contactId = "";
let companyId = "";
let pipelineId = "";
let stageId = "";
let dealId = "";
let taskId = "";
let noteId = "";

// ─── Helpers ──────────────────────────────────────────────

async function login(): Promise<string> {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "keith-test@visualgov.com", password: "MySecurePass123!" }),
  });
  if (!r.ok) throw new Error(`Login failed: ${await r.text()}`);
  const data = await r.json();
  return data.token;
}

function headers(): Record<string, string> {
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

async function assertEqual(actual: any, expected: any, msg: string) {
  if (actual !== expected) {
    throw new Error(`❌ FAIL: ${msg}\n  Expected: ${JSON.stringify(expected)}\n  Got:      ${JSON.stringify(actual)}`);
  }
}

async function assertNotEqual(actual: any, expected: any, msg: string) {
  if (actual === expected) {
    throw new Error(`❌ FAIL: ${msg}\n  Should not be: ${JSON.stringify(expected)}\n  Got:      ${JSON.stringify(actual)}`);
  }
}

async function assertOK(r: Response, msg: string) {
  if (r.status < 200 || r.status >= 300) {
    throw new Error(`❌ FAIL: ${msg} — HTTP ${r.status}: ${await r.text()}`);
  }
}

async function assert404(r: Response, msg: string) {
  if (r.status !== 404) {
    throw new Error(`❌ FAIL: ${msg} — Expected 404, got ${r.status}`);
  }
}

async function assert400(r: Response, msg: string) {
  if (r.status !== 400) {
    throw new Error(`❌ FAIL: ${msg} — Expected 400, got ${r.status}`);
  }
}

// ─── Tests ────────────────────────────────────────────────

async function testAuth() {
  console.log("\n🔐 AUTH");

  // Register new user
  const reg = await fetch(`${BASE}/api/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Test User", email: `test-${Date.now()}@example.com`, password: "Test1234!" }),
  });
  await assertOK(reg, "Register");
  const regData = await reg.json();
  await assertEqual(typeof regData.token === "string", true, "Register returns token");

  // Login
  token = await login();
  console.log("  ✅ Login works");

  // Auth/me
  const me = await fetch(`${BASE}/api/auth/me`, { headers: headers() });
  await assertOK(me, "GET /api/auth/me");
  const meData = await me.json();
  userId = meData.id;
  await assertEqual(typeof userId === "string", true, "auth/me returns user id");

  // Unauthenticated access should fail
  const unauth = await fetch(`${BASE}/api/contacts?page=1`, {});
  await assertEqual(unauth.status, 401, "Unauthenticated returns 401");

  console.log("  ✅ All auth tests passed");
}

async function testContacts() {
  console.log("\n👤 CONTACTS");

  // POST — create
  const create = await fetch(`${BASE}/api/contacts`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ firstName: "Testy", lastName: "McTest", email: `testy-${Date.now()}@example.com`, phone: "+15551234567", company: "Test Corp", status: "lead" }),
  });
  await assertOK(create, "POST /api/contacts");
  const createData = await create.json();
  contactId = createData.id;
  await assertEqual(createData.firstName, "Testy", "Create returns firstName");
  await assertEqual(createData.email.includes("testy"), true, "Create returns correct email");

  // GET — list
  const list = await fetch(`${BASE}/api/contacts?page=1&limit=20`, { headers: headers() });
  await assertOK(list, "GET /api/contacts list");
  const listData = await list.json();
  await assertEqual(Array.isArray(listData.data), true, "List returns data array");
  await assertNotEqual(listData.pagination.total, 0, "List has contacts");

  // GET — by id
  const getOne = await fetch(`${BASE}/api/contacts/${contactId}`, { headers: headers() });
  await assertOK(getOne, "GET /api/contacts/:id");
  const getData = await getOne.json();
  await assertEqual(getData.id, contactId, "Get-by-id returns correct id");

  // PUT — update
  const update = await fetch(`${BASE}/api/contacts/${contactId}`, {
    method: "PUT", headers: headers(),
    body: JSON.stringify({ firstName: "Updatedy", lastName: "McTest2" }),
  });
  await assertOK(update, "PUT /api/contacts/:id");
  const updateData = await update.json();
  await assertEqual(updateData.firstName, "Updatedy", "Update returns new firstName");

  // DELETE
  const del = await fetch(`${BASE}/api/contacts/${contactId}`, { method: "DELETE", headers: headers() });
  await assertOK(del, "DELETE /api/contacts/:id");
  const delData = await del.json();
  await assertEqual(delData.message, "Contact deleted", "Delete returns message");

  // Get deleted should be 404
  const gone = await fetch(`${BASE}/api/contacts/${contactId}`, { headers: headers() });
  await assert404(gone, "GET deleted contact returns 404");

  console.log("  ✅ All contacts tests passed");
}

async function testCompanies() {
  console.log("\n🏢 COMPANIES");

  // POST — create
  const create = await fetch(`${BASE}/api/companies`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ name: "Test Company Inc", domain: "testco.com", industry: "Technology", size: "10-50" }),
  });
  await assertOK(create, "POST /api/companies");
  const createData = await create.json();
  companyId = createData.id;
  await assertEqual(createData.name, "Test Company Inc", "Create returns name");

  // GET — list
  const list = await fetch(`${BASE}/api/companies?page=1&limit=20`, { headers: headers() });
  await assertOK(list, "GET /api/companies list");
  const listData = await list.json();
  await assertNotEqual(listData.pagination.total, 0, "List has companies");

  // GET — by id
  const getOne = await fetch(`${BASE}/api/companies/${companyId}`, { headers: headers() });
  await assertOK(getOne, "GET /api/companies/:id");
  const getData = await getOne.json();
  await assertEqual(getData.id, companyId, "Get-by-id returns correct id");

  // PUT — update
  const update = await fetch(`${BASE}/api/companies/${companyId}`, {
    method: "PUT", headers: headers(),
    body: JSON.stringify({ name: "Updated Company LLC" }),
  });
  await assertOK(update, "PUT /api/companies/:id");
  const updateData = await update.json();
  await assertEqual(updateData.name, "Updated Company LLC", "Update returns new name");

  // DELETE
  const del = await fetch(`${BASE}/api/companies/${companyId}`, { method: "DELETE", headers: headers() });
  await assertOK(del, "DELETE /api/companies/:id");

  console.log("  ✅ All companies tests passed");
}

async function testPipelines() {
  console.log("\n📊 PIPELINES + STAGES");

  // POST — create pipeline with stages
  const create = await fetch(`${BASE}/api/pipelines`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ name: "Test Pipeline", description: "For testing", stages: [
      { name: "Open", order: 1 },
      { name: "Qualified", order: 2 },
      { name: "Closed Won", order: 3 },
    ]}),
  });
  await assertOK(create, "POST /api/pipelines");
  const createData = await create.json();
  pipelineId = createData.id;
  await assertEqual(createData.name, "Test Pipeline", "Create returns name");

  // GET — by id
  const getOne = await fetch(`${BASE}/api/pipelines/${pipelineId}`, { headers: headers() });
  await assertOK(getOne, "GET /api/pipelines/:id");
  const getData = await getOne.json();
  await assertEqual(getData.id, pipelineId, "Get-by-id returns correct id");

  // POST — create stage
  const stageCreate = await fetch(`${BASE}/api/pipelines/${pipelineId}/stages`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ name: "Negotiation", order: 4 }),
  });
  await assertOK(stageCreate, "POST /api/pipelines/:id/stages");
  const stageData = await stageCreate.json();
  stageId = stageData.id;

  // PUT — update stage
  const stageUpdate = await fetch(`${BASE}/api/pipelines/${pipelineId}/stages/${stageId}`, {
    method: "PUT", headers: headers(),
    body: JSON.stringify({ name: "Pre-Sales" }),
  });
  await assertOK(stageUpdate, "PUT /api/pipelines/:id/stages/:id");
  const stageUpdateData = await stageUpdate.json();
  await assertEqual(stageUpdateData.name, "Pre-Sales", "Stage update returns new name");

  // DELETE — stage
  const stageDel = await fetch(`${BASE}/api/pipelines/${pipelineId}/stages/${stageId}`, { method: "DELETE", headers: headers() });
  await assertOK(stageDel, "DELETE /api/pipelines/:id/stages/:id");

  // PUT — update pipeline
  const update = await fetch(`${BASE}/api/pipelines/${pipelineId}`, {
    method: "PUT", headers: headers(),
    body: JSON.stringify({ name: "Updated Pipeline" }),
  });
  await assertOK(update, "PUT /api/pipelines/:id");

  // DELETE — pipeline
  const del = await fetch(`${BASE}/api/pipelines/${pipelineId}`, { method: "DELETE", headers: headers() });
  await assertOK(del, "DELETE /api/pipelines/:id");

  console.log("  ✅ All pipelines tests passed");
}

async function testDeals() {
  console.log("\n💰 DEALS");

  // Create a pipeline first for stage reference
  const pip = await fetch(`${BASE}/api/pipelines`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ name: "Deal Test Pipeline", stages: [{ name: "Open", order: 1 }] }),
  });
  const pipData = await pip.json();
  const pipId = pipData.id;

  // Create a contact for the deal
  const contactCreate = await fetch(`${BASE}/api/contacts`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ firstName: "Deal", lastName: "Maker", email: `deal-${Date.now()}@example.com`, status: "lead" }),
  });
  const contactData = await contactCreate.json();
  const dealContactId = contactData.id;

  // POST — create deal
  const create = await fetch(`${BASE}/api/deals`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ title: "Test Deal", amount: 5000, pipelineId: pipId }),
  });
  await assertOK(create, "POST /api/deals");
  const createData = await create.json();
  dealId = createData.id;
  await assertEqual(createData.title, "Test Deal", "Create returns title");
  await assertNotEqual(typeof createData.amount, "undefined", "Create returns amount");

  // GET — by id
  const getOne = await fetch(`${BASE}/api/deals/${dealId}`, { headers: headers() });
  await assertOK(getOne, "GET /api/deals/:id");
  const getData = await getOne.json();
  await assertEqual(getData.id, dealId, "Get-by-id returns correct id");

  // PUT — update
  const update = await fetch(`${BASE}/api/deals/${dealId}`, {
    method: "PUT", headers: headers(),
    body: JSON.stringify({ title: "Updated Deal", amount: 7500 }),
  });
  await assertOK(update, "PUT /api/deals/:id");
  const updateData = await update.json();
  await assertEqual(updateData.title, "Updated Deal", "Update returns new title");

  // DELETE
  const del = await fetch(`${BASE}/api/deals/${dealId}`, { method: "DELETE", headers: headers() });
  await assertOK(del, "DELETE /api/deals/:id");

  console.log("  ✅ All deals tests passed");
}

async function testTasks() {
  console.log("\n✅ TASKS");

  // POST — create
  const create = await fetch(`${BASE}/api/tasks`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ title: "Test Task", status: "pending", priority: "high", dueDate: "2027-01-15" }),
  });
  await assertOK(create, "POST /api/tasks");
  const createData = await create.json();
  taskId = createData.id;
  await assertEqual(createData.title, "Test Task", "Create returns title");

  // GET — by id
  const getOne = await fetch(`${BASE}/api/tasks/${taskId}`, { headers: headers() });
  await assertOK(getOne, "GET /api/tasks/:id");
  const getData = await getOne.json();
  await assertEqual(getData.id, taskId, "Get-by-id returns correct id");

  // PUT — update
  const update = await fetch(`${BASE}/api/tasks/${taskId}`, {
    method: "PUT", headers: headers(),
    body: JSON.stringify({ title: "Updated Task", status: "in-progress", priority: "urgent" }),
  });
  await assertOK(update, "PUT /api/tasks/:id");
  const updateData = await update.json();
  await assertEqual(updateData.title, "Updated Task", "Update returns new title");

  // DELETE
  const del = await fetch(`${BASE}/api/tasks/${taskId}`, { method: "DELETE", headers: headers() });
  await assertOK(del, "DELETE /api/tasks/:id");

  console.log("  ✅ All tasks tests passed");
}

async function testNotes() {
  console.log("\n📝 NOTES");

  // Create a contact for the note
  const contactCreate = await fetch(`${BASE}/api/contacts`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ firstName: "Note", lastName: "Taker", email: `note-${Date.now()}@example.com`, status: "lead" }),
  });
  const contactData = await contactCreate.json();
  const noteContactId = contactData.id;

  // POST — create
  const create = await fetch(`${BASE}/api/notes`, {
    method: "POST", headers: headers(),
    body: JSON.stringify({ title: "Test Note", content: "Test content" }),
  });
  await assertOK(create, "POST /api/notes");
  const createData = await create.json();
  noteId = createData.id;
  await assertEqual(createData.title, "Test Note", "Create returns title");

  // GET — by id
  const getOne = await fetch(`${BASE}/api/notes/${noteId}`, { headers: headers() });
  await assertOK(getOne, "GET /api/notes/:id");
  const getData = await getOne.json();
  await assertEqual(getData.id, noteId, "Get-by-id returns correct id");

  // PUT — update
  const update = await fetch(`${BASE}/api/notes/${noteId}`, {
    method: "PUT", headers: headers(),
    body: JSON.stringify({ title: "Updated Note" }),
  });
  await assertOK(update, "PUT /api/notes/:id");
  const updateData = await update.json();
  await assertEqual(updateData.title, "Updated Note", "Update returns new title");

  // DELETE
  const del = await fetch(`${BASE}/api/notes/${noteId}`, { method: "DELETE", headers: headers() });
  await assertOK(del, "DELETE /api/notes/:id");

  console.log("  ✅ All notes tests passed");
}

// ─── Runner ──────────────────────────────────────────────

async function runTests() {
  let passed = 0;
  let failed = 0;
  const failures: string[] = [];

  const tests = [testAuth, testContacts, testCompanies, testPipelines, testDeals, testTasks, testNotes];

  for (const test of tests) {
    try {
      await test();
      passed++;
    } catch (e: any) {
      failed++;
      failures.push(e.message);
      console.log(`\n${e.message}`);
    }
  }

  console.log(`\n${"=".repeat(50)}`);
  console.log(`Results: ${passed}/${tests.length} test suites passed`);
  if (failed > 0) {
    console.log(`\n❌ ${failed} suite(s) failed:`);
    failures.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
    process.exit(1);
  } else {
    console.log("\n✅ All test suites passed!");
    process.exit(0);
  }
}

runTests().catch((e) => {
  console.error("Fatal:", e.message);
  process.exit(1);
});

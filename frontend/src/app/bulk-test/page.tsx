"use client";

import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api-config";

export default function BulkTestPage() {
  const [status, setStatus] = useState<string>("Ready to test");
  const [results, setResults] = useState<any>(null);

  const generateRandomData = (type: string, index: number) => {
    const firstNames = ["John", "Jane", "Bob", "Alice", "Charlie", "Diana", "Eve", "Frank", "Grace", "Henry"];
    const lastNames = ["Smith", "Johnson", "Brown", "Davis", "Miller", "Wilson", "Moore", "Taylor", "Anderson", "Thomas"];
    const companies = ["Acme Corp", "Tech Solutions", "Global Industries", "Innovation Labs", "Digital Dynamics"];
    const industries = ["Technology", "Finance", "Healthcare", "Retail", "Manufacturing"];
    const cities = ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix"];
    const dealStages = ["prospecting", "qualification", "proposal", "negotiation", "closed_won"];
    const taskStatuses = ["pending", "in_progress", "completed", "cancelled"];

    switch (type) {
      case "contact":
        return {
          name: `${firstNames[index % firstNames.length]} ${lastNames[index % lastNames.length]}`,
          email: `user${index}@example.com`,
          phone: `+1-555-${String(1000 + index).slice(-4)}`,
          title: ["CEO", "CTO", "Manager", "Director", "VP"][index % 5],
          city: cities[index % cities.length],
        };
      case "company":
        return {
          name: `${companies[index % companies.length]} ${index}`,
          industry: industries[index % industries.length],
          city: cities[index % cities.length],
          employees: Math.floor(Math.random() * 10000) + 10,
        };
      case "deal":
        return {
          name: `Deal ${index + 1}`,
          value: Math.floor(Math.random() * 1000000) + 10000,
          stage: dealStages[index % dealStages.length],
        };
      case "task":
        return {
          title: `Task ${index + 1}`,
          description: `This is task number ${index + 1}`,
          status: taskStatuses[index % taskStatuses.length],
          dueDate: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        };
      case "note":
        return {
          content: `Note ${index + 1}: This is a test note.`,
          title: `Test Note ${index + 1}`,
        };
    }
  };

  const createBulkData = async (entityType: string, count: number) => {
    setStatus(`Creating ${count} ${entityType}...`);
    
    let created = 0;
    for (let i = 0; i < count; i++) {
      try {
        const data = generateRandomData(entityType, i);
        const response = await fetch(`/api/${entityType}`, {
          method: "POST",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        });
        
        if (response.ok) {
          created++;
          setStatus(`Created ${created}/${count} ${entityType}`);
        }
      } catch (error) {
        console.error(`Error creating ${entityType}:`, error);
      }
    }
    
    return created;
  };

  const runFullTest = async () => {
    setStatus("Starting bulk data generation test...");
    
    const testResults = {
      contacts: 0,
      companies: 0,
      deals: 0,
      tasks: 0,
      notes: 0,
    };
    
    // Create data
    testResults.contacts = await createBulkData("contacts", 100);
    testResults.companies = await createBulkData("companies", 100);
    testResults.deals = await createBulkData("deals", 50);
    testResults.tasks = await createBulkData("tasks", 50);
    testResults.notes = await createBulkData("notes", 50);
    
    // Test exports
    setStatus("Testing exports...");
    const exportResults = {
      contactsCSV: false,
      contactsExcel: false,
      companiesCSV: false,
      companiesExcel: false,
      dealsCSV: false,
      dealsExcel: false,
    };
    
    try {
      const csvResponse = await fetch("/api/export/contacts?format=csv", {
        headers: getAuthHeaders(),
      });
      exportResults.contactsCSV = csvResponse.ok;
      
      const excelResponse = await fetch("/api/export/contacts?format=excel", {
        headers: getAuthHeaders(),
      });
      exportResults.contactsExcel = excelResponse.ok;
      
      const companiesCSV = await fetch("/api/export/companies?format=csv", {
        headers: getAuthHeaders(),
      });
      exportResults.companiesCSV = companiesCSV.ok;
      
      const companiesExcel = await fetch("/api/export/companies?format=excel", {
        headers: getAuthHeaders(),
      });
      exportResults.companiesExcel = companiesExcel.ok;
      
      const dealsCSV = await fetch("/api/export/deals?format=csv", {
        headers: getAuthHeaders(),
      });
      exportResults.dealsCSV = dealsCSV.ok;
      
      const dealsExcel = await fetch("/api/export/deals?format=excel", {
        headers: getAuthHeaders(),
      });
      exportResults.dealsExcel = dealsExcel.ok;
    } catch (error) {
      console.error("Export test error:", error);
    }
    
    setResults({ ...testResults, exports: exportResults });
    setStatus("Test complete!");
  };

  return (
    <AppLayout>
      <div style={{ padding: 24, maxWidth: 1200 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 16 }}>
          🧪 Bulk Data Test
        </h1>
        
        <div style={{ marginBottom: 24 }}>
          <p style={{ color: "#6b7280", marginBottom: 16 }}>
            This test will create 100 contacts, 100 companies, 50 deals, 50 tasks, and 50 notes,
            then test CSV and Excel export functionality.
          </p>
          
          <button
            onClick={runFullTest}
            style={{
              padding: "12px 24px",
              backgroundColor: "#3b82f6",
              color: "white",
              border: "none",
              borderRadius: 8,
              fontSize: 16,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Run Full Test
          </button>
        </div>

        <div
          style={{
            padding: 16,
            backgroundColor: "#f0f9ff",
            border: "1px solid #bfdbfe",
            borderRadius: 8,
            marginBottom: 24,
          }}
        >
          <p style={{ fontSize: 14, color: "#1e40af" }}>
            <strong>Status:</strong> {status}
          </p>
        </div>

        {results && (
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 16 }}>
              Test Results
            </h2>
            
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 16,
                marginBottom: 24,
              }}
            >
              <ResultCard title="Contacts Created" value={results.contacts} icon="👤" />
              <ResultCard title="Companies Created" value={results.companies} icon="🏢" />
              <ResultCard title="Deals Created" value={results.deals} icon="💼" />
              <ResultCard title="Tasks Created" value={results.tasks} icon="✓" />
              <ResultCard title="Notes Created" value={results.notes} icon="📝" />
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>
              Export Tests
            </h3>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: 12,
              }}
            >
              {Object.entries(results.exports).map(([key, value]) => (
                <div
                  key={key}
                  style={{
                    padding: 12,
                    backgroundColor: value ? "#d1fae5" : "#fee2e2",
                    border: `1px solid ${value ? "#6ee7b7" : "#fecaca"}`,
                    borderRadius: 6,
                    fontSize: 14,
                  }}
                >
                  {key}: {value ? "✅ Pass" : "❌ Fail"}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function ResultCard({ title, value, icon }: { title: string; value: number; icon: string }) {
  return (
    <div
      style={{
        padding: 16,
        backgroundColor: "white",
        border: "1px solid #e5e7eb",
        borderRadius: 8,
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: "#3b82f6" }}>{value}</div>
      <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>{title}</div>
    </div>
  );
}
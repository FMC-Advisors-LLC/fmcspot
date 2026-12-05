# FMCSpot CRM — Error Handling & Telemetry Fix

## 🐛 The Problem

**Current Behavior:**
- API returns 401 Unauthorized
- UI shows "No contacts yet" 
- User has NO IDEA what's wrong
- No error message
- No telemetry/logging
- Terrible user experience

**This is unacceptable.**

## ✅ The Fix

### 1. Add Proper Error Handling

Every API call should:
- Check response status
- Handle 401 (Unauthorized) specially
- Show user-friendly error messages
- Log errors for debugging
- Provide actionable feedback

### 2. Add Telemetry

Track:
- API call failures
- Authentication errors
- Network errors
- User actions that lead to errors

### 3. User Experience

When user sees "No contacts yet":
- They should know WHY
- They should know WHAT TO DO
- They should have a clear path forward

## 🎯 Implementation

### Step 1: Create Error Handling Utility

```typescript
// lib/error-handler.ts
export class ApiError extends Error {
  constructor(
    public status: number,
    public message: string,
    public details?: any
  ) {
    super(message);
  }
}

export async function handleApiCall<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  try {
    const response = await fetch(url, options);
    
    if (!response.ok) {
      if (response.status === 401) {
        throw new ApiError(401, "Please log in to view your data");
      }
      
      const error = await response.json().catch(() => ({}));
      throw new ApiError(
        response.status,
        error.message || "An error occurred",
        error
      );
    }
    
    return await response.json();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    
    // Network error
    throw new ApiError(0, "Network error - please check your connection");
  }
}
```

### Step 2: Update Contacts Page

```typescript
const loadContacts = async () => {
  setLoading(true);
  setError(null);
  
  try {
    const data = await handleApiCall(`/api/contacts?page=${page}&limit=20`, {
      headers: getAuthHeaders(),
    });
    
    setContacts(data.contacts || []);
    setTotalPages(data.totalPages || 1);
    setTotalCount(data.totalCount || 0);
    
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        setError("Please log in to view your contacts");
        // Redirect to login after 3 seconds
        setTimeout(() => {
          window.location.href = "/login";
        }, 3000);
      } else {
        setError(error.message);
      }
    } else {
      setError("An unexpected error occurred");
    }
    
    setContacts([]);
  } finally {
    setLoading(false);
  }
};
```

### Step 3: Update UI to Show Errors

```typescript
{error && (
  <div className="error-banner">
    <p>{error}</p>
    {error.includes("log in") && (
      <button onClick={() => window.location.href = "/login"}>
        Go to Login
      </button>
    )}
  </div>
)}

{!loading && contacts.length === 0 && !error && (
  <div className="empty-state">
    <p>No contacts yet</p>
    <button onClick={() => setShowModal(true)}>
      Add your first contact
    </button>
  </div>
)}
```

### Step 4: Add Telemetry

```typescript
// lib/telemetry.ts
export function trackError(error: Error, context: string) {
  // Log to console
  console.error(`[ERROR] ${context}:`, error);
  
  // Send to error tracking service (if configured)
  if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
    // Sentry.captureException(error);
  }
  
  // Store in localStorage for debugging
  const errors = JSON.parse(localStorage.getItem("errors") || "[]");
  errors.push({
    message: error.message,
    context,
    timestamp: new Date().toISOString(),
  });
  localStorage.setItem("errors", JSON.stringify(errors.slice(-10)));
}
```

## 📊 Success Criteria

- [ ] User sees clear error message when not authenticated
- [ ] User is redirected to login page
- [ ] Errors are logged for debugging
- [ ] No more silent failures
- [ ] User knows what to do next

## 🚀 Quick Implementation

Since this is critical, let me implement a minimal fix right now:

1. Add error state to contacts page
2. Show error message when API fails
3. Redirect to login if 401
4. Log errors to console

This can be done in 5 minutes.
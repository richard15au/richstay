# RichStay — .NET 9 Clean Architecture + Microsoft Entra ID + Keyless Azure AI

**RichStay** is a full-stack hotel and property stay booking web application built on **C# / .NET 9 Clean Architecture** (`jasontaylordev/CleanArchitecture`), **React + TypeScript + Tailwind CSS**, **PostgreSQL 16 + EF Core 9**, **Microsoft Entra ID** (SSO + App Roles RBAC), and **Keyless Azure AI** (an embedded SSE-streaming AI Concierge powered by `gpt-4.1-mini`, `Microsoft.Extensions.AI` tool calling, RAG policy citations, and Azure AI Content Safety).

- **Live App (Azure Container Apps):** https://richstay-app.greenwater-b0ae6a7c.australiaeast.azurecontainerapps.io
- **OpenAPI / Swagger UI:** https://richstay-app.greenwater-b0ae6a7c.australiaeast.azurecontainerapps.io/api

---

## Screenshots

### Browse Stays & Property Booking
![RichStay Browse Stays](docs/screenshots/browse-stays.jpg)

![RichStay Property Details and Booking](docs/screenshots/property-booking.png)

### Keyless Azure AI Concierge (`gpt-4.1-mini` + RAG Policy Citations)
![RichStay AI Concierge with RAG Citations](docs/screenshots/ai-concierge.jpg)

### Microsoft Entra External ID (Self-Service Sign-Up & App Roles RBAC)
![Microsoft Entra External ID Sign-Up](docs/screenshots/entra-signup.png)

![Microsoft Entra ID App Roles](docs/screenshots/entra-app-roles.png)

### Azure Cloud Deployment (`rg-richstay` & Azure Container Apps)
![Azure Resource Group rg-richstay](docs/screenshots/azure-resource-group.png)

![Azure Container App Revisions](docs/screenshots/azure-container-app.png)

---

## Architecture

```mermaid
flowchart LR
  User["Browser (React 18 + TypeScript + Tailwind + MSAL React)"]
  Entra["Microsoft Entra External ID\n(SSO + App Roles: Admin / Host / Guest)"]
  ACA["Azure Container Apps (richstay-app)\nASP.NET Core 9 Minimal API + Static SPA\nSystem-Assigned Managed Identity"]
  PG[("Azure PostgreSQL Flexible Server\nPG 16 + EF Core 9\nProperties, Bookings, Requests, Chat History")]
  OAI["Azure OpenAI / Foundry\n(gpt-4.1-mini)\nIChatClient + AIFunctionFactory Tools"]
  Safety["Azure AI Content Safety\n(F0 Free Tier)"]

  User -- "1. Sign in (MSAL Redirect)" --> Entra
  User -- "2. HTTPS + Entra JWT Bearer" --> ACA
  ACA -- "Validate JWT + oid + Roles" --> Entra
  ACA -- "EF Core + RAG Policy Search" --> PG
  ACA -- "Keyless DefaultAzureCredential\n(Cognitive Services OpenAI User)" --> OAI
  ACA -- "Keyless DefaultAzureCredential\n(Cognitive Services User)" --> Safety
```

### Architectural Principles
- **Clean Architecture isolation:** All Azure SDKs (`Microsoft.Identity.Web`, `Azure.Identity`, `Azure.AI.OpenAI`, `Microsoft.Extensions.AI`, `Azure.AI.ContentSafety`) live strictly inside `src/Infrastructure/` behind interfaces in `src/Application/Common/Interfaces/` (`IUser`, `IConciergeService`, `IKnowledgeSearchService`, `IContentSafetyService`).
- **Zero committed secrets:** Keyless `DefaultAzureCredential` (Managed Identity on Azure, `az login` locally), Azure Container App Secrets for the database connection string, and `dotnet user-secrets` for local overrides.
- **Budget-safe Azure deployment:** Runs on scale-to-zero Azure Container Apps, Burstable `Standard_B1ms` PostgreSQL Flexible Server, Content Safety `F0` Free tier, Entra ID Free, and pay-per-token `gpt-4.1-mini` (\$0 when idle).

---

## Core Features

### 1. RichStay Booking Platform
- **Browse Stays (`/`):** Filter active properties by location, max nightly price, and guest count.
- **Property Details & Booking (`/stays/:id`):** View amenities, check-in/house-rules/cancellation policies, live total price calculation, overlap validation, and unique `RS-YYYY-XXXX` booking reference generation.
- **My Bookings (`/my-bookings`):** Scoped strictly to the signed-in user's Entra Object ID (`oid`), with booking cancellation and inline guest service requests (`LateCheckout`, `Housekeeping`, `AirportPickup`, `Other`).
- **Host / Staff Dashboard (`/host`):** Role-gated to `Host` and `Admin` — manage guest request statuses & staff responses, view all bookings, and create new properties.

### 2. Microsoft Entra ID SSO & App Roles RBAC
- **Backend (`Microsoft.Identity.Web`):** Validates Entra JWT Bearer tokens, extracts `oid`, display name, email (`preferred_username`), and App Roles (`Admin`, `Host`, `Guest`), and enforces policies (`RequireGuestOrHigher`, `RequireHostOrAdmin`, `RequireAdmin`) + per-user `oid` ownership checks inside MediatR handlers.
- **Frontend (`@azure/msal-react` + `@azure/msal-browser` v3):** Redirect SSO flow, silent token acquisition, Bearer header injection, and role-gated navigation.
- **Local Dev Mode:** When `AzureAd` is unconfigured in `Development`, a Dev-only `DevDemo` handler and navbar role switcher (`Guest` / `Host` / `Admin`) let you test RBAC immediately without an Azure tenant.

### 3. Keyless Azure AI Concierge (SSE Streaming)
- **Floating Chat Widget (`ConciergeWidget.tsx`):** Streams responses token-by-token over Server-Sent Events (`POST /api/Concierge/chat`) and persists user-scoped `ChatSession` / `ChatMessage` history in PostgreSQL (`GET /api/Concierge/sessions`).
- **Database Tool Calling (`AIFunctionFactory.Create` in `ConciergeTools.cs`):**
  - `SearchAvailableStays(location, checkIn, checkOut, guests, maxPrice)`
  - `GetMyBookings()`
  - `GetBookingDetails(bookingRef)`
  - `CreateGuestRequest(bookingRef, requestType, notes)`
- **RAG Policy Citations (`PostgresKnowledgeSearchService.cs`):** Dynamically chunks and searches property `CheckInPolicy`, `HouseRules`, and `CancellationPolicy` directly from PostgreSQL and attaches clickable `PolicyCitation` cards.
- **Content Safety (`AzureContentSafetyService.cs`):** Combines `Azure.AI.ContentSafety` with fast off-topic and prompt-injection guardrails to block unsafe or non-hospitality prompts cleanly.

---

## Project Structure

```text
├── Dockerfile                          # Multi-stage Node 22 + .NET 9 SDK -> linux/amd64 runtime
├── docker-compose.yml                  # Local PostgreSQL 16 (pgvector/pgvector:pg16)
├── .github/workflows/deploy-azure.yml  # CI/CD: .NET + React tests, lint, ACR image build & push
├── src/
│   ├── Domain/                         # Entities, Enums, Role & Policy constants
│   ├── Application/                    # MediatR CQRS, FluentValidation, AutoMapper, AI/Auth interfaces
│   ├── Infrastructure/                 # EF Core + Npgsql, Migrations, Seeder, Entra ID, Azure AI SDKs
│   └── Web/                            # ASP.NET Core Minimal APIs, NSwag, React ClientApp
├── tests/
│   ├── Domain.UnitTests/               # 9 unit tests
│   └── Application.UnitTests/          # 92 unit tests (validators, RBAC/oid, RAG, Content Safety)
└── vault/                              # Project goal & phase changelogs
```

---

## Quickstart — Run Locally (\$0 Azure Spend)

**Prerequisites:** [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0), [Node.js 22+](https://nodejs.org/), and [Docker](https://www.docker.com/).

```bash
# 1. Start local PostgreSQL 16 (auto-migrates & seeds 6 properties, 4 bookings, 3 guest requests)
docker compose up -d

# 2. Run the C# / .NET 9 Web API (http://localhost:5000, Swagger at /api)
dotnet run --project src/Web

# 3. Run the React + Tailwind UI (http://localhost:44447)
npm --prefix src/Web/ClientApp start
```

Out of the box, local development runs in **DevDemo** mode (use the top-right **Role** switcher to test `Guest` / `Host` / `Admin`) and runs the AI Concierge in zero-cost RAG + database tool fallback mode.

### Connecting Real Entra ID & Azure AI Locally (Keyless)
```bash
az login
dotnet user-secrets init --project src/Web
dotnet user-secrets set "AzureAd:Instance" "https://<your-tenant>.ciamlogin.com/" --project src/Web
dotnet user-secrets set "AzureAd:TenantId" "<tenant-id>" --project src/Web
dotnet user-secrets set "AzureAd:ClientId" "<client-id>" --project src/Web
dotnet user-secrets set "AzureAd:Audience" "<client-id>" --project src/Web
dotnet user-secrets set "AzureOpenAI:Endpoint" "https://<your-resource>.openai.azure.com/" --project src/Web
dotnet user-secrets set "AzureOpenAI:DeploymentName" "gpt-4.1-mini-1" --project src/Web
dotnet user-secrets set "AzureContentSafety:Endpoint" "https://<your-safety>.cognitiveservices.azure.com/" --project src/Web
```
Copy `src/Web/ClientApp/.env.example` to `src/Web/ClientApp/.env.local` and set your `REACT_APP_ENTRA_*` values.

---

## Testing & CI/CD

```bash
dotnet test tests/Domain.UnitTests          # 9 passed
dotnet test tests/Application.UnitTests     # 92 passed
npm --prefix src/Web/ClientApp test         # 32 passed
npm --prefix src/Web/ClientApp run lint     # ESLint clean
```

Every pull request and push to `main` runs the full `.NET 9` + `React` test suite and lint via [`.github/workflows/deploy-azure.yml`](.github/workflows/deploy-azure.yml), then builds and pushes the `linux/amd64` container image to Azure Container Registry (`richstay15auacr.azurecr.io/richstay:latest`).

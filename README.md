# RichStay

[![Live Demo](https://img.shields.io/badge/Live_Demo-richstay.richv.win-0f172a?style=flat-square&logo=microsoftazure&logoColor=white)](https://richstay.richv.win)
[![.NET 9](https://img.shields.io/badge/.NET-9.0-512BD4?style=flat-square&logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![C#](https://img.shields.io/badge/C%23-Clean_Architecture-239120?style=flat-square&logo=csharp&logoColor=white)](https://learn.microsoft.com/dotnet/csharp/)
[![React 18](https://img.shields.io/badge/React-18_+_TypeScript-61DAFB?style=flat-square&logo=react&logoColor=0f172a)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16_+_EF_Core_9-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Microsoft Entra ID](https://img.shields.io/badge/Microsoft_Entra_ID-SSO_+_RBAC-0078D4?style=flat-square&logo=microsoft&logoColor=white)](https://www.microsoft.com/security/business/identity-access/microsoft-entra-id)
[![Azure OpenAI](https://img.shields.io/badge/Azure_OpenAI-gpt--4.1--mini-0089D6?style=flat-square&logo=microsoftazure&logoColor=white)](https://ai.azure.com/)
[![CI/CD](https://img.shields.io/github/actions/workflow/status/richard15au/richstay/deploy-azure.yml?style=flat-square&label=GitHub_Actions)](https://github.com/richard15au/richstay/actions)

**RichStay** is a full-stack hotel and property stay booking web application built on **C# / .NET 9 Clean Architecture**, **React + TypeScript + Tailwind CSS**, **PostgreSQL 16**, **Microsoft Entra External ID** (SSO + App Roles RBAC), and **Keyless Azure AI** (an SSE-streaming AI Concierge powered by `gpt-4.1-mini`, `Microsoft.Extensions.AI` tool calling, RAG policy citations, and Azure AI Content Safety).

- **Live Demo:** https://richstay.richv.win
- **OpenAPI / Swagger UI:** https://richstay.richv.win/api

---

## Cloud Architecture

![RichStay Production Cloud Architecture](docs/architecture.jpg)

### End-to-End Request & AI Flow
1. **Edge & Identity:** Users access `https://richstay.richv.win` via **Cloudflare DNS** with an **Azure Managed HTTPS** certificate. Sign-in and self-service Guest sign-up authenticate against **Microsoft Entra External ID** using `@azure/msal-react` (PKCE redirect flow), issuing JWTs carrying the user's Entra Object ID (`oid`) and App Roles (`Admin`, `Host`, `Guest`).
2. **Clean Architecture API (`Azure Container Apps`):** A single scale-to-zero container serves both the **ASP.NET Core 9 Minimal API** and the production React SPA. `Microsoft.Identity.Web` validates JWTs, enforces role policies (`RequireGuestOrHigher`, `RequireHostOrAdmin`), and scopes bookings and chat sessions strictly to the caller's `oid`.
3. **Keyless Azure AI Concierge (`POST /api/Concierge/chat`):**
   - **Content Safety:** Every prompt passes through `Azure.AI.ContentSafety` + off-topic/prompt-injection guardrails before reaching the LLM.
   - **RAG Grounding:** `PostgresKnowledgeSearchService` dynamically chunks and scores property `CheckInPolicy`, `HouseRules`, and `CancellationPolicy` directly from **Azure Database for PostgreSQL** and attaches structured `PolicyCitation` cards.
   - **Tool Calling & Streaming:** Authenticated **keylessly** via `DefaultAzureCredential` (System-Assigned Managed Identity with the `Cognitive Services OpenAI User` IAM role), **`gpt-4.1-mini`** runs through `Microsoft.Extensions.AI` (`IChatClient.UseFunctionInvocation()`) with 4 live database tools (`SearchAvailableStays`, `GetMyBookings`, `GetBookingDetails`, `CreateGuestRequest`), streaming tokens over **Server-Sent Events (SSE)** and persisting chat history in PostgreSQL.

---

## Live App Screenshots

### Browse Stays
![RichStay Browse Stays](docs/screenshots/browse-stays.jpg)

### Property Details, Policies & Live Pricing
![RichStay Property Details and Booking](docs/screenshots/property-booking.png)

### Keyless Azure AI Concierge (`gpt-4.1-mini` + RAG Citations)
![RichStay AI Concierge](docs/screenshots/ai-concierge.jpg)

### Microsoft Entra External ID Self-Service Sign-Up
![Microsoft Entra External ID Sign-Up](docs/screenshots/entra-signup.png)

---

## Live Azure Cloud Deployment Proof

### Azure Resource Group (`rg-richstay` — Australia East)
![Azure Resource Group rg-richstay](docs/screenshots/azure-resource-group.png)

### Azure Container Apps (`richstay-app` Active Revision)
![Azure Container App Revisions](docs/screenshots/azure-container-app.png)

### Microsoft Entra ID App Roles (`Admin`, `Host`, `Guest`)
![Microsoft Entra ID App Roles](docs/screenshots/entra-app-roles.png)

---

## Tech Stack & Cloud Infrastructure

| Layer | Technology / Service | Details |
|---|---|---|
| **Backend** | C# / .NET 9, ASP.NET Core Minimal APIs | Clean Architecture (`Domain`, `Application`, `Infrastructure`, `Web`), MediatR CQRS, FluentValidation, AutoMapper, NSwag OpenAPI |
| **Frontend** | React 18, TypeScript, Tailwind CSS | React Router, MSAL React v3 (`@azure/msal-browser`), SSE streaming chat widget |
| **Database** | Azure Database for PostgreSQL Flexible Server | PostgreSQL 16 (`Standard_B1ms`), EF Core 9 (`Npgsql`), automated migrations & seed data |
| **Auth & RBAC** | Microsoft Entra External ID | `Microsoft.Identity.Web` JWT validation, App Roles (`Admin`, `Host`, `Guest`), `oid`-scoped ownership |
| **Azure AI** | Azure OpenAI (`gpt-4.1-mini`) + Content Safety (`F0`) | Keyless `DefaultAzureCredential` (Managed Identity), `Microsoft.Extensions.AI` (`IChatClient`, `AIFunctionFactory`), PostgreSQL RAG |
| **Hosting & Edge** | Azure Container Apps + Cloudflare DNS | Multi-stage `Dockerfile` (`linux/amd64`), scale-to-zero, Azure Managed TLS (`richstay.richv.win`) |
| **CI/CD & Testing** | GitHub Actions + Azure Container Registry | Automated 133-test suite (9 Domain + 92 Application + 32 React) + ESLint + container image build/push |

---

## Local Quick Start

**Prerequisites:** [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0), [Node.js 22+](https://nodejs.org/), and [Docker](https://www.docker.com/).

```bash
# 1. Start local PostgreSQL 16 (auto-migrates & seeds 6 properties, 4 bookings, 3 guest requests)
docker compose up -d

# 2. Run the C# / .NET 9 Web API (http://localhost:5000, Swagger at /api)
dotnet run --project src/Web

# 3. Run the React + Tailwind UI (http://localhost:44447)
npm --prefix src/Web/ClientApp start
```

In local `Development`, RichStay provides a built-in role switcher (`Guest` / `Host` / `Admin`) and a zero-cost RAG + tool-calling Concierge fallback so the entire app runs locally with **\$0 Azure spend**.

### Optional: Connect Real Entra ID & Keyless Azure AI Locally
```bash
az login
dotnet user-secrets init --project src/Web
dotnet user-secrets set "AzureAd:Instance" "https://<your-tenant>.ciamlogin.com/" --project src/Web
dotnet user-secrets set "AzureAd:TenantId" "<tenant-id>" --project src/Web
dotnet user-secrets set "AzureAd:ClientId" "<client-id>" --project src/Web
dotnet user-secrets set "AzureAd:Audience" "<client-id>" --project src/Web
dotnet user-secrets set "AzureOpenAI:Endpoint" "https://<your-resource>.openai.azure.com/" --project src/Web
dotnet user-secrets set "AzureOpenAI:DeploymentName" "<deployment-name>" --project src/Web
dotnet user-secrets set "AzureContentSafety:Endpoint" "https://<your-safety>.cognitiveservices.azure.com/" --project src/Web
```
Copy `src/Web/ClientApp/.env.example` to `src/Web/ClientApp/.env.local` and set your `REACT_APP_ENTRA_*` values.

### Running Tests
```bash
dotnet test tests/Domain.UnitTests          # 9 passed
dotnet test tests/Application.UnitTests     # 92 passed
npm --prefix src/Web/ClientApp test         # 32 passed
npm --prefix src/Web/ClientApp run lint     # ESLint clean
```

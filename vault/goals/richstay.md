---
title: RichStay — .NET Clean Architecture + Microsoft Entra ID + Azure AI
status: active
tags: [goal, dotnet, react, entra-id, azure-ai]
---

## Outcome
Build **RichStay**, a hotel/property stay booking web app on **C# / .NET Clean Architecture** (`jasontaylordev/CleanArchitecture` + React/TypeScript/Tailwind + local Docker PostgreSQL/EF Core), integrated with **Microsoft Entra ID** (SSO, App Roles `Admin`/`Host`/`Guest`, keyless `DefaultAzureCredential`) and **Azure AI** (streaming AI Concierge with `AIFunctionFactory` tool calling, RAG over property policies with citations, and Azure AI Content Safety).

## Measure
- **Phase 1:** CleanArchitecture scaffolded with `Property`, `Booking`, `GuestRequest`, `ChatSession`, `ChatMessage`, local Postgres/EF Core, 5–6 seeded properties + bookings, and lean CRUD UI.
- **Phase 2:** Microsoft Entra ID SSO (`@azure/msal-react` + `Microsoft.Identity.Web`), role-gated endpoints (`Admin`, `Host`, `Guest`), and bookings/chat scoped by Entra `oid`.
- **Phase 3:** Floating AI Concierge widget + SSE `POST /api/concierge/chat` using keyless `DefaultAzureCredential` + Postgres chat history.
- **Phase 4:** Tool calling (`SearchAvailableStays`, `GetMyBookings`, `GetBookingDetails`, `CreateGuestRequest`) wired to Application services.
- **Phase 5:** RAG policy answers with source citations (Azure AI Search Free tier or `pgvector`) + `Azure.AI.ContentSafety` filtering.
- **Cost & Security:** Strictly within Azure for Students (\$100 credit) & Entra ID Free (\$0); no committed secrets; all Azure SDKs isolated in `Infrastructure` behind `Application` interfaces.

## Specs
- [[phase-1-core-scaffold]]
- [[phase-2-entra-id-rbac]]
- [[phase-3-ai-concierge-streaming]]
- [[phase-4-ai-tool-calling]]
- [[phase-5-rag-content-safety]]

## Deadline
TBD

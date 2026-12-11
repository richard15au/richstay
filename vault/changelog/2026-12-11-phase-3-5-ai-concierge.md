---
title: Phases 3–5 — Azure AI Concierge (SSE Streaming, Tool Calling, RAG & Content Safety)
date: 2026-12-11
tags: [changelog, phase-3, phase-4, phase-5, azure-ai, rag, content-safety]
spec: "[[richstay]]"
---

## What changed
- Added clean `Application` abstractions (`IConciergeService`, `IKnowledgeSearchService`, `IContentSafetyService`) keeping all Azure SDKs (`Azure.AI.OpenAI`, `Microsoft.Extensions.AI`, `Azure.AI.ContentSafety`, `Azure.Identity`) isolated inside `Infrastructure`.
- Implemented **Phase 3 (Keyless Streaming AI Concierge + Postgres History)**: `AzureConciergeService` using keyless `DefaultAzureCredential` (`AzureOpenAIClient` → `IChatClient` with `.UseFunctionInvocation()`), Postgres `ChatSession`/`ChatMessage` persistence scoped to the logged-in user's Entra `oid`, and SSE `POST /api/Concierge/chat` + `GET /api/Concierge/sessions` (plus a zero-cost local dev fallback when `AzureOpenAI:Endpoint` is unconfigured).
- Implemented **Phase 4 (Tool Calling)**: `ConciergeTools` registering 4 `AIFunctionFactory.Create` tools (`SearchAvailableStays`, `GetMyBookings`, `GetBookingDetails`, `CreateGuestRequest`) wired directly to RichStay `IApplicationDbContext` and MediatR queries/commands.
- Implemented **Phase 5 (RAG & Content Safety)**: `PostgresKnowledgeSearchService` returning structured `PolicyCitation`s from property check-in, house rules, and cancellation policies, and `AzureContentSafetyService` combining `Azure.AI.ContentSafety` (`DefaultAzureCredential`) with fast off-topic and prompt-injection guardrails.
- Built the floating React `ConciergeWidget` (mounted in `Layout.tsx`) with live SSE token streaming, session history switcher, quick prompts, source citation cards linking to properties, and Content Safety blocked notices.

## Why
Completes Phases 3, 4, and 5 of [[richstay]] — delivering an embedded, keyless, Azure-for-Students-safe AI Concierge with live database tool calling, grounded policy citations, and content safety.

## Files
- `Directory.Packages.props`, `src/Infrastructure/Infrastructure.csproj`
- `src/Application/Common/Interfaces/` (`IConciergeService.cs`, `IKnowledgeSearchService.cs`, `IContentSafetyService.cs`)
- `src/Infrastructure/AI/` (`AzureAiServiceExtensions.cs`, `AzureConciergeService.cs`, `ConciergeTools.cs`, `PostgresKnowledgeSearchService.cs`, `AzureContentSafetyService.cs`)
- `src/Infrastructure/DependencyInjection.cs`
- `src/Web/Endpoints/Concierge.cs`, `src/Web/appsettings.json`, `src/Web/appsettings.Development.json`
- `src/Web/ClientApp/src/api/richstayApi.ts`, `src/Web/ClientApp/src/api/richstayApi.test.js`
- `src/Web/ClientApp/src/components/ConciergeWidget.tsx`, `src/Web/ClientApp/src/components/Layout.tsx`
- `tests/Application.UnitTests/AI/` (`PostgresKnowledgeSearchServiceTests.cs`, `AzureContentSafetyServiceTests.cs`)

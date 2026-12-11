---
title: Phase 1 — RichStay Core Scaffold, PostgreSQL, API, and React UI
date: 2026-12-11
tags: [changelog, phase-1, core, dotnet, react, postgresql]
spec: "[[richstay]]"
---

## What changed
- Scaffolded the C# / .NET 9 Clean Architecture solution (`Domain`, `Application`, `Infrastructure`, `Web`) from `jasontaylordev/CleanArchitecture` with React, TypeScript, Tailwind CSS, and local Docker PostgreSQL (`pgvector/pgvector:pg16`).
- Added the core RichStay domain model (`Property`, `Booking`, `GuestRequest`, `ChatSession`, `ChatMessage`), supporting enums, Entra-ready role constants (`Admin`, `Host`, `Guest`), EF Core entity configurations, `InitialCreate` PostgreSQL migration, and idempotent seed data (6 properties, 4 bookings, 3 guest requests).
- Implemented MediatR CQRS queries/commands, FluentValidation validators, AutoMapper profiles, and Minimal API endpoints for `/api/Properties`, `/api/Bookings`, and `/api/GuestRequests`, with regenerated NSwag OpenAPI/TypeScript client.
- Built the lean React + TypeScript + Tailwind CSS UI: Browse Stays, Property Details & Booking, My Bookings (with service requests and cancellation), and Host/Staff Dashboard.
- Added unit tests across Domain (9 tests), Application validators (44 tests), and ClientApp (19 tests).

## Why
Delivers Phase 1 of [[richstay]] — establishing the clean .NET + PostgreSQL + React foundation before integrating Microsoft Entra ID SSO/RBAC (Phase 2) and the Azure AI Concierge (Phases 3–5).

## Files
- `docker-compose.yml`
- `src/Domain/Entities/` (`Property.cs`, `Booking.cs`, `GuestRequest.cs`, `ChatSession.cs`, `ChatMessage.cs`)
- `src/Domain/Enums/` (`BookingStatus.cs`, `GuestRequestType.cs`, `GuestRequestStatus.cs`, `ChatRole.cs`)
- `src/Domain/Constants/Roles.cs`
- `src/Infrastructure/Data/` (`ApplicationDbContext.cs`, `ApplicationDbContextInitialiser.cs`, `Configurations/*`, `Migrations/20261211053257_InitialCreate.cs`)
- `src/Application/` (`Properties/*`, `Bookings/*`, `GuestRequests/*`)
- `src/Web/Endpoints/` (`Properties.cs`, `Bookings.cs`, `GuestRequests.cs`)
- `src/Web/ClientApp/src/` (`api/richstayApi.ts`, `components/Layout.tsx`, `components/NavMenu.tsx`, `pages/BrowseStaysPage.tsx`, `pages/PropertyDetailsPage.tsx`, `pages/MyBookingsPage.tsx`, `pages/HostDashboardPage.tsx`)
- `tests/Domain.UnitTests/Entities/RichStayEntityTests.cs`
- `tests/Application.UnitTests/` (`Properties/*`, `Bookings/*`, `GuestRequests/*`)

## Follow-ups
- Phase 2: Replace the temporary `demo-guest-1` fallback with Microsoft Entra ID SSO (`Microsoft.Identity.Web` + `@azure/msal-react`), App Roles (`Admin`, `Host`, `Guest`), and `oid`-scoped queries.
- Phases 3–5: Add keyless Azure OpenAI streaming AI Concierge, `AIFunctionFactory` tool calling, RAG over property policies, and Azure AI Content Safety.

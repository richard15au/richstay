---
title: Phase 2 — Microsoft Entra ID SSO, App Roles RBAC, and oid Scoping
date: 2026-12-11
tags: [changelog, phase-2, auth, entra-id, rbac, msal]
spec: "[[richstay]]"
---

## What changed
- Added Microsoft Entra ID JWT Bearer authentication (`Microsoft.Identity.Web`) inside `Infrastructure`, with a Development-only `DevDemo` fallback handler (`X-Demo-Roles` / `X-Demo-User-Id`) when `AzureAd` settings are unconfigured.
- Extended `IUser` and `CurrentUser` to extract the Entra Object ID (`oid`), display name, email (`preferred_username`), and App Roles (`Admin`, `Host`, `Guest`).
- Added authorization policies (`RequireGuestOrHigher`, `RequireHostOrAdmin`, `RequireAdmin`), enforced role checks across `/api/Properties`, `/api/Bookings`, and `/api/GuestRequests`, added `GET /api/Auth/me`, and enforced booking ownership (`oid`) checks inside Application handlers (`GetMyBookings`, `GetBookingByRef`, `CreateBooking`, `CancelBooking`, `CreateGuestRequest`).
- Integrated `@azure/msal-browser` and `@azure/msal-react` in `ClientApp` (`msalConfig.ts`, `AuthContext.tsx`) with Bearer token injection in `richstayApi.ts`, `"Sign in with Microsoft"` / `"Sign out"` controls, a DevDemo role switcher for local RBAC testing, and role-gated access to the Host Dashboard.
- Added unit tests for `CurrentUser`, handler ownership enforcement (65 Application tests total), and frontend auth header injection (26 ClientApp tests total).

## Why
Delivers Phase 2 of [[richstay]] — securing RichStay with Microsoft Entra ID SSO, App Roles RBAC (`Admin`, `Host`, `Guest`), and strict per-user `oid` data scoping while keeping all Azure SDKs inside `Infrastructure`.

## Files
- `Directory.Packages.props`, `src/Infrastructure/Infrastructure.csproj`
- `src/Domain/Constants/Policies.cs`
- `src/Application/Common/Interfaces/IUser.cs`
- `src/Application/Bookings/` (`GetMyBookings.cs`, `GetBookingByRef.cs`, `CreateBooking.cs`, `CancelBooking.cs`)
- `src/Application/GuestRequests/Commands/CreateGuestRequest/CreateGuestRequest.cs`
- `src/Infrastructure/Identity/` (`EntraAuthenticationExtensions.cs`, `DevDemoAuthenticationHandler.cs`)
- `src/Infrastructure/DependencyInjection.cs`
- `src/Web/Services/CurrentUser.cs`, `src/Web/Endpoints/` (`Auth.cs`, `Properties.cs`, `Bookings.cs`, `GuestRequests.cs`), `src/Web/appsettings.json`, `src/Web/appsettings.Development.json`
- `src/Web/ClientApp/.env.example`, `src/Web/ClientApp/src/auth/` (`msalConfig.ts`, `AuthContext.tsx`), `src/Web/ClientApp/src/api/richstayApi.ts`, `src/Web/ClientApp/src/components/NavMenu.tsx`, `src/Web/ClientApp/src/pages/` (`HostDashboardPage.tsx`, `MyBookingsPage.tsx`)
- `tests/Application.UnitTests/` (`Common/CurrentUserTests.cs`, `Bookings/*`, `GuestRequests/*`)

## Follow-ups
- Phase 3: Build the keyless streaming Azure AI Concierge chat widget + `POST /api/concierge/chat` SSE endpoint + Postgres `ChatSession`/`ChatMessage` persistence.

# Stage 1: Build React + Tailwind frontend (runs natively on build host)
FROM --platform=$BUILDPLATFORM node:22-alpine AS frontend
WORKDIR /src/Web/ClientApp
COPY src/Web/ClientApp/package*.json ./
RUN npm ci
COPY src/Web/ClientApp/ ./
ARG REACT_APP_ENTRA_CLIENT_ID=""
ARG REACT_APP_ENTRA_TENANT_ID=""
ARG REACT_APP_ENTRA_AUTHORITY=""
ARG REACT_APP_ENTRA_API_SCOPE=""
ARG REACT_APP_ENTRA_REDIRECT_URI=""
ENV REACT_APP_ENTRA_CLIENT_ID=$REACT_APP_ENTRA_CLIENT_ID
ENV REACT_APP_ENTRA_TENANT_ID=$REACT_APP_ENTRA_TENANT_ID
ENV REACT_APP_ENTRA_AUTHORITY=$REACT_APP_ENTRA_AUTHORITY
ENV REACT_APP_ENTRA_API_SCOPE=$REACT_APP_ENTRA_API_SCOPE
ENV REACT_APP_ENTRA_REDIRECT_URI=$REACT_APP_ENTRA_REDIRECT_URI
RUN npm run build

# Stage 2: Build & publish .NET 9 Web API (framework-dependent IL, runs natively on build host)
FROM --platform=$BUILDPLATFORM mcr.microsoft.com/dotnet/sdk:9.0 AS backend
WORKDIR /src
COPY Directory.Build.props Directory.Packages.props global.json RichStay.sln ./
COPY src/Domain/Domain.csproj src/Domain/
COPY src/Application/Application.csproj src/Application/
COPY src/Infrastructure/Infrastructure.csproj src/Infrastructure/
COPY src/Web/Web.csproj src/Web/
RUN dotnet restore src/Web/Web.csproj
COPY src/ src/
RUN dotnet publish src/Web/Web.csproj -c Release -o /app/publish /p:SkipNSwag=True /p:SkipClientAppPublish=True /p:UseAppHost=false

# Stage 3: Minimal linux/amd64 ASP.NET Core 9 runtime for Azure Container Apps
FROM --platform=linux/amd64 mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
COPY --from=backend /app/publish ./
COPY --from=frontend /src/Web/ClientApp/build ./wwwroot
ENTRYPOINT ["dotnet", "RichStay.Web.dll"]

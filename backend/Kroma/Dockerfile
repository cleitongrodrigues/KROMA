# Build stage
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copia os .csproj primeiro para aproveitar cache do Docker
COPY Kroma.API/Kroma.API.csproj Kroma.API/
COPY Kroma.Application/Kroma.Application.csproj Kroma.Application/
COPY Kroma.Domain/Kroma.Domain.csproj Kroma.Domain/
COPY Kroma.Infra/Kroma.Infra.csproj Kroma.Infra/

RUN dotnet restore Kroma.API/Kroma.API.csproj

# Copia o restante do código e publica
COPY . .
WORKDIR /src/Kroma.API
RUN dotnet publish Kroma.API.csproj -c Release -o /app/publish --no-restore

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "Kroma.API.dll"]

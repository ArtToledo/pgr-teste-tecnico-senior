FROM mcr.microsoft.com/dotnet/sdk:8.0.428 AS build
WORKDIR /src
COPY Legado.csproj ./
RUN dotnet restore Legado.csproj
COPY *.cs ./
RUN dotnet publish Legado.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/runtime:8.0.34 AS runtime
WORKDIR /app
COPY --from=build /app ./
ENV PORT=3300
EXPOSE 3300
USER app
ENTRYPOINT ["dotnet", "Legado.dll"]

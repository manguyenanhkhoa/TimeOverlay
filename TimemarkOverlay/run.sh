#!/usr/bin/env sh
echo "Mo trinh duyet tai http://localhost:5080"
dotnet run --project "$(dirname "$0")/TimemarkOverlay.csproj"

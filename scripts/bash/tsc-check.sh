#!/bin/sh

if [ -n "$1" ]; then
  tsc --project apps/$1/tsconfig.json --noEmit --skipLibCheck --incremental false
else
  echo "Error: App name is required. Usage: tsc-check.sh <app-name>"
  exit 1
fi

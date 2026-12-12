#!/bin/sh
# scripts/brand-bench.sh <module> <out.png> [args…]
exec npx vite-node --config scripts/brand-bench.vite.mjs scripts/brand-bench.mts "$@"

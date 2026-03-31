# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Chatlog is a Go CLI tool for extracting, decrypting, and querying WeChat chat logs. It supports Windows (WeChat 3.x/4.x) and macOS, with multiple interfaces: Terminal UI (tview), HTTP REST API (Gin), and MCP (Model Context Protocol) for AI assistant integration.

## Build & Development Commands

```bash
# Build (requires C compiler — CGO_ENABLED=1 for sqlite3)
make build                    # Build for current platform → bin/chatlog
make crossbuild              # Cross-compile all platforms

# Test & Lint
make test                    # go test ./... -cover
make lint                    # golangci-lint run ./...

# Other
make tidy                    # go mod tidy
make clean                   # rm -rf bin/
make all                     # clean + lint + tidy + test + build
```

Go version: 1.24.0. CGO is required (sqlite3 dependency).

## Architecture

### Entry Points

- `main.go` → `cmd/chatlog/root.go`: CLI via cobra. Subcommands: `key`, `decrypt`, `server`, `version`, `dumpmemory`.
- Running without subcommand launches the TUI (`internal/chatlog.New().Run()`).

### Core Layers

```
cmd/chatlog/          CLI commands (cobra)
internal/chatlog/     Application manager — orchestrates all services
  ├── conf/           Configuration handling
  ├── ctx/            Application context (shared state)
  ├── database/       Database service layer
  ├── http/           Gin HTTP API server
  ├── webhook/        Webhook callback system
  └── wechat/         WeChat service coordination
internal/wechat/      WeChat data extraction
  ├── key/            Key extraction from process memory (platform-specific)
  ├── decrypt/        Database decryption (sqlcipher)
  └── process/        Data processing pipeline
internal/wechatdb/    Database access
  ├── datasource/     SQLite connections
  └── repository/     Query layer
internal/model/       Data models + protobuf definitions
internal/ui/          Terminal UI (tview) — menu, forms, style (platform-specific themes)
internal/mcp/         MCP protocol integration (mark3labs/mcp-go)
pkg/                  Public utilities
  ├── config/         Config file management (viper)
  ├── util/           dat2img conversion, encryption helpers
  ├── filemonitor/    fsnotify-based file watching
  └── appver/         WeChat version detection
```

### Key Design Patterns

- **Manager pattern**: `internal/chatlog/manager.go` is the central orchestrator that initializes and coordinates database, HTTP, webhook, and WeChat services.
- **Platform abstraction**: Key extraction (`internal/wechat/key/`) and UI styling (`internal/ui/style/`) have platform-specific implementations.
- **Multimedia pipeline**: Audio uses SILK→MP3 conversion (go-silk, go-lame); images use WeChat dat format decoding (`pkg/util/dat2img`).

### Key Dependencies

| Library | Purpose |
|---------|---------|
| gin-gonic/gin | HTTP API server |
| rivo/tview | Terminal UI |
| mark3labs/mcp-go | MCP protocol for AI integration |
| mattn/go-sqlite3 | SQLite (CGO) |
| spf13/cobra + viper | CLI + config |
| rs/zerolog | Structured logging |
| google/protobuf | WeChat data model serialization |

## Release

GoReleaser (`.goreleaser.yaml`) handles multi-platform builds with UPX compression. GitHub Actions triggers on `v*` tags, builds Docker images for GHCR and Docker Hub.

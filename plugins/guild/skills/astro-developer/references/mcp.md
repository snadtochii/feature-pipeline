# Astro MCP Server

Astro ships an official Model Context Protocol (MCP) server at `https://mcp.docs.astro.build/mcp`. It is a hosted, free, kapa.ai-backed search/lookup service over the official Astro documentation. Use it whenever the agent needs current docs, integration recipes, version-specific guidance, or migration notes that may have changed since training.

## Install in Claude Code

```bash
claude mcp add --transport http astro-docs https://mcp.docs.astro.build/mcp
```

Once added, the tool surface (search, retrieval) becomes available across Claude Code sessions for any project.

## Configuration in Other Hosts

The transport is Streamable HTTP — most MCP-aware hosts can wire it directly.

### Cursor

```json
{
  "mcpServers": {
    "astro-docs": {
      "transport": "http",
      "url": "https://mcp.docs.astro.build/mcp"
    }
  }
}
```

### VS Code

```json
{
  "servers": {
    "astro-docs": {
      "transport": "http",
      "url": "https://mcp.docs.astro.build/mcp"
    }
  }
}
```

## When to Reach for It

- Confirming **Astro 5–specific** behavior before generating code (Content Layer API, `astro:env`, server islands, sessions, actions).
- Resolving **integration setup** questions (`astro add <name>`, adapter wiring).
- Verifying **deprecation status** of an API (e.g. `Astro.glob`, `<ViewTransitions>` → `<ClientRouter>`).
- Looking up **error messages** that mention specific Astro internals.

## When NOT to Reach for It

- For project-internal questions (read the codebase).
- For Qwik internals — defer to the `guild:qwik-developer` skill.
- For framework-component internals (React/Vue/Svelte/Solid) — use the relevant framework's docs/skill.

## Best Practices

- **Use the MCP server as ground truth for Astro-specific APIs.** Training cutoffs lag Astro releases by months.
- **Cite version numbers** when the docs do — Astro features land incrementally (e.g. `<Image>` `layout` prop is 5.10+; `SvgComponent` type is 5.14+).
- **Don't mix Astro MCP with Qwik internals.** Two separate skills, two separate doc sources.

If the host doesn't support HTTP MCP transports, fall back to direct WebFetch against `https://docs.astro.build/`.

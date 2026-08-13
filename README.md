# Snip CLI

Zero-dependency Node.js CLI for the Snip URL shortener.

## Usage

```
node cli.js add <url>    # Shorten a URL; prints the short URL
node cli.js ls           # List all links (code / hits / original URL)
node cli.js open <code>  # Open the link in the default browser
node cli.js help         # Show usage
```

Or install globally (`npm link`) and use `snip` directly.

## Environment

- `SNIP_API` — backend base URL (default: `http://localhost:3000`)

# Spare

A spare key Q-day can't break. Spare makes an ML-DSA-44 key in the browser, links it to a Solana wallet with two signatures, and writes the link to Solana as a memo.

**It does not protect funds today.** Solana has no way to restore a wallet with a spare key yet.

## What is where

| Path | What |
|-|-|
| `crypto/vendor/` | ML-DSA from [crypto-notes](https://github.com/anthropics/crypto-notes) at `a9d52cd`, `notes/000001-threshold-ml-dsa/code/common`. `src/` is unchanged, the manifests are trimmed. MIT or CC0. |
| `crypto/src/lib.rs` | Passes bytes in and out of WebAssembly. No cryptography. |
| `public/wasm/spare-key.wasm` | The build. The page checks its SHA-256 before running it. |
| `lib/spare.ts` | The format: messages, memo, transaction, reading an entry. |
| `src/crypto.ts` | Key, backup and proof. Runs only in the browser. |
| `api/` | Reads Solana. No database, no keys. Set `SOLANA_RPC_URL` to use your own node. |

## Build

    npm ci && npm test && npm run build
    cd crypto && cargo build --release --target wasm32-unknown-unknown   # Rust 1.97

## The memo

    spare:v1:ml-dsa-44:<SHA-256 of the public key>:<SHA-256 of the spare key's signature>

Hashes are in base58. An entry counts only if the wallet itself signed the memo.

Independent project. Built on open-source code from the crypto-notes repo (MIT/CC0). Not affiliated with Anthropic. Not audited.

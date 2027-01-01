# RuneLink JavaScript SDK

RuneLink JavaScript SDK is a small TypeScript-first client package for building applications that talk to RuneLink over websocket and shared protocol types.

> Status: WIP. The SDK and protocol may change as RuneLink evolves.

## What it includes

- [Effect Schema](https://effect.website/docs/schema/introduction/) schemas and TypeScript types for RuneLink domain objects such as users, servers, channels, messages, and auth payloads
- Schemas and types for client websocket requests, replies, updates, errors, and envelopes
- A `RunelinkConnection` Effect service that:
  - validates outgoing requests and incoming replies and updates
  - negotiates independent versions for each supported capability
  - matches each reply to its request and checks its type
  - fails requests with typed errors, including the host's error replies
  - reconnects automatically with configurable backoff
  - exposes its status, pushed updates, and connection problems as streams

The SDK is built on [Effect](https://effect.website) 4 and has `effect` as a peer dependency, so applications share one copy of it.

## Installation

```bash
pnpm add @runelink/sdk effect
```

## Basic usage

```ts
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Socket from "effect/socket/Socket";
import { RunelinkConnection, validateHost } from "@runelink/sdk";

const program = Effect.gen(function* () {
  const connection = yield* RunelinkConnection.RunelinkConnection;

  yield* connection.updates.pipe(
    Stream.runForEach((update) => Effect.log("update", update)),
    // Subscribe now, rather than when the scheduler first runs the fiber
    Effect.forkScoped({ startImmediately: true })
  );

  // The reply type follows from the request type
  const reply = yield* connection.request({ type: "ping" });
  yield* Effect.log(reply.type); // "pong"
});

const host = validateHost("localhost");

program.pipe(
  Effect.provide(RunelinkConnection.layer({ host })),
  Effect.provide(Socket.layerWebSocketConstructorGlobal),
  Effect.scoped,
  Effect.runPromise
);
```

`RunelinkConnection.layer(options)` provides one connection for the lifetime of the layer. To create connections on demand, such as one per account, use `RunelinkConnection.make(options)` inside a scope; the connection disconnects when the scope closes. Both need a `Socket.WebSocketConstructor`: `Socket.layerWebSocketConstructorGlobal` uses the global `WebSocket` in browsers and Node.

`{ host }` connects to the host's client websocket over `wss://`, falling back to `ws://` if the secure socket doesn't open, such as on a certificate error, which sends credentials unencrypted. The first socket to open sets the scheme for later reconnects. Set `transportSecurity` to `"secure-only"` or `"insecure-only"` to use one scheme, or pass `{ url }` to use a websocket URL directly.

## Connection API

- `connect` opens the websocket if needed and succeeds after capability negotiation. While automatic reconnection is allowed, it waits through failed attempts.
- `disconnect` closes the websocket, stops reconnecting, and fails waiting `connect` and `request` calls with `RunelinkDisconnectedError`. A later `connect` or `request` opens it again.
- `request(request)` connects if needed, validates and sends a `WsRequest`, and succeeds with the matching reply, typed as `ReplyFor<typeof request.type>`. `request(request, { connect: false })` sends only on the socket that is connected (has finished negotiation) when the request starts, and fails with `RunelinkDisconnectedError` instead of connecting if there is none or it has been replaced, for apps that handle reconnecting and authenticating themselves.
- `status` is one of `disconnected`, `connecting`, `connected`, or `reconnecting`, and `statusChanges` streams the current status, then each change.
- `updates` streams validated `WsUpdate` push events from the time the stream starts running, across reconnects. Fork consumers with `{ startImmediately: true }` so they subscribe before the fork returns; otherwise updates that arrive before the fiber first runs are missed.
- `errors` streams problems outside of any one request: closed sockets, incompatible hosts, and messages the SDK cannot use. A reply or error that cannot be decoded but names a pending request fails that request with `RunelinkProtocolError` instead.

The streams end when the connection's scope closes.

- `capabilityIssues` is each offered capability the host did not agree to, with offered and host-supported versions, an actionable reason, and a message, or `Option.none()` before negotiation and after disconnecting. Older hosts produce `unknown` with `supportedVersions: null`; an empty host version list means the capability is missing.

## Errors

Errors are `Schema.TaggedError` classes, so they can be handled with `Effect.catchTags`:

- The host's error replies, each with the host's `hostMessage` and `details`, together the `RunelinkHostError` union:
  - `RunelinkAuthError`: the host did not authenticate the connection or did not allow the request, such as an action that needs a server admin
  - `RunelinkBadRequestError`: the host rejected the request as invalid
  - `RunelinkNotFoundError`: a resource the request names does not exist
  - `RunelinkConflictError`: the request conflicts with the resource's current state, such as an edit of an outdated version or a duplicate
  - `RunelinkDuplicateMessageError`: the author already sent a message with the new message's `idempotency_key`, so it wasn't sent again. Its `messageRef` names the original message.
  - `RunelinkInternalError`: the host could not complete the request, such as when a peer host is unavailable, or replied with an error `code` the SDK does not know
- `RunelinkConnectionError`: the websocket closed or could not open, with its close `code` and `reason`. For a `url` with credentials, a query, or a fragment, or one the SDK does not recognize, `cause` keeps only a short summary of what failed, since the socket's error may quote the URL.
- `RunelinkIncompatibleHostError`: capability negotiation failed
- `RunelinkUnsupportedCapabilityError`: the request needs a capability that this client does not offer or the host did not agree to, or the host replied that it does not support it. It fails without closing the connection.
- `RunelinkDisconnectedError`: `disconnect` cancelled the call, or the connection dropped before the request was sent
- `RunelinkInvalidRequestError`: the request failed validation before it was sent
- `RunelinkProtocolError`: the host sent a message the SDK cannot use, such as a reply of the wrong type

`connect` fails with `RunelinkConnectError` and `request` with `RunelinkRequestFailure`, the unions of the errors each can produce. Requests have no built-in timeout; add one with `Effect.timeout`.

## Reconnection

Connections reconnect with exponential backoff and jitter after a socket fails to open or closes. Requests in flight when a socket closes fail with `RunelinkConnectionError`; they are never resent. A connection that receives nothing for a minute after pinging the host counts as closed. Each reconnect negotiates a new socket, so authenticate again after reconnecting.

Hosts send each socket the presence statuses and typing indicators it should know as soon as it authenticates, which can be before the authentication reply arrives. Drop those kept from an earlier socket before authenticating again, not when the reply arrives. Users with no status sent are offline, and channels with no typing indicator sent have no one typing. Send the channels the user is typing in again after authenticating, since a new socket starts with none. When the user leaves a server, drop its channels' typing indicators, since a host that sends them again on rejoining only sends channels with someone typing.

Read positions are not sent on authenticating, and `read_positions_updated` only carries positions that move afterward, so fetch them with `read_positions_get_all` after authenticating again to catch up on any that moved while disconnected. Updates and replies can arrive out of order, including updates sent while a fetch is in flight, and may leave out marks, so merge the positions you have for a text channel: keep the later `message`, where `null` is earliest, using `compareMessagePositions`, and the marks of both that are after it. An update can add marks without moving `message`. A fetch leaves out the channels of servers and DM channels the user has left, and also those on peer hosts that can't be reached. Fetch them all again on `read_positions_stale`, which the host sends once it connects to such a peer, even if a fetch is in flight, since that one may still leave the peer out.

Available options:

- `autoReconnect`
- `reconnectInitialDelayMs`
- `reconnectMaxDelayMs`
- `reconnectBackoffMultiplier`
- `reconnectJitterRatio`
- `maxReconnectAttempts`
- `transportSecurity`
- `capabilities`

Capability versions use CalVer: `YYYY.MM.DD`, with an optional `.N` revision for additional versions on the same day (for example `2026.10.16.1`). The SDK offers every client capability version it implements by default. Pass a reduced `capabilities` map when a specialized client only implements part of the protocol. Requests whose capability was not negotiated fail locally without closing the connection.

If the host rejects capability negotiation, or this client rejects the host's reply, the connection fails with `RunelinkIncompatibleHostError` and automatic reconnection stops, because retrying will not help until the host or client is updated. A host that does not finish negotiating within 5 seconds is retried normally.

## Threads

A user is in a thread while they have a read position in its text channel (`textChannelRefOf(thread)`). Marking a message read doesn't join a thread, and fails until the user joins. Drop read positions on `read_positions_deleted`, `thread_deleted`, and `channel_deleted`. A `read_positions_updated` sent just before one of these can arrive after it, so for a thread without a position, fetch it with `read_positions_get_by_text_channel` before treating the user as in the thread.

`thread_upserted` isn't sent again for new messages, so keep a thread's other fields current from `message_upserted`:

- A message after the thread's `latest_message`, by `compareMessagePositions`, is new: it becomes `latest_message` and adds one to `message_count`.
- A message that becomes deleted takes one from `message_count`, and stays `latest_message` if it was.
- The starter message, named by `starter_message_id`, is the thread's `starter_preview`.

Use `threadTitle` to show an untitled thread by its starter message.

## Calls

Each voice channel (`voiceChannelRefOf(channel)`) has a call while someone is in it. Fetch the calls of each host the user has servers on with `calls_get_all` after authenticating, after joining a server, and on `calls_stale` for the host it names. The reply's `is_available` says whether voice channels can be created there.

Of two versions of a channel's call, the one with the higher `revision` is newer, also if its `call` is `null`. A fetch leaves out channels without a call, whose version is the reply's own `revision`, so drop the calls of that host that it doesn't list unless theirs is higher, and ignore updates of the host that are older. Drop calls along with their channel or server, too.

The SDK only carries the signaling. Apps make the media connection with WebRTC, such as `RTCPeerConnection`, and send the `calls` requests:

1. `join` reserves a place and replies with a `join_token` for one connection.
2. `negotiate` sends an offer with the token and gets the answer. The client makes every offer, one at a time: one audio section that sends, and one that receives for each stream it wants. `receive` names the stream of each of those, and every offer names all of them again. When others join or leave, offer again without a token, and reuse the sections of streams that ended, since hosts limit how many an offer may have.
3. `set_muted` tells the others, but the client is what stops sending audio.
4. `leave` gives up the place.

Join again, with the `participant_id` of the last `joined` reply, when the media connection fails, when `negotiate` with a token fails, when the call no longer lists the participant, or when its `sfu_id` isn't the one that `joined` named. Do so before closing the old connection, and others keep seeing the participant meanwhile. The reply can have a new `participant_id`, if the host had already given up the place. While the host starts a new SFU, `join` fails with `RunelinkInternalError`, so try again with a delay. `RunelinkNotFoundError` from `join` means that the user can't be in the call.

Calls don't depend on the websocket, so they go on while it reconnects.

## Working with types and schemas

The SDK exports Effect Schema schemas and their TypeScript types, so you can validate data at runtime and keep your app types aligned with the RuneLink protocol. Decode unknown data with `Schema.decodeUnknownEffect`, or `Schema.decodeUnknownSync` outside of Effect code.

Examples include:

- `UserSchema`, `ServerSchema`, `ServerChannelSchema`, `MessageSchema`
- `WsRequestSchema`, `WsReplySchema`, `WsUpdateSchema`
- `WsEnvelopeSchema`

Protocol timestamps, including `created_at`, `updated_at`, and nullable timestamps such as `edited_at`, stay RFC 3339 strings to preserve the host's full precision. Pass `updated_at` directly as `expected_updated_at` when editing a message, channel, document, or server. Convert timestamps to JavaScript `Date` objects only for display or date calculations, since that conversion discards sub-millisecond precision.

Servers, channels, and messages are owned by one host, and their IDs are only unique on that host:

- IDs have a branded type per kind, such as `ServerId`. Requests name resources with refs of `{ host, id }`, such as `ServerRef`, and a resource is its own ref.
- Key caches of resources with `resourceKey(ref)`.
- Hosts are branded `Host` values in canonical form (lowercase, without the default port), so equal hosts are the same host. Parse entered hosts with `validateHost`, and build URLs with `hostApiUrl` and `hostClientWsUrl`.

## License

MIT

## Development

Use Node.js 22.18+, 24.11+, or 26+ and pnpm 12.16.1. Run `pnpm install`, `pnpm format`, `pnpm build`, `pnpm lint`, `pnpm lint:effect`, and `pnpm test`.

Tests use Vitest with `@effect/vitest`. Most tests import the SDK source. The package smoke test uses the build.

Builds use TypeScript 7 for declarations and esbuild for ESM and CommonJS bundles. Use `pnpm dev` to watch for changes, and stop it before building or packing separately. `pnpm pack` runs a fresh build.

Run `pnpm check:package` to build, pack, and install the package in a clean consumer, then check the ESM import, the CommonJS require, and the TypeScript declarations for both.

## Releasing

Pushing a `v*` tag publishes the package to npm from GitHub Actions using npm trusted publishing, so no npm token is needed.

1. Bump `version` in `package.json` on `main` with a `chore: bump version to X.Y.Z` commit. SDK versions follow semver for the JavaScript API and are independent of the core crates, since capability negotiation handles protocol compatibility. Before 1.0, bump the minor version for breaking changes.
2. Once that commit is on `origin/main`, tag it and push the tag: `git tag vX.Y.Z <commit> && git push origin vX.Y.Z`.
3. The release workflow checks that the tag matches the package version and is on `main`, runs the format check, package check, and tests, then publishes.

A published version can never be reused, so check the version before pushing the tag.

The npm trusted publisher for `@runelink/sdk` must use organization `runelink-org`, repository `runelink-sdk-js`, and workflow `release.yml`, with `npm publish` enabled under allowed actions. npm only checks this configuration when publishing, and a new configuration expires if it is not used within two days, so create or recreate it just before pushing a release tag.

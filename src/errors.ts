import * as Schema from "effect/Schema";
import { HostSchema } from "./schema/host.js";
import { MessageRefSchema } from "./schema/ref.js";

// The fields of an error reply from the host
const hostErrorFields = {
  // Written by the host for people to read
  hostMessage: Schema.String,
  details: Schema.Unknown,
};

/**
 * The request needs a login, or its credentials are wrong, expired, or revoked
 * (`unauthenticated`). It is never about a permission, so apps can log in again.
 */
export class RunelinkUnauthenticatedError extends Schema.TaggedError<RunelinkUnauthenticatedError>()(
  "RunelinkUnauthenticatedError",
  hostErrorFields
) {
  override get message(): string {
    return this.hostMessage;
  }
}

/**
 * The user isn't allowed to do this, such as an action that needs a server admin
 * (`forbidden`).
 */
export class RunelinkForbiddenError extends Schema.TaggedError<RunelinkForbiddenError>()(
  "RunelinkForbiddenError",
  hostErrorFields
) {
  override get message(): string {
    return this.hostMessage;
  }
}

/**
 * The host rejected the request as invalid (`bad_request`). If one field is, such
 * as a title that is too long, `details` has its name in the protocol as `field`.
 */
export class RunelinkBadRequestError extends Schema.TaggedError<RunelinkBadRequestError>()(
  "RunelinkBadRequestError",
  hostErrorFields
) {
  override get message(): string {
    return this.hostMessage;
  }
}

/**
 * A resource the request names does not exist, or the user may not know that it
 * does (`not_found`).
 */
export class RunelinkNotFoundError extends Schema.TaggedError<RunelinkNotFoundError>()(
  "RunelinkNotFoundError",
  hostErrorFields
) {
  override get message(): string {
    return this.hostMessage;
  }
}

/**
 * The request conflicts with the resource's current state, such as an edit of
 * an outdated version or a duplicate (`conflict`).
 */
export class RunelinkConflictError extends Schema.TaggedError<RunelinkConflictError>()(
  "RunelinkConflictError",
  hostErrorFields
) {
  override get message(): string {
    return this.hostMessage;
  }
}

/**
 * The author already sent a message with the new message's idempotency key, so
 * it wasn't sent again (`duplicate_message`). `messageRef` names the original.
 */
export class RunelinkDuplicateMessageError extends Schema.TaggedError<RunelinkDuplicateMessageError>()(
  "RunelinkDuplicateMessageError",
  { messageRef: MessageRefSchema, ...hostErrorFields }
) {
  override get message(): string {
    return this.hostMessage;
  }
}

/**
 * The host could not reach a peer host that the request needs, or got no answer
 * from it in time, so that it may still have carried out the request
 * (`peer_unreachable`). `host` names the peer.
 */
export class RunelinkPeerUnreachableError extends Schema.TaggedError<RunelinkPeerUnreachableError>()(
  "RunelinkPeerUnreachableError",
  { host: HostSchema, ...hostErrorFields }
) {
  override get message(): string {
    return this.hostMessage;
  }
}

/** The host can't do this right now, so try again (`unavailable`). */
export class RunelinkUnavailableError extends Schema.TaggedError<RunelinkUnavailableError>()(
  "RunelinkUnavailableError",
  hostErrorFields
) {
  override get message(): string {
    return this.hostMessage;
  }
}

/**
 * The host failed to complete the request (`internal_error`), or replied with
 * an error `code` or `details` this SDK does not know.
 */
export class RunelinkInternalError extends Schema.TaggedError<RunelinkInternalError>()(
  "RunelinkInternalError",
  { code: Schema.String, ...hostErrorFields }
) {
  override get message(): string {
    return this.hostMessage;
  }
}

/**
 * The host replied to a request with an error carrying its `hostMessage` and
 * `details`. An `unsupported_capability` reply is a
 * `RunelinkUnsupportedCapabilityError` instead.
 */
export type RunelinkHostError =
  | RunelinkUnauthenticatedError
  | RunelinkForbiddenError
  | RunelinkBadRequestError
  | RunelinkNotFoundError
  | RunelinkConflictError
  | RunelinkDuplicateMessageError
  | RunelinkPeerUnreachableError
  | RunelinkUnavailableError
  | RunelinkInternalError;

/**
 * The host rejected capability negotiation, or this client rejected the host's
 * reply. Reconnecting will not help until one side is updated, so automatic
 * reconnection stops.
 */
export class RunelinkIncompatibleHostError extends Schema.TaggedError<RunelinkIncompatibleHostError>()(
  "RunelinkIncompatibleHostError",
  {
    // The host, or for URL connections the redacted websocket URL
    host: Schema.String,
    reason: Schema.String,
  }
) {
  override get message(): string {
    const suffix = this.reason.length > 0 ? `: ${this.reason}` : "";
    return `${this.host} is incompatible with this client${suffix}`;
  }
}

/**
 * A request needs a capability that this client does not offer, or that the
 * host did not agree to. It fails without closing the connection.
 */
export class RunelinkUnsupportedCapabilityError extends Schema.TaggedError<RunelinkUnsupportedCapabilityError>()(
  "RunelinkUnsupportedCapabilityError",
  {
    // The host, or for URL connections the redacted websocket URL
    host: Schema.String,
    capability: Schema.String,
    // Why the host did not agree to it, or omitted when this client lacks it
    issue: Schema.optional(Schema.String),
  }
) {
  override get message(): string {
    return this.issue === undefined
      ? `This client does not support the ${this.capability} capability`
      : `${this.host}: ${this.issue}`;
  }
}

/** The websocket closed or could not open. */
export class RunelinkConnectionError extends Schema.TaggedError<RunelinkConnectionError>()(
  "RunelinkConnectionError",
  {
    // Keep the exported error constructor and decoder accepting non-finite codes from direct callers.
    // @effect-diagnostics-next-line schemaNumber:off
    code: Schema.Number,
    reason: Schema.String,
    // What failed without a close frame, or for a URL with secrets, only its
    // phase and error name
    cause: Schema.optional(Schema.Defect()),
  }
) {
  override get message(): string {
    const suffix = this.reason.length > 0 ? `: ${this.reason}` : "";
    return `WebSocket closed (${this.code})${suffix}`;
  }
}

/**
 * `disconnect` cancelled the connection attempt or request, or there was no
 * connection to send the request on.
 */
export class RunelinkDisconnectedError extends Schema.TaggedError<RunelinkDisconnectedError>()(
  "RunelinkDisconnectedError",
  {}
) {
  override get message(): string {
    return "WebSocket disconnected";
  }
}

/** The host sent a message this client cannot use. */
export class RunelinkProtocolError extends Schema.TaggedError<RunelinkProtocolError>()(
  "RunelinkProtocolError",
  {
    reason: Schema.String,
    cause: Schema.optional(Schema.Defect()),
  }
) {
  override get message(): string {
    return this.reason;
  }
}

/** A request failed validation before it was sent. */
export class RunelinkInvalidRequestError extends Schema.TaggedError<RunelinkInvalidRequestError>()(
  "RunelinkInvalidRequestError",
  {
    requestType: Schema.String,
    cause: Schema.Defect(),
  }
) {
  override get message(): string {
    return `Invalid ${this.requestType} request`;
  }
}

/** Why `connect` failed. */
export type RunelinkConnectError =
  | RunelinkConnectionError
  | RunelinkIncompatibleHostError
  | RunelinkDisconnectedError;

/** Why a request failed. */
export type RunelinkRequestFailure =
  | RunelinkConnectError
  | RunelinkHostError
  | RunelinkUnsupportedCapabilityError
  | RunelinkInvalidRequestError
  | RunelinkProtocolError;

/** Problems reported on the `errors` stream, outside of any one request. */
export type RunelinkConnectionIssue =
  | RunelinkConnectionError
  | RunelinkIncompatibleHostError
  | RunelinkProtocolError;

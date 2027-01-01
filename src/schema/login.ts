import * as Schema from "effect/Schema";
import { ExactStruct, NullDefault, Timestamp, Uuid } from "./primitives.js";

export const LoginIdSchema = Uuid.pipe(Schema.brand("LoginId"));
export const LoginSessionIdSchema = Uuid.pipe(Schema.brand("LoginSessionId"));

export const LoginKindSchema = Schema.Literals([
  // Starts a session for each client that logs in with it
  "password",
  // Sent in place of an access token, without a session
  "api_token",
  // Lets another user of the same host, the manager of a linked account,
  // start sessions as it
  "manager",
  // Starts a session each time that the user connects the app with OAuth
  "app",
]);

// One of the ways that a user can log in, all of which give full access.
export const LoginSchema = Schema.Struct({
  id: LoginIdSchema,
  kind: LoginKindSchema,
  // Chosen by the user for API tokens, and by the app for apps
  name: NullDefault(Schema.String),
  // The manager who can log in with it
  manager_name: NullDefault(Schema.String),
  // The URL of the client ID metadata document that identifies an app
  client_id: NullDefault(Schema.String),
  created_at: Timestamp,
  // Approximate, and not updated while a connection stays open
  last_used_at: NullDefault(Timestamp),
  // Never if null.
  expires_at: NullDefault(Timestamp),
});

// A client that is logged in.
export const LoginSessionSchema = Schema.Struct({
  id: LoginSessionIdSchema,
  // The kind of login that started it
  login_kind: LoginKindSchema,
  // Chosen by the client, such as "Runelink CLI"
  name: NullDefault(Schema.String),
  created_at: Timestamp,
  // Approximate, and not updated while a connection stays open
  last_used_at: Timestamp,
  // Extended whenever the client refreshes its tokens
  expires_at: Timestamp,
  // Whether this is the session that asked
  current: Schema.Boolean,
});

export const NewApiTokenSchema = Schema.Struct({
  name: Schema.String,
  // Never if null.
  expires_at: Schema.NullOr(Timestamp),
});

export const ApiTokenUpdateSchema = ExactStruct({
  name: Schema.String,
});

export const CreatedApiTokenSchema = Schema.Struct({
  login: LoginSchema,
  // The host can't return it again.
  token: Schema.String,
});

// A password for a user who has none yet.
export const NewPasswordSchema = Schema.Struct({
  password: Schema.String,
});

// A new user that the user who creates it manages.
export const NewLinkedAccountSchema = Schema.Struct({
  name: Schema.String,
  display_name: Schema.String.pipe(Schema.NullOr, Schema.optional),
});

// Starts a session as one of the user's linked accounts.
export const LinkedAccountLoginSchema = Schema.Struct({
  name: Schema.String,
  client_id: Schema.NullOr(Schema.String),
  // Names the new session for the user
  session_name: Schema.NullOr(Schema.String),
});

export type LoginId = typeof LoginIdSchema.Type;
export type LoginSessionId = typeof LoginSessionIdSchema.Type;
export type LoginKind = typeof LoginKindSchema.Type;
export type Login = typeof LoginSchema.Type;
export type LoginSession = typeof LoginSessionSchema.Type;
export type NewApiToken = typeof NewApiTokenSchema.Type;
export type ApiTokenUpdate = typeof ApiTokenUpdateSchema.Type;
export type CreatedApiToken = typeof CreatedApiTokenSchema.Type;
export type NewPassword = typeof NewPasswordSchema.Type;
export type NewLinkedAccount = typeof NewLinkedAccountSchema.Type;
export type LinkedAccountLogin = typeof LinkedAccountLoginSchema.Type;

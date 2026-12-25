import * as Schema from "effect/Schema";

// The URL of an app's page. Hosts aren't trusted to only send URLs that open pages,
// as others, such as `javascript:` ones, would run in the client.
const AppUrl = Schema.String.check(Schema.isPattern(/^https?:\/\//u));

// What an app asks for when it sends a user to connect it, as in the query of
// its OAuth authorization request.
export const AppAuthorizationRequestSchema = Schema.Struct({
  // The URL of the app's client ID metadata document
  client_id: Schema.String,
  redirect_uri: Schema.String,
  response_type: Schema.NullOr(Schema.String),
  code_challenge: Schema.NullOr(Schema.String),
  code_challenge_method: Schema.NullOr(Schema.String),
  state: Schema.NullOr(Schema.String),
  resource: Schema.NullOr(Schema.String),
});

// An app that asks to be connected, for the user to decide.
export const AppAuthorizationPreviewSchema = Schema.Struct({
  // Chosen by the app. Only its client ID says who it is.
  app_name: Schema.String,
  // Why the user can't agree, if the app's request is invalid
  problem: Schema.NullOr(Schema.String),
  // Where to send the user if they refuse or can't agree
  deny_url: AppUrl,
});

// Lets an app log in as the user, or as one of their linked accounts.
export const NewAppAuthorizationSchema = Schema.Struct({
  request: AppAuthorizationRequestSchema,
  linked_account_name: Schema.NullOr(Schema.String),
});

export const AppAuthorizationSchema = Schema.Struct({
  // Where to send the user, with a code that the app logs in with
  redirect_url: AppUrl,
});

export type AppAuthorizationRequest = typeof AppAuthorizationRequestSchema.Type;
export type AppAuthorizationPreview = typeof AppAuthorizationPreviewSchema.Type;
export type NewAppAuthorization = typeof NewAppAuthorizationSchema.Type;
export type AppAuthorization = typeof AppAuthorizationSchema.Type;

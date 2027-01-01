import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

export const Uuid = Schema.String.check(Schema.isUUID());

// RFC 3339 with a required offset and any fractional precision. Timestamps
// stay strings to preserve the host's full precision.
export const Timestamp = Schema.String.check(
  Schema.isPattern(
    // oxlint-disable-next-line eslint/require-unicode-regexp -- Effect emits a JSON Schema pattern for Unicode-flagged regexes, which changes this public schema.
    /^(?:(?:\d\d[2468][048]|\d\d[13579][26]|\d\d0[48]|[02468][048]00|[13579][26]00)-02-29|\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\d|30)|(?:02)-(?:0[1-9]|1\d|2[0-8])))T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/
  )
);

// Hosts aren't trusted to only send URLs of pages and files, as others, such as
// `javascript:` ones, would run in the client.
export const HttpUrl = Schema.String.check(Schema.isPattern(/^https?:\/\//u));

/** A nullable field that decodes to `null` when the host omits it. */
export function NullDefault<S extends Schema.Top>(
  schema: S
): Schema.withDecodingDefault<Schema.NullOr<S>> {
  return Schema.NullOr(schema).pipe(
    Schema.withDecodingDefault(Effect.succeed(null))
  );
}

/** The most items a page may hold. Hosts lower it to their own maximum. */
export const PageLimitSchema = Schema.Finite.check(
  Schema.isUint32(),
  Schema.isGreaterThanOrEqualTo(1)
);

/**
 * A struct that rejects unknown keys when decoding, for edits the host rejects
 * them in. Plain structs strip unknown keys instead, as encoding this does.
 */
export function ExactStruct<const Fields extends Schema.Struct.Fields>(
  fields: Fields
): Schema.compose<
  Schema.Struct<Fields>,
  Schema.$Record<Schema.String, Schema.Unknown>
> {
  return Schema.Record(Schema.String, Schema.Unknown)
    .check(
      Schema.makeFilter(
        (input) =>
          Object.keys(input).every((key) => Object.hasOwn(fields, key)) ||
          "Unexpected key"
      )
    )
    .pipe(Schema.decodeTo(Schema.Struct(fields)));
}

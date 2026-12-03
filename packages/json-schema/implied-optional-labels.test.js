import { describe, it, expect, beforeAll } from "vitest";

const Ajv = require("ajv");
const fs = require("fs");
const path = require("path");

describe("json-schema implied and optional labels support", () => {
  let validate;

  beforeAll(() => {
    const schemaPath = path.join(__dirname, "./json-schema.json");
    const schema = JSON.parse(fs.readFileSync(schemaPath, "utf-8"));
    validate = new Ajv({ allErrors: true, strict: false }).compile(schema);
  });

  const baseGraphSchema = (nodeObjectType = {}) => ({
    graphSchemaRepresentation: {
      version: "1.0.0",
      graphSchema: {
        nodeLabels: [
          { $id: "nl:Actor", token: "Actor", properties: [] },
          { $id: "nl:Person", token: "Person", properties: [] },
        ],
        relationshipTypes: [],
        nodeObjectTypes: [
          {
            $id: "n:Actor",
            labels: [{ $ref: "#nl:Actor" }],
            ...nodeObjectType,
          },
        ],
        relationshipObjectTypes: [],
        constraints: [],
        indexes: [],
      },
    },
  });

  it("accepts a node object type without implied or optional labels", () => {
    expect(validate(baseGraphSchema())).toBe(true);
  });

  it("accepts implied and optional labels as refs", () => {
    expect(
      validate(
        baseGraphSchema({
          impliedLabels: [{ $ref: "#nl:Person" }],
          optionalLabels: [{ $ref: "#nl:Person" }],
        })
      )
    ).toBe(true);
  });

  it("rejects implied and optional labels that are not refs", () => {
    expect(validate(baseGraphSchema({ impliedLabels: ["Person"] }))).toBe(
      false
    );
    expect(validate(baseGraphSchema({ optionalLabels: [{ token: "x" }] }))).toBe(
      false
    );
  });
});

import { strict as assert } from "node:assert";
import path from "path";
import { readFile } from "../../../test/fs.utils.js";
import { describe, expect, test } from "vitest";
import { validateSchema } from "../../index.js";
import { createRequire } from "module";
import { fromJson, toJson } from "./index.js";
import * as model from "../../model/index.js";

const require = createRequire(import.meta.url);
const JSON_SCHEMA = JSON.stringify(
  require("@neo4j/graph-json-schema/json-schema.json")
);

describe("Serializer tests", () => {
  const fullSchema = readFile(
    path.resolve(__dirname, "./test-schemas/full.json")
  );

  test("Serialized schema can be validated", () => {
    const parsed = fromJson(fullSchema);
    const serialized = toJson(parsed);
    const validation = validateSchema(JSON_SCHEMA, serialized);
    assert.strictEqual(validation, true);
  });

  test("Serialized schema matches snapshot", async () => {
    const parsed = fromJson(fullSchema);
    const serialized = toJson(parsed, 2);
    await expect(serialized).toMatchFileSnapshot(
      "./__snapshots__/serialized-full.json"
    );
  });

  test("Can parse a graph schema and serialize it to be the same string", () => {
    const parsed = fromJson(fullSchema);
    const serialized = toJson(parsed);
    assert.deepEqual(JSON.parse(serialized), JSON.parse(fullSchema));
  });

  test("Throws if label refs aren't connected", () => {
    const parsed = fromJson(fullSchema);
    // @ts-expect-error
    parsed.nodeObjectTypes[0].labels[0] = undefined;
    assert.throws(
      () => toJson(parsed),
      new Error(`Not all labels are defined`)
    );
  });

  test("Throws if type ref aren't connected", () => {
    const parsed = fromJson(fullSchema);
    // @ts-expect-error
    parsed.relationshipObjectTypes[0].type = undefined;
    assert.throws(
      () => toJson(parsed),
      new Error("RelationshipObjectType.type is not defined")
    );
  });

  test("Throws if from ref aren't connected", () => {
    const parsed = fromJson(fullSchema);
    // @ts-expect-error
    parsed.relationshipObjectTypes[0].from = undefined;
    assert.throws(
      () => toJson(parsed),
      new Error("NodeObjectType is not defined")
    );
  });

  test("Throws if to ref aren't connected", () => {
    const parsed = fromJson(fullSchema);
    // @ts-expect-error
    parsed.relationshipObjectTypes[0].to = undefined;
    assert.throws(
      () => toJson(parsed),
      new Error("NodeObjectType is not defined")
    );
  });

  test("Serializes vector property correctly", () => {
    const nodeLabel = new model.NodeLabel("nl:VecTest", "VecTest", [
      new model.Property(
        "p:VecTest.vecProp",
        "vecProp",
        new model.VectorPropertyType(new model.VectorElementType("float"), 4),
        false
      ),
    ]);
    const nodeObjectType = new model.NodeObjectType("n:VecTest", [nodeLabel]);
    const graphSchema = new model.GraphSchema([nodeObjectType], []);
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const prop =
      parsed.graphSchemaRepresentation.graphSchema.nodeLabels[0].properties[0];
    expect(prop).toMatchObject({
      token: "vecProp",
      type: {
        type: "vector",
        items: { type: "float" },
        dimension: 4,
      },
      nullable: false,
    });
  });

  test("Serializes description on properties, node object types and relationship object types when present", () => {
    const nodeLabel = new model.NodeLabel("nl:DescTest", "DescTest", [
      new model.Property(
        "p:DescTest.prop",
        "prop",
        new model.PrimitivePropertyType("string"),
        false,
        "A described property"
      ),
    ]);
    const nodeObjectType = new model.NodeObjectType(
      "n:DescTest",
      [nodeLabel],
      "A described node object type"
    );
    const relType = new model.RelationshipType("rt:DESC_REL", "DESC_REL", []);
    const relationshipObjectType = new model.RelationshipObjectType(
      "r:DescTest",
      relType,
      new model.RelationshipEndType(nodeObjectType),
      new model.RelationshipEndType(nodeObjectType),
      "A described relationship object type"
    );
    const graphSchema = new model.GraphSchema(
      [nodeObjectType],
      [relationshipObjectType]
    );
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const { graphSchema: parsedGraphSchema } = parsed.graphSchemaRepresentation;

    assert.strictEqual(
      parsedGraphSchema.nodeLabels[0].properties[0].description,
      "A described property"
    );
    assert.strictEqual(
      parsedGraphSchema.nodeObjectTypes[0].description,
      "A described node object type"
    );
    assert.strictEqual(
      parsedGraphSchema.relationshipObjectTypes[0].description,
      "A described relationship object type"
    );
  });

  test("Omits description when not set", () => {
    const nodeLabel = new model.NodeLabel("nl:NoDescTest", "NoDescTest", [
      new model.Property(
        "p:NoDescTest.prop",
        "prop",
        new model.PrimitivePropertyType("string"),
        false
      ),
    ]);
    const nodeObjectType = new model.NodeObjectType("n:NoDescTest", [
      nodeLabel,
    ]);
    const relType = new model.RelationshipType(
      "rt:NO_DESC_REL",
      "NO_DESC_REL",
      []
    );
    const relationshipObjectType = new model.RelationshipObjectType(
      "r:NoDescTest",
      relType,
      new model.RelationshipEndType(nodeObjectType),
      new model.RelationshipEndType(nodeObjectType)
    );
    const graphSchema = new model.GraphSchema(
      [nodeObjectType],
      [relationshipObjectType]
    );
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const { graphSchema: parsedGraphSchema } = parsed.graphSchemaRepresentation;

    assert.strictEqual(
      "description" in parsedGraphSchema.nodeLabels[0].properties[0],
      false
    );
    assert.strictEqual(
      "description" in parsedGraphSchema.nodeObjectTypes[0],
      false
    );
    assert.strictEqual(
      "description" in parsedGraphSchema.relationshipObjectTypes[0],
      false
    );
  });

  test("Serializes aliases on properties, node object types and relationship object types when present", () => {
    const nodeLabel = new model.NodeLabel("nl:AliasTest", "AliasTest", [
      new model.Property(
        "p:AliasTest.prop",
        "prop",
        new model.PrimitivePropertyType("string"),
        false,
        undefined,
        ["propAliasA", "propAliasB"]
      ),
    ]);
    const nodeObjectType = new model.NodeObjectType(
      "n:AliasTest",
      [nodeLabel],
      undefined,
      ["AliasA", "AliasB"]
    );
    const relType = new model.RelationshipType("rt:ALIAS_REL", "ALIAS_REL", [
      new model.Property(
        "p:ALIAS_REL.since",
        "since",
        new model.PrimitivePropertyType("string"),
        false,
        undefined,
        ["fromYear"]
      ),
    ]);
    const relationshipObjectType = new model.RelationshipObjectType(
      "r:AliasTest",
      relType,
      new model.RelationshipEndType(nodeObjectType),
      new model.RelationshipEndType(nodeObjectType),
      undefined,
      ["REL_ALIAS_A", "REL_ALIAS_B"]
    );
    const graphSchema = new model.GraphSchema(
      [nodeObjectType],
      [relationshipObjectType]
    );
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const { graphSchema: parsedGraphSchema } = parsed.graphSchemaRepresentation;

    assert.deepEqual(parsedGraphSchema.nodeLabels[0].properties[0].aliases, [
      "propAliasA",
      "propAliasB",
    ]);
    assert.deepEqual(
      parsedGraphSchema.relationshipTypes[0].properties[0].aliases,
      ["fromYear"]
    );
    assert.deepEqual(parsedGraphSchema.nodeObjectTypes[0].aliases, [
      "AliasA",
      "AliasB",
    ]);
    assert.deepEqual(parsedGraphSchema.relationshipObjectTypes[0].aliases, [
      "REL_ALIAS_A",
      "REL_ALIAS_B",
    ]);
  });

  test("Omits aliases when not set", () => {
    const nodeLabel = new model.NodeLabel("nl:NoAliasTest", "NoAliasTest", [
      new model.Property(
        "p:NoAliasTest.prop",
        "prop",
        new model.PrimitivePropertyType("string"),
        false
      ),
    ]);
    const nodeObjectType = new model.NodeObjectType("n:NoAliasTest", [
      nodeLabel,
    ]);
    const relType = new model.RelationshipType(
      "rt:NO_ALIAS_REL",
      "NO_ALIAS_REL",
      []
    );
    const relationshipObjectType = new model.RelationshipObjectType(
      "r:NoAliasTest",
      relType,
      new model.RelationshipEndType(nodeObjectType),
      new model.RelationshipEndType(nodeObjectType)
    );
    const graphSchema = new model.GraphSchema(
      [nodeObjectType],
      [relationshipObjectType]
    );
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const { graphSchema: parsedGraphSchema } = parsed.graphSchemaRepresentation;

    assert.strictEqual(
      "aliases" in parsedGraphSchema.nodeLabels[0].properties[0],
      false
    );
    assert.strictEqual(
      "aliases" in parsedGraphSchema.nodeObjectTypes[0],
      false
    );
    assert.strictEqual(
      "aliases" in parsedGraphSchema.relationshipObjectTypes[0],
      false
    );
  });

  test("Serializes pattern and one_of on properties when present and omits them when not set", () => {
    const nodeLabel = new model.NodeLabel("nl:PatternTest", "PatternTest", [
      new model.Property(
        "p:PatternTest.code",
        "code",
        new model.PrimitivePropertyType("string"),
        false,
        undefined,
        undefined,
        "^[A-Z]{3}$",
        ["ABC", "DEF"]
      ),
      new model.Property(
        "p:PatternTest.plain",
        "plain",
        new model.PrimitivePropertyType("string"),
        false
      ),
    ]);
    const nodeObjectType = new model.NodeObjectType("n:PatternTest", [
      nodeLabel,
    ]);
    const serialized = toJson(new model.GraphSchema([nodeObjectType], []));
    const [withConstraints, plain] =
      JSON.parse(serialized).graphSchemaRepresentation.graphSchema.nodeLabels[0]
        .properties;

    assert.strictEqual(withConstraints.pattern, "^[A-Z]{3}$");
    assert.deepEqual(withConstraints.one_of, ["ABC", "DEF"]);
    assert.strictEqual("oneOf" in withConstraints, false);
    assert.strictEqual("pattern" in plain, false);
    assert.strictEqual("one_of" in plain, false);
  });

  test("Serializes reference on properties, node object types and relationship object types when present and omits it when not set", () => {
    const nodeLabel = new model.NodeLabel("nl:RefTest", "RefTest", [
      new model.Property(
        "p:RefTest.prop",
        "prop",
        new model.PrimitivePropertyType("string"),
        false,
        undefined,
        undefined,
        undefined,
        undefined,
        "https://example.com/prop"
      ),
      new model.Property(
        "p:RefTest.plain",
        "plain",
        new model.PrimitivePropertyType("string"),
        false
      ),
    ]);
    const nodeObjectType = new model.NodeObjectType(
      "n:RefTest",
      [nodeLabel],
      undefined,
      undefined,
      "https://example.com/node"
    );
    const plainNodeObjectType = new model.NodeObjectType("n:Plain", [
      nodeLabel,
    ]);
    const relType = new model.RelationshipType("rt:REF_REL", "REF_REL", []);
    const relationshipObjectType = new model.RelationshipObjectType(
      "r:RefTest",
      relType,
      new model.RelationshipEndType(nodeObjectType),
      new model.RelationshipEndType(nodeObjectType),
      undefined,
      undefined,
      "https://example.com/rel"
    );
    const plainRelationshipObjectType = new model.RelationshipObjectType(
      "r:Plain",
      relType,
      new model.RelationshipEndType(nodeObjectType),
      new model.RelationshipEndType(nodeObjectType)
    );
    const serialized = toJson(
      new model.GraphSchema(
        [nodeObjectType, plainNodeObjectType],
        [relationshipObjectType, plainRelationshipObjectType]
      )
    );
    const { graphSchema } = JSON.parse(serialized).graphSchemaRepresentation;
    const [withReference, plain] = graphSchema.nodeLabels[0].properties;

    assert.strictEqual(withReference.reference, "https://example.com/prop");
    assert.strictEqual("reference" in plain, false);
    assert.strictEqual(
      graphSchema.nodeObjectTypes[0].reference,
      "https://example.com/node"
    );
    assert.strictEqual("reference" in graphSchema.nodeObjectTypes[1], false);
    assert.strictEqual(
      graphSchema.relationshipObjectTypes[0].reference,
      "https://example.com/rel"
    );
    assert.strictEqual(
      "reference" in graphSchema.relationshipObjectTypes[1],
      false
    );
  });

  test("Serializes implied and optional labels as refs, omits them when empty and round-trips them", () => {
    const actor = new model.NodeLabel("nl:Actor", "Actor", []);
    const person = new model.NodeLabel("nl:Person", "Person", []);
    const director = new model.NodeLabel("nl:Director", "Director", []);
    const actorType = new model.NodeObjectType(
      "n:Actor",
      [actor],
      undefined,
      undefined,
      undefined,
      [person],
      [director]
    );
    const personType = new model.NodeObjectType("n:Person", [person]);
    const directorType = new model.NodeObjectType("n:Director", [director]);
    const schema = new model.GraphSchema(
      [actorType, personType, directorType],
      []
    );

    assert.deepEqual(
      schema.nodeLabels.map((l) => l.$id).sort(),
      ["nl:Actor", "nl:Director", "nl:Person"]
    );

    const serialized = toJson(schema);
    const { nodeObjectTypes } =
      JSON.parse(serialized).graphSchemaRepresentation.graphSchema;

    assert.deepEqual(nodeObjectTypes[0].labels, [{ $ref: "#nl:Actor" }]);
    assert.deepEqual(nodeObjectTypes[0].impliedLabels, [
      { $ref: "#nl:Person" },
    ]);
    assert.deepEqual(nodeObjectTypes[0].optionalLabels, [
      { $ref: "#nl:Director" },
    ]);
    assert.strictEqual("impliedLabels" in nodeObjectTypes[1], false);
    assert.strictEqual("optionalLabels" in nodeObjectTypes[1], false);

    const parsed = fromJson(serialized);
    assert.deepEqual(
      parsed.nodeObjectTypes[0].impliedLabels.map((l) => l.$id),
      ["nl:Person"]
    );
    assert.deepEqual(
      parsed.nodeObjectTypes[0].optionalLabels.map((l) => l.$id),
      ["nl:Director"]
    );
    assert.deepEqual(parsed.nodeObjectTypes[1].impliedLabels, []);
    assert.deepEqual(parsed.nodeObjectTypes[1].optionalLabels, []);
  });

  test("Serializes relationship end cardinality and round-trips it", () => {
    const nodeLabel = new model.NodeLabel("nl:CardTest", "CardTest", []);
    const person = new model.NodeObjectType("n:Person", [nodeLabel]);
    const movie = new model.NodeObjectType("n:Movie", [nodeLabel]);
    const relType = new model.RelationshipType("rt:ACTED_IN", "ACTED_IN", []);
    const relationshipObjectType = new model.RelationshipObjectType(
      "r:ActedIn",
      relType,
      new model.RelationshipEndType(person, 1),
      new model.RelationshipEndType(movie, undefined, 0, 5)
    );
    const graphSchema = new model.GraphSchema(
      [person, movie],
      [relationshipObjectType]
    );
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const rel =
      parsed.graphSchemaRepresentation.graphSchema.relationshipObjectTypes[0];

    assert.deepEqual(rel.from, { $ref: "#n:Person", count: 1 });
    assert.deepEqual(rel.to, { $ref: "#n:Movie", minCount: 0, maxCount: 5 });
    assert.strictEqual("minCount" in rel.from, false);
    assert.strictEqual("maxCount" in rel.from, false);
    assert.strictEqual("count" in rel.to, false);

    const roundTripped = fromJson(serialized);
    const roundTrippedRel = roundTripped.relationshipObjectTypes[0];
    assert.strictEqual(roundTrippedRel.from.node.$id, "n:Person");
    assert.strictEqual(roundTrippedRel.from.count, 1);
    assert.strictEqual(roundTrippedRel.from.minCount, undefined);
    assert.strictEqual(roundTrippedRel.from.maxCount, undefined);
    assert.strictEqual(roundTrippedRel.to.node.$id, "n:Movie");
    assert.strictEqual(roundTrippedRel.to.count, undefined);
    assert.strictEqual(roundTrippedRel.to.minCount, 0);
    assert.strictEqual(roundTrippedRel.to.maxCount, 5);
  });

  test("Vector property round-trip parse/serialize", () => {
    const schema = JSON.stringify({
      graphSchemaRepresentation: {
        graphSchema: {
          nodeLabels: [
            {
              token: "VecLabel",
              $id: "nl:VecLabel",
              properties: [
                {
                  token: "vec",
                  $id: "p:VecLabel.vec",
                  type: {
                    type: "vector",
                    items: { type: "float" },
                    dimension: 2,
                  },
                  nullable: false,
                },
              ],
            },
          ],
          relationshipTypes: [],
          nodeObjectTypes: [
            {
              $id: "n:VecLabel",
              labels: [{ $ref: "#nl:VecLabel" }],
            },
          ],
          relationshipObjectTypes: [],
          constraints: [],
          indexes: [],
        },
      },
    });
    const parsed = fromJson(schema);
    const serialized = toJson(parsed);
    const parsedObj = JSON.parse(serialized);
    const originalObj = JSON.parse(schema);
    expect(parsedObj.graphSchemaRepresentation.graphSchema).toEqual(
      originalObj.graphSchemaRepresentation.graphSchema
    );
  });

  test("Serializes vector property without dimension", () => {
    const nodeLabel = new model.NodeLabel("nl:VecTestNoDim", "VecTestNoDim", [
      new model.Property(
        "p:VecTestNoDim.vecProp",
        "vecProp",
        new model.VectorPropertyType(new model.VectorElementType("float")),
        false
      ),
    ]);
    const nodeObjectType = new model.NodeObjectType("n:VecTestNoDim", [
      nodeLabel,
    ]);
    const graphSchema = new model.GraphSchema([nodeObjectType], []);
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const prop =
      parsed.graphSchemaRepresentation.graphSchema.nodeLabels[0].properties[0];
    expect(prop).toMatchObject({
      token: "vecProp",
      type: {
        type: "vector",
        items: { type: "float" },
        // dimension should not be present
      },
      nullable: false,
    });
    expect(prop.type.dimension).toBeUndefined();
  });

  test("Serializes vector property with dimension null/undefined", () => {
    const nodeLabel = new model.NodeLabel(
      "nl:VecTestNullDim",
      "VecTestNullDim",
      [
        new model.Property(
          "p:VecTestNullDim.vecProp",
          "vecProp",
          new model.VectorPropertyType(
            new model.VectorElementType("float"),
            undefined
          ),
          false
        ),
      ]
    );
    const nodeObjectType = new model.NodeObjectType("n:VecTestNullDim", [
      nodeLabel,
    ]);
    const graphSchema = new model.GraphSchema([nodeObjectType], []);
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const prop =
      parsed.graphSchemaRepresentation.graphSchema.nodeLabels[0].properties[0];
    expect(prop.type.dimension).toBeUndefined();
  });

  test("Serializes vector<float32> property correctly", () => {
    const nodeLabel = new model.NodeLabel(
      "nl:VecFloat32Test",
      "VecFloat32Test",
      [
        new model.Property(
          "p:VecFloat32Test.vecProp",
          "vecProp",
          new model.VectorPropertyType(
            new model.VectorElementType("float32"),
            128
          ),
          false
        ),
      ]
    );
    const nodeObjectType = new model.NodeObjectType("n:VecFloat32Test", [
      nodeLabel,
    ]);
    const graphSchema = new model.GraphSchema([nodeObjectType], []);
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const prop =
      parsed.graphSchemaRepresentation.graphSchema.nodeLabels[0].properties[0];
    expect(prop).toMatchObject({
      token: "vecProp",
      type: {
        type: "vector",
        items: { type: "float32" },
        dimension: 128,
      },
      nullable: false,
    });
  });

  test("Serializes vector<integer8> property correctly", () => {
    // ARRANGE
    const nodeLabel = new model.NodeLabel(
      "nl:VecInteger8Test",
      "VecInteger8Test",
      [
        new model.Property(
          "p:VecInteger8Test.vecProp",
          "vecProp",
          new model.VectorPropertyType(
            new model.VectorElementType("integer8"),
            128
          ),
          false
        ),
      ]
    );
    const nodeObjectType = new model.NodeObjectType("n:VecInteger8Test", [
      nodeLabel,
    ]);
    const graphSchema = new model.GraphSchema([nodeObjectType], []);
    // ACT
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const prop =
      parsed.graphSchemaRepresentation.graphSchema.nodeLabels[0].properties[0];
    // ASSERT
    expect(prop).toMatchObject({
      token: "vecProp",
      type: {
        type: "vector",
        items: { type: "integer8" },
        dimension: 128,
      },
      nullable: false,
    });
  });

  test("Serializes vector<integer16> property correctly", () => {
    // ARRANGE
    const nodeLabel = new model.NodeLabel(
      "nl:VecInteger16Test",
      "VecInteger16Test",
      [
        new model.Property(
          "p:VecInteger16Test.vecProp",
          "vecProp",
          new model.VectorPropertyType(
            new model.VectorElementType("integer16"),
            128
          ),
          false
        ),
      ]
    );
    const nodeObjectType = new model.NodeObjectType("n:VecInteger16Test", [
      nodeLabel,
    ]);
    const graphSchema = new model.GraphSchema([nodeObjectType], []);
    // ACT
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const prop =
      parsed.graphSchemaRepresentation.graphSchema.nodeLabels[0].properties[0];
    // ASSERT
    expect(prop).toMatchObject({
      token: "vecProp",
      type: {
        type: "vector",
        items: { type: "integer16" },
        dimension: 128,
      },
      nullable: false,
    });
  });

  test("Serializes vector<integer32> property correctly", () => {
    // ARRANGE
    const nodeLabel = new model.NodeLabel(
      "nl:VecInteger32Test",
      "VecInteger32Test",
      [
        new model.Property(
          "p:VecInteger32Test.vecProp",
          "vecProp",
          new model.VectorPropertyType(
            new model.VectorElementType("integer32"),
            128
          ),
          false
        ),
      ]
    );
    const nodeObjectType = new model.NodeObjectType("n:VecInteger32Test", [
      nodeLabel,
    ]);
    const graphSchema = new model.GraphSchema([nodeObjectType], []);
    // ACT
    const serialized = toJson(graphSchema);
    const parsed = JSON.parse(serialized);
    const prop =
      parsed.graphSchemaRepresentation.graphSchema.nodeLabels[0].properties[0];
    // ASSERT
    expect(prop).toMatchObject({
      token: "vecProp",
      type: {
        type: "vector",
        items: { type: "integer32" },
        dimension: 128,
      },
      nullable: false,
    });
  });

  test("Serializes ontology-only property types", () => {
    const ontologyTypes = [
      "any",
      "integer8",
      "integer16",
      "integer32",
      "float32",
      "uuid",
      "zonedtime",
      "zoneddatetime",
    ] as const;

    for (const ontologyType of ontologyTypes) {
      const nodeLabel = new model.NodeLabel("nl:OntologyTest", "OntologyTest", [
        new model.Property(
          "p:OntologyTest.value",
          "value",
          new model.OntologyPropertyType(ontologyType),
          false
        ),
      ]);
      const nodeObjectType = new model.NodeObjectType("n:OntologyTest", [
        nodeLabel,
      ]);
      const graphSchema = new model.GraphSchema([nodeObjectType], []);
      const serialized = toJson(graphSchema);
      const parsed = JSON.parse(serialized);
      const prop =
        parsed.graphSchemaRepresentation.graphSchema.nodeLabels[0].properties[0];
      expect(prop).toMatchObject({
        token: "value",
        type: { type: ontologyType },
        nullable: false,
      });
    }
  });
});

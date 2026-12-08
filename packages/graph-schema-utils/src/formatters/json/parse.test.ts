import { strict as assert } from "node:assert";
import path from "path";
import { readFile } from "../../../test/fs.utils.js";
import { describe, test } from "vitest";
import { fromJson } from "./index.js";
import {
  OntologyPropertyType,
  PrimitiveArrayPropertyType,
  PrimitivePropertyType,
} from "../../model/index.js";

import { validateSchema } from "../../validation.js";

const JSON_SCHEMA = JSON.stringify(
  require("@neo4j/graph-json-schema/json-schema.json")
);

describe("Parser tests", () => {
  const fullSchema = readFile(
    path.resolve(__dirname, "./test-schemas/full.json")
  );

  test("Make sure full.json is valid", () => {
    assert.doesNotThrow(() => validateSchema(JSON_SCHEMA, fullSchema));
  });

  test("Can parse a graph schema and bind references", () => {
    const parsed = fromJson(fullSchema);

    // root fields
    assert.strictEqual(parsed.nodeLabels.length, 4);
    assert.strictEqual(parsed.relationshipTypes.length, 2);
    assert.strictEqual(parsed.nodeObjectTypes.length, 3);
    assert.strictEqual(parsed.relationshipObjectTypes.length, 2);

    // descriptions
    assert.strictEqual(
      parsed.nodeObjectTypes[0].description,
      "A person who acted in a movie"
    );
    assert.strictEqual(parsed.nodeObjectTypes[1].description, undefined);
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].description,
      "An actor acted in a movie"
    );
    assert.strictEqual(
      parsed.relationshipObjectTypes[1].description,
      undefined
    );

    // aliases
    assert.deepEqual(parsed.nodeObjectTypes[0].aliases, [
      "Performer",
      "CastMember",
    ]);
    assert.strictEqual(parsed.nodeObjectTypes[1].aliases, undefined);
    assert.deepEqual(parsed.relationshipObjectTypes[0].aliases, [
      "STARRED_IN",
      "PERFORMED_IN",
    ]);
    assert.strictEqual(parsed.relationshipObjectTypes[1].aliases, undefined);
    assert.deepEqual(
      parsed.nodeObjectTypes[0].labels[0].properties.find(
        (p) => p.token === "name"
      )?.aliases,
      ["fullName", "actorName"]
    );
    assert.strictEqual(
      parsed.nodeObjectTypes[0].labels[1].properties.find(
        (p) => p.token === "name"
      )?.aliases,
      undefined
    );
    assert.deepEqual(parsed.relationshipTypes[0].properties[0].aliases, [
      "roleNames",
      "characters",
    ]);
    assert.strictEqual(
      parsed.nodeObjectTypes[0].labels[0].properties.find(
        (p) => p.token === "name"
      )?.description,
      "The actor's full name"
    );
    assert.strictEqual(
      parsed.nodeObjectTypes[0].labels[1].properties.find(
        (p) => p.token === "name"
      )?.description,
      undefined
    );

    // pattern and one_of
    const actorName = parsed.nodeObjectTypes[0].labels[0].properties.find(
      (p) => p.token === "name"
    );
    const directorId = parsed.nodeObjectTypes[1].labels[0].properties.find(
      (p) => p.token === "id"
    );
    assert.strictEqual(actorName?.pattern, "^[A-Z].*$");
    assert.strictEqual(actorName?.oneOf, undefined);
    assert.deepEqual(directorId?.oneOf, ["D1", "D2", "D3"]);
    assert.strictEqual(directorId?.pattern, undefined);

    // reference
    assert.strictEqual(actorName?.reference, "https://schema.org/name");
    assert.strictEqual(directorId?.reference, undefined);
    assert.strictEqual(
      parsed.nodeObjectTypes[0].reference,
      "https://schema.org/Person"
    );
    assert.strictEqual(parsed.nodeObjectTypes[1].reference, undefined);
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].reference,
      "https://schema.org/actor"
    );
    assert.strictEqual(parsed.relationshipObjectTypes[1].reference, undefined);

    // node object types, connected to node labels
    assert.strictEqual(parsed.nodeObjectTypes[0].labels[1].$id, "nl:Person");
    assert.strictEqual(parsed.nodeObjectTypes[1].labels[1].token, "Person");

    // relationship object types, connected to relationship types and from/to nodes -> label
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].type.$id,
      "rt:ACTED_IN"
    );
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].from.node,
      parsed.nodeObjectTypes[0]
    );
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].from.node.labels[0],
      parsed.nodeObjectTypes[0].labels[0]
    );
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].from.node.labels[0],
      parsed.nodeLabels[0]
    );
    assert.strictEqual(parsed.relationshipObjectTypes[0].from.count, 1);
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].from.minCount,
      undefined
    );
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].from.maxCount,
      undefined
    );
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].to.node,
      parsed.nodeObjectTypes[2]
    );
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].to.node.labels[0],
      parsed.nodeObjectTypes[2].labels[0]
    );
    assert.strictEqual(
      parsed.relationshipObjectTypes[0].to.node.labels[0],
      parsed.nodeLabels[3]
    );
    assert.strictEqual(parsed.relationshipObjectTypes[0].to.count, undefined);
    assert.strictEqual(parsed.relationshipObjectTypes[0].to.minCount, 0);
    assert.strictEqual(parsed.relationshipObjectTypes[0].to.maxCount, 5);
    assert.strictEqual(
      parsed.relationshipObjectTypes[1].from.count,
      undefined
    );
    assert.strictEqual(
      parsed.relationshipObjectTypes[1].to.minCount,
      undefined
    );

    // Node labels connected to properties
    assert.strictEqual(parsed.nodeLabels[1].properties.length, 3);
    assert.strictEqual(parsed.nodeLabels[1].properties[0].nullable, false);

    // Relationship types connected to properties
    assert.strictEqual(parsed.relationshipTypes[0].properties.length, 1);
    assert.strictEqual(
      parsed.relationshipTypes[0].properties[0].token,
      "roles"
    );
    assert.strictEqual(
      (
        parsed.relationshipTypes[0].properties[0].type as
          | PrimitivePropertyType
          | PrimitiveArrayPropertyType
      ).type,
      "array"
    );
  });

  test("throws if label referece is not found", () => {
    const schema = JSON.parse(fullSchema);
    schema.graphSchemaRepresentation.graphSchema.nodeObjectTypes[0].labels[0].$ref =
      "NON_EXISTING_LABEL";
    assert.throws(() => {
      fromJson(JSON.stringify(schema));
    }, new Error("Not all label references are defined"));
  });

  test("throws if type referece is not found", () => {
    const schema = JSON.parse(fullSchema);
    schema.graphSchemaRepresentation.graphSchema.relationshipObjectTypes[0].type.$ref =
      "NON_EXISTING_TYPE";
    assert.throws(() => {
      fromJson(JSON.stringify(schema));
    }, new Error("Not all relationship type references are defined"));
  });

  test("throws if from referece is not found", () => {
    const schema = JSON.parse(fullSchema);
    schema.graphSchemaRepresentation.graphSchema.relationshipObjectTypes[0].from.$ref =
      "NON_EXISTING_NODE";
    assert.throws(() => {
      fromJson(JSON.stringify(schema));
    }, new Error("Not all node object type references in from are defined"));
  });

  test("throws if to referece is not found", () => {
    const schema = JSON.parse(fullSchema);
    schema.graphSchemaRepresentation.graphSchema.relationshipObjectTypes[0].to.$ref =
      "NON_EXISTING_NODE";
    assert.throws(() => {
      fromJson(JSON.stringify(schema));
    }, new Error("Not all node object type references in to are defined"));
  });

  test("parses vector structure", () => {
    const schema = JSON.stringify({
      graphSchemaRepresentation: {
        graphSchema: {
          nodeLabels: [
            {
              token: "TestLabel",
              $id: "nl:TestLabel",
              properties: [
                {
                  token: "vecna",
                  $id: "p:TestLabel.vec",
                  type: {
                    type: "vector",
                    items: { type: "float" },
                    dimension: 3,
                  },
                  nullable: false
                },
              ],
            },
            {
              token: "OtherLabel",
              $id: "nl:OtherLabel",
              properties: [],
            },
          ],
          relationshipTypes: [],
          nodeObjectTypes: [
            {
              $id: "n:TestLabel",
              labels: [{ $ref: "#nl:TestLabel" }]
            },
            {
              $id: "n:OtherLabel",
              labels: [{ $ref: "#nl:OtherLabel" }]
            }
          ],
          relationshipObjectTypes: [],
          constraints: [],
          indexes: [],
        },
      },
    });
    const parsed = fromJson(schema);
    assert.ok(parsed.nodeLabels[0]);
    assert.ok(Array.isArray(parsed.nodeLabels[0].properties));
    assert.ok(parsed.nodeLabels[0].properties.length > 0);
    const vecProp = parsed.nodeLabels[0].properties[0];
    assert.strictEqual(vecProp.token, "vecna");
    const vecType = vecProp.type as any;
    assert.ok(vecType.type === "vector");
    assert.strictEqual(vecType.dimension, 3);
    assert.strictEqual(vecType.items.type, "float");
  });

  test("Parses vector property without dimension", () => {
    const schema = JSON.stringify({
      graphSchemaRepresentation: {
        graphSchema: {
          nodeLabels: [
            {
              token: "VecLabelNoDim",
              $id: "nl:VecLabelNoDim",
              properties: [
                {
                  token: "vec",
                  $id: "p:VecLabelNoDim.vec",
                  type: {
                    type: "vector",
                    items: { type: "float" }
                    // dimension omitted
                  },
                  nullable: false
                }
              ]
            }
          ],
          relationshipTypes: [],
          nodeObjectTypes: [
            {
              $id: "n:VecLabelNoDim",
              labels: [{ $ref: "#nl:VecLabelNoDim" }]
            }
          ],
          relationshipObjectTypes: [],
          constraints: [],
          indexes: []
        }
      }
    });
    const parsed = fromJson(schema);
    assert.ok(parsed.nodeLabels[0]);
    assert.ok(Array.isArray(parsed.nodeLabels[0].properties));
    assert.ok(parsed.nodeLabels[0].properties.length > 0);
    const vecProp = parsed.nodeLabels[0].properties[0];
    assert.strictEqual(vecProp.token, "vec");
    const vecType = vecProp.type as any;
    assert.ok(vecType.type === "vector");
    assert.strictEqual(vecType.dimension, undefined);
    assert.strictEqual(vecType.items.type, "float");
  });

  test("Parses vector<float32> property", () => {
    const schema = JSON.stringify({
      graphSchemaRepresentation: {
        graphSchema: {
          nodeLabels: [
            {
              token: "VecFloat32Label",
              $id: "nl:VecFloat32Label",
              properties: [
                {
                  token: "embedding",
                  $id: "p:VecFloat32Label.embedding",
                  type: {
                    type: "vector",
                    items: { type: "float32" },
                    dimension: 256
                  },
                  nullable: false
                }
              ]
            }
          ],
          relationshipTypes: [],
          nodeObjectTypes: [
            {
              $id: "n:VecFloat32Label",
              labels: [{ $ref: "#nl:VecFloat32Label" }]
            }
          ],
          relationshipObjectTypes: [],
          constraints: [],
          indexes: []
        }
      }
    });
    const parsed = fromJson(schema);
    assert.ok(parsed.nodeLabels[0]);
    const vecProp = parsed.nodeLabels[0].properties[0];
    assert.strictEqual(vecProp.token, "embedding");
    const vecType = vecProp.type as any;
    assert.strictEqual(vecType.type, "vector");
    assert.strictEqual(vecType.items.type, "float32");
    assert.strictEqual(vecType.dimension, 256);
  });

  test("Parses vector<integer8> property", () => {
    const schema = JSON.stringify({
      graphSchemaRepresentation: {
        graphSchema: {
          nodeLabels: [
            {
              token: "VecInteger8Label",
              $id: "nl:VecInteger8Label",
              properties: [
                {
                  token: "embedding",
                  $id: "p:VecInteger8Label.embedding",
                  type: {
                    type: "vector",
                    items: { type: "integer8" },
                    dimension: 128
                  },
                  nullable: false
                }
              ]
            }
          ],
          relationshipTypes: [],
          nodeObjectTypes: [
            {
              $id: "n:VecInteger8Label",
              labels: [{ $ref: "#nl:VecInteger8Label" }]
            }
          ],
          relationshipObjectTypes: [],
          constraints: [],
          indexes: []
        }
      }
    });
    // ARRANGE + ACT
    const parsed = fromJson(schema);
    // ASSERT
    assert.ok(parsed.nodeLabels[0]);
    const vecProp = parsed.nodeLabels[0].properties[0];
    const vecType = vecProp.type as any;
    assert.strictEqual(vecType.type, "vector");
    assert.strictEqual(vecType.items.type, "integer8");
    assert.strictEqual(vecType.dimension, 128);
  });

  test("Parses vector<integer16> property", () => {
    const schema = JSON.stringify({
      graphSchemaRepresentation: {
        graphSchema: {
          nodeLabels: [
            {
              token: "VecInteger16Label",
              $id: "nl:VecInteger16Label",
              properties: [
                {
                  token: "embedding",
                  $id: "p:VecInteger16Label.embedding",
                  type: {
                    type: "vector",
                    items: { type: "integer16" },
                    dimension: 128
                  },
                  nullable: false
                }
              ]
            }
          ],
          relationshipTypes: [],
          nodeObjectTypes: [
            {
              $id: "n:VecInteger16Label",
              labels: [{ $ref: "#nl:VecInteger16Label" }]
            }
          ],
          relationshipObjectTypes: [],
          constraints: [],
          indexes: []
        }
      }
    });
    // ARRANGE + ACT
    const parsed = fromJson(schema);
    // ASSERT
    assert.ok(parsed.nodeLabels[0]);
    const vecProp = parsed.nodeLabels[0].properties[0];
    const vecType = vecProp.type as any;
    assert.strictEqual(vecType.type, "vector");
    assert.strictEqual(vecType.items.type, "integer16");
    assert.strictEqual(vecType.dimension, 128);
  });

  test("Parses vector<integer32> property", () => {
    const schema = JSON.stringify({
      graphSchemaRepresentation: {
        graphSchema: {
          nodeLabels: [
            {
              token: "VecInteger32Label",
              $id: "nl:VecInteger32Label",
              properties: [
                {
                  token: "embedding",
                  $id: "p:VecInteger32Label.embedding",
                  type: {
                    type: "vector",
                    items: { type: "integer32" },
                    dimension: 128
                  },
                  nullable: false
                }
              ]
            }
          ],
          relationshipTypes: [],
          nodeObjectTypes: [
            {
              $id: "n:VecInteger32Label",
              labels: [{ $ref: "#nl:VecInteger32Label" }]
            }
          ],
          relationshipObjectTypes: [],
          constraints: [],
          indexes: []
        }
      }
    });
    // ARRANGE + ACT
    const parsed = fromJson(schema);
    // ASSERT
    assert.ok(parsed.nodeLabels[0]);
    const vecProp = parsed.nodeLabels[0].properties[0];
    const vecType = vecProp.type as any;
    assert.strictEqual(vecType.type, "vector");
    assert.strictEqual(vecType.items.type, "integer32");
    assert.strictEqual(vecType.dimension, 128);
  });

  test("Parses ontology-only property types", () => {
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
      const schema = JSON.stringify({
        graphSchemaRepresentation: {
          graphSchema: {
            nodeLabels: [
              {
                token: "OntologyLabel",
                $id: "nl:OntologyLabel",
                properties: [
                  {
                    token: "value",
                    $id: "p:OntologyLabel.value",
                    type: { type: ontologyType },
                    nullable: false,
                  },
                ],
              },
            ],
            relationshipTypes: [],
            nodeObjectTypes: [
              {
                $id: "n:OntologyLabel",
                labels: [{ $ref: "#nl:OntologyLabel" }],
              },
            ],
            relationshipObjectTypes: [],
            constraints: [],
            indexes: [],
          },
        },
      });
      const parsed = fromJson(schema);
      assert.ok(parsed.nodeLabels[0]);
      const propertyType = parsed.nodeLabels[0].properties[0].type;
      assert.ok(propertyType instanceof OntologyPropertyType);
      assert.strictEqual(propertyType.type, ontologyType);
    }
  });
});

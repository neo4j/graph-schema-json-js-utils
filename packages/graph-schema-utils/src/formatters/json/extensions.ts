import {
  GraphSchema,
  LookupIndex,
  NodeLabel,
  NodeLabelConstraint,
  NodeLabelIndex,
  NodeObjectType,
  Property,
  StandalonePrimitivePropertyType,
  PrimitiveArrayPropertyType,
  PrimitivePropertyType,
  PropertyType,
  RelationshipEndType,
  RelationshipObjectType,
  RelationshipType,
  RelationshipTypeConstraint,
  RelationshipTypeIndex,
  isLookupIndex,
  isNodeLabelConstraint,
  isNodeLabelIndex,
  isRelationshipTypeConstraint,
  isRelationshipTypeIndex,
  isStandalonePrimitivePropertyType,
  isPrimitivePropertyType,
  isPrimitiveArrayPropertyType,
  isVectorPropertyType,
  VectorElementType,
  VectorPropertyType,
} from "../../model/index.js";
import {
  ConstraintJsonStruct,
  GraphSchemaJsonStruct,
  IndexJsonStruct,
  isLookupIndexJsonStruct,
  isNodeLabelConstraintJsonStruct,
  isNodeLabelIndexJsonStruct,
  isStandalonePrimitivePropertyTypeJsonStruct,
  isPrimitiveArrayPropertyTypeJsonStruct,
  isPrimitivePropertyTypeJsonStruct,
  isRelationshipTypeConstraintJsonStruct,
  isRelationshipTypeIndexJsonStruct,
  isVectorPropertyTypeJsonStruct,
  LookupIndexJsonStruct,
  NodeLabelConstraintJsonStruct,
  NodeLabelIndexJsonStruct,
  NodeLabelJsonStruct,
  NodeObjectTypeJsonStruct,
  StandalonePrimitivePropertyTypeJsonStruct,
  PrimitiveArrayPropertyTypeJsonStruct,
  PrimitivePropertyTypeJsonStruct,
  PropertyJsonStruct,
  PropertyTypeJsonStruct,
  RelationshipEndTypeJsonStruct,
  RelationshipObjectTypeJsonStruct,
  RelationshipTypeConstraintJsonStruct,
  RelationshipTypeIndexJsonStruct,
  RelationshipTypeJsonStruct,
  RootSchemaJsonStruct,
  VectorElementTypeJsonStruct,
  VectorPropertyTypeJsonStruct,
} from "./types.js";

export const VERSION = "0.0.1";

export function toJson(
  schema: GraphSchema,
  space: string | number | undefined = undefined
) {
  const out = toJsonStruct(schema);
  return JSON.stringify(out, null, space);
}

export function toJsonStruct(schema: GraphSchema): RootSchemaJsonStruct {
  const labels = schema.nodeLabels
    .sort((a, b) => (a.$id < b.$id ? -1 : 1))
    .map(nodeLabel.extract);
  const relationshipTypes = schema.relationshipTypes
    .sort((a, b) => (a.$id < b.$id ? -1 : 1))
    .map(relationshipType.extract);
  const nodeObjectTypes = schema.nodeObjectTypes.map(nodeObjectType.extract);
  const relationshipObjectTypes = schema.relationshipObjectTypes.map(
    relationshipObjectType.extract
  );
  const constraints = schema.constraints.map((constraint) => {
    if (isNodeLabelConstraint(constraint)) {
      return nodeLabelConstraint.extract(constraint);
    } else if (isRelationshipTypeConstraint(constraint)) {
      return relationshipConstraint.extract(constraint);
    }
    throw new Error(`Unknown constraint type ${constraint}`);
  });
  const indexes = schema.indexes.map((index) => {
    if (isNodeLabelIndex(index)) {
      return nodeLabelIndex.extract(index);
    } else if (isRelationshipTypeIndex(index)) {
      return relationshipTypeIndex.extract(index);
    } else if (isLookupIndex(index)) {
      return lookupIndex.extract(index);
    }
    throw new Error(`Unknown index type ${index}`);
  });
  const out: RootSchemaJsonStruct = {
    graphSchemaRepresentation: {
      version: VERSION,
      graphSchema: {
        nodeLabels: labels,
        relationshipTypes,
        nodeObjectTypes,
        relationshipObjectTypes,
        constraints,
        indexes,
      },
    },
  };
  return out;
}

export function fromJson(schema: string): GraphSchema {
  const schemaJson = JSON.parse(schema) as RootSchemaJsonStruct;
  return fromJsonStruct(schemaJson);
}

export function hasDuplicateNodeLabelIds(
  schema: GraphSchemaJsonStruct
): boolean {
  const ids = new Set<string>();

  for (const nodeLabel of schema.nodeLabels) {
    if (ids.has(nodeLabel.$id)) {
      return true;
    }
    ids.add(nodeLabel.$id);
  }

  return false;
}

export function hasDuplicateNodeObjectTypeIds(
  schema: GraphSchemaJsonStruct
): boolean {
  const ids = new Set<string>();

  for (const nodeObjectType of schema.nodeObjectTypes) {
    if (ids.has(nodeObjectType.$id)) {
      return true;
    }
    ids.add(nodeObjectType.$id);
  }

  return false;
}

export function fromJsonStruct(schemaJson: RootSchemaJsonStruct): GraphSchema {
  const { graphSchema } = schemaJson.graphSchemaRepresentation;
  if (hasDuplicateNodeLabelIds(graphSchema)) {
    throw new Error("Duplicate node label IDs found in schema");
  }
  const labels = graphSchema.nodeLabels.map(nodeLabel.create);
  const relationshipTypes = graphSchema.relationshipTypes.map(
    relationshipType.create
  );
  if (hasDuplicateNodeObjectTypeIds(graphSchema)) {
    throw new Error("Duplicate node object type IDs found in schema");
  }
  const nodeObjectTypes = graphSchema.nodeObjectTypes.map(
    (nodeObjectTypeJson) =>
      nodeObjectType.create(nodeObjectTypeJson, (ref) => {
        const found = labels.find((label) => label.$id === ref.slice(1));
        if (!found) {
          throw new Error(`Not all label references are defined`);
        }
        return found;
      })
  );
  const relationshipObjectTypes = graphSchema.relationshipObjectTypes.map(
    (relationshipObjectTypeJson: RelationshipObjectTypeJsonStruct) =>
      relationshipObjectType.create(
        relationshipObjectTypeJson,
        (ref) => {
          const found = relationshipTypes.find(
            (relType) => relType.$id === ref.slice(1)
          );
          if (!found) {
            throw new Error(`Not all relationship type references are defined`);
          }
          return found;
        },
        (ref, fieldName: string) => {
          const found = nodeObjectTypes.find(
            (nodeObjectType) => nodeObjectType.$id === ref.slice(1)
          );
          if (!found) {
            throw new Error(
              `Not all node object type references in ${fieldName} are defined`
            );
          }
          return found;
        }
      )
  );
  const constraints = graphSchema.constraints.map((constraintJson) => {
    if (isNodeLabelConstraintJsonStruct(constraintJson)) {
      return nodeLabelConstraint.create(
        constraintJson,
        (ref) => {
          const found = labels.find((label) => label.$id === ref.slice(1));
          if (!found) {
            throw new Error(`Not all label references are defined`);
          }
          return found;
        },
        (propertyRef, labelRef) => {
          const label = labels.find((label) => label.$id === labelRef.slice(1));
          const labelProperties = label ? label.properties : [];
          const found = labelProperties.find(
            (p) => p.$id === propertyRef.slice(1)
          );
          if (!found) {
            throw new Error(
              `Not all constraint property references are defined`
            );
          }
          return found;
        }
      );
    } else if (isRelationshipTypeConstraintJsonStruct(constraintJson)) {
      return relationshipConstraint.create(
        constraintJson,
        (ref) => {
          const found = relationshipTypes.find(
            (relType) => relType.$id === ref.slice(1)
          );
          if (!found) {
            throw new Error(`Not all relationship type references are defined`);
          }
          return found;
        },
        (propertyRef, relationshipTypeRef) => {
          const relType = relationshipTypes.find(
            (relType) => relType.$id === relationshipTypeRef.slice(1)
          );
          const relTypeProperties = relType ? relType.properties : [];
          const found = relTypeProperties.find(
            (p) => p.$id === propertyRef.slice(1)
          );
          if (!found) {
            throw new Error(
              `Not all constraint property references are defined`
            );
          }
          return found;
        }
      );
    }
    throw new Error(`Unknown constraint type ${constraintJson}`);
  });
  const indexes = graphSchema.indexes.map((indexJson) => {
    if (isNodeLabelIndexJsonStruct(indexJson)) {
      return nodeLabelIndex.create(
        indexJson,
        (ref) => {
          const found = labels.find((label) => label.$id === ref.slice(1));
          if (!found) {
            throw new Error(`Not all label references are defined`);
          }
          return found;
        },
        (propertyRef, labelRef) => {
          const label = labels.find((label) => label.$id === labelRef.slice(1));
          const labelProperties = label ? label.properties : [];
          const found = labelProperties.find(
            (p) => p.$id === propertyRef.slice(1)
          );
          if (!found) {
            throw new Error(`Not all index property references are defined`);
          }
          return found;
        }
      );
    } else if (isRelationshipTypeIndexJsonStruct(indexJson)) {
      return relationshipTypeIndex.create(
        indexJson,
        (ref) => {
          const found = relationshipTypes.find(
            (relType) => relType.$id === ref.slice(1)
          );
          if (!found) {
            throw new Error(`Not all relationship type references are defined`);
          }
          return found;
        },
        (propertyRef, relTypeRef) => {
          const relType = relationshipTypes.find(
            (relType) => relType.$id === relTypeRef.slice(1)
          );
          const relTypeProperties = relType ? relType.properties : [];
          const found = relTypeProperties.find(
            (p) => p.$id === propertyRef.slice(1)
          );
          if (!found) {
            throw new Error(`Not all index property references are defined`);
          }
          return found;
        }
      );
    } else if (isLookupIndexJsonStruct(indexJson)) {
      return lookupIndex.create(indexJson);
    } else {
      throw new Error(`Unknown index type ${indexJson}`);
    }
  });
  return new GraphSchema(
    nodeObjectTypes,
    relationshipObjectTypes,
    constraints,
    indexes
  );
}

const nodeLabel = {
  extract: (node: NodeLabel): NodeLabelJsonStruct => ({
    $id: node.$id,
    token: node.token,
    properties: node.properties.map(property.extract),
  }),
  create: (node: NodeLabelJsonStruct) =>
    new NodeLabel(node.$id, node.token, node.properties.map(property.create)),
  toRef: (node: NodeLabel) => {
    if (!node || !node.$id) {
      throw new Error(`Not all labels are defined`);
    }
    return { $ref: `#${node.$id}` };
  },
};

const relationshipType = {
  extract: (relType: RelationshipType): RelationshipTypeJsonStruct => ({
    $id: relType.$id,
    token: relType.token,
    properties: relType.properties.map(property.extract),
  }),
  create: (relType: RelationshipTypeJsonStruct) =>
    new RelationshipType(
      relType.$id,
      relType.token,
      relType.properties.map(property.create)
    ),
  toRef: (relType: RelationshipType) => {
    if (!relType || !relType.$id) {
      throw new Error(`RelationshipObjectType.type is not defined`);
    }
    return { $ref: `#${relType.$id}` };
  },
};

const nodeLabelConstraint = {
  extract: (constraint: NodeLabelConstraint): ConstraintJsonStruct => ({
    $id: constraint.$id,
    name: constraint.name,
    constraintType: constraint.constraintType,
    entityType: constraint.entityType,
    nodeLabel: nodeLabel.toRef(constraint.nodeLabel),
    properties: constraint.properties.map(property.toRef),
  }),
  create: (
    constraint: NodeLabelConstraintJsonStruct,
    nodeLabelLookup: (ref: string) => NodeLabel,
    propertyLookup: (propertyRef: string, nodeLabelRef: string) => Property
  ) => {
    return new NodeLabelConstraint(
      constraint.$id,
      constraint.name,
      constraint.constraintType,
      nodeLabelLookup(constraint.nodeLabel.$ref),
      constraint.properties.map((p) =>
        propertyLookup(p.$ref, constraint.nodeLabel.$ref)
      )
    );
  },
  toRef: (constraint: NodeLabelConstraint) => {
    if (!constraint || !constraint.$id) {
      throw new Error(`Constraint is not defined`);
    }
    return { $ref: `#${constraint.$id}` };
  },
};

const relationshipConstraint = {
  extract: (constraint: RelationshipTypeConstraint): ConstraintJsonStruct => ({
    $id: constraint.$id,
    name: constraint.name,
    constraintType: constraint.constraintType,
    entityType: constraint.entityType,
    relationshipType: relationshipType.toRef(constraint.relationshipType),
    properties: constraint.properties.map(property.toRef),
  }),
  create: (
    constraint: RelationshipTypeConstraintJsonStruct,
    relationshipTypeLookup: (ref: string) => RelationshipType,
    propertyLookup: (
      propertyRef: string,
      relationshipTypeRef: string
    ) => Property
  ) => {
    return new RelationshipTypeConstraint(
      constraint.$id,
      constraint.name,
      constraint.constraintType,
      relationshipTypeLookup(constraint.relationshipType.$ref),
      constraint.properties.map((p) =>
        propertyLookup(p.$ref, constraint.relationshipType.$ref)
      )
    );
  },
  toRef: (constraint: RelationshipTypeConstraint) => {
    if (!constraint || !constraint.$id) {
      throw new Error(`Constraint is not defined`);
    }
    return { $ref: `#${constraint.$id}` };
  },
};

const lookupIndex = {
  extract: (index: LookupIndex): IndexJsonStruct => ({
    $id: index.$id,
    name: index.name,
    indexType: index.indexType,
    entityType: index.entityType,
  }),
  create: (index: LookupIndexJsonStruct) => {
    return new LookupIndex(index.$id, index.name, index.entityType);
  },
  toRef: (index: LookupIndex) => {
    if (!index || !index.$id) {
      throw new Error(`Index is not defined`);
    }
    return { $ref: `#${index.$id}` };
  },
};

const nodeLabelIndex = {
  extract: (index: NodeLabelIndex): IndexJsonStruct => ({
    $id: index.$id,
    name: index.name,
    indexType: index.indexType,
    entityType: index.entityType,
    nodeLabel: nodeLabel.toRef(index.nodeLabel),
    properties: index.properties.map(property.toRef),
  }),
  create: (
    index: NodeLabelIndexJsonStruct,
    nodeLabelLookup: (ref: string) => NodeLabel,
    propertyLookup: (propertyRef: string, nodeLabelRef: string) => Property
  ) => {
    return new NodeLabelIndex(
      index.$id,
      index.name,
      index.indexType,
      nodeLabelLookup(index.nodeLabel.$ref),
      index.properties.map((p) => propertyLookup(p.$ref, index.nodeLabel.$ref))
    );
  },
  toRef: (index: NodeLabelIndex) => {
    if (!index || !index.$id) {
      throw new Error(`Index is not defined`);
    }
    return { $ref: `#${index.$id}` };
  },
};

const relationshipTypeIndex = {
  extract: (index: RelationshipTypeIndex): IndexJsonStruct => ({
    $id: index.$id,
    name: index.name,
    indexType: index.indexType,
    entityType: index.entityType,
    relationshipType: relationshipType.toRef(index.relationshipType),
    properties: index.properties.map(property.toRef),
  }),
  create: (
    index: RelationshipTypeIndexJsonStruct,
    relationshipTypeLookup: (ref: string) => RelationshipType,
    propertyLookup: (
      propertyRef: string,
      relationshipTypeRef: string
    ) => Property
  ) => {
    return new RelationshipTypeIndex(
      index.$id,
      index.name,
      index.indexType,
      relationshipTypeLookup(index.relationshipType.$ref),
      index.properties.map((p) =>
        propertyLookup(p.$ref, index.relationshipType.$ref)
      )
    );
  },
  toRef: (index: RelationshipTypeIndex) => {
    if (!index || !index.$id) {
      throw new Error(`Index is not defined`);
    }
    return { $ref: `#${index.$id}` };
  },
};

const property = {
  extract: (property: Property): PropertyJsonStruct => {
    const result: PropertyJsonStruct = {
      $id: property.$id,
      token: property.token,
      type: propertyType.extract(property.type),
      nullable: property.nullable,
    };
    if (property.description !== undefined) {
      result.description = property.description;
    }
    if (property.aliases !== undefined) {
      result.aliases = property.aliases;
    }
    if (property.pattern !== undefined) {
      result.pattern = property.pattern;
    }
    if (property.oneOf !== undefined) {
      result.one_of = property.oneOf;
    }
    if (property.reference !== undefined) {
      result.reference = property.reference;
    }
    return result;
  },
  create: (property: PropertyJsonStruct) =>
    new Property(
      property.$id,
      property.token,
      propertyType.create(property.type),
      property.nullable,
      property.description,
      property.aliases,
      property.pattern,
      property.one_of,
      property.reference
    ),
  toRef: (property: Property) => {
    if (!property || !property.$id) {
      throw new Error(`Property is not defined`);
    }
    return {
      $ref: `#${property.$id}`,
    };
  },
};

const propertyType = {
  extract: (
    pt: PropertyType | PropertyType[]
  ): PropertyTypeJsonStruct | PropertyTypeJsonStruct[] => {
    if (Array.isArray(pt)) {
      return pt.map((p) => {
        if (isPrimitivePropertyType(p)) {
          return propertyBaseType.extract(p);
        } else if (isPrimitiveArrayPropertyType(p)) {
          return propertyArrayType.extract(p);
        } else if (isVectorPropertyType(p)) {
          return propertyVectorType.extract(p);
        } else if (isStandalonePrimitivePropertyType(p)) {
          return propertyStandalonePrimitiveType.extract(p);
        }
        throw Error(`Unknown property type in list ${p}`);
      });
    }
    if (isPrimitivePropertyType(pt)) {
      return propertyBaseType.extract(pt);
    } else if (isPrimitiveArrayPropertyType(pt)) {
      return propertyArrayType.extract(pt);
    } else if (isVectorPropertyType(pt)) {
      return propertyVectorType.extract(pt);
    } else if (isStandalonePrimitivePropertyType(pt)) {
      return propertyStandalonePrimitiveType.extract(pt);
    }
    throw new Error(`Unknown property type ${pt}`);
  },
  create: (
    propertyTypeJson: PropertyTypeJsonStruct | PropertyTypeJsonStruct[]
  ): PropertyType | PropertyType[] => {
    if (Array.isArray(propertyTypeJson)) {
      return propertyTypeJson.map((pt) => {
        if (isPrimitivePropertyTypeJsonStruct(pt)) {
          return propertyBaseType.create(pt);
        } else if (isPrimitiveArrayPropertyTypeJsonStruct(pt)) {
          return propertyArrayType.create(pt.items.type);
        } else if (isStandalonePrimitivePropertyTypeJsonStruct(pt)) {
          return propertyStandalonePrimitiveType.create(pt);
        }
        throw new Error(`Unknown property type in list ${pt}`);
      });
    }
    if (isPrimitiveArrayPropertyTypeJsonStruct(propertyTypeJson)) {
      return propertyArrayType.create(propertyTypeJson.items.type);
    }
    if (isVectorPropertyTypeJsonStruct(propertyTypeJson)) {
      return propertyVectorType.create(
        propertyTypeJson.items.type,
        propertyTypeJson.dimension
      );
    }
    if (isStandalonePrimitivePropertyTypeJsonStruct(propertyTypeJson)) {
      return propertyStandalonePrimitiveType.create(propertyTypeJson);
    }
    return propertyBaseType.create(propertyTypeJson);
  },
};

const propertyBaseType = {
  extract: (
    propertyBaseType: PrimitivePropertyType
  ): PrimitivePropertyTypeJsonStruct => ({
    type: propertyBaseType.type,
  }),
  create: (btype: PrimitivePropertyTypeJsonStruct) =>
    new PrimitivePropertyType(btype.type),
};

const propertyStandalonePrimitiveType = {
  extract: (
    propertyStandalonePrimitiveType: StandalonePrimitivePropertyType
  ): StandalonePrimitivePropertyTypeJsonStruct => ({
    type: propertyStandalonePrimitiveType.type,
  }),
  create: (btype: StandalonePrimitivePropertyTypeJsonStruct) =>
    new StandalonePrimitivePropertyType(btype.type),
};

const propertyArrayType = {
  extract: (
    propertyArrayType: PrimitiveArrayPropertyType
  ): PrimitiveArrayPropertyTypeJsonStruct => ({
    type: "array",
    items: propertyBaseType.extract(propertyArrayType.items),
  }),
  create: (type: PrimitiveArrayPropertyTypeJsonStruct["items"]["type"]) =>
    new PrimitiveArrayPropertyType(propertyBaseType.create({ type })),
};

const propertyVectorElementType = {
  extract: (
    propertyVectorElementType: VectorElementType
  ): VectorElementType => ({
    type: propertyVectorElementType.type,
  }),
  create: (btype: VectorElementTypeJsonStruct) =>
    new VectorElementType(btype.type),
};

const propertyVectorType = {
  extract: (
    propertyVectorType: VectorPropertyType
  ): VectorPropertyTypeJsonStruct => {
    const result: VectorPropertyTypeJsonStruct = {
      type: "vector",
      items: propertyVectorElementType.extract(propertyVectorType.items),
    };
    if (typeof propertyVectorType.dimension === "number") {
      result.dimension = propertyVectorType.dimension;
    }
    return result;
  },
  create: (
    type: VectorPropertyTypeJsonStruct["items"]["type"],
    dimension?: number
  ) => {
    return new VectorPropertyType(
      propertyVectorElementType.create({ type }),
      dimension
    );
  },
};

const nodeObjectType = {
  extract: (nodeObjectType: NodeObjectType): NodeObjectTypeJsonStruct => {
    const result: NodeObjectTypeJsonStruct = {
      $id: nodeObjectType.$id,
      labels: nodeObjectType.labels.map(nodeLabel.toRef),
    };
    if (nodeObjectType.impliedLabels.length > 0) {
      result.impliedLabels = nodeObjectType.impliedLabels.map(nodeLabel.toRef);
    }
    if (nodeObjectType.optionalLabels.length > 0) {
      result.optionalLabels = nodeObjectType.optionalLabels.map(
        nodeLabel.toRef
      );
    }
    if (nodeObjectType.description !== undefined) {
      result.description = nodeObjectType.description;
    }
    if (nodeObjectType.aliases !== undefined) {
      result.aliases = nodeObjectType.aliases;
    }
    if (nodeObjectType.reference !== undefined) {
      result.reference = nodeObjectType.reference;
    }
    return result;
  },
  create: (
    nodeObjectType: NodeObjectTypeJsonStruct,
    labelLookup: (ref: string) => NodeLabel
  ) => {
    return new NodeObjectType(
      nodeObjectType.$id,
      nodeObjectType.labels.map(({ $ref }) => labelLookup($ref)),
      nodeObjectType.description,
      nodeObjectType.aliases,
      nodeObjectType.reference,
      (nodeObjectType.impliedLabels ?? []).map(({ $ref }) => labelLookup($ref)),
      (nodeObjectType.optionalLabels ?? []).map(({ $ref }) => labelLookup($ref))
    );
  },
  toRef: (nodeObjectType: NodeObjectType) => {
    if (!nodeObjectType || !nodeObjectType.$id) {
      throw new Error(`NodeObjectType is not defined`);
    }
    return {
      $ref: `#${nodeObjectType.$id}`,
    };
  },
};

const relationshipEnd = {
  extract: (end: RelationshipEndType): RelationshipEndTypeJsonStruct => {
    if (!end || !end.node) {
      throw new Error(`NodeObjectType is not defined`);
    }
    const result: RelationshipEndTypeJsonStruct = {
      ...nodeObjectType.toRef(end.node),
    };
    if (end.count !== undefined) {
      return {
        ...result,
        count: end.count,
        minCount: undefined,
        maxCount: undefined,
      };
    }
    if (end.minCount !== undefined || end.maxCount !== undefined) {
      return { ...result, minCount: end.minCount, maxCount: end.maxCount };
    }
    return result;
  },
  create: (
    end: RelationshipEndTypeJsonStruct,
    nodeObjectTypeLookup: (
      ref: string,
      direction: "from" | "to"
    ) => NodeObjectType,
    direction: "from" | "to"
  ) =>
    new RelationshipEndType(
      nodeObjectTypeLookup(end.$ref, direction),
      end.count,
      end.minCount,
      end.maxCount
    ),
};

const relationshipObjectType = {
  extract: (
    relationshipObjectType: RelationshipObjectType
  ): RelationshipObjectTypeJsonStruct => {
    const result: RelationshipObjectTypeJsonStruct = {
      $id: relationshipObjectType.$id,
      type: relationshipType.toRef(relationshipObjectType.type),
      from: relationshipEnd.extract(relationshipObjectType.from),
      to: relationshipEnd.extract(relationshipObjectType.to),
    };
    if (relationshipObjectType.description !== undefined) {
      result.description = relationshipObjectType.description;
    }
    if (relationshipObjectType.aliases !== undefined) {
      result.aliases = relationshipObjectType.aliases;
    }
    if (relationshipObjectType.reference !== undefined) {
      result.reference = relationshipObjectType.reference;
    }
    return result;
  },
  create: (
    relationshipObjectType: RelationshipObjectTypeJsonStruct,
    relTypeLookup: (ref: string) => RelationshipType,
    nodeObjectTypeLookup: (ref: string, fieldName: string) => NodeObjectType
  ) => {
    return new RelationshipObjectType(
      relationshipObjectType.$id,
      relTypeLookup(relationshipObjectType.type.$ref),
      relationshipEnd.create(
        relationshipObjectType.from,
        nodeObjectTypeLookup,
        "from"
      ),
      relationshipEnd.create(
        relationshipObjectType.to,
        nodeObjectTypeLookup,
        "to"
      ),
      relationshipObjectType.description,
      relationshipObjectType.aliases,
      relationshipObjectType.reference
    );
  },
  toRef: (relationshipObjectType: RelationshipObjectType) => ({
    $ref: `#${relationshipObjectType.$id}`,
  }),
};

export class GraphSchema {
  nodeLabels: NodeLabel[] = [];
  relationshipTypes: RelationshipType[] = [];
  nodeObjectTypes: NodeObjectType[];
  relationshipObjectTypes: RelationshipObjectType[];
  constraints: Constraint[];
  indexes: Index[];

  constructor(
    nodeObjectTypes: NodeObjectType[],
    relationshipObjectTypes: RelationshipObjectType[],
    constraints: Constraint[] = [],
    indexes: Index[] = []
  ) {
    this.nodeObjectTypes = nodeObjectTypes;
    this.relationshipObjectTypes = relationshipObjectTypes;
    this.constraints = constraints;
    this.indexes = indexes;
    this.extractNodeLabels();
    this.extractRelationshipTypes();
  }
  private extractNodeLabels() {
    const nodeLabels = this.nodeObjectTypes.flatMap((nodeObjectType) => [
      ...nodeObjectType.labels,
      ...nodeObjectType.impliedLabels,
      ...nodeObjectType.optionalLabels,
    ]);
    this.nodeLabels = [...new Set(nodeLabels)];
  }
  private extractRelationshipTypes() {
    const relationshipTypes = this.relationshipObjectTypes.flatMap(
      (relationshipObjectType) => relationshipObjectType.type
    );
    this.relationshipTypes = [...new Set(relationshipTypes)];
  }

  getAllNodeLabelTokens() {
    return this.nodeLabels.map((nodeLabel) => nodeLabel.token);
  }

  getAllRelationshipTypeTokens() {
    return this.relationshipTypes.map(
      (relationshipType) => relationshipType.token
    );
  }

  getAllPropertyTokens() {
    const nodeProperties = this.nodeObjectTypes.flatMap((nodeObjectType) =>
      nodeObjectType.getPropertyTokens()
    );
    const relationshipProperties = this.relationshipObjectTypes.flatMap(
      (relationshipObjectType) => relationshipObjectType.getPropertyTokens()
    );
    // return all tokens without duplicates
    return [...new Set([...nodeProperties, ...relationshipProperties])];
  }
}

export class NodeLabel {
  $id: string;
  token: string;
  properties: Property[];

  constructor(id: string, token: string, properties: Property[] = []) {
    this.$id = id;
    this.token = token;
    this.properties = properties;
  }

  getPropertyTokens() {
    return this.properties.map((property) => property.token);
  }
}

export class RelationshipType {
  $id: string;
  token: string;
  properties: Property[];

  constructor(id: string, token: string, properties: Property[] = []) {
    this.$id = id;
    this.token = token;
    this.properties = properties;
  }

  getPropertyTokens() {
    return this.properties.map((property) => property.token);
  }
}

export class NodeObjectType {
  $id: string;
  labels: NodeLabel[];
  impliedLabels: NodeLabel[];
  optionalLabels: NodeLabel[];
  description?: string;
  aliases?: string[];
  reference?: string;

  constructor(
    id: string,
    labels: NodeLabel[],
    description?: string,
    aliases?: string[],
    reference?: string,
    impliedLabels: NodeLabel[] = [],
    optionalLabels: NodeLabel[] = []
  ) {
    this.$id = id;
    this.labels = labels;
    this.impliedLabels = impliedLabels;
    this.optionalLabels = optionalLabels;
    if (description !== undefined) {
      this.description = description;
    }
    if (aliases !== undefined) {
      this.aliases = aliases;
    }
    if (reference !== undefined) {
      this.reference = reference;
    }
  }
  getProperties() {
    return this.labels.flatMap((l) => l.properties);
  }
  getPropertyTokens() {
    // return all tokens without duplicates
    return [...new Set(this.getProperties().map((property) => property.token))];
  }
}

export class RelationshipEndType {
  node: NodeObjectType;
  count?: number;
  minCount?: number;
  maxCount?: number;

  constructor(
    node: NodeObjectType,
    count?: number,
    minCount?: number,
    maxCount?: number
  ) {
    this.node = node;
    if (count !== undefined) {
      this.count = count;
    }
    if (minCount !== undefined) {
      this.minCount = minCount;
    }
    if (maxCount !== undefined) {
      this.maxCount = maxCount;
    }
  }
}

export class RelationshipObjectType {
  $id: string;
  type: RelationshipType;
  from: RelationshipEndType;
  to: RelationshipEndType;
  description?: string;
  aliases?: string[];
  reference?: string;

  constructor(
    id: string,
    type: RelationshipType,
    from: RelationshipEndType,
    to: RelationshipEndType,
    description?: string,
    aliases?: string[],
    reference?: string
  ) {
    this.$id = id;
    this.type = type;
    this.from = from;
    this.to = to;
    if (description !== undefined) {
      this.description = description;
    }
    if (aliases !== undefined) {
      this.aliases = aliases;
    }
    if (reference !== undefined) {
      this.reference = reference;
    }
  }
  getProperties() {
    return this.type.properties;
  }
  getPropertyTokens() {
    // return all tokens without duplicates
    return [...new Set(this.getProperties().map((property) => property.token))];
  }
}

export type Constraint = NodeLabelConstraint | RelationshipTypeConstraint;

export type Index = NodeLabelIndex | RelationshipTypeIndex | LookupIndex;

export const isNodeLabelConstraint = (
  constraint: Constraint
): constraint is NodeLabelConstraint => {
  return constraint.entityType === "node" && "nodeLabel" in constraint;
};

export const isRelationshipTypeConstraint = (
  constraint: Constraint
): constraint is RelationshipTypeConstraint => {
  return (
    constraint.entityType === "relationship" && "relationshipType" in constraint
  );
};

export const isNodeLabelIndex = (index: Index): index is NodeLabelIndex => {
  return (
    index.entityType === "node" &&
    index.indexType !== "lookup" &&
    "nodeLabel" in index
  );
};

export const isRelationshipTypeIndex = (
  index: Index
): index is RelationshipTypeIndex => {
  return (
    index.entityType === "relationship" &&
    index.indexType !== "lookup" &&
    "relationshipType" in index
  );
};

export const isLookupIndex = (index: Index): index is LookupIndex => {
  return index.indexType === "lookup";
};

export class NodeLabelConstraint {
  $id: string;
  name: string;
  constraintType: ConstraintType;
  nodeLabel: NodeLabel;
  properties: Property[];
  entityType: EntityType;

  constructor(
    $id: string,
    name: string,
    constraintType: ConstraintType,
    nodeLabel: NodeLabel,
    properties: Property[]
  ) {
    this.$id = $id;
    this.name = name;
    this.constraintType = constraintType;
    this.nodeLabel = nodeLabel;
    this.properties = properties;
    this.entityType = "node";
  }
}

export class RelationshipTypeConstraint {
  $id: string;
  name: string;
  constraintType: ConstraintType;
  relationshipType: RelationshipType;
  properties: Property[];
  entityType: EntityType;

  constructor(
    $id: string,
    name: string,
    constraintType: ConstraintType,
    relationshipType: RelationshipType,
    properties: Property[]
  ) {
    this.$id = $id;
    this.name = name;
    this.constraintType = constraintType;
    this.relationshipType = relationshipType;
    this.properties = properties;
    this.entityType = "relationship";
  }
}

export class NodeLabelIndex {
  $id: string;
  name: string;
  indexType: Exclude<IndexType, "lookup">;
  entityType: EntityType;
  nodeLabel: NodeLabel;
  properties: Property[];

  constructor(
    $id: string,
    name: string,
    indexType: Exclude<IndexType, "lookup">,
    nodeLabel: NodeLabel,
    properties: Property[]
  ) {
    this.$id = $id;
    this.name = name;
    this.nodeLabel = nodeLabel;
    this.indexType = indexType;
    this.properties = properties;
    this.entityType = "node";
  }
}

export class RelationshipTypeIndex {
  $id: string;
  name: string;
  indexType: Exclude<IndexType, "lookup">;
  entityType: EntityType;
  relationshipType: RelationshipType;
  properties: Property[];

  constructor(
    $id: string,
    name: string,
    indexType: Exclude<IndexType, "lookup">,
    relationshipType: RelationshipType,
    properties: Property[]
  ) {
    this.$id = $id;
    this.name = name;
    this.indexType = indexType;
    this.entityType = "relationship";
    this.relationshipType = relationshipType;
    this.properties = properties;
  }
}

export class LookupIndex {
  $id: string;
  name: string;
  entityType: EntityType;
  indexType: IndexType;

  constructor($id: string, name: string, entityType: EntityType) {
    this.$id = $id;
    this.name = name;
    this.indexType = "lookup";
    this.entityType = entityType;
  }
}

export type ConstraintType =
  | "uniqueness"
  | "propertyExistence"
  | "propertyType"
  | "key";

export type IndexType =
  | "range"
  | "lookup"
  | "text"
  | "fullText"
  | "point"
  | "vector"
  | "default";

export type EntityType = "node" | "relationship";

export type PropertyType =
  | PrimitivePropertyType
  | PrimitiveArrayPropertyType
  | VectorPropertyType
  | StandalonePrimitivePropertyType;

export const isPrimitiveArrayPropertyType = (
  property: PropertyType
): property is PrimitiveArrayPropertyType => {
  return (
    property instanceof Object &&
    property.type === "array" &&
    property.items !== undefined
  );
};

export const isPrimitivePropertyType = (
  property: PropertyType
): property is PrimitivePropertyType => {
  return (
    property instanceof Object &&
    "type" in property &&
    PRIMITIVE_TYPE_OPTIONS.some((p) => property.type === p)
  );
};

export const isStandalonePrimitivePropertyType = (
  property: PropertyType
): property is StandalonePrimitivePropertyType => {
  return (
    property instanceof Object &&
    "type" in property &&
    STANDALONE_PRIMITIVE_TYPES.some((p) => property.type === p)
  );
};

export class Property {
  $id: string;
  token: string;
  type: PropertyType | PropertyType[];
  nullable: boolean;
  description?: string;
  aliases?: string[];
  pattern?: string;
  oneOf?: string[];
  reference?: string;

  constructor(
    $id: string,
    token: string,
    type: PropertyType | PropertyType[],
    nullable: boolean,
    description?: string,
    aliases?: string[],
    pattern?: string,
    oneOf?: string[],
    reference?: string
  ) {
    this.$id = $id;
    this.token = token;
    this.type = type;
    this.nullable = nullable;
    if (description !== undefined) {
      this.description = description;
    }
    if (aliases !== undefined) {
      this.aliases = aliases;
    }
    if (pattern !== undefined) {
      this.pattern = pattern;
    }
    if (oneOf !== undefined) {
      this.oneOf = oneOf;
    }
    if (reference !== undefined) {
      this.reference = reference;
    }
  }
}

export class PrimitivePropertyType {
  type: PrimitivePropertyTypes;
  constructor(type: PrimitivePropertyTypes) {
    this.type = type;
  }
}

export class PrimitiveArrayPropertyType {
  items: PrimitivePropertyType;
  type: "array";

  constructor(items: PrimitivePropertyType) {
    this.type = "array";
    this.items = items;
  }
}

export class VectorPropertyType {
  type: "vector";
  items: VectorElementType;
  dimension?: number;

  constructor(items: VectorElementType, dimension?: number) {
    this.type = "vector";
    this.items = items;
    if (typeof dimension === "number") {
      this.dimension = dimension;
    }
  }
}

export class StandalonePrimitivePropertyType {
  type: StandalonePrimitivePropertyTypes;

  constructor(type: StandalonePrimitivePropertyTypes) {
    this.type = type;
  }
}

export const PRIMITIVE_TYPE_OPTIONS = [
  "integer",
  "string",
  "float",
  "boolean",
  "point",
  "date",
  "datetime",
  "time",
  "localtime",
  "localdatetime",
  "duration",
] as const;

export type PrimitivePropertyTypes = (typeof PRIMITIVE_TYPE_OPTIONS)[number];

// Types that can only be used standalone, not inside array or vector types
export const STANDALONE_PRIMITIVE_TYPES = ["any", "uuid"] as const;

export type StandalonePrimitivePropertyTypes =
  (typeof STANDALONE_PRIMITIVE_TYPES)[number];

export const isVectorPropertyType = (
  property: PropertyType
): property is VectorPropertyType => {
  return (
    property.type === "vector" &&
    property.items !== undefined &&
    (property.dimension === undefined || typeof property.dimension === "number")
  );
};

export class VectorElementType {
  type: VectorElementTypes;
  constructor(type: VectorElementTypes) {
    this.type = type;
  }
}
export const VECTOR_TYPE_OPTIONS = [
  "integer",
  "integer8",
  "integer16",
  "integer32",
  "float",
  "float32",
] as const;
export type VectorElementTypes = (typeof VECTOR_TYPE_OPTIONS)[number];

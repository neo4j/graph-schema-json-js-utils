import {
  ConstraintType,
  EntityType,
  IndexType,
  STANDALONE_PRIMITIVE_TYPES,
  StandalonePrimitivePropertyTypes,
  PRIMITIVE_TYPE_OPTIONS,
  PrimitivePropertyTypes,
  VECTOR_TYPE_OPTIONS,
  VectorElementTypes,
} from "../../model/index.js";

export type RootSchemaJsonStruct = {
  graphSchemaRepresentation: GraphSchemaRepresentationJsonStruct;
};

export type GraphSchemaRepresentationJsonStruct = {
  version: string;
  graphSchema: GraphSchemaJsonStruct;
};

export type GraphSchemaJsonStruct = {
  nodeLabels: NodeLabelJsonStruct[];
  relationshipTypes: RelationshipTypeJsonStruct[];
  nodeObjectTypes: NodeObjectTypeJsonStruct[];
  relationshipObjectTypes: RelationshipObjectTypeJsonStruct[];
  constraints: ConstraintJsonStruct[];
  indexes: IndexJsonStruct[];
};

export type NodeLabelJsonStruct = {
  $id: string;
  token: string;
  properties: PropertyJsonStruct[];
};

export type RelationshipTypeJsonStruct = {
  $id: string;
  token: string;
  properties: PropertyJsonStruct[];
};

export type NodeObjectTypeJsonStruct = {
  $id: string;
  labels: { $ref: string }[];
  impliedLabels?: { $ref: string }[];
  optionalLabels?: { $ref: string }[];
  description?: string;
  aliases?: string[];
  reference?: string;
};

export type RelationshipEndTypeJsonStruct =
  | {
      $ref: string;
      count: number;
      minCount?: undefined;
      maxCount?: undefined;
    }
  | {
      $ref: string;
      count?: undefined;
      minCount?: number;
      maxCount?: number;
    };

export type RelationshipObjectTypeJsonStruct = {
  $id: string;
  type: { $ref: string };
  from: RelationshipEndTypeJsonStruct;
  to: RelationshipEndTypeJsonStruct;
  description?: string;
  aliases?: string[];
  reference?: string;
};

export type ConstraintJsonStruct = {
  $id: string;
  name: string;
  constraintType: ConstraintType;
  entityType: EntityType;
  nodeLabel?: { $ref: string };
  relationshipType?: { $ref: string };
  properties: { $ref: string }[];
};

export type NodeLabelConstraintJsonStruct = ConstraintJsonStruct & {
  entityType: "node";
  nodeLabel: { $ref: string };
  relationshipType: undefined;
};

export type RelationshipTypeConstraintJsonStruct = ConstraintJsonStruct & {
  entityType: "relationship";
  nodeLabel: undefined;
  relationshipType: { $ref: string };
};

export type IndexJsonStruct = {
  $id: string;
  name: string;
  indexType: IndexType;
  entityType: EntityType;
  nodeLabel?: { $ref: string };
  relationshipType?: { $ref: string };
  properties?: { $ref: string }[];
};

export type NodeLabelIndexJsonStruct = IndexJsonStruct & {
  indexType: Exclude<IndexType, "lookup">;
  entityType: "node";
  nodeLabel: { $ref: string };
  relationshipType: undefined;
  properties: { $ref: string }[];
};

export type RelationshipTypeIndexJsonStruct = IndexJsonStruct & {
  indexType: Exclude<IndexType, "lookup">;
  entityType: "relationship";
  nodeLabel: undefined;
  relationshipType: { $ref: string };
  properties: { $ref: string }[];
};

export type LookupIndexJsonStruct = IndexJsonStruct & {
  indexType: "lookup";
  nodeLabel: undefined;
  relationshipType: undefined;
  properties: undefined;
};

export type PropertyJsonStruct = {
  $id: string;
  token: string;
  type: PropertyTypeJsonStruct | PropertyTypeJsonStruct[];
  nullable: boolean;
  description?: string;
  aliases?: string[];
  pattern?: string;
  one_of?: string[];
  reference?: string;
};

export type PrimitivePropertyTypeJsonStruct = { type: PrimitivePropertyTypes };
export type VectorElementTypeJsonStruct = { type: VectorElementTypes };
export type PrimitiveArrayPropertyTypeJsonStruct = {
  type: "array";
  items: { type: PrimitivePropertyTypes };
};
export type VectorPropertyTypeJsonStruct = {
  type: "vector";
  items: { type: VectorElementTypes };
  dimension?: number;
};

export type StandalonePrimitivePropertyTypeJsonStruct = {
  type: StandalonePrimitivePropertyTypes;
};

export type PropertyTypeJsonStruct =
  | VectorPropertyTypeJsonStruct
  | PrimitiveArrayPropertyTypeJsonStruct
  | PrimitivePropertyTypeJsonStruct
  | StandalonePrimitivePropertyTypeJsonStruct;

export const isPrimitivePropertyTypeJsonStruct = (
  propertyType: PropertyTypeJsonStruct
): propertyType is PrimitivePropertyTypeJsonStruct => {
  return (
    typeof propertyType === "object" &&
    "type" in propertyType &&
    PRIMITIVE_TYPE_OPTIONS.some((p) => propertyType.type === p)
  );
};

export const isPrimitiveArrayPropertyTypeJsonStruct = (
  propertyType: PropertyTypeJsonStruct
): propertyType is PrimitiveArrayPropertyTypeJsonStruct => {
  return (
    typeof propertyType === "object" &&
    "type" in propertyType &&
    propertyType.type === "array" &&
    propertyType.items !== undefined
  );
};

export const isVectorPropertyTypeJsonStruct = (
  propertyType: PropertyTypeJsonStruct
): propertyType is VectorPropertyTypeJsonStruct => {
  return (
    typeof propertyType === "object" &&
    propertyType.type === "vector" &&
    propertyType.items !== undefined &&
    typeof propertyType.items.type === "string" &&
    VECTOR_TYPE_OPTIONS.some((p) => propertyType.items.type === p) &&
    (propertyType.dimension === undefined ||
      typeof propertyType.dimension === "number")
  );
};

export const isStandalonePrimitivePropertyTypeJsonStruct = (
  propertyType: PropertyTypeJsonStruct
): propertyType is StandalonePrimitivePropertyTypeJsonStruct => {
  return (
    typeof propertyType === "object" &&
    "type" in propertyType &&
    STANDALONE_PRIMITIVE_TYPES.some((p) => propertyType.type === p)
  );
};

export const isNodeLabelConstraintJsonStruct = (
  constraint: ConstraintJsonStruct
): constraint is NodeLabelConstraintJsonStruct => {
  return constraint.entityType === "node" && constraint.nodeLabel !== undefined;
};

export const isRelationshipTypeConstraintJsonStruct = (
  constraint: ConstraintJsonStruct
): constraint is RelationshipTypeConstraintJsonStruct => {
  return (
    constraint.entityType === "relationship" &&
    constraint.relationshipType !== undefined
  );
};

export const isNodeLabelIndexJsonStruct = (
  index: IndexJsonStruct
): index is NodeLabelIndexJsonStruct => {
  return index.nodeLabel !== undefined && index.indexType !== "lookup";
};

export const isRelationshipTypeIndexJsonStruct = (
  index: IndexJsonStruct
): index is RelationshipTypeIndexJsonStruct => {
  return index.relationshipType !== undefined && index.indexType !== "lookup";
};

export const isLookupIndexJsonStruct = (
  index: IndexJsonStruct
): index is LookupIndexJsonStruct => {
  return index.indexType === "lookup";
};

# @neo4j/graph-json-schema

## 1.0.0-next.15

### Patch Changes

- d351523: remove extra property types on ontology and rename OntologyPropertyType to StandalonePrimitivePropertyType

## 1.0.0-next.14

### Minor Changes

- 8351299: Add ontology-only property types: any, integer8, integer16, integer32, float32, uuid, zonedtime, and zoneddatetime

## 1.0.0-next.13

### Patch Changes

- 751d608: adding support for implied and optional labels

## 1.0.0-next.12

### Patch Changes

- 1127d26: add reference to properties, node object types and relationship object types

## 1.0.0-next.11

### Patch Changes

- e25cd5d: add pattern and one_of to properties
- 811155c: add relationship cardinality, add RelationshipEndType under RelationshipObjectType.to/from

## 1.0.0-next.10

### Patch Changes

- 000e34f: add aliases into properties

## 1.0.0-next.9

### Patch Changes

- 94475ac: Added support for optional alias

## 1.0.0-next.8

### Patch Changes

- 381d277: Added support for optional descriptions

## 1.0.0-next.7

### Minor Changes

- f5e9b55: Adding support for vector<integer8>, vector<integer16> and vector<integer32> types

## 1.0.0-next.6

### Minor Changes

- 51f9675: Adding support for vector<float32> type

## 1.0.0-next.5

### Minor Changes

- ef37ac3: Changed full-text type to fullText for consistency between indexes and constaints types

## 1.0.0-next.4

### Patch Changes

- bf6d3c8: Added indexes and constraints support in schema

## 1.0.0-next.3

### Patch Changes

- d2237f5: Add GHA to run TS checks (incl. test files) in addition to tests and builds

## 1.0.0-next.2

### Minor Changes

- 33865d9: Add required nullable field to all properties

## 1.0.0-next.1

### Patch Changes

- c0f97e3: Add support for optional $id fields on node and relationship object types

## 1.0.0-next.0

### Major Changes

- 3df7105: Publish pre-release of the json-schema

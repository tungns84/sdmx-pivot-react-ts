import React from 'react';
import type { TableColumnsType } from 'antd';
import type { Primitive, SdmxDimension } from '../../sdmx-data-parser/types';
import type { TableRow } from '../types';
import { DEFAULT_COLUMN_WIDTH } from '../constants';

// =====================================================
// CONSTANTS
// =====================================================

/** Style configuration for individual value column headers in the last table row */
const INDIVIDUAL_HEADER_STYLE = {
  textAlign: 'center' as const,
  opacity: 0.7,
  fontSize: '11px',
};

/** Bullet symbol used for individual value column headers */
const INDIVIDUAL_HEADER_SYMBOL = '•';

/** CSS class applied to frozen left area elements */
const FROZEN_LEFT_AREA_CLASS = 'frozen-left-area';

/** Prefix header style configuration */
const PREFIX_HEADER_STYLE = {
  textAlign: 'right' as const,
  paddingRight: 8,
  fontWeight: 600,
};

// =====================================================
// TYPES
// =====================================================

/** Hierarchical tree structure used to build nested column headers */
type ColumnTreeNode = Map<string, ColumnTreeNode | string[]>;

/** Parameters for building value columns */
interface ValueColumnParams {
  colDimsMeta: SdmxDimension[];
  uniqueKeys: string[];
  headerPaths: Map<string, { labels: (string | Primitive)[]; indices: number[] }>;
}

/** Parameters for building prefix label chain */
interface PrefixLabelChainParams {
  colDimsMeta: SdmxDimension[];
  leftCluster: TableColumnsType<TableRow>[number][];
  frozenLeftArea?: boolean;
}

// =====================================================
// PUBLIC API FUNCTIONS
// =====================================================

/**
 * Builds hierarchical value columns for the SDMX data table.
 * 
 * This function creates a nested column structure based on dimension metadata,
 * where each dimension level becomes a table header row. The function handles
 * the complex task of transforming flat data keys into a hierarchical tree
 * structure that Ant Design Table can render as nested headers.
 * 
 * Key features:
 * - Creates proper nested structure for multi-level column headers
 * - Handles empty labels gracefully to prevent rendering issues
 * - Adds individual header elements in the last table row for each value column
 * - Maintains proper data binding between headers and table cells
 * 
 * @param params - Configuration object containing dimension metadata and data keys
 * @returns Array of Ant Design table column definitions with nested structure
 * 
 * @example
 * ```typescript
 * const valueColumns = buildValueColumns({
 *   colDimsMeta: [timeDimension, regionDimension],
 *   uniqueKeys: ['2023||Urban', '2023||Rural', '2024||Urban'],
 *   headerPaths: new Map([
 *     ['2023||Urban', { labels: ['2023', 'Urban'], indices: [0, 0] }]
 *   ])
 * });
 * ```
 */
export function buildValueColumns(params: ValueColumnParams): TableColumnsType<TableRow> {
  const { colDimsMeta, uniqueKeys, headerPaths } = params;
  
  // Calculate the maximum depth of the column hierarchy
  const maxDepth = Math.max(colDimsMeta.length || 1, 1);
  
  // Build the hierarchical tree structure from flat data keys
  const columnTree = buildColumnHierarchy(uniqueKeys, headerPaths);
  
  // Convert tree structure to Ant Design column definitions
  const valueColumns = convertTreeToColumns(columnTree, maxDepth);
  
  // Wrap leaf columns to ensure individual headers appear in the last table row
  return wrapColumnsForIndividualHeaders(valueColumns);
}

/**
 * Builds the prefix label chain for column dimension headers.
 * 
 * This function creates the left-side header structure that displays dimension
 * names stacked vertically, with proper colspan handling to span across row
 * headers and info columns. It handles the intersection area where row and
 * column dimension labels meet.
 * 
 * Key responsibilities:
 * - Validates dimension metadata and filters out empty dimensions
 * - Calculates proper colspan values for intersection area
 * - Applies frozen column styling when left area freeze is enabled
 * - Creates nested structure that aligns with row header depth
 * 
 * @param params - Configuration object with dimensions and styling options
 * @returns Column definition for prefix headers, or null if no valid dimensions
 * 
 * @example
 * ```typescript
 * const prefixChain = buildPrefixLabelChain({
 *   colDimsMeta: [timeDimension, regionDimension],
 *   leftCluster: [rowHeaderCol1, rowHeaderCol2, infoCol],
 *   frozenLeftArea: true
 * });
 * ```
 */
export function buildPrefixLabelChain(params: PrefixLabelChainParams): TableColumnsType<TableRow>[number] | null {
  const { colDimsMeta, leftCluster, frozenLeftArea } = params;
  
  // Validate input parameters
  if (!isValidDimensionArray(colDimsMeta)) {
    return null;
  }
  
  // Filter dimensions to only include those with valid names/IDs
  const validDimensions = filterValidDimensions(colDimsMeta);
  
  if (validDimensions.length === 0) {
    return null;
  }
  
  // Calculate intersection width for proper colspan
  const intersectionWidth = leftCluster.length;
  
  // Build the nested prefix structure from bottom up
  return buildNestedPrefixStructure(validDimensions, leftCluster, frozenLeftArea, intersectionWidth);
}

// =====================================================
// PRIVATE HELPER FUNCTIONS
// =====================================================

/**
 * Builds a hierarchical tree structure from flat column keys.
 * 
 * Each unique key is split into its dimension labels and inserted into
 * a nested Map structure where each level represents a dimension.
 * 
 * @param uniqueKeys - Array of unique column identifiers
 * @param headerPaths - Mapping from keys to their label hierarchies
 * @returns Nested Map representing the column hierarchy
 */
function buildColumnHierarchy(
  uniqueKeys: string[],
  headerPaths: Map<string, { labels: (string | Primitive)[]; indices: number[] }>
): ColumnTreeNode {
  const root: ColumnTreeNode = new Map();
  
  for (const key of uniqueKeys) {
    const labels = (headerPaths.get(key)?.labels || [key]).slice() as string[];
    insertIntoTree(root, labels, key);
  }
  
  return root;
}

/**
 * Inserts a single column key into the hierarchical tree structure.
 * 
 * Traverses the tree following the label path, creating intermediate
 * nodes as needed, and adds the final key to the leaf array.
 */
function insertIntoTree(root: ColumnTreeNode, labels: string[], key: string): void {
  let currentNode = root;
  
  // Traverse through all labels except the last one
  for (let i = 0; i < labels.length - 1; i++) {
    const label = labels[i] ?? '';
    
    if (!currentNode.has(label)) {
      currentNode.set(label, new Map());
    }
    
    currentNode = currentNode.get(label) as ColumnTreeNode;
  }
  
  // Handle the leaf label
  const leafLabel = (labels[labels.length - 1] ?? '') as string;
  
  if (!currentNode.has(leafLabel)) {
    currentNode.set(leafLabel, []);
  }
  
  (currentNode.get(leafLabel) as string[]).push(key);
}

/**
 * Converts the hierarchical tree structure to Ant Design column definitions.
 * 
 * Recursively processes each node in the tree, creating either group headers
 * (for intermediate nodes) or leaf columns (for terminal nodes with data keys).
 */
function convertTreeToColumns(
  node: ColumnTreeNode,
  maxDepth: number,
  level: number = 0
): TableColumnsType<TableRow> {
  const columns: TableColumnsType<TableRow> = [];
  
  for (const [label, child] of node.entries()) {
    // Skip empty labels to prevent rendering issues
    if (isEmptyLabel(label)) {
      continue;
    }
    
    if (Array.isArray(child)) {
      // Leaf node: create individual columns for each data key
      columns.push(...createLeafColumns(label, child, level, maxDepth));
    } else {
      // Intermediate node: create group header with nested children
      columns.push(createGroupColumn(label, child, level, maxDepth));
    }
  }
  
  return columns;
}

/**
 * Creates leaf column definitions for terminal nodes in the hierarchy.
 * 
 * Each leaf represents an actual data column with a specific data key.
 * These columns will contain the actual values from the SDMX dataset.
 */
function createLeafColumns(
  label: string,
  keys: string[],
  level: number,
  maxDepth: number
): TableColumnsType<TableRow> {
  return keys.map(key => ({
    title: (
      <div 
        data-part="header-leaf" 
        data-col-key={key} 
        data-level={level} 
        style={{ textAlign: 'center' }}
      >
        {label}
      </div>
    ),
    dataIndex: key,
    align: 'right',
    width: DEFAULT_COLUMN_WIDTH,
    __headerRowSpan: maxDepth - level,
  } as never));
}

/**
 * Creates a group column definition for intermediate nodes in the hierarchy.
 * 
 * Group columns contain nested children and serve as headers that span
 * across multiple data columns at lower levels.
 */
function createGroupColumn(
  label: string,
  childNode: ColumnTreeNode,
  level: number,
  maxDepth: number
): TableColumnsType<TableRow>[number] {
  return {
    title: (
      <div 
        data-part="header-group" 
        data-level={level} 
        style={{ textAlign: 'center' }}
      >
        {label}
      </div>
    ),
    children: convertTreeToColumns(childNode, maxDepth, level + 1),
  } as never;
}

/**
 * Wraps value columns to ensure individual headers appear in the last table row.
 * 
 * This addresses the requirement that each value column must have its own
 * header element in the final table row, rather than spanning multiple rows.
 * The function recursively processes the column tree and adds child elements
 * to leaf columns.
 */
function wrapColumnsForIndividualHeaders(columns: TableColumnsType<TableRow>): TableColumnsType<TableRow> {
  return columns.map(column => {
    const children = (column as any).children;
    
    if (children) {
      // Intermediate node: recursively process children
      return {
        ...column,
        children: wrapColumnsForIndividualHeaders(ensureArray(children)),
      } as never;
    } else {
      // Leaf node: wrap with individual header for last row
      return wrapLeafColumnWithIndividualHeader(column);
    }
  });
}

/**
 * Wraps a single leaf column to include an individual header in the last table row.
 * 
 * Creates a nested structure where the original column becomes a parent,
 * and a new child column with minimal styling represents the individual header.
 */
function wrapLeafColumnWithIndividualHeader(column: TableColumnsType<TableRow>[number]): TableColumnsType<TableRow>[number] {
  return {
    ...column,
    children: [{
      ...column,
      title: (
        <div style={INDIVIDUAL_HEADER_STYLE}>
          {INDIVIDUAL_HEADER_SYMBOL}
        </div>
      ),
      __headerRowSpan: undefined,
    }],
    __headerRowSpan: 1,
  } as never;
}

/**
 * Applies fixed column properties recursively to all columns in a tree.
 * 
 * When the left area freeze feature is enabled, this function ensures that
 * all columns in the frozen area receive the appropriate CSS classes and
 * positioning properties.
 * 
 * @param columns - Array of column definitions to process
 * @param shouldFreeze - Whether to apply frozen column properties
 * @returns Processed columns with frozen properties applied
 */
function applyFixedToAllColumns(
  columns: TableColumnsType<TableRow>,
  shouldFreeze: boolean
): TableColumnsType<TableRow> {
  return columns.map(column => ({
    ...column,
    fixed: shouldFreeze ? ('left' as const) : undefined,
    className: shouldFreeze 
      ? `${column.className || ''} ${FROZEN_LEFT_AREA_CLASS}`.trim() 
      : column.className,
    children: (column as any).children 
      ? applyFixedToAllColumns((column as any).children, shouldFreeze) 
      : undefined,
  }));
}

/**
 * Builds the nested prefix structure from dimension metadata.
 * 
 * Constructs the header hierarchy by processing dimensions in reverse order,
 * building from the innermost level (row headers) outward to the top-level
 * dimension labels.
 */
function buildNestedPrefixStructure(
  validDimensions: SdmxDimension[],
  leftCluster: TableColumnsType<TableRow>[number][],
  frozenLeftArea: boolean | undefined,
  intersectionWidth: number
): TableColumnsType<TableRow>[number] {
  // Start with the base cluster (row headers + info column)
  let node: any = frozenLeftArea 
    ? applyFixedToAllColumns(leftCluster, true)
    : leftCluster;
  
  // Build nested structure from innermost to outermost dimension
  for (let i = validDimensions.length - 1; i >= 0; i--) {
    const dimensionName = getDimensionDisplayName(validDimensions[i]);
    
    if (dimensionName.trim()) {
      node = createPrefixHeaderNode(dimensionName, node, i, intersectionWidth, frozenLeftArea);
    }
  }
  
  return node as TableColumnsType<TableRow>[number];
}

/**
 * Creates a single prefix header node in the nested structure.
 * 
 * Each node represents one dimension level in the column header hierarchy,
 * with appropriate colspan and styling properties.
 */
function createPrefixHeaderNode(
  dimensionName: string,
  childNode: any,
  level: number,
  intersectionWidth: number,
  frozenLeftArea: boolean | undefined
): any {
  return {
    key: `__label_${level}__`,
    title: (
      <div 
        style={PREFIX_HEADER_STYLE}
        data-part="header-prefix" 
        data-level={level}
      >
        {dimensionName}
      </div>
    ),
    fixed: frozenLeftArea ? ('left' as const) : undefined,
    className: frozenLeftArea ? FROZEN_LEFT_AREA_CLASS : undefined,
    // Only the outermost dimension gets colSpan to avoid conflicts
    ...(level === 0 ? { colSpan: intersectionWidth } : {}),
    children: Array.isArray(childNode) 
      ? applyFixedToAllColumns(childNode, frozenLeftArea || false)
      : applyFixedToAllColumns([childNode], frozenLeftArea || false),
  } as never;
}

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

/**
 * Validates that the dimension array is properly formed and not empty.
 */
function isValidDimensionArray(colDimsMeta: SdmxDimension[] | null | undefined): boolean {
  return Boolean(colDimsMeta && colDimsMeta.length > 0);
}

/**
 * Filters dimension array to include only dimensions with valid names or IDs.
 * 
 * Prevents empty headers from being created by excluding dimensions
 * without proper identification.
 */
function filterValidDimensions(colDimsMeta: SdmxDimension[]): SdmxDimension[] {
  return colDimsMeta.filter(dimension => 
    (dimension?.name && dimension.name.trim()) || 
    (dimension?.id && dimension.id.trim())
  );
}

/**
 * Extracts the display name for a dimension, preferring name over ID.
 */
function getDimensionDisplayName(dimension: SdmxDimension): string {
  return dimension?.name || dimension?.id || '';
}

/**
 * Checks if a label is empty or contains only whitespace.
 */
function isEmptyLabel(label: string): boolean {
  return !label || (typeof label === 'string' && !label.trim());
}

/**
 * Ensures a value is an array, wrapping single values if necessary.
 * 
 * This utility handles the inconsistent children property in Ant Design
 * column definitions, which can be either a single column or an array.
 */
function ensureArray<T>(value: T | T[]): T[] {
  return Array.isArray(value) ? value : [value];
}
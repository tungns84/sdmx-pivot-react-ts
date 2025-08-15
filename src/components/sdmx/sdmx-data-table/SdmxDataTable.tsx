import React, { useMemo } from 'react';
import { Table, Alert } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';
import type { ParsedSDMX } from '../sdmx-data-parser/types';
import type { DimFilters, PivotLayout, TableRow } from './types';
import { ResizableTitle } from '../ResizableTitle';
import { DebugPanel } from '../debug/DebugPanel';
import { TableControls } from './components/TableControls';
import { useFreezeLeftArea } from './hooks/useFreezeLeftArea';
import { useTableColumns } from './hooks/useTableColumns';
import { usePivot } from './hooks/usePivot';
import {
  generateFrozenAreaStyles,
  generateGlobalTableStyles,
  buildTableContainerClassName,
  getScrollConfig,
} from './styles/frozenAreaStyles';
import { TABLE_SCROLL_Y } from './constants';

// =====================================================
// TYPES
// =====================================================

/** Props for the main SdmxDataTable component */
interface SdmxDataTableProps {
  /** Parsed SDMX data to display */
  data: ParsedSDMX;
  /** Current pivot layout configuration */
  layout: PivotLayout;
  /** Active dimension filters */
  filters: DimFilters;
  /** Current column widths mapping */
  colWidths: Record<string, number>;
  /** Function to update column widths */
  setColWidths: React.Dispatch<React.SetStateAction<Record<string, number>>>;
}

/** Pagination configuration for the table */
const PAGINATION_CONFIG = {
  pageSize: 100,
  showSizeChanger: true,
  pageSizeOptions: ['50', '100', '200', '500'],
};

// =====================================================
// MAIN COMPONENT
// =====================================================

/**
 * SDMX Data Table component for displaying pivot table data with advanced features.
 * 
 * This is the main component for rendering SDMX (Statistical Data and Metadata eXchange)
 * data in a sophisticated pivot table format. It provides comprehensive functionality
 * including:
 * 
 * **Core Features:**
 * - Hierarchical column headers based on dimension metadata
 * - Row grouping and sectioning capabilities
 * - Dynamic column resizing with persistent width management
 * - Freeze left area functionality for better data navigation
 * - Responsive design with proper scroll handling
 * 
 * **Freeze Functionality:**
 * - Allows freezing the left area (row headers + prefix headers + info column)
 * - Maintains scroll synchronization between header and body
 * - Provides visual feedback through custom styling
 * - Uses sticky positioning with accumulated left offsets
 * 
 * **Data Processing:**
 * - Processes SDMX data through pivot transformation
 * - Builds complex nested column structures
 * - Handles dimension filtering and layout changes
 * - Supports various data types and formats
 * 
 * **User Experience:**
 * - Clean, intuitive interface with clear controls
 * - Visual feedback for frozen state
 * - Statistics display for data overview
 * - Debug panel for development and troubleshooting
 * 
 * The component follows modern React patterns with hooks for state management
 * and custom hooks for complex functionality encapsulation. It's designed
 * to be maintainable, testable, and performant even with large datasets.
 * 
 * @param props - Component configuration including data, layout, and state handlers
 * @returns Complete SDMX data table with all features
 * 
 * @example
 * ```tsx
 * <SdmxDataTable
 *   data={parsedSDMXData}
 *   layout={{ rows: ['region'], columns: ['time'], rowSections: [] }}
 *   filters={{}}
 *   colWidths={columnWidthState}
 *   setColWidths={setColumnWidthState}
 * />
 * ```
 */
export function SdmxDataTable(props: SdmxDataTableProps): React.ReactElement {
  const { data, layout, filters, colWidths, setColWidths } = props;
  
  // =====================================================
  // DATA VALIDATION
  // =====================================================
  
  /** Validate essential data before proceeding with rendering */
  if (!data) {
    return <DataValidationError message="No SDMX data provided" />;
  }
  
  if (!data.rows || !data.dimById || !data.dimValueIndex) {
    return <DataValidationError message="Invalid SDMX data structure" />;
  }
  
  if (data.rows.length === 0) {
    return <DataValidationError message="No data rows available" />;
  }
  
  // =====================================================
  // HOOKS AND DATA PROCESSING
  // =====================================================
  
  /** Process raw SDMX data into pivot table structure */
  const pivot = usePivot({ parsed: data, layout, dimFilters: filters });
  
  /** Manage freeze left area functionality with DOM manipulation */
  const { frozenLeftArea, toggleFreezeLeftArea, tableRef } = useFreezeLeftArea({
    initialFrozen: false,
  });
  
  /** Generate and process all table columns with resizing and group functionality */
  const { resizableColumns, totalLeaves } = useTableColumns({
    data,
    layout,
    filters,
    colWidths,
    frozenLeftArea,
    setColWidths,
  });
  
  // =====================================================
  // MEMOIZED CONFIGURATIONS
  // =====================================================
  
  /** Generate scroll configuration based on frozen state */
  const scrollConfig = useMemo(() => 
    getScrollConfig(frozenLeftArea, TABLE_SCROLL_Y), 
    [frozenLeftArea]
  );
  
  /** Build table container class name with conditional frozen styling */
  const containerClassName = useMemo(() => 
    buildTableContainerClassName(frozenLeftArea), 
    [frozenLeftArea]
  );
  
  /** Configure table components with conditional enhancements for frozen mode */
  const tableComponents = useMemo(() => ({
    header: { cell: ResizableTitle } as never,
    // Use fixed table layout when frozen for better column control
    ...(frozenLeftArea ? {
      table: (tableProps: any) => (
        <table 
          {...tableProps} 
          style={{ ...tableProps.style, tableLayout: 'fixed' }} 
        />
      ),
    } : {})
  }), [frozenLeftArea]);
  
  // =====================================================
  // RENDER
  // =====================================================

  return (
    <>
      {/* Dynamic CSS injection for frozen area styling */}
      <StyleInjection frozenLeftArea={frozenLeftArea} />
      
      {/* Table controls and statistics */}
      <TableControls
        frozenLeftArea={frozenLeftArea}
        onToggleFreeze={toggleFreezeLeftArea}
        totalRows={pivot.data.length}
        totalValueColumns={pivot.uniqueColKeys.length}
      />
      
      {/* Main table container with conditional styling */}
      <div ref={tableRef} className={containerClassName}>
      <Table<TableRow>
        className="sdmx-table"
        size="small"
        bordered
        sticky
          scroll={scrollConfig}
          rowKey={(record) => record.key}
          components={tableComponents}
        columns={resizableColumns}
        dataSource={pivot.data}
          pagination={PAGINATION_CONFIG}
      />
      </div>
      
      {/* Development debug panel */}
      <DebugPanel
        columns={resizableColumns}
        data={pivot.data}
        leftCols={pivot.leftCols}
        uniqueColKeys={pivot.uniqueColKeys}
        headerPaths={pivot.headerPaths}
      />
    </>
  );
}

// =====================================================
// SUBCOMPONENTS
// =====================================================

/**
 * Props for the StyleInjection subcomponent
 */
interface StyleInjectionProps {
  /** Whether frozen area styles should be injected */
  frozenLeftArea: boolean;
}

/**
 * Component responsible for injecting dynamic CSS styles.
 * 
 * This component handles the injection of CSS styles required for
 * the frozen area functionality and global table improvements.
 * The styles are conditionally rendered based on the frozen state
 * to optimize performance and avoid unnecessary CSS injection.
 * 
 * The component uses React's style element injection pattern to
 * provide dynamic styling that can't be achieved through static
 * CSS files due to the conditional nature of the frozen functionality.
 */
function StyleInjection({ frozenLeftArea }: StyleInjectionProps): React.ReactElement {
  return (
    <>
      {/* Frozen area styles - only rendered when needed */}
      {frozenLeftArea && (
        <style>
          {generateFrozenAreaStyles()}
        </style>
      )}
      
      {/* Global table improvements - always rendered */}
      <style>
        {generateGlobalTableStyles()}
      </style>
    </>
  );
}

// =====================================================
// ERROR HANDLING COMPONENTS
// =====================================================

/**
 * Props for the DataValidationError component
 */
interface DataValidationErrorProps {
  /** Error message to display to the user */
  message: string;
  /** Optional detailed description of the error */
  description?: string;
}

/**
 * Component for displaying data validation errors in a user-friendly way.
 * 
 * This component provides a clean, consistent error display when the SDMX
 * data is invalid or missing. It uses Ant Design's Alert component for
 * familiar styling and includes helpful messaging for users and developers.
 * 
 * The error display is designed to be informative without being alarming,
 * helping users understand what went wrong and potentially how to fix it.
 * 
 * @param props - Error message and optional description
 * @returns React element displaying the validation error
 */
function DataValidationError({ message, description }: DataValidationErrorProps): React.ReactElement {
  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <Alert
        message="Data Validation Error"
        description={
          <div>
            <p><strong>Issue:</strong> {message}</p>
            {description && <p><strong>Details:</strong> {description}</p>}
            <p><strong>Suggestion:</strong> Please check that valid SDMX data is being provided to the table component.</p>
          </div>
        }
        type="warning"
        icon={<ExclamationCircleOutlined />}
        showIcon
        style={{ marginBottom: '16px' }}
      />
      
      {/* Development information */}
      <Alert
        message="Development Info"
        description="Check the browser console for additional debugging information. Ensure the ParsedSDMX data structure contains 'rows', 'dimById', and 'dimValueIndex' properties."
        type="info"
        style={{ fontSize: '12px' }}
      />
    </div>
  );
}
import React from 'react';
import { Typography, Button, Tag } from 'antd';
import { PushpinOutlined, PushpinFilled } from '@ant-design/icons';

// =====================================================
// CONSTANTS
// =====================================================

/** Typography components from Ant Design */
const { Title, Text } = Typography;

/** Styling configuration for the controls layout */
const CONTROLS_STYLE = {
  CONTAINER: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '6px 8px',
  },
  LEFT_SECTION: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  RIGHT_SECTION: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
} as const;

/** Configuration for the frozen status tag */
const FROZEN_TAG_CONFIG = {
  color: 'green' as const,
  style: { fontSize: '12px' },
} as const;

// =====================================================
// TYPES
// =====================================================

/** Props for the TableControls component */
interface TableControlsProps {
  /** Whether the left area is currently frozen */
  frozenLeftArea: boolean;
  /** Function to toggle the frozen state */
  onToggleFreeze: () => void;
  /** Total number of data rows */
  totalRows: number;
  /** Total number of value columns */
  totalValueColumns: number;
}

// =====================================================
// COMPONENT
// =====================================================

/**
 * TableControls component for SDMX data table interface.
 * 
 * This component provides the user interface controls for the data table,
 * including the freeze toggle functionality and table statistics display.
 * It's designed to be a clean, focused component that handles only the
 * control interface concerns.
 * 
 * Key features:
 * - Freeze/Unfreeze toggle button with appropriate icons and styling
 * - Visual status indicator when frozen mode is active
 * - Table statistics display (row count, column count)
 * - Responsive layout that works across different screen sizes
 * - Consistent styling that matches the overall application theme
 * 
 * The component follows the single responsibility principle by focusing
 * solely on the control interface, delegating the actual freeze logic
 * to parent components and hooks.
 * 
 * @param props - Component configuration and event handlers
 * @returns React component for table controls
 * 
 * @example
 * ```tsx
 * <TableControls
 *   frozenLeftArea={isFrozen}
 *   onToggleFreeze={handleToggleFreeze}
 *   totalRows={150}
 *   totalValueColumns={24}
 * />
 * ```
 */
export function TableControls(props: TableControlsProps): React.ReactElement {
  const {
    frozenLeftArea,
    onToggleFreeze,
    totalRows,
    totalValueColumns,
  } = props;
  
  return (
    <div style={CONTROLS_STYLE.CONTAINER}>
      <div style={CONTROLS_STYLE.LEFT_SECTION}>
        <Title level={5} style={{ margin: 0 }}>
          Preview bảng
        </Title>
        
        <FreezeToggleButton
          isFrozen={frozenLeftArea}
          onToggle={onToggleFreeze}
        />
      </div>
      
      <div style={CONTROLS_STYLE.RIGHT_SECTION}>
        {frozenLeftArea && (
          <FrozenStatusTag />
        )}
        
        <TableStatistics
          totalRows={totalRows}
          totalValueColumns={totalValueColumns}
        />
      </div>
    </div>
  );
}

// =====================================================
// SUBCOMPONENTS
// =====================================================

/**
 * Props for the FreezeToggleButton subcomponent
 */
interface FreezeToggleButtonProps {
  /** Whether the table is currently in frozen state */
  isFrozen: boolean;
  /** Callback function to handle toggle action */
  onToggle: () => void;
}

/**
 * Button component for toggling the freeze state.
 * 
 * Provides visual feedback through different icons and button types
 * based on the current frozen state. Uses appropriate semantic labeling
 * for accessibility.
 */
function FreezeToggleButton({ isFrozen, onToggle }: FreezeToggleButtonProps): React.ReactElement {
  return (
    <Button
      size="small"
      icon={isFrozen ? <PushpinFilled /> : <PushpinOutlined />}
      type={isFrozen ? 'primary' : 'default'}
      onClick={onToggle}
      aria-label={isFrozen ? 'Unfreeze left area' : 'Freeze left area'}
    >
      {isFrozen ? 'Unfreeze' : 'Freeze'} Left Area
    </Button>
  );
}

/**
 * Status tag component that indicates when the left area is frozen.
 * 
 * Provides clear visual feedback to users about the current state
 * of the freeze functionality.
 */
function FrozenStatusTag(): React.ReactElement {
  return (
    <Tag
      {...FROZEN_TAG_CONFIG}
      icon={<PushpinFilled />}
      aria-label="Left area is currently frozen"
    >
      Left Area Frozen
    </Tag>
  );
}

/**
 * Props for the TableStatistics subcomponent
 */
interface TableStatisticsProps {
  /** Total number of data rows */
  totalRows: number;
  /** Total number of value columns */
  totalValueColumns: number;
}

/**
 * Component for displaying table statistics.
 * 
 * Shows key metrics about the current table state, helping users
 * understand the scale and scope of the data they're working with.
 */
function TableStatistics({ totalRows, totalValueColumns }: TableStatisticsProps): React.ReactElement {
  return (
    <Text type="secondary">
      {totalRows} hàng • {totalValueColumns} cột giá trị
    </Text>
  );
}

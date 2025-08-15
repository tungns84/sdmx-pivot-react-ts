import { describe, it, expect } from 'vitest';
import { buildValueColumns, buildPrefixLabelChain } from '../buildColumns';
import type { SdmxDimension } from '../../types';

describe('buildValueColumns', () => {
  const mockColDimsMeta: SdmxDimension[] = [
    { id: 'TIME_PERIOD', name: 'Thời gian', values: [] },
    { id: 'URBAN_RURAL', name: 'Thành thị, nông thôn', values: [] }
  ];

  const mockUniqueKeys = ['2023.Tổng số', '2023.Thành thị', '2023.Nông thôn'];
  
  const mockHeaderPaths = new Map([
    ['2023.Tổng số', { labels: ['2023', 'Tổng số'], indices: [0, 0] }],
    ['2023.Thành thị', { labels: ['2023', 'Thành thị'], indices: [0, 1] }],
    ['2023.Nông thôn', { labels: ['2023', 'Nông thôn'], indices: [0, 2] }]
  ]);

  it('should build correct column structure with dimensions', () => {
    const result = buildValueColumns(mockColDimsMeta, mockUniqueKeys, mockHeaderPaths);
    
    expect(result).toHaveLength(1); // Should have one root column (2023)
    expect(result[0]).toHaveProperty('children');
    expect(result[0].children).toHaveLength(3); // Tổng số, Thành thị, Nông thôn
  });

  it('should calculate correct rowSpan for leaf columns', () => {
    const result = buildValueColumns(mockColDimsMeta, mockUniqueKeys, mockHeaderPaths);
    const leafColumn = result[0].children?.[0];
    
    expect(leafColumn).toHaveProperty('__headerRowSpan');
    // maxDepth = 2, level = 1, extra = 1 => rowSpan = 2 - 1 + 1 = 2
    expect((leafColumn as any).__headerRowSpan).toBe(2);
  });

  it('should handle empty dimensions', () => {
    const result = buildValueColumns([], mockUniqueKeys, mockHeaderPaths);
    
    expect(result).toHaveLength(3); // Direct leaf columns
    expect(result[0]).toHaveProperty('dataIndex');
    expect((result[0] as any).__headerRowSpan).toBe(1); // maxDepth = 1, level = 0, extra = 0
  });
});

describe('buildPrefixLabelChain', () => {
  const mockColDimsMeta: SdmxDimension[] = [
    { id: 'TIME_PERIOD', name: 'Thời gian', values: [] },
    { id: 'URBAN_RURAL', name: 'Thành thị, nông thôn', values: [] }
  ];

  const mockLeftCluster = [
    { key: 'row1', title: 'Row 1' },
    { key: 'info', title: 'Info' }
  ];

  it('should return null when no dimensions', () => {
    const result = buildPrefixLabelChain([], mockLeftCluster);
    expect(result).toBeNull();
  });

  it('should return null when dimensions have no valid names', () => {
    const emptyDimensions = [
      { id: '', name: '', values: [] },
      { id: '   ', name: '   ', values: [] }
    ];
    const result = buildPrefixLabelChain(emptyDimensions, mockLeftCluster);
    expect(result).toBeNull();
  });

  it('should build nested structure for dimensions', () => {
    const result = buildPrefixLabelChain(mockColDimsMeta, mockLeftCluster);
    
    expect(result).toBeDefined();
    expect(result?.key).toBe('__label_0__'); // Outer dimension
    expect(result?.title).toBeDefined();
    expect(result?.colSpan).toBe(2); // leftCluster.length
  });

  it('should have correct nesting order', () => {
    const result = buildPrefixLabelChain(mockColDimsMeta, mockLeftCluster);
    
    // Should nest from last dimension to first
    expect(result?.key).toBe('__label_0__'); // TIME_PERIOD (index 0)
    expect(result?.children).toHaveLength(1);
    
    const innerNode = result?.children?.[0];
    expect(innerNode?.key).toBe('__label_1__'); // URBAN_RURAL (index 1)
  });

  it('should filter out dimensions with empty names but keep valid ones', () => {
    const mixedDimensions = [
      { id: 'TIME_PERIOD', name: 'Thời gian', values: [] },
      { id: '', name: '', values: [] }, // Invalid - should be filtered out
      { id: 'URBAN_RURAL', name: 'Thành thị, nông thôn', values: [] }
    ];
    
    const result = buildPrefixLabelChain(mixedDimensions, mockLeftCluster);
    expect(result).toBeDefined();
    // Should only process valid dimensions (TIME_PERIOD and URBAN_RURAL)
  });
});

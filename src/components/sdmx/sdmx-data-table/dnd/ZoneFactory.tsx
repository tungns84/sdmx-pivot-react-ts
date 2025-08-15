import React, { useEffect, useRef, useState } from 'react';
import { Button, Card, Space, Typography } from 'antd';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { DownOutlined, UpOutlined } from '@ant-design/icons';
import type { ParsedSDMX } from '../../sdmx-data-parser/types';
import type { DimFilters, PivotLayout } from '../types';
import { SortableFilterPill } from './FilterPill';

const { Text } = Typography;

function DroppableZone({ zoneKey, children, style }: { zoneKey: string; children: React.ReactNode; style?: React.CSSProperties }) {
  const { setNodeRef, isOver } = useDroppable({ id: `container:${zoneKey}` });
  return (
    <div ref={setNodeRef} style={{ outline: isOver ? '2px dashed #1677ff' : 'none', borderRadius: 8, padding: 4, ...style }}>
      {children}
    </div>
  );
}

export function ZoneFactory({ areas, setAreas, parsed, dimFilters, setDimFilters, removeToAvailable, zoneKey, title }:
  { areas: PivotLayout & { available: string[] }; setAreas: React.Dispatch<React.SetStateAction<PivotLayout & { available: string[] }>>; parsed: ParsedSDMX; dimFilters: DimFilters; setDimFilters: React.Dispatch<React.SetStateAction<DimFilters>>; removeToAvailable: (fromZone: keyof PivotLayout | 'available', dimId: string) => void; zoneKey: keyof PivotLayout | 'available'; title: string; }) {
  const ids = areas[zoneKey as keyof PivotLayout] as string[];
  const [collapsed, setCollapsed] = useState(true);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [overflow, setOverflow] = useState(false);
  const TWO_ROWS_HEIGHT = 76;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const check = () => setOverflow(el.scrollHeight > TWO_ROWS_HEIGHT + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ids, collapsed]);

  const toggleBtn = overflow ? (
    <Button type="link" size="small" onClick={() => setCollapsed((v) => !v)} icon={collapsed ? <DownOutlined /> : <UpOutlined />}>
      {collapsed ? 'Hiển thị thêm' : 'Thu gọn'}
    </Button>
  ) : null;

  return (
    <Card size="small" title={<span style={{ fontWeight: 600 }}>{title}</span>} extra={toggleBtn} style={{ marginBottom: 12 }} styles={{ body: { padding: 12, position: 'relative' } }}>
      <div ref={wrapRef} style={{ position: 'relative', maxHeight: collapsed ? TWO_ROWS_HEIGHT : 'none', overflow: 'hidden' }}>
        <DroppableZone zoneKey={zoneKey} style={{ padding: 0 }}>
          <SortableContext items={ids.map((id) => `item:${zoneKey}:${id}`)} strategy={rectSortingStrategy}>
            <Space wrap size={[8, 8]}>
              {ids.length === 0 && <Text type="secondary">(kéo thả vào đây)</Text>}
              {ids.map((id) => {
                const dim = parsed.dimById?.[id];
                const selected = dimFilters[id] as (string | number)[] | null | undefined;
                const badge = selected ? selected.length : 'All';
                return (
                  <SortableFilterPill
                    key={`item:${zoneKey}:${id}`}
                    id={`item:${zoneKey}:${id}`}
                    dim={dim}
                    zone={zoneKey as keyof PivotLayout}
                    selectedValues={selected ?? []}
                    onApplySelected={(vals) => setDimFilters((m) => ({ ...m, [id]: vals && vals.length ? vals : null }))}
                    badgeText={badge}
                    onRemove={zoneKey !== 'available' ? () => removeToAvailable(zoneKey as keyof PivotLayout, id) : undefined}
                  />
                );
              })}
            </Space>
          </SortableContext>
        </DroppableZone>

        {collapsed && overflow && (
          <div
            style={{
              position: 'absolute', left: 0, right: 0, bottom: 0, height: 28,
              background: 'linear-gradient(to bottom, rgba(248,250,252,0), rgba(248,250,252,1))',
              pointerEvents: 'none',
            }}
          />
        )}
      </div>
    </Card>
  );
}



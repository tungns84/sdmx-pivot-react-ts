// SDMXPivot.tsx (TypeScript, refactored)
import React, { useEffect, useMemo, useState } from "react";
import { Layout, Card, Tag, Typography, Divider, Select, Alert, Upload, message, Button } from "antd";
import { MenuUnfoldOutlined, MenuFoldOutlined } from "@ant-design/icons";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import type { UploadProps } from "antd";

import type { ParsedSDMX, SdmxJson } from "./sdmx/sdmx-data-parser";
import { parseSdmx } from "./sdmx/sdmx-data-parser";
import type { PivotLayout, DimFilters } from "./sdmx/sdmx-data-table";
import { SdmxDataTable } from "./sdmx/sdmx-data-table";
import { ZoneFactory as ZoneFactoryExt } from "./sdmx/sdmx-data-table/dnd/ZoneFactory";

const { Title, Text } = Typography;
const { Dragger } = Upload;

export default function SDMXPivot(): React.ReactElement {
  const [sdmx, setSdmx] = useState<SdmxJson | null>(null);
  const [schemaMode, setSchemaMode] = useState<"auto" | "series" | "flat">("auto");
  const parsed = useMemo<ParsedSDMX>(() => {
    if (!sdmx) {
      return { dims: [], rows: [], dimById: {}, dimValueIndex: {}, resolvedSchema: "auto" };
    }
    
    try {
      const result = parseSdmx(sdmx, schemaMode);
      // Ensure the result has all required properties
      if (!result || !result.rows || !result.dimById || !result.dimValueIndex) {
        console.warn('⚠️ parseSdmx returned invalid data structure');
        return { dims: [], rows: [], dimById: {}, dimValueIndex: {}, resolvedSchema: "auto" };
      }
      return result;
    } catch (error) {
      console.error('❌ Error parsing SDMX data:', error);
      return { dims: [], rows: [], dimById: {}, dimValueIndex: {}, resolvedSchema: "auto" };
    }
  }, [sdmx, schemaMode]);

  const [areas, setAreas] = useState<PivotLayout & { available: string[] }>({ available: [], rowSections: [], rows: [], columns: [] });
  const [dimFilters, setDimFilters] = useState<DimFilters>({});
  const [cfgOpen, setCfgOpen] = useState(true);
  const [colWidths, setColWidths] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!sdmx) return;
    const ids = parsed.dims.map((d) => d.id);
    setAreas((old) => {
      if (old.rows.length || old.columns.length || old.rowSections.length) return old;
      const rows = ids.includes("REF_AREA") ? ["REF_AREA"] : ids.slice(0, 1);
      const columns: string[] = [];
      const rowSections: string[] = [];
      const used = new Set([...rows, ...columns, ...rowSections]);
      const available = ids.filter((x) => !used.has(x));
      return { available, rowSections, rows, columns };
    });
    setDimFilters(Object.fromEntries(ids.map((id) => [id, null])));
  }, [sdmx, parsed.dims]);

  useEffect(() => {
    const ids = parsed.dims.map((d) => d.id);
    setAreas((st) => {
      const used = new Set([...(st.rowSections || []), ...(st.rows || []), ...(st.columns || [])]);
      const available = ids.filter((x) => !used.has(x));
      return { ...st, available };
    });
  }, [parsed.dims, areas.rowSections, areas.rows, areas.columns]);

  // Bảng sẽ được render bởi SdmxDataTable

  const loadFromPublic = async () => {
    try {
      const res = await fetch("/sampleData.json", { cache: "no-store" });
      if (!res.ok) throw new Error("not found");
      const json = (await res.json()) as SdmxJson;
      setSdmx(json);
      message.success("Đã tải sampleData.json từ /public");
    } catch {
      message.info("Không tìm thấy /sampleData.json — dùng Upload JSON để nạp dữ liệu.");
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (sdmx == null) loadFromPublic(); }, []);

  const handleUpload: UploadProps["beforeUpload"] = async (file) => {
    try {
      const text = await file.text();
      const json = JSON.parse(text) as SdmxJson;
      setSdmx(json);
      message.success(`Đã nạp ${file.name} (schema: ${schemaMode.toUpperCase()})`);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      message.error("File không hợp lệ (không phải JSON SDMX)");
    }
    return false;
  };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const zoneKeys: (keyof PivotLayout | "available")[] = ["available", "rowSections", "rows", "columns"];
  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!active || !over) return;
    const [atype, asrc, adim] = String(active.id).split(":");
    const [otype, odst] = String(over.id).split(":");
    if (atype !== "item") return;
    const src = asrc as keyof PivotLayout | "available";
    const dst = (otype === "container" ? (odst as keyof PivotLayout | "available") : (odst as keyof PivotLayout | "available"));
    if (!zoneKeys.includes(src) || !zoneKeys.includes(dst)) return;

    let targetIndex = (areas as PivotLayout & { available: string[] })[dst as keyof PivotLayout].length;
    if (otype === "item") targetIndex = (e.over as any)?.data?.current?.sortable?.index ?? targetIndex;

    if (src === dst) {
      setAreas((st) => {
        const arr = (st as PivotLayout & { available: string[] })[src as keyof PivotLayout] as string[];
        const oldIdx = arr.indexOf(adim);
        if (oldIdx < 0) return st;
        const nextArr = arrayMove(arr, oldIdx, Math.min(targetIndex, arr.length - 1));
        return { ...st, [src]: nextArr } as PivotLayout & { available: string[] };
      });
      return;
    }

    setAreas((st) => {
      const next: PivotLayout & { available: string[] } = { ...st } as PivotLayout & { available: string[] };
      next[src as keyof PivotLayout] = (st[src as keyof PivotLayout] as string[]).filter((x) => x !== adim) as any;
      const dstArr = st[dst as keyof PivotLayout] as string[];
      next[dst as keyof PivotLayout] = [...dstArr.slice(0, targetIndex), adim, ...dstArr.slice(targetIndex)] as any;
      const used = new Set([...(next.rowSections || []), ...(next.rows || []), ...(next.columns || [])]);
      next.available = parsed.dims.map((d) => d.id).filter((x) => !used.has(x));
      return next;
    });
  };

  const removeToAvailable = (fromZone: keyof PivotLayout | "available", dimId: string) => {
    setAreas((st) => {
      const next: PivotLayout & { available: string[] } = { ...st } as PivotLayout & { available: string[] };
      next[fromZone as keyof PivotLayout] = (st[fromZone as keyof PivotLayout] as string[]).filter((x) => x !== dimId) as any;
      if (!next.available.includes(dimId)) next.available = [...next.available, dimId];
      return next;
    });
  };

  const hasRowDim = areas.rows.length > 0;

  return (
    <Layout style={{ minHeight: "100vh", background: "#f8fafc" }}>
      <style>{`
        .sdmx-table .ant-table-thead > tr > th { background: #FFF7CC !important; color: #000 !important; font-weight: 600; border: 2px solid #ff0000 !important; }
        .sdmx-table .ant-table { background: #fff; }
        .sdmx-table .ant-table-tbody > tr > td { color: #111827; border: 2px solid #00ff00 !important; }
        .sdmx-table .ant-table-tbody > tr:hover > td { background: #f5f5f5; }
        .sdmx-table .ant-table-thead > tr > th.row-header-col { background: #ffffff !important; color: #111827 !important; border: 2px solid #0000ff !important; }
        .sdmx-table .ant-table-thead > tr > th.col-dim-label { background: #f8fafc !important; border: 2px solid #ff00ff !important; }
        .sdmx-table .ant-table-fixed-left .ant-table-tbody > tr > td, .sdmx-table .ant-table-fixed-left .ant-table-cell { background: #ffffff; }
        .sdmx-table .ant-table-cell-fix-left-last::after { content: ""; position: absolute; top: 0; right: 0; width: 1px; height: 100%; background: #e5e7eb; box-shadow: none !important; }
        .sdmx-table .rowgroup-banner { background: #cfe8f5 !important; border: 2px solid #ffff00 !important; }
        .sdmx-table .rowgroup-banner__content { padding: 8px 10px; font-weight: 600; line-height: 1.6; }
        .sdmx-table .rowgroup-banner__content .rowgroup-line { display:flex; gap:8px; align-items:flex-start; }
        .sdmx-table .rowgroup-banner__content .rowgroup-dot { display:inline-block; width:10px; text-align:center; }
        
        /* Debug borders cho tất cả cells */
        .sdmx-table .ant-table-thead th,
        .sdmx-table .ant-table-tbody td {
          border: 1px solid #333 !important;
          box-sizing: border-box !important;
        }
        
        /* Intersection area debug */
        .sdmx-table th[data-part="header-prefix"] {
          background: #ffcccc !important;
          border: 3px solid #ff0000 !important;
        }
        
        /* Value headers debug */  
        .sdmx-table th[data-part="header-leaf"],
        .sdmx-table th[data-part="header-group"] {
          background: #ccffcc !important;
          border: 3px solid #00ff00 !important;
        }
      `}</style>

      <Layout.Sider theme="light" width={380} collapsed={!cfgOpen} collapsedWidth={0} trigger={null}
        style={{ background: "transparent", borderRight: "1px solid #eee", padding: 12, overflow: "auto" }}>
        <Card styles={{ body: { padding: 16 } }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Title level={5} style={{ margin: 0, flex: 1 }}>Cấu hình Pivot</Title>
            <Tag color="purple" style={{ margin: 0 }}>Schema: {parsed.resolvedSchema?.toUpperCase?.() || "-"}</Tag>
          </div>

          <Text type="secondary" style={{ display: "block", marginBottom: 8 }}>
            Chọn <b>Schema</b> trước khi upload (hoặc để <i>Auto</i>):
          </Text>
          <Select
            size="small" value={schemaMode} onChange={(v) => setSchemaMode(v)} style={{ width: "100%", marginBottom: 12 }}
            options={[{ value: "auto", label: "Auto (tự nhận dạng)" }, { value: "series", label: "Series + Observations" }, { value: "flat", label: "Observations (flat 'a:b:…')" }]}
          />

          <Dragger accept=".json,application/json" multiple={false} showUploadList={false} beforeUpload={handleUpload}>
            <p className="ant-upload-drag-icon">📄</p>
            <p className="ant-upload-text">Kéo/thả hoặc bấm để chọn file <b>SDMX JSON</b></p>
            <p className="ant-upload-hint">Có thể đặt <code>sampleData.json</code> vào thư mục <code>public/</code> để tự tải khi mở app.</p>
          </Dragger>

          <Divider style={{ margin: "12px 0" }} />
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <ZoneFactoryExt areas={areas} setAreas={setAreas} parsed={parsed} dimFilters={dimFilters} setDimFilters={setDimFilters} removeToAvailable={removeToAvailable} zoneKey="rowSections" title="Row sections (tạo nhóm hàng)" />
            <ZoneFactoryExt areas={areas} setAreas={setAreas} parsed={parsed} dimFilters={dimFilters} setDimFilters={setDimFilters} removeToAvailable={removeToAvailable} zoneKey="rows" title="Rows (≥ 1 dimension)" />
            <ZoneFactoryExt areas={areas} setAreas={setAreas} parsed={parsed} dimFilters={dimFilters} setDimFilters={setDimFilters} removeToAvailable={removeToAvailable} zoneKey="columns" title="Columns (≥2 ⇒ nested; label ở bên trái cùng hàng)" />
            <ZoneFactoryExt areas={areas} setAreas={setAreas} parsed={parsed} dimFilters={dimFilters} setDimFilters={setDimFilters} removeToAvailable={removeToAvailable} zoneKey="available" title="Available" />
          </DndContext>
        </Card>
      </Layout.Sider>

      <Layout.Content style={{ position: "relative", padding: 12 }}>
        <Button type="primary" shape="circle" size="large" icon={cfgOpen ? <MenuFoldOutlined /> : <MenuUnfoldOutlined />} onClick={() => setCfgOpen((v) => !v)} style={{ position: "absolute", left: 12, top: 12, zIndex: 10 }} title={cfgOpen ? "Ẩn cấu hình" : "Hiện cấu hình"} />

        <Card styles={{ body: { padding: 12 } }}>
          {!hasRowDim && <Alert type="warning" message="Rows phải có ít nhất 1 dimension" showIcon style={{ marginBottom: 8 }} />}
          {sdmx && hasRowDim && parsed.rows.length > 0 ? (
            <SdmxDataTable data={parsed} layout={areas} filters={dimFilters} colWidths={colWidths} setColWidths={setColWidths} />
          ) : sdmx && hasRowDim && parsed.rows.length === 0 ? (
            <Alert type="error" message="Không thể parse SDMX data hoặc data trống" description="Kiểm tra lại file SDMX JSON và thử schema mode khác" showIcon />
          ) : (
            <Alert type="info" message="Tải SDMX JSON và chọn ít nhất 1 Rows dimension để hiển thị bảng" showIcon />
          )}
        </Card>
      </Layout.Content>
    </Layout>
  );
}
// ver 1.1.0-ts-refactor



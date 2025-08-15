import type { ParsedSDMX, SdmxDataSet, SdmxDimension, SdmxJson, Primitive } from "./types";
import { buildIndexMap, idOf, nameOf, sortBy } from "./utils";

export function parseSdmx(json: SdmxJson, schemaMode: "auto" | "series" | "flat" = "auto"): ParsedSDMX {
  const ds = (json?.dataSets?.[0] ?? undefined) as SdmxDataSet | undefined;
  const struct = (json?.structures?.[0] || json?.structure || {}) as { dimensions?: { series?: SdmxDimension[]; observation?: SdmxDimension[] } };
  const dSeries: SdmxDimension[] = struct?.dimensions?.series ?? [];
  const dObs: SdmxDimension[] = struct?.dimensions?.observation ?? [];

  let resolvedSchema: ParsedSDMX["resolvedSchema"] = schemaMode;
  if (schemaMode === "auto") {
    if (ds?.series && Object.keys(ds.series).length > 0) resolvedSchema = "series";
    else if (ds?.observations && Object.keys(ds.observations).length > 0) resolvedSchema = "flat";
    else if (dSeries.length > 0) resolvedSchema = "series";
    else resolvedSchema = "flat";
  }

  let dims: SdmxDimension[] = [];
  if (resolvedSchema === "series") {
    const timeDim = dObs.find((d) => d.id === "TIME_PERIOD") || dObs[0] || null;
    dims = [
      ...dSeries.map((d) => ({ id: d.id, name: d.name, role: "series" as const, keyPosition: d.keyPosition, values: d.values ?? [] })),
      ...(timeDim ? [{ id: timeDim.id, name: timeDim.name, role: "observation" as const, keyPosition: timeDim.keyPosition, values: timeDim.values ?? [] }] : []),
    ];
  } else {
    const combined: SdmxDimension[] = [
      ...dSeries.map((d) => ({ id: d.id, name: d.name, role: "series" as const, keyPosition: d.keyPosition, values: d.values ?? [] })),
      ...dObs.map((d) => ({ id: d.id, name: d.name, role: "observation" as const, keyPosition: d.keyPosition, values: d.values ?? [] })),
    ];
    const seen = new Set<string>();
    const uniq: SdmxDimension[] = [];
    for (const d of combined) if (!seen.has(d.id)) { seen.add(d.id); uniq.push(d); }
    const anyKP = uniq.some((d) => d.keyPosition != null);
    dims = anyKP ? sortBy(uniq, (d) => d.keyPosition) : uniq;
  }

  const dimById: Record<string, SdmxDimension> = Object.fromEntries(dims.map((d) => [d.id, d] as const));
  const dimValueIndex: Record<string, Map<Primitive, number>> = Object.fromEntries(
    dims.map((d) => [d.id, buildIndexMap(d.values ?? [])] as const)
  );
  const rows: ParsedSDMX["rows"] = [];

  if (resolvedSchema === "series") {
    const timeDim = dObs.find((d) => d.id === "TIME_PERIOD") || dObs[0] || null;
    const timeValues = timeDim?.values ?? [];
    const series = ds?.series || {};
    for (const [key, payload] of Object.entries(series)) {
      const idxes = key.split(":").map((n) => Number(n));
      const base: Record<string, unknown> = {};
      dSeries.forEach((dim, i) => {
        const idx = idxes[i] ?? 0;
        const val = (dim.values ?? [])[idx];
        base[dim.id] = idOf(val);
        base[`${dim.id}_name`] = nameOf(val);
      });
      const obsObj = (payload as { observations?: Record<string, unknown> })?.observations || {};
      for (const [obsIdx, arr] of Object.entries(obsObj)) {
        const t = timeValues[Number(obsIdx)];
        let value: number | null = null;
        if (Array.isArray(arr)) value = arr[0] == null ? null : Number(arr[0] as number);
        else value = arr == null ? null : Number(arr as number);
        rows.push({
          ...base,
          ...(timeDim ? { [timeDim.id]: idOf(t), [`${timeDim.id}_name`]: nameOf(t) } : {}),
          value,
        } as ParsedSDMX["rows"][number]);
      }
    }
  } else {
    const combined: SdmxDimension[] = [
      ...dSeries.map((d) => ({ id: d.id, name: d.name, role: "series" as const, keyPosition: d.keyPosition, values: d.values ?? [] })),
      ...dObs.map((d) => ({ id: d.id, name: d.name, role: "observation" as const, keyPosition: d.keyPosition, values: d.values ?? [] })),
    ];
    const seen = new Set<string>();
    const uniq: SdmxDimension[] = [];
    for (const d of combined) if (!seen.has(d.id)) { seen.add(d.id); uniq.push(d); }
    const anyKP = uniq.some((d) => d.keyPosition != null);
    const ordered = anyKP ? sortBy(uniq, (d) => d.keyPosition) : uniq;

    const observations = ds?.observations || {};
    for (const [k, payload] of Object.entries(observations)) {
      const idxes = k.split(":").map((n) => Number(n));
      const base: Record<string, unknown> = {};
      for (let i = 0; i < ordered.length && i < idxes.length; i++) {
        const dim = ordered[i];
        const arr = dim.values ?? [];
        const idx = idxes[i] ?? 0;
        const val = arr[idx];
        base[dim.id] = idOf(val);
        base[`${dim.id}_name`] = nameOf(val);
      }
      let value: number | null;
      if (Array.isArray(payload)) value = Number((payload as unknown[])[0] as number);
      else if (typeof payload === "number" || typeof payload === "string") value = Number(payload);
      else if (payload && typeof payload === "object") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const obj: any = payload;
        const first = obj.value ?? obj.obsValue ?? obj[0] ?? Object.values(obj)[0];
        value = first == null ? null : Number(first);
      } else value = null;
      rows.push({ ...(base as Record<string, unknown>), value } as ParsedSDMX["rows"][number]);
    }
  }

  return { dims, rows, dimById, dimValueIndex, resolvedSchema };
}



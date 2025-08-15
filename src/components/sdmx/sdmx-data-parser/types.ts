export type Primitive = string | number | boolean | null | undefined;

export type SdmxValue = {
  id?: Primitive;
  value?: Primitive;
  code?: Primitive;
  name?: string;
  label?: string;
  title?: string;
};

export type SdmxDimension = {
  id: string;
  name?: string;
  role?: "series" | "observation";
  keyPosition?: number;
  values?: SdmxValue[];
};

export type SdmxStructure = {
  dimensions?: {
    series?: SdmxDimension[];
    observation?: SdmxDimension[];
  };
};

export type SdmxDataSet = {
  series?: Record<string, { observations?: Record<string, unknown> } | undefined>;
  observations?: Record<string, unknown>;
};

export type SdmxJson = {
  dataSets?: SdmxDataSet[];
  structures?: SdmxStructure[];
  structure?: SdmxStructure;
};

export type ParsedSDMX = {
  dims: SdmxDimension[];
  rows: Array<Record<string, unknown> & { value: number | null }>;
  dimById: Record<string, SdmxDimension>;
  dimValueIndex: Record<string, Map<Primitive, number>>;
  resolvedSchema: "series" | "flat" | "auto";
};



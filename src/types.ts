export interface Point {
  x: number;
  y: number;
  label?: number; // For classification
  cluster?: number; // For clustering
}

export interface Algorithm {
  name: string;
  description: string;
  params: Record<string, any>;
  run: (points: Point[], params: Record<string, any>, width: number, height: number) => AlgorithmResult;
  onAction?: (actionId: string, params: Record<string, any>, onUpdate: () => void) => void;
  stop?: () => void;
  getPointInfo?: (point: Point, result: AlgorithmResult) => string;
  render: (ctx: CanvasRenderingContext2D, points: Point[], result: AlgorithmResult, width: number, height: number) => void;
  controls: ControlDefinition[];
}

export interface ControlDefinition {
  id: string;
  label: string;
  type: 'slider' | 'select' | 'number' | 'button';
  min?: number;
  max?: number;
  step?: number;
  options?: { label: string; value: any }[];
  default: any;
}

export interface AlgorithmResult {
  metrics: Record<string, string | number>;
  data?: any; // Specific to algorithm (e.g., weights, clusters, tree)
}

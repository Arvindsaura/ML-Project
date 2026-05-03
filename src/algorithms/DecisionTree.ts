import type { Algorithm, AlgorithmResult, Point, ControlDefinition } from '../types';

interface Node {
  splitDim?: 'x' | 'y';
  splitVal?: number;
  left?: Node;
  right?: Node;
  prediction?: number;
  rect: { x1: number; y1: number; x2: number; y2: number };
}

export class DecisionTree implements Algorithm {
  name = 'Decision Tree';
  description = 'Creates a model that predicts the value of a target variable by learning simple decision rules inferred from the data features.';

  controls: ControlDefinition[] = [
    { id: 'maxDepth', label: 'Max Depth', type: 'slider', min: 1, max: 10, step: 1, default: 3 },
    { id: 'minSamples', label: 'Min Samples Split', type: 'slider', min: 2, max: 20, step: 1, default: 2 }
  ];

  params: Record<string, any> = {};

  run(points: Point[], params: Record<string, any>, width: number, height: number): AlgorithmResult {
    const maxDepth = params.maxDepth || 3;
    const minSamples = params.minSamples || 2;

    if (points.length < 2) return { metrics: { 'Status': 'Add more points' } };

    const buildTree = (pts: Point[], depth: number, rect: { x1: number; y1: number; x2: number; y2: number }): Node => {
      const labels = pts.map(p => p.label || 0);
      const uniqueLabels = [...new Set(labels)];
      
      if (uniqueLabels.length === 1 || depth >= maxDepth || pts.length < minSamples) {
        const counts: Record<number, number> = {};
        labels.forEach(l => counts[l] = (counts[l] || 0) + 1);
        let pred = uniqueLabels[0];
        let maxC = 0;
        for (const l in counts) if (counts[l] > maxC) { maxC = counts[l]; pred = parseInt(l); }
        return { prediction: pred, rect };
      }

      let bestGini = Infinity;
      let bestSplit: { dim: 'x' | 'y', val: number } | null = null;

      ['x', 'y'].forEach(dim => {
        const vals = [...new Set(pts.map(p => (p as any)[dim]))].sort((a, b) => a - b);
        for (let i = 0; i < vals.length - 1; i++) {
          const val = (vals[i] + vals[i+1]) / 2;
          const left = pts.filter(p => (p as any)[dim] < val);
          const right = pts.filter(p => (p as any)[dim] >= val);
          
          const gini = (left.length / pts.length) * this.calcGini(left) + (right.length / pts.length) * this.calcGini(right);
          if (gini < bestGini) {
            bestGini = gini;
            bestSplit = { dim: dim as 'x' | 'y', val };
          }
        }
      });

      if (!bestSplit) return { prediction: uniqueLabels[0], rect };

      const leftPts = pts.filter(p => (p as any)[bestSplit!.dim] < bestSplit!.val);
      const rightPts = pts.filter(p => (p as any)[bestSplit!.dim] >= bestSplit!.val);

      const leftRect = { ...rect };
      const rightRect = { ...rect };
      if (bestSplit!.dim === 'x') {
        leftRect.x2 = bestSplit!.val;
        rightRect.x1 = bestSplit!.val;
      } else {
        leftRect.y2 = bestSplit!.val;
        rightRect.y1 = bestSplit!.val;
      }

      return {
        splitDim: bestSplit!.dim,
        splitVal: bestSplit!.val,
        left: buildTree(leftPts, depth + 1, leftRect),
        right: buildTree(rightPts, depth + 1, rightRect),
        rect
      };
    };

    const root = buildTree(points, 0, { x1: 0, y1: 0, x2: width, y2: height });

    return {
      metrics: {
        'Depth': maxDepth,
        'Leaves': this.countLeaves(root)
      },
      data: { root }
    };
  }

  private calcGini(pts: Point[]) {
    if (pts.length === 0) return 0;
    const labels = pts.map(p => p.label || 0);
    const counts: Record<number, number> = {};
    labels.forEach(l => counts[l] = (counts[l] || 0) + 1);
    let sumSq = 0;
    for (const l in counts) sumSq += Math.pow(counts[l] / pts.length, 2);
    return 1 - sumSq;
  }

  private countLeaves(node: Node): number {
    if (node.prediction !== undefined) return 1;
    return this.countLeaves(node.left!) + this.countLeaves(node.right!);
  }

  render(ctx: CanvasRenderingContext2D, points: Point[], result: AlgorithmResult, width: number, height: number): void {
    ctx.save();
    const colors = ['#3b82f6', '#ef4444', '#10b981'];

    if (result.data) {
      const renderNode = (node: Node) => {
        if (node.prediction !== undefined) {
          ctx.fillStyle = colors[node.prediction % colors.length];
          ctx.globalAlpha = 0.15;
          ctx.fillRect(node.rect.x1, node.rect.y1, node.rect.x2 - node.rect.x1, node.rect.y2 - node.rect.y1);
          ctx.globalAlpha = 1.0;
          return;
        }
        
        ctx.beginPath();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.3;
        if (node.splitDim === 'x') {
          ctx.moveTo(node.splitVal!, node.rect.y1);
          ctx.lineTo(node.splitVal!, node.rect.y2);
        } else {
          ctx.moveTo(node.rect.x1, node.splitVal!);
          ctx.lineTo(node.rect.x2, node.splitVal!);
        }
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        renderNode(node.left!);
        renderNode(node.right!);
      };

      renderNode(result.data.root);
    }

    for (const p of points) {
      ctx.beginPath();
      ctx.fillStyle = colors[(p.label || 0) % colors.length];
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

import type { Algorithm, Point } from './types';
import { LinearRegression } from './algorithms/LinearRegression';
import { MultilinearRegression } from './algorithms/MultilinearRegression';
import { KMeans } from './algorithms/KMeans';
import { KNN } from './algorithms/KNN';
import { DBSCAN } from './algorithms/DBSCAN';
import { DecisionTree } from './algorithms/DecisionTree';
import { generateData } from './data/DataGenerator';

class App {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private points: Point[] = [];
  private currentAlgo: Algorithm;
  private currentResult: any = null;
  private hoveredPoint: Point | null = null;
  private algos: Record<string, Algorithm> = {
    'linear-regression': new LinearRegression(),
    'multilinear-regression': new MultilinearRegression(),
    'kmeans': new KMeans(),
    'knn': new KNN(),
    'dbscan': new DBSCAN(),
    'decision-tree': new DecisionTree()
  };

  private params: Record<string, any> = {};
  private noise: number = 20;

  constructor() {
    try {
      this.canvas = document.getElementById('viz-canvas') as HTMLCanvasElement;
      if (!this.canvas) throw new Error("Canvas element not found");
      this.ctx = this.canvas.getContext('2d')!;
      this.currentAlgo = this.algos['linear-regression'];
      // Initialize default params
      this.currentAlgo.controls.forEach(c => this.params[c.id] = c.default);

      this.init();
    } catch (err) {
      console.error(err);
      const exp = document.getElementById('explanation-content');
      if (exp) exp.innerHTML = `<p style="color:red"><b>Initialization Error:</b> ${err}</p>`;
    }
  }

  private init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // UI Elements
    const algoSelect = document.getElementById('algo-select') as HTMLSelectElement;
    const resetBtn = document.getElementById('reset-btn') as HTMLButtonElement;
    const noiseSlider = document.getElementById('noise-slider') as HTMLInputElement;

    const addRandomBtn = document.getElementById('add-random-btn') as HTMLButtonElement;
    const randomCountInput = document.getElementById('random-count') as HTMLInputElement;

    const infoBtn = document.getElementById('info-btn') as HTMLButtonElement;
    const modalOverlay = document.getElementById('modal-overlay') as HTMLElement;
    const closeModal = document.getElementById('close-modal') as HTMLButtonElement;

    infoBtn.addEventListener('click', () => {
      this.showModal();
      modalOverlay.classList.remove('hidden');
    });

    closeModal.addEventListener('click', () => {
      modalOverlay.classList.add('hidden');
    });

    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.classList.add('hidden');
    });

    algoSelect.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value;
      if (this.currentAlgo.stop) this.currentAlgo.stop();
      this.currentAlgo = this.algos[val];
      this.params = {};
      this.currentAlgo.controls.forEach(c => this.params[c.id] = c.default);
      this.updateUI();
      this.resetData();
    });

    resetBtn.addEventListener('click', () => {
      this.points = [];
      this.runAlgorithm();
    });
    
    addRandomBtn.addEventListener('click', () => {
      const count = parseInt(randomCountInput.value) || 10;
      this.addRandomPoints(count);
    });
    
    noiseSlider.addEventListener('input', (e) => {
      this.noise = parseInt((e.target as HTMLInputElement).value);
      this.resetData();
    });

    this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
    this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    this.canvas.addEventListener('mouseleave', () => { this.hoveredPoint = null; this.runAlgorithm(); });

    // Initial setup
    this.updateUI();
    this.resetData();
    this.loop();
  }

  private resize() {
    const rect = this.canvas.parentElement!.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      setTimeout(() => this.resize(), 100);
      return;
    }
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;
    // Re-run algorithm if points exist
    if (this.points.length > 0) this.runAlgorithm();
  }

  private updateUI() {
    // Explanation
    document.getElementById('explanation-content')!.innerHTML = `
      <p>${this.currentAlgo.description}</p>
    `;

    // Dynamic Controls
    const container = document.getElementById('dynamic-controls')!;
    container.innerHTML = '';
    
    this.currentAlgo.controls.forEach(control => {
      const div = document.createElement('div');
      div.className = 'control-item';
      
      const label = document.createElement('label');
      label.innerHTML = `${control.label} <span id="val-${control.id}">${this.params[control.id]}</span>`;
      div.appendChild(label);

      if (control.type === 'slider') {
        const input = document.createElement('input');
        input.type = 'range';
        input.min = control.min!.toString();
        input.max = control.max!.toString();
        input.step = control.step!.toString();
        input.value = this.params[control.id].toString();
        input.addEventListener('input', (e) => {
          this.params[control.id] = parseFloat((e.target as HTMLInputElement).value);
          document.getElementById(`val-${control.id}`)!.textContent = this.params[control.id];
          this.runAlgorithm();
        });
        div.appendChild(input);
      } else if (control.type === 'select') {
        const select = document.createElement('select');
        control.options?.forEach(opt => {
          const o = document.createElement('option');
          o.value = opt.value;
          o.textContent = opt.label;
          select.appendChild(o);
        });
        select.value = this.params[control.id];
        select.addEventListener('change', (e) => {
          this.params[control.id] = (e.target as HTMLSelectElement).value;
          document.getElementById(`val-${control.id}`)!.textContent = this.params[control.id];
          this.runAlgorithm();
        });
        div.appendChild(select);
      } else if (control.type === 'button') {
        const btn = document.createElement('button');
        btn.textContent = control.label;
        btn.style.width = '100%';
        btn.addEventListener('click', () => {
          if (this.currentAlgo.onAction) {
            this.currentAlgo.onAction(control.id, this.params, () => {
              this.updateUI();
              this.runAlgorithm();
            });
            this.updateUI();
            this.runAlgorithm();
          }
        });
        div.appendChild(btn);
      }
      
      container.appendChild(div);
    });
  }

  private resetData() {
    const algoId = (document.getElementById('algo-select') as HTMLSelectElement).value;
    this.points = generateData(algoId, this.noise, this.canvas.width, this.canvas.height);
    this.runAlgorithm();
  }

  private handleMouseDown(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const label = e.shiftKey ? 1 : 0;
    
    // Stop any active timers (like K-means auto-run)
    if (this.currentAlgo.stop) this.currentAlgo.stop();
    // Reset step for consistency
    if (this.params.step !== undefined) {
      this.params.step = 0;
      this.updateUI();
    }

    const existingIdx = this.points.findIndex(p => Math.sqrt(Math.pow(p.x - x, 2) + Math.pow(p.y - y, 2)) < 15);
    if (existingIdx !== -1) {
      this.points.splice(existingIdx, 1);
    } else {
      this.points.push({ x, y, label, z: Math.random() * 100 } as any);
    }
    
    this.runAlgorithm();
  }

  private handleMouseMove(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const prevHovered = this.hoveredPoint;
    this.hoveredPoint = this.points.find(p => Math.sqrt(Math.pow(p.x - x, 2) + Math.pow(p.y - y, 2)) < 15) || null;
    
    if (this.hoveredPoint !== prevHovered) {
      this.runAlgorithm();
    }
  }

  private addRandomPoints(count: number) {
    if (this.currentAlgo.stop) this.currentAlgo.stop();
    if (this.params.step !== undefined) {
      this.params.step = 0;
      this.updateUI();
    }
    
    const w = this.canvas.width || 800;
    const h = this.canvas.height || 600;
    for (let i = 0; i < count; i++) {
      const x = Math.random() * (w - 40) + 20;
      const y = Math.random() * (h - 40) + 20;
      const label = Math.floor(Math.random() * 2); 
      this.points.push({ x, y, label, z: Math.random() * 100 } as any);
    }
    this.runAlgorithm();
  }

  private runAlgorithm() {
    this.currentResult = this.currentAlgo.run(this.points, this.params, this.canvas.width, this.canvas.height);
    this.render(this.currentResult);
    this.updateMetrics(this.currentResult);
  }

  private updateMetrics(result: any) {
    const container = document.getElementById('metrics-content')!;
    container.innerHTML = '';
    
    // Always show point count
    const countDiv = document.createElement('div');
    countDiv.className = 'metric-item';
    countDiv.innerHTML = `<span class="label">Total Points:</span> <span class="value">${this.points.length}</span>`;
    container.appendChild(countDiv);
    
    for (const [label, value] of Object.entries(result.metrics || {})) {
      const div = document.createElement('div');
      div.className = 'metric-item';
      div.innerHTML = `<span class="label">${label}:</span> <span class="value">${value}</span>`;
      container.appendChild(div);
    }
  }

  private showModal() {
    const title = document.getElementById('modal-title')!;
    const body = document.getElementById('modal-body')!;
    
    title.textContent = this.currentAlgo.name;
    body.innerHTML = `
      <p>${this.currentAlgo.description}</p>
      <h3>How it works</h3>
      <p>This algorithm uses ${this.currentAlgo.name.includes('Regression') ? 'gradient descent' : 'clustering'} to find patterns in your data.</p>
      <ul>
        ${this.currentAlgo.controls.map(c => `<li><strong>${c.label}:</strong> Controls ${c.id}.</li>`).join('')}
      </ul>
      <p>Add more points by clicking on the canvas or using the random generator to see how the model adapts!</p>
    `;
  }

  private render(result: any) {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Debug mark
    // this.ctx.fillStyle = 'red';
    // this.ctx.fillRect(0, 0, 5, 5);
    
    this.currentAlgo.render(this.ctx, this.points, result, this.canvas.width, this.canvas.height);

    if (this.hoveredPoint) {
      this.renderTooltip(this.hoveredPoint);
    }
  }

  private renderTooltip(p: Point) {
    const ctx = this.ctx;
    ctx.save();
    let text = `x: ${Math.round(p.x)}, y: ${Math.round(p.y)}${p.label !== undefined ? ', class: ' + p.label : ''}`;
    
    if (this.currentAlgo.getPointInfo && this.currentResult) {
      const extra = this.currentAlgo.getPointInfo(p, this.currentResult);
      if (extra) text += ` | ${extra}`;
    }
    
    ctx.font = '12px sans-serif';
    const metrics = ctx.measureText(text);
    const w = metrics.width + 10;
    const h = 20;
    
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(p.x + 10, p.y - 25, w, h);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, p.x + 15, p.y - 11);
    ctx.restore();
  }

  private loop() {
    // Constant loop not strictly needed for non-animated algos, but good for "real-time" feel if we add animations
    // requestAnimationFrame(() => this.loop());
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new App());
} else {
  new App();
}

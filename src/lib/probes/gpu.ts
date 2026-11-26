import { attempt, nav, settle, type NavLike } from './util';

export type GpuKind = 'discrete' | 'intel' | 'amd-integrated' | 'apple' | 'mobile' | 'software';

export interface ParsedGpu {
  kind: GpuKind;
  label: string;
}

export interface WebGpuInfo {
  vendor: string;
  architecture: string;
}

export interface GpuResult {
  kind: GpuKind | 'hybrid' | 'vendor-only';
  label: string;
  /** `lspci`-style lines. */
  lines: string[];
  /** For hybrids: which vendor the integrated GPU belongs to ("intel" / "amd"). */
  igpu?: string;
}

const SOFTWARE = /swiftshader|llvmpipe|softpipe|microsoft basic render|\bsoftware\b/i;

function tidy(s: string): string {
  return s
    .replace(/\((?:R|TM|C)\)|®|™/gi, '')
    .replace(/\(0x[0-9a-f]+\)/gi, '')
    .replace(/\s+(?:Direct3D|D3D|OpenGL|Vulkan|Metal)\b.*$/i, '')
    .replace(/\/PCIe\/SSE2|\/SSE2/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x28E0) Direct3D11 vs_5_0 ps_5_0, D3D11)" → device part. */
function deviceFromAngle(raw: string): string {
  const m = raw.match(/^ANGLE \((.*)\)$/);
  if (!m) return raw;
  const parts = m[1]!.split(/,\s*/);
  const device = parts.length > 1 ? parts[1]! : parts[0]!;
  return device.replace(/^ANGLE Metal Renderer:\s*/i, '');
}

/**
 * Turn a WebGL renderer string into a short, honest model name. Anything we can't confidently read is `null`.
 */
export function parseRenderer(raw: string | null | undefined): ParsedGpu | null {
  if (!raw || typeof raw !== 'string') return null;
  // Firefox swaps in a "representative" GPU and admits it. That's a guess, so it's out.
  if (/or similar/i.test(raw)) return null;
  if (SOFTWARE.test(raw)) return { kind: 'software', label: 'software rendering' };

  const d = tidy(deviceFromAngle(raw.trim()));

  const apple = d.match(/Apple (M\d+(?: (?:Pro|Max|Ultra))?)\b/);
  if (apple) return { kind: 'apple', label: `Apple ${apple[1]}` };

  const nv = d.match(/\b((?:RTX|GTX|MX|GT)\s?A?\d{3,4}(?:\s?(?:Ti SUPER|Ti|SUPER))?)\b/i);
  if (nv && /NVIDIA|GeForce|Quadro|RTX|GTX/i.test(d)) return { kind: 'discrete', label: nv[1]!.replace(/\s+/g, ' ') };
  const quadro = d.match(/\b(Quadro\s?[A-Z]*\d+\w*|TITAN\s?\w+)\b/i);
  if (quadro) return { kind: 'discrete', label: quadro[1]! };

  if (/Radeon/i.test(d)) {
    const rx = d.match(/\bRadeon\s?((?:RX|Pro)\s?[A-Z]*\s?\d{3,4}\w*(?:\s?(?:XTX|XT|GRE))?)/i);
    if (rx) return { kind: 'discrete', label: `Radeon ${rx[1]!.replace(/\s+/g, ' ')}` };
    const igpu = d.match(/\bRadeon\s?(\d{3}M)\b/i);
    return { kind: 'amd-integrated', label: igpu ? `AMD Radeon ${igpu[1]}` : 'AMD Radeon' };
  }

  if (/Intel/i.test(d)) {
    const i = d.replace(/\bGraphics\b/gi, ' ').replace(/\s+/g, ' ');
    const arcDiscrete = i.match(/\bArc\s?(A\d{3}M?|B\d{3})\b/i);
    if (arcDiscrete) return { kind: 'discrete', label: `Intel Arc ${arcDiscrete[1]}` };
    const fam = i.match(/\b(Iris\s?(?:Xe|Plus|Pro)?(?:\s?\d{3})?|UHD(?:\s?\d{3})?|HD(?:\s?\d{3,4})?|Arc)\b/i);
    if (fam) {
      const name = fam[1]!.replace(/\s+/g, ' ').trim();
      return { kind: 'intel', label: `Intel ${name}` };
    }
    return null;
  }

  const adreno = d.match(/Adreno\D*(\d{3})/i);
  if (adreno) return { kind: 'mobile', label: `Adreno ${adreno[1]}` };
  const mali = d.match(/Mali-?\s?([GT]\d+)/i);
  if (mali) return { kind: 'mobile', label: `Mali-${mali[1]!.toUpperCase()}` };
  const xclipse = d.match(/Xclipse\s?(\d+)/i);
  if (xclipse) return { kind: 'mobile', label: `Xclipse ${xclipse[1]}` };
  if (/PowerVR/i.test(d)) return { kind: 'mobile', label: 'PowerVR' };

  return null;
}

const VENDORS: Record<string, string> = {
  nvidia: 'NVIDIA',
  amd: 'AMD',
  intel: 'Intel',
  apple: 'Apple',
  qualcomm: 'Qualcomm',
  arm: 'Arm',
};

function vendorLabel(info: WebGpuInfo): string | null {
  const v = VENDORS[info.vendor.toLowerCase()];
  if (!v) return null;
  const arch = info.architecture.trim().toLowerCase();
  return arch && /^[a-z0-9-]+$/.test(arch) ? `${v} (${arch})` : v;
}

/**
 * Merge WebGL (exact model, but the browser may be on the integrated GPU) with WebGPU's high-performance
 * adapter (vendor + architecture only). Intel/AMD iGPU from WebGL + NVIDIA/AMD from WebGPU = a hybrid laptop.
 */
export function combineGpu(webgl: ParsedGpu | null, webgpu: WebGpuInfo | null): GpuResult | null {
  const gpuVendor = webgpu?.vendor.toLowerCase();
  const integrated = webgl && (webgl.kind === 'intel' || webgl.kind === 'amd-integrated');
  const igpuVendor = webgl?.kind === 'intel' ? 'intel' : 'amd';

  if (webgl && integrated && webgpu && (gpuVendor === 'nvidia' || gpuVendor === 'amd') && gpuVendor !== igpuVendor) {
    const dgpu = vendorLabel(webgpu)!;
    return {
      kind: 'hybrid',
      label: `${webgl.label} + ${dgpu}`,
      lines: [`00:02.0 VGA compatible controller: ${webgl.label}`, `01:00.0 3D controller: ${dgpu}`],
      igpu: igpuVendor,
    };
  }

  if (webgl) {
    const slot = integrated ? '00:02.0' : '01:00.0';
    return { kind: webgl.kind, label: webgl.label, lines: [`${slot} VGA compatible controller: ${webgl.label}`] };
  }

  if (webgpu) {
    const label = vendorLabel(webgpu);
    if (label) return { kind: 'vendor-only', label, lines: [`01:00.0 VGA compatible controller: ${label}`] };
  }
  return null;
}

/* ---------- browser reads (thin, untested glue) ---------- */

interface GLLike {
  RENDERER: number;
  getExtension(name: string): unknown;
  getParameter(p: number): unknown;
}

export function readWebGLRenderer(doc: Document | undefined = globalThis.document): string | null {
  return attempt(() => {
    if (!doc) return null;
    const canvas = doc.createElement('canvas');
    const opts = { powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false };
    const gl = (canvas.getContext('webgl', opts) ?? canvas.getContext('experimental-webgl', opts)) as GLLike | null;
    if (!gl) return null;
    let raw: unknown = null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info') as { UNMASKED_RENDERER_WEBGL: number } | null;
    raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    attempt(() => (gl.getExtension('WEBGL_lose_context') as { loseContext(): void } | null)?.loseContext());
    return typeof raw === 'string' ? raw : null;
  });
}

export async function readWebGpu(n: NavLike = nav()): Promise<WebGpuInfo | null> {
  const req = n.gpu?.requestAdapter;
  if (typeof req !== 'function') return null;
  const adapter = (await req.call(n.gpu, { powerPreference: 'high-performance' })) as {
    info?: { vendor?: string; architecture?: string };
    requestAdapterInfo?: () => Promise<{ vendor?: string; architecture?: string }>;
  } | null;
  if (!adapter) return null;
  const info = adapter.info ?? (typeof adapter.requestAdapterInfo === 'function' ? await adapter.requestAdapterInfo() : null);
  if (!info || !info.vendor) return null;
  return { vendor: String(info.vendor), architecture: String(info.architecture ?? '') };
}

export async function detectGpu(n: NavLike = nav(), doc?: Document): Promise<GpuResult | null> {
  const webgl = parseRenderer(readWebGLRenderer(doc));
  const webgpu = await settle(() => readWebGpu(n), 1500);
  return combineGpu(webgl, webgpu);
}

import { describe, expect, it } from 'vitest';
import { combineGpu, detectGpu, parseRenderer, readWebGLRenderer, readWebGpu } from '../../src/lib/probes/gpu';

describe('parseRenderer', () => {
  it.each([
    ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028E0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'discrete', 'RTX 4060'],
    ['ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Ti Direct3D11 vs_5_0 ps_5_0, D3D11)', 'discrete', 'GTX 1650 Ti'],
    ['NVIDIA GeForce RTX 3070/PCIe/SSE2', 'discrete', 'RTX 3070'],
    ['ANGLE (NVIDIA, NVIDIA RTX A2000 Laptop GPU Direct3D11 vs_5_0 ps_5_0, D3D11)', 'discrete', 'RTX A2000'],
    ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'intel', 'Intel Iris Xe'],
    ['ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'intel', 'Intel UHD 620'],
    ['Mesa Intel(R) UHD Graphics 620 (KBL GT2)', 'intel', 'Intel UHD 620'],
    ['ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 'discrete', 'Intel Arc A770'],
    ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'apple', 'Apple M2'],
    ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)', 'apple', 'Apple M3 Pro'],
    ['ANGLE (AMD, AMD Radeon RX 6700 XT (0x000073DF) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'discrete', 'Radeon RX 6700 XT'],
    ['ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'amd-integrated', 'AMD Radeon'],
    ['ANGLE (AMD, AMD Radeon 780M Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 'amd-integrated', 'AMD Radeon 780M'],
    ['ANGLE (Qualcomm, Adreno (TM) 650, OpenGL ES 3.2)', 'mobile', 'Adreno 650'],
    ['Mali-G78 MP14', 'mobile', 'Mali-G78'],
    ['ANGLE (Samsung Xclipse 920) on Vulkan 1.1.179', 'mobile', 'Xclipse 920'],
  ])('%s → %s %s', (raw, kind, label) => {
    expect(parseRenderer(raw)).toEqual({ kind, label });
  });

  it('flags software rendering instead of printing it as a GPU', () => {
    for (const raw of [
      'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
      'llvmpipe (LLVM 15.0.7, 256 bits)',
      'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'Some software renderer',
    ]) {
      expect(parseRenderer(raw)).toEqual({ kind: 'software', label: 'software rendering' });
    }
  });

  it('rejects masked, generic and "or similar" strings', () => {
    expect(parseRenderer('Apple GPU')).toBeNull();
    expect(parseRenderer('WebKit WebGL')).toBeNull();
    expect(parseRenderer('Mozilla')).toBeNull();
    expect(parseRenderer('ANGLE (NVIDIA, NVIDIA GeForce GTX 980 Direct3D11 vs_5_0 ps_5_0), or similar')).toBeNull();
    expect(parseRenderer('')).toBeNull();
    expect(parseRenderer(null)).toBeNull();
  });
});

describe('combineGpu', () => {
  const iris = { kind: 'intel' as const, label: 'Intel Iris Xe' };

  it('shows both GPUs on a hybrid laptop', () => {
    const r = combineGpu(iris, { vendor: 'nvidia', architecture: 'lovelace' });
    expect(r?.kind).toBe('hybrid');
    expect(r?.label).toBe('Intel Iris Xe + NVIDIA (lovelace)');
    expect(r?.lines).toHaveLength(2);
    expect(r?.igpu).toBe('intel');
  });

  it('omits an empty architecture', () => {
    expect(combineGpu(iris, { vendor: 'nvidia', architecture: '' })?.label).toBe('Intel Iris Xe + NVIDIA');
  });

  it('is not a hybrid when WebGPU agrees with WebGL', () => {
    expect(combineGpu(iris, { vendor: 'intel', architecture: 'gen-12lp' })?.kind).toBe('intel');
    const rtx = { kind: 'discrete' as const, label: 'RTX 4060' };
    expect(combineGpu(rtx, { vendor: 'nvidia', architecture: 'lovelace' })?.label).toBe('RTX 4060');
  });

  it('falls back to vendor + architecture only for known vendors', () => {
    expect(combineGpu(null, { vendor: 'nvidia', architecture: 'ampere' })).toMatchObject({ kind: 'vendor-only', label: 'NVIDIA (ampere)' });
    expect(combineGpu(null, { vendor: 'weird', architecture: 'x' })).toBeNull();
    expect(combineGpu(null, null)).toBeNull();
  });

  it('uses lspci slots: integrated at 00:02.0, discrete at 01:00.0', () => {
    expect(combineGpu(iris, null)?.lines[0]).toBe('00:02.0 VGA compatible controller: Intel Iris Xe');
    expect(combineGpu({ kind: 'discrete', label: 'RTX 4060' }, null)?.lines[0]).toMatch(/^01:00\.0/);
  });
});

describe('browser reads', () => {
  function fakeDoc(renderer: string | null, withExt = true) {
    let lost = false;
    const gl = {
      RENDERER: 0x1f01,
      getExtension: (name: string) => {
        if (name === 'WEBGL_debug_renderer_info') return withExt ? { UNMASKED_RENDERER_WEBGL: 0x9246 } : null;
        if (name === 'WEBGL_lose_context') return { loseContext: () => (lost = true) };
        return null;
      },
      getParameter: (p: number) => (p === 0x9246 || p === 0x1f01 ? renderer : null),
    };
    const doc = { createElement: () => ({ getContext: () => (renderer === null ? null : gl) }) } as unknown as Document;
    return { doc, lost: () => lost };
  }

  it('reads the unmasked renderer and releases the context', () => {
    const f = fakeDoc('NVIDIA GeForce RTX 3070/PCIe/SSE2');
    expect(readWebGLRenderer(f.doc)).toBe('NVIDIA GeForce RTX 3070/PCIe/SSE2');
    expect(f.lost()).toBe(true);
  });

  it('falls back to RENDERER without the debug extension', () => {
    expect(readWebGLRenderer(fakeDoc('Apple GPU', false).doc)).toBe('Apple GPU');
  });

  it('returns null with no WebGL or a throwing canvas', () => {
    expect(readWebGLRenderer(fakeDoc(null).doc)).toBeNull();
    const throwing = { createElement: () => { throw new Error('nope'); } } as unknown as Document;
    expect(readWebGLRenderer(throwing)).toBeNull();
    expect(readWebGLRenderer(undefined)).toBeNull();
  });

  it('reads WebGPU adapter info (new and old API)', async () => {
    const modern = { gpu: { requestAdapter: async () => ({ info: { vendor: 'nvidia', architecture: 'lovelace' } }) } };
    expect(await readWebGpu(modern)).toEqual({ vendor: 'nvidia', architecture: 'lovelace' });
    const old = { gpu: { requestAdapter: async () => ({ requestAdapterInfo: async () => ({ vendor: 'amd' }) }) } };
    expect(await readWebGpu(old)).toEqual({ vendor: 'amd', architecture: '' });
    expect(await readWebGpu({ gpu: { requestAdapter: async () => null } })).toBeNull();
    expect(await readWebGpu({})).toBeNull();
  });

  it('detectGpu merges both and survives a rejecting WebGPU', async () => {
    const f = fakeDoc('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)');
    const hybrid = await detectGpu({ gpu: { requestAdapter: async () => ({ info: { vendor: 'nvidia', architecture: 'ampere' } }) } }, f.doc);
    expect(hybrid?.label).toBe('Intel Iris Xe + NVIDIA (ampere)');
    const failing = await detectGpu({ gpu: { requestAdapter: () => Promise.reject(new Error('x')) } }, fakeDoc('Apple GPU').doc);
    expect(failing).toBeNull();
  });
});

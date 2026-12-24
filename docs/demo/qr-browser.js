(()=>{const module={exports:{}};
// QR Code Model 2, version 4-L, byte mode, mask 0. Maximum 78 UTF-8 bytes.
function makeQr(value) {
  const bytes = new TextEncoder().encode(value);
  if (bytes.length > 78) throw new RangeError('QR bağlantısı çok uzun (en fazla 78 bayt).');
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4); put(bytes.length, 8);
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, 640 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a,b) => a * 2 + b, 0));
  for (let i = 0; data.length < 80; i++) data.push(i % 2 ? 0x11 : 0xec);
  const mul = (x,y) => {
    let z = 0;
    for (; y; y >>>= 1) { if (y & 1) z ^= x; x <<= 1; if (x & 0x100) x ^= 0x11d; }
    return z;
  };
  let gen = [1], root = 1;
  for (let i = 0; i < 20; i++) {
    const next = Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) { next[j] ^= gen[j]; next[j+1] ^= mul(gen[j], root); }
    gen = next; root = mul(root, 2);
  }
  const rem = [...data, ...Array(20).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const factor = rem[i];
    for (let j = 0; j < gen.length; j++) rem[i+j] ^= mul(gen[j], factor);
  }
  const code = [...data, ...rem.slice(-20)];
  const n = 33;
  const cells = Array.from({length:n}, () => Array(n).fill(false));
  const fixed = Array.from({length:n}, () => Array(n).fill(false));
  const set = (x,y,v) => {
    if (x >= 0 && y >= 0 && x < n && y < n) { cells[y][x] = !!v; fixed[y][x] = true; }
  };
  for (let i=0; i<n; i++) { set(6,i,i%2===0); set(i,6,i%2===0); }
  for (const [cx,cy] of [[3,3],[n-4,3],[3,n-4]]) {
    for (let dy=-4; dy<=4; dy++) for (let dx=-4; dx<=4; dx++) {
      const d = Math.max(Math.abs(dx),Math.abs(dy)); set(cx+dx,cy+dy,d!==2 && d!==4);
    }
  }
  for (let dy=-2; dy<=2; dy++) for (let dx=-2; dx<=2; dx++)
    set(26+dx,26+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
  const fmt = 0x77c4, bit = i => (fmt >>> i) & 1;
  for (let i=0;i<=5;i++) set(8,i,bit(i));
  set(8,7,bit(6)); set(8,8,bit(7)); set(7,8,bit(8));
  for (let i=9;i<15;i++) set(14-i,8,bit(i));
  for (let i=0;i<8;i++) set(n-1-i,8,bit(i));
  for (let i=8;i<15;i++) set(8,n-15+i,bit(i));
  set(8,n-8,true);
  let pos=0;
  for (let right=n-1; right>=1; right-=2) {
    if (right===6) right=5;
    for (let v=0;v<n;v++) {
      const y = ((right+1)&2)===0 ? n-1-v : v;
      for (let j=0;j<2;j++) {
        const x=right-j;
        if (fixed[y][x]) continue;
        const b = pos < code.length*8 ? (code[pos>>>3] >>> (7-(pos&7))) & 1 : 0;
        cells[y][x] = !!(b ^ ((x+y)%2===0 ? 1 : 0)); pos++;
      }
    }
  }
  let path='';
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) if (cells[y][x]) path += `M${x+4},${y+4}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="410" height="410" viewBox="0 0 41 41" shape-rendering="crispEdges"><path fill="white" d="M0 0h41v41H0z"/><path fill="black" d="${path}"/></svg>`;
}
module.exports = { makeQr };

window.makeQr=module.exports.makeQr;})();
